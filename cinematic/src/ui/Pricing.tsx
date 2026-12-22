import { useCallback, useState } from 'react';
import type { CSSProperties } from 'react';
import { useLang } from './LanguageContext';
import { Lights } from './Lights';
import { drawRows } from './lights';
import { OrderDialog } from './OrderDialog';
import { COORDINATOR_MONTHLY, COORDINATOR_ONCE, PLANS, planFor } from '../pricing';
import type { PlanId } from '../pricing';
import { BookGate, BookLine } from '../booking/BookingContext';

export type Addon = 'none' | 'once' | 'monthly';

const MIN = 20;
const MAX = 520; /* shown as "500+" */

/* What the couple pays today. Grande already includes the Coordinator. */
export const totalFor = (plan: PlanId, addon: Addon) =>
  PLANS[plan].price + (plan === 'grande' || addon === 'none' ? 0 : addon === 'once' ? COORDINATOR_ONCE : COORDINATOR_MONTHLY);

/* The guest count picks the plan; the plan's button opens the order form.
   Words that meet on one line are one string: the prerendered page has no
   seam between two, and hydration would find a mismatch. */
export function Pricing() {
  const { t } = useLang();
  const p = t.pricing;
  const [guests, setGuests] = useState(180);
  const [addon, setAddon] = useState<Addon>('none');
  const [order, setOrder] = useState<PlanId | null>(null);
  const count = guests > 500 ? '500+' : String(guests);
  const fits = planFor(guests);
  const draw = useCallback((cv: HTMLCanvasElement) => drawRows(cv, 500, Math.min(500, guests)), [guests]);
  const close = useCallback(() => setOrder(null), []);

  return (
    <section className="pricing" id="pricing">
      <div className="wrap">
        <h2>{p.title}</h2>
        <div className="count">
          <output htmlFor="guests">{count}</output>
          <Lights className="count__lights" draw={draw} />
          <input
            id="guests"
            type="range"
            min={MIN}
            max={MAX}
            step={10}
            value={guests}
            aria-label={p.slider}
            aria-valuetext={`${count}, ${PLANS[fits].name}, $${totalFor(fits, addon)}`}
            style={{ '--at': `${((guests - MIN) / (MAX - MIN)) * 100}%` } as CSSProperties}
            onChange={(e) => setGuests(Number(e.target.value))}
          />
        </div>

        <div className="plans">
          {p.plans.map((plan) => {
            const on = plan.id === fits;
            const mode = plan.id === 'grande' ? 'none' : addon;
            return (
              <article key={plan.id} className={on ? 'plan plan--on night' : 'plan'}>
                <h3 className="plan__name">{plan.name}</h3>
                <p className="plan__who">
                  {on ? <b>{`${p.fits} `}</b> : null}
                  <span className="plan__channels">{plan.guests}</span>
                </p>
                <p className="plan__price">
                  $<span className="plan__num">{totalFor(plan.id, addon)}</span>
                </p>
                <p className="plan__once">{mode === 'none' ? p.once : mode === 'once' ? p.onceWith : p.monthlyWith}</p>
                <ul>
                  {plan.features.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
                <button type="button" className={on ? 'btn btn--gold' : 'btn btn--ghost'} data-track={`plan-${plan.id}-start`} onClick={() => setOrder(plan.id)}>
                  {plan.cta}
                </button>
              </article>
            );
          })}
        </div>
        {guests > 500 ? <p className="pricing__over">{p.over500}</p> : null}

        <div className="terms coord-strip">
          <div>
            <label className="addon">
              <input type="checkbox" checked={addon !== 'none'} onChange={(e) => setAddon(e.target.checked ? 'once' : 'none')} />
              <span>
                <b>{p.coordinator.name}</b>
                {` ${fits === 'grande' ? p.coordinator.included : p.coordinator.price}`}
                <br />
                {p.coordinator.body}
              </span>
            </label>
            {addon !== 'none' ? (
              <div className="addon__pay" role="radiogroup" aria-label={p.coordinator.legend}>
                {(['once', 'monthly'] as const).map((m) => (
                  <label key={m}>
                    <input type="radio" name="addon-pay" value={m} checked={addon === m} onChange={() => setAddon(m)} />
                    {p.coordinator[m]}
                  </label>
                ))}
              </div>
            ) : null}
          </div>
          <p>{`${p.maintenanceLine} ${p.guarantee}`}</p>
        </div>
        {import.meta.env.VITE_BOOKING_ENABLED && (
          <BookGate>
            <BookLine id="pricing" line="pricingLine" />
          </BookGate>
        )}
      </div>
      {order ? <OrderDialog plan={order} guests={guests} count={count} addon={order === 'grande' ? 'none' : addon} onClose={close} /> : null}
    </section>
  );
}
