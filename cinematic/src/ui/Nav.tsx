import { useEffect, useState } from 'react';
import { useLang } from './LanguageContext';
import { LangSwitch } from './LangSwitch';
import { Logo } from './Logo';
import { BookCta, BookGate } from '../booking/BookingContext';
import { useReviewsShown } from '../reviews/state';
import { reviewsNavCopy } from '../reviews/head-copy';

export function Nav() {
  const { t, lang } = useLang();
  const [open, setOpen] = useState(false);
  /* The Reviews link: in the phone menu only, and only once the section is on
     the page (src/reviews/state.ts adds them together), so the desktop row
     never moves. */
  const reviewsShown = useReviewsShown();
  const reviews = import.meta.env.VITE_REVIEWS_ENABLED && reviewsShown ? reviewsNavCopy[lang].label : null;
  const close = () => setOpen(false);

  useEffect(() => {
    document.documentElement.classList.toggle('menu-locked', open);
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || document.querySelector('.book-backdrop')) return;
      close();
      document.querySelector<HTMLElement>('.nav__burger')?.focus();
    };
    /* The menu belongs to the phone layout: a turn to a wide screen closes it. */
    const wide = matchMedia('(min-width: 1001px)');
    addEventListener('keydown', onKey);
    wide.addEventListener('change', close);
    return () => {
      removeEventListener('keydown', onKey);
      wide.removeEventListener('change', close);
      document.documentElement.classList.remove('menu-locked');
    };
  }, [open]);

  const links = t.nav.links.map((l) => (
    <a key={l.href} href={l.href} onClick={close}>
      {l.label}
    </a>
  ));

  return (
    <header className="nav" data-area="nav">
      <div className="nav__inner">
        <a href="#hero" className="nav__logo" aria-label={t.nav.home} onClick={close}>
          <Logo />
        </a>
        <nav className="nav__links" aria-label={t.nav.main}>
          {links}
        </nav>
        <LangSwitch />
        <a className="nav__login" href={t.nav.login.href}>
          {t.nav.login.label}
        </a>
        <button type="button" className="nav__burger" aria-expanded={open} aria-controls="menu" aria-label={t.nav.menu} onClick={() => setOpen((v) => !v)}>
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
            <path d={open ? 'M5 5l14 14M19 5L5 19' : 'M3 8h18M3 16h18'} />
          </svg>
        </button>
      </div>
      <div className="nav__menu" id="menu" hidden={!open}>
        <nav className="nav__menu-links" aria-label={t.nav.menu}>
          {links}
          {reviews ? (
            <a href="#reviews" onClick={close}>
              {reviews}
            </a>
          ) : null}
          <a href={t.nav.login.href} onClick={close}>
            {t.nav.login.label}
          </a>
        </nav>
        {import.meta.env.VITE_BOOKING_ENABLED && open ? (
          <BookGate>
            <div className="nav__menu-book">
              <BookCta id="menu" large onBefore={close} />
            </div>
          </BookGate>
        ) : null}
        <a className="btn btn--gold" href="#pricing" onClick={close} data-track="menu-price">
          {t.nav.cta}
        </a>
      </div>
    </header>
  );
}
