import { useEffect, useState } from 'react';
import { useLang } from './LanguageContext';
import { Lights } from './Lights';
import { Logo } from './Logo';
import { drawCrowd } from './lights';
import { BookCta, BookGate } from '../booking/BookingContext';

/* The end of the page: the last call to action, the footer, and the bar that
   keeps the price in reach on phones. */

export function FinalCta() {
  const { t } = useLang();
  return (
    <section className="final night" data-sec="final">
      <Lights className="final__crowd" draw={drawCrowd} />
      <div className="wrap">
        <h2>{t.cta.title}</h2>
        <div className="final-cta__actions">
          <a className="btn btn--gold" href="#pricing" data-track="final-price">
            {t.cta.primary}
          </a>
          {import.meta.env.VITE_BOOKING_ENABLED && (
            <BookGate>
              <BookCta id="final" />
            </BookGate>
          )}
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  const { t } = useLang();
  const f = t.footer;
  return (
    <footer className="footer night" data-sec="footer">
      <div className="wrap">
        <div className="footer__brand">
          <Logo />
          <p className="footer__slogan">{f.slogan}</p>
        </div>
        <ul>
          <li>
            <a href={t.nav.login.href}>{t.nav.login.label}</a>
          </li>
          <li>
            <a href={f.app.href}>{f.app.label}</a>
          </li>
          <li>
            <a href={`mailto:${f.contact.email}`}>{f.contact.email}</a>
          </li>
        </ul>
        <ul>
          {f.legal.map((l) => (
            <li key={l.href}>
              <a href={l.href}>{l.label}</a>
            </li>
          ))}
        </ul>
        <p className="small">{f.tmNotice}</p>
      </div>
    </footer>
  );
}

/* Phones only (CSS). Shown between the hero and the end of the page, and
   away while the price itself is on screen. */
export function PhoneBar() {
  const { t } = useLang();
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const away = ['#hero', '#pricing', '[data-sec="final"]', '[data-sec="footer"]'].flatMap((s) => document.querySelector(s) ?? []);
    const seen = new Set<Element>();
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) seen.add(e.target);
        else seen.delete(e.target);
      }
      setShown(seen.size === 0);
    });
    away.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return (
    <div className="phone-bar" data-area="nav" hidden={!shown}>
      <span>{t.bar.text}</span>
      <a className="btn btn--gold" href="#pricing" data-track="bar-price">
        {t.nav.cta}
      </a>
    </div>
  );
}
