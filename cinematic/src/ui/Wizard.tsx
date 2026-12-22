import { useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { useLang } from './LanguageContext';
import type { PlanId } from './WizardContext';
import { ADDON_MONTHLY, ADDON_PRICE, ORDER_INBOX, PAY_LINKS, WHATSAPP, sendNotification } from '../config';
import type { PayLinkKey } from '../config';
import { emit } from '../analytics/emit';
import { BookGate, BookLine } from '../booking/BookingContext';

type AddonChoice = 'none' | 'once' | 'monthly';

interface WizardProps {
  /* Set when a plan card opened the form, with the guest count picked there. */
  initialPlan: PlanId | null;
  guests: string | null;
  onClose: () => void;
}

interface Fields {
  names: string;
  email: string;
  date: string;
  location: string;
}

type GuestRange = 'essentials' | 'signature' | 'grande' | 'grande-plus';

const EMPTY_FIELDS: Fields = { names: '', email: '', date: '', location: '' };

const RANGE_TO_PLAN: Record<GuestRange, PlanId> = {
  essentials: 'essentials',
  signature: 'signature',
  grande: 'grande',
  'grande-plus': 'grande',
};

/* The order form: guests, who, when and where, then the payment step. The
   guest count picks the plan. Submitting emails the order to us, so the lead
   is kept even if the payment is not finished. */
export function Wizard({ initialPlan, guests, onClose }: WizardProps) {
  const { t, lang } = useLang();
  const w = t.wizard;

  const [step, setStep] = useState<1 | 2>(1);
  const [range, setRange] = useState<GuestRange | null>(guests === '500+' ? 'grande-plus' : initialPlan);
  const [exact, setExact] = useState(guests);
  const [addon, setAddon] = useState<AddonChoice>('none');
  const [fields, setFields] = useState<Fields>(EMPTY_FIELDS);
  const sheetRef = useRef<HTMLDivElement>(null);

  const plans = t.pricing.plans;
  const plan: PlanId = range ? RANGE_TO_PLAN[range] : 'signature';
  const selected = plans.find((p) => p.id === plan) ?? plans[1];
  const price = selected.price;
  const rangeLabel = exact ?? w.step1.guestRanges.find((r) => r.id === range)?.label ?? selected.guests;

  /* Scroll lock + ESC while the modal is mounted. Escape closes the top
     layer only: while the booking dialog is open above, it is that one's. */
  useEffect(() => {
    document.documentElement.classList.add('wizard-locked');
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.querySelector('.book-backdrop')) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.documentElement.classList.remove('wizard-locked');
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  /* Back to top of the sheet on step change; #23 counts the step (number only). */
  useEffect(() => {
    sheetRef.current?.scrollTo(0, 0);
    emit({ k: 'wizard_step', n: step });
  }, [step]);

  const setField = (key: keyof Fields) => (e: ChangeEvent<HTMLInputElement>) =>
    setFields((v) => ({ ...v, [key]: e.target.value }));

  const pickRange = (r: GuestRange) => {
    setRange(r);
    setExact(null);
  };

  const couple = fields.names.trim() || '·';
  const addonIncluded = plan === 'grande';
  /* What the couple pays today: plan price, plus the add-on when picked
     (ADDON_PRICE once, or the first ADDON_MONTHLY month of the subscription). */
  const addonMode: AddonChoice = addonIncluded ? 'none' : addon;
  const addonCharged = addonMode !== 'none';
  const total = price + (addonMode === 'once' ? ADDON_PRICE : addonMode === 'monthly' ? ADDON_MONTHLY : 0);
  const addonLabel = addonIncluded
    ? w.step1.addon.includedNote
    : addonMode === 'once'
      ? w.step2.addonOnce
      : addonMode === 'monthly'
        ? w.step2.addonMonthly
        : w.step2.addonNo;
  const priceLabel = addonMode === 'monthly' ? w.step2.priceMonthly.replace('{total}', `$${total}`) : `$${total}`;

  /* Order payload: same field names and subject shape as before. */
  const order = useMemo(
    () => ({
      couple,
      email: fields.email || '·',
      wedding_date: fields.date || '·',
      location: fields.location || '·',
      guest_range: rangeLabel,
      plan: `${selected.name} · ${selected.guests}`,
      ai_coordinator: addonIncluded
        ? 'included (Grande)'
        : addonMode === 'once'
          ? `yes ($${ADDON_PRICE} one-time)`
          : addonMode === 'monthly'
            ? `yes ($${ADDON_MONTHLY}/mo subscription)`
            : 'no',
      price: addonMode === 'monthly' ? `$${total} today, then $${ADDON_MONTHLY}/mo` : `$${total} · one-time`,
      language: lang,
    }),
    [couple, fields, rangeLabel, selected, addonMode, addonIncluded, total, lang],
  );
  const orderSubject = `New order: ${couple} · ${selected.name}${addonCharged ? ` + Coordinator (${addonMode})` : ''} · $${total}`;

  const confirmOrder = () => {
    /* The lead is captured here, before the payment, even if payment is
       abandoned. Fire-and-forget; the mailto fallback covers failures. */
    sendNotification(orderSubject, order).catch(() => {});
    setStep(2);
  };

  const mailtoHref = useMemo(() => {
    const body = Object.entries(order)
      .map(([k, v]) => `${k.replace(/_/g, ' ').toUpperCase()}: ${v}`)
      .join('\n');
    return `mailto:${ORDER_INBOX}?subject=${encodeURIComponent(orderSubject)}&body=${encodeURIComponent(body)}`;
  }, [order, orderSubject]);

  /* Stripe payment link for this plan ('' means the honest fallback).
     Payment Links accept prefilled_email and client_reference_id as query
     params; the reference ties the checkout back to the emailed order. */
  const payKey: PayLinkKey =
    addonMode === 'monthly'
      ? (`${plan}-coordinator-monthly` as PayLinkKey)
      : addonMode === 'once'
        ? (`${plan}-coordinator` as PayLinkKey)
        : plan;
  const payLink = PAY_LINKS[payKey] || PAY_LINKS[plan] || '';
  const payUrl = useMemo(() => {
    if (!payLink) return '';
    const ref = `${couple}-${fields.date}`.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 64);
    const params = new URLSearchParams();
    if (fields.email) params.set('prefilled_email', fields.email);
    if (ref) params.set('client_reference_id', ref);
    const qs = params.toString();
    return qs ? payLink + (payLink.includes('?') ? '&' : '?') + qs : payLink;
  }, [payLink, couple, fields.date, fields.email]);

  return (
    <div
      className="wiz-backdrop"
      data-area="wizard"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="wiz glass" role="dialog" aria-modal="true" aria-label={w.step1.title} ref={sheetRef}>
        <button type="button" className="wiz__close" onClick={onClose} aria-label="Close">
          ×
        </button>

        <ol className="wiz__steps">
          {w.stepLabels.map((label, i) => (
            <li key={label} className={step >= i + 1 ? 'on' : ''}>
              <span className="wiz__dot" aria-hidden="true">
                {i + 1}
              </span>
              <span className="wiz__step-label">{label}</span>
            </li>
          ))}
        </ol>

        {step === 1 && (
          <form
            className="wiz__body"
            onSubmit={(e) => {
              e.preventDefault();
              if (range) confirmOrder();
            }}
          >
            <h2 className="wiz__title">{w.step1.title}</h2>
            <p className="wiz__sub">{w.step1.sub}</p>

            <fieldset className="wiz__ranges">
              <legend className="wiz__legend">{w.step1.guestsLabel}</legend>
              <div className="wiz__range-grid" role="radiogroup" aria-label={w.step1.guestsLabel}>
                {w.step1.guestRanges.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    role="radio"
                    aria-checked={range === r.id}
                    className={range === r.id ? 'wiz-range on' : 'wiz-range'}
                    onClick={() => pickRange(r.id)}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </fieldset>

            {range && (
              <>
                <div className="wiz-pick" aria-live="polite">
                  <span className="wiz-pick__name">{selected.name}</span>
                  <span className="wiz-pick__guests">{selected.guests}</span>
                  <span className="wiz-pick__price">{priceLabel}</span>
                  <span className="wiz-pick__fee">{selected.priceNote}</span>
                </div>
                {range === 'grande-plus' && <p className="wiz__note">{w.step1.reasonPlus}</p>}

                <div className={addonIncluded ? 'wiz-addon wiz-addon--included' : 'wiz-addon'}>
                  <div className="wiz-addon__txt">
                    <strong>{w.step1.addon.title}</strong>
                    <span>{addonIncluded ? w.step1.addon.includedNote : w.step1.addon.pitch}</span>
                  </div>
                  {!addonIncluded && (
                    <div className="wiz-addon__opts" role="radiogroup" aria-label={w.step1.addon.title}>
                      {(['none', 'once', 'monthly'] as const).map((opt) => (
                        <label key={opt} className="wiz-addon__opt">
                          <input
                            type="radio"
                            name="wiz-addon"
                            value={opt}
                            checked={addon === opt}
                            onChange={() => setAddon(opt)}
                          />
                          <span>{w.step1.addon.options[opt]}</span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}

            <div className="wiz__fields">
              <label className="field">
                <span>{w.step1.fields.names}</span>
                <input required autoComplete="name" value={fields.names} onChange={setField('names')} />
              </label>
              <label className="field">
                <span>{w.step1.fields.email}</span>
                <input required type="email" autoComplete="email" value={fields.email} onChange={setField('email')} />
              </label>
              <label className="field">
                <span>{w.step1.fields.date}</span>
                <input required type="date" value={fields.date} onChange={setField('date')} />
              </label>
              <label className="field">
                <span>{w.step1.fields.location}</span>
                <input required value={fields.location} onChange={setField('location')} />
              </label>
            </div>

            <button type="submit" className="btn btn--gold btn--lg wiz__continue" disabled={!range}>
              {w.step1.next}
            </button>
          </form>
        )}

        {step === 2 && (
          <div className="wiz__body wiz__body--confirm">
            <span className="badge">
              <span className="badge__dot" aria-hidden="true" />
              {w.step2.badge}
            </span>
            <h2 className="wiz__title">{w.step2.title}</h2>

            <div className="wiz-summary">
              <h3 className="wiz-summary__head">{w.step2.summaryTitle}</h3>
              <dl>
                <div>
                  <dt>{w.step2.rows.plan}</dt>
                  <dd>{selected.name}</dd>
                </div>
                <div>
                  <dt>{w.step2.rows.guests}</dt>
                  <dd>{rangeLabel}</dd>
                </div>
                <div>
                  <dt>{w.step2.rows.couple}</dt>
                  <dd>{couple}</dd>
                </div>
                <div>
                  <dt>{w.step2.rows.date}</dt>
                  <dd>{fields.date || '·'}</dd>
                </div>
                <div>
                  <dt>{w.step2.rows.addon}</dt>
                  <dd>{addonLabel}</dd>
                </div>
                <div>
                  <dt>{addonMode === 'monthly' ? w.step2.rows.price.split(' · ')[0] : w.step2.rows.price}</dt>
                  <dd>{priceLabel}</dd>
                </div>
              </dl>
            </div>

            <div className="wiz-pay">
              {payUrl ? (
                <>
                  <a className="btn btn--gold btn--lg" href={payUrl} target="_blank" rel="noopener noreferrer" data-track={`pay-${payKey}`}>
                    {w.step2.payCta.replace('{price}', `$${total}`)}
                  </a>
                  <p className="wiz-pay__note">{w.step2.payNoteLinked}</p>
                </>
              ) : (
                <p className="wiz-pay__note">
                  {w.step2.payNoteFallback.replace('{email}', fields.email || '·')}
                </p>
              )}
              {WHATSAPP ? (
                <a
                  className="wiz-pay__wa"
                  data-track="wizard-whatsapp"
                  href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(orderSubject)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {w.step2.whatsapp}
                </a>
              ) : null}
              <p className="wiz-pay__refund">
                {w.step2.refundLine} <a href="/refunds">{w.step2.refundLink}</a>.
              </p>
            </div>

            <div className="wiz-next">
              <h3 className="wiz-next__head">{w.step2.nextTitle}</h3>
              <ol>
                {w.step2.next.map((n, i) => (
                  <li key={i}>
                    <span className="wiz-next__n" aria-hidden="true">
                      {i + 1}
                    </span>
                    <span className="wiz-next__txt">
                      <strong>{n.title}</strong>
                      <span>{n.body}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </div>

            {/* The booking dialog opens above the wizard, which stays open
                underneath with this summary and the Pay button. */}
            {import.meta.env.VITE_BOOKING_ENABLED && (
              <BookGate>
                <BookLine id="wizard" line="wizardLine" />
              </BookGate>
            )}

            <p className="wiz-mailfb">
              {w.step2.mailFallback} <a href={mailtoHref}>{w.step2.mailFallbackLink}</a>.
            </p>

            <div className="wiz__nav wiz__nav--confirm">
              <button type="button" className="btn btn--ghost" onClick={onClose}>
                {w.step2.backHome}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
