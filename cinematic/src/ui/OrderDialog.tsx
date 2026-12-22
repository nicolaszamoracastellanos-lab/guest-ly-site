import { useEffect, useRef, useState } from 'react';
import type { FormEvent, KeyboardEvent } from 'react';
import { useLang } from './LanguageContext';
import { fill } from '../copy';
import { ADDON_MONTHLY, ADDON_PRICE, ORDER_INBOX, PAY_LINKS, WHATSAPP, sendNotification } from '../config';
import type { PayLinkKey } from '../config';
import { PLANS, planFor } from '../pricing';
import type { PlanId } from '../pricing';
import { emit } from '../analytics/emit';
import { BookGate, BookLine } from '../booking/BookingContext';
import { totalFor } from './Pricing';
import type { Addon } from './Pricing';

const FOCUSABLE = 'a[href],button,input';
/* The order email gets this long before the page moves on to Stripe. It is
   sent with keepalive, so a slower one still goes out. */
const SEND_WAIT_MS = 1500;

interface Props {
  plan: PlanId;
  guests: number;
  /* The guest count as the page shows it ("500+"). */
  count: string;
  addon: Addon;
  onClose: () => void;
}

/* The order form: who, when and where. Submitting emails the order to us
   first, so it is kept even if the payment is not finished, and then opens
   this plan's Stripe Payment Link. The second view is what the couple finds
   when they come back from Stripe, or if it does not open. */
export function OrderDialog({ plan, guests, count, addon, onClose }: Props) {
  const { t, lang } = useLang();
  const o = t.order;
  const [fields, setFields] = useState({ names: '', email: '', date: '', city: '' });
  const [error, setError] = useState<'names' | 'email' | null>(null);
  const [sent, setSent] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);

  const { name, maxGuests } = PLANS[plan];
  const total = totalFor(plan, addon);
  const values = { plan: name, total, guests: count, email: fields.email.trim() };

  /* The page behind is locked, and focus goes back to the button that opened
     the form. */
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    document.documentElement.classList.add('wizard-locked');
    return () => {
      document.documentElement.classList.remove('wizard-locked');
      before?.focus();
    };
  }, []);
  useEffect(() => {
    title.current?.focus();
    emit({ k: 'wizard_step', n: sent ? 2 : 1 });
  }, [sent]);

  /* Escape and Tab reach only the top dialog: the booking one renders
     elsewhere in the tree, so its keys never pass through here. */
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') return onClose();
    if (e.key !== 'Tab' || !box.current) return;
    const items = [...box.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null);
    const [first, last] = [items[0], items[items.length - 1]];
    const at = document.activeElement;
    if (e.shiftKey && (at === first || at === title.current)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && at === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const couple = fields.names.trim();
  const order = {
    couple,
    email: values.email,
    wedding_date: fields.date || '·',
    location: fields.city.trim() || '·',
    guest_range: `${count} guests`,
    plan: `${name} · ${t.pricing.plans.find((p) => p.id === plan)?.guests}`,
    ai_coordinator:
      plan === 'grande'
        ? 'included (Grande)'
        : { none: 'no', once: `yes ($${ADDON_PRICE} one-time)`, monthly: `yes ($${ADDON_MONTHLY}/mo subscription)` }[addon],
    price: addon === 'monthly' ? `$${total} today, then $${ADDON_MONTHLY}/mo` : `$${total} · one-time`,
    language: lang,
  };
  const subject = `New order: ${couple} · ${name}${addon === 'none' ? '' : ` + Coordinator (${addon})`} · $${total}`;

  /* Payment Links take the email and a reference that ties the payment to
     the order email. '' (no link for this plan) shows the fallback line. */
  const payKey = (addon === 'none' ? plan : addon === 'once' ? `${plan}-coordinator` : `${plan}-coordinator-monthly`) as PayLinkKey;
  const payUrl = () => {
    if (!PAY_LINKS[payKey]) return '';
    const url = new URL(PAY_LINKS[payKey]);
    url.searchParams.set('prefilled_email', values.email);
    const ref = `${couple}-${fields.date}`
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 64);
    if (ref) url.searchParams.set('client_reference_id', ref);
    return url.href;
  };

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const email = e.currentTarget.elements.namedItem('email') as HTMLInputElement;
    const bad = !couple ? 'names' : !email.validity.valid ? 'email' : null;
    setError(bad);
    if (bad) {
      (e.currentTarget.elements.namedItem(bad) as HTMLInputElement).focus();
      return;
    }
    setSent(true);
    const kept = sendNotification(subject, order).catch(() => {});
    const url = payUrl();
    if (!url) return;
    await Promise.race([kept, new Promise((r) => setTimeout(r, SEND_WAIT_MS))]);
    /* Closed in the meantime: they changed their mind. */
    if (box.current) window.location.assign(url);
  };

  const field = (key: keyof typeof fields, props: { type?: string; autoComplete?: string }) => (
    <label className="field">
      <span>{o[key]}</span>
      <input
        name={key}
        value={fields[key]}
        required={key === 'names' || key === 'email'}
        aria-invalid={error === key || undefined}
        aria-describedby={error === key ? 'order-error' : undefined}
        onChange={(e) => {
          setFields((f) => ({ ...f, [key]: e.target.value }));
          if (error === key) setError(null);
        }}
        {...props}
      />
    </label>
  );

  const mailto = () => {
    const body = Object.entries(order).map(([k, v]) => `${k.replace(/_/g, ' ').toUpperCase()}: ${v}`);
    return `mailto:${ORDER_INBOX}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body.join('\n'))}`;
  };

  const heading = !sent ? fill(o.title, values) : payUrl() ? o.payTitle : o.fallbackTitle;

  return (
    <div className="wiz-backdrop" data-area="wizard" role="presentation" onKeyDown={onKeyDown} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="wiz" role="dialog" aria-modal="true" aria-labelledby="order-title" ref={box}>
        <button type="button" className="wiz__close" onClick={onClose} aria-label={o.close}>
          <svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
            <path d="M4 4l12 12M16 4L4 16" />
          </svg>
        </button>
        <h2 className="wiz__title" id="order-title" ref={title} tabIndex={-1}>
          {heading}
        </h2>
        {!sent ? (
          <form onSubmit={submit} noValidate>
            <p className="wiz__sub">{fill(addon === 'monthly' ? o.sumMonthly : o.sum, values)}</p>
            {maxGuests !== null && guests > maxGuests ? (
              <p className="wiz__sub wiz__sub--warn">{fill(o.tooMany, { ...values, max: maxGuests, fit: PLANS[planFor(guests)].name })}</p>
            ) : null}
            {guests > 500 && plan === 'grande' ? <p className="wiz__sub">{t.pricing.over500}</p> : null}
            <div className="wiz__fields">
              {field('names', { autoComplete: 'name' })}
              {field('email', { type: 'email', autoComplete: 'email' })}
              <div className="wiz__two">
                {field('date', { type: 'date' })}
                {field('city', {})}
              </div>
            </div>
            <p className="wiz__error" id="order-error" role="alert">
              {error === 'names' ? o.namesError : error === 'email' ? o.emailError : ''}
            </p>
            <button type="submit" className="btn btn--gold" data-track={`order-${payKey}`}>
              {fill(o.submit, values)}
            </button>
            <p className="small">{o.note}</p>
          </form>
        ) : (
          <div className="wiz-pay">
            <p>{fill(payUrl() ? o.payBody : o.payFallback, values)}</p>
            {payUrl() ? (
              <a className="btn btn--gold" href={payUrl()} data-track={`pay-${payKey}`}>
                {fill(o.payCta, values)}
              </a>
            ) : null}
            {WHATSAPP ? (
              <a className="btn btn--ghost" href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(subject)}`} target="_blank" rel="noopener noreferrer" data-track="wizard-whatsapp">
                {o.whatsapp}
              </a>
            ) : null}
            {import.meta.env.VITE_BOOKING_ENABLED && (
              <BookGate>
                <BookLine id="wizard" line="wizardLine" />
              </BookGate>
            )}
            <p className="small">
              {t.pricing.guarantee} <a href="/refunds">{o.refund}</a>.
            </p>
            <p className="small">
              {o.mail} <a href={mailto()}>{o.mailLink}</a>.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
