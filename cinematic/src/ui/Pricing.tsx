import { useState } from 'react';
import type { CSSProperties } from 'react';
import { useLang } from './LanguageContext';
import { useWizard } from './WizardContext';
import { SectionHeader } from './Sections';
import { planFor } from '../pricing';
import { BookGate, BookLine } from '../booking/BookingContext';

const MIN = 20;
const MAX = 520; /* shown as "500+" */

/* № 08 Pricing: three one-time tiers from the canonical pricing block. The
   guest count above them lights the plan that fits. Each
   card keeps its 4 headline features and gains a "See everything included"
   expander with the full truthful list. The competitor table lives in the
   Compare section; a quiet link points there. */
export function Pricing() {
  const { t } = useLang();
  const { open } = useWizard();
  const p = t.pricing;
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [guests, setGuests] = useState(180);
  const count = guests > 500 ? '500+' : String(guests);
  const fits = planFor(guests);

  return (
    <section id="pricing" className="section">
      <div className="container">
        <SectionHeader no={p.no} kicker={p.kicker} title={p.title} intro={p.intro} />

        <div className="glass guest-pick reveal">
          <label className="guest-pick__label" htmlFor="guest-count">
            {p.slider.label}
          </label>
          <output className="guest-pick__num" htmlFor="guest-count">
            {count}
          </output>
          <input
            id="guest-count"
            className="guest-pick__range"
            type="range"
            min={MIN}
            max={MAX}
            step={10}
            value={guests}
            aria-valuetext={`${count}, ${p.plans.find((plan) => plan.id === fits)?.name}`}
            style={{ '--at': (guests - MIN) / (MAX - MIN) } as CSSProperties}
            onChange={(e) => setGuests(Number(e.target.value))}
          />
          {guests > 500 && <p className="guest-pick__over">{p.slider.over}</p>}
        </div>

        <div className="plan-grid">
          {p.plans.map((plan) => {
            const on = plan.id === fits;
            const isOpen = !!expanded[plan.id];
            const fullList = p.fullLists[plan.id];
            return (
              <div key={plan.id} className="reveal">
                <div className={on ? 'glass plan plan--fits' : 'glass plan'}>
                  {on && <span className="plan__ribbon">{p.slider.fits.replace('{guests}', count)}</span>}
                  <h3 className="plan__name">{plan.name}</h3>
                  <p className="plan__channels">{plan.guests}</p>
                  <p className="plan__price">
                    <span className="plan__cur" aria-hidden="true">
                      $
                    </span>
                    <span className="plan__num">{plan.price}</span>
                  </p>
                  <p className="plan__fee">{plan.priceNote}</p>
                  <ul className="plan__features">
                    {plan.features.map((f) => (
                      <li key={f}>
                        <span className="tick" aria-hidden="true">
                          ✓
                        </span>
                        {f}
                      </li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    className="plan__more"
                    aria-expanded={isOpen}
                    aria-controls={`plan-full-${plan.id}`}
                    onClick={() => setExpanded((v) => ({ ...v, [plan.id]: !v[plan.id] }))}
                  >
                    {p.fullListLabel}
                    <span className={isOpen ? 'faq-plus is-open' : 'faq-plus'} aria-hidden="true">
                      +
                    </span>
                  </button>
                  <div className="plan__full" id={`plan-full-${plan.id}`} inert={!isOpen}>
                    <div className={isOpen ? 'plan__full-inner is-open' : 'plan__full-inner'}>
                      <ul className="plan__features plan__features--full">
                        {fullList.map((f) => (
                          <li key={f}>
                            <span className="tick" aria-hidden="true">
                              ✓
                            </span>
                            {f}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                  <button
                    type="button"
                    className={on ? 'btn btn--gold btn--lg plan__cta' : 'btn btn--gold-line btn--lg plan__cta'}
                    onClick={() => open(plan.id, on ? count : undefined)}
                    data-track={`plan-${plan.id}-start`}
                  >
                    {plan.cta}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <p className="plan-footnote plan-footnote--maintenance reveal">{p.maintenanceLine}</p>

        <p className="zola-line reveal">
          <span className="zola-line__mark" aria-hidden="true">
            ✦
          </span>
          {p.zolaLine}
          <a className="zola-line__link" href="#compare">
            {p.compareLink}
          </a>
        </p>

        <div className="glass coord-strip reveal">
          <span className="badge">{p.coordinator.badge}</span>
          <p className="coord-strip__body">
            <strong>{p.coordinator.name}</strong>
            {` ${p.coordinator.body}`}
            <a href="#coordinator">{p.coordLink}</a>
          </p>
        </div>

        {import.meta.env.VITE_BOOKING_ENABLED && (
          <BookGate>
            <BookLine id="pricing" line="pricingLine" />
          </BookGate>
        )}

        <p className="guarantee reveal">
          <span className="guarantee__mark" aria-hidden="true">
            ✦
          </span>
          {p.guarantee}
        </p>
      </div>
    </section>
  );
}
