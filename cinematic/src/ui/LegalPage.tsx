import { LanguageProvider, useLang } from './LanguageContext';
import type { Locale } from '../copy';
import { legalCopy, visitCountsCopy } from '../legal-copy';
import { LangSwitch } from './LangSwitch';
import { Logo } from './Logo';
import { bookingPrivacyCopy, guidesPrivacyCopy } from '../privacy-extra';
import type { LegalKind } from '../legal-route';

export type { LegalKind };

/* The legal pages (/privacy, /terms, /refunds): one page per topic, EN and
   ES, prerendered to real files so they are crawlable on GitHub Pages. */
function LegalBody({ kind }: { kind: LegalKind }) {
  const { lang } = useLang();
  const legal = legalCopy[lang];
  const page = legal.pages[kind];
  /* Each disclosure goes live with its feature, never before: visit counts
     with the beacon (#23), demo calls with BOOKING_ENABLED (#22), guides
     with GUIDES_ENABLED (#50). */
  const extra = [
    ...(import.meta.env.VITE_SITE_BEACON_URL ? [visitCountsCopy[lang]] : []),
    ...(import.meta.env.VITE_BOOKING_ENABLED ? [bookingPrivacyCopy[lang]] : []),
    ...(import.meta.env.VITE_GUIDES_ENABLED ? [guidesPrivacyCopy[lang]] : []),
  ];
  const sections = kind === 'privacy' && extra.length ? [page.sections[0], ...extra, ...page.sections.slice(1)] : page.sections;

  return (
    <div className="legal-page" data-area="legal">
      <header className="legal-page__top nav">
        <div className="nav__inner">
          <a href="/" className="nav__logo" aria-label="Guest-ly">
            <Logo />
          </a>
          <LangSwitch />
        </div>
      </header>

      <main className="legal-page__main">
        <h1 className="legal-page__title">{page.title}</h1>
        <p className="legal-page__updated">{page.updated}</p>
        {sections.map((section) => (
          <section key={section.h} className="legal-page__section">
            <h2>{section.h}</h2>
            {section.body.map((paragraph, i) => (
              <p key={i}>{paragraph}</p>
            ))}
          </section>
        ))}
        <p className="legal-page__contact">{legal.contactLine}</p>
        <a className="legal-page__back btn btn--dark" href="/">
          {legal.backHome}
        </a>
      </main>
    </div>
  );
}

/* "Privacy: Guest-ly" / "Privacidad: Guest-ly": each legal page carries its
   own title, in the page language, instead of the home page's. */
const legalTitle = (lang: Locale, kind: LegalKind) => `${legalCopy[lang].pages[kind].title}: Guest-ly`;

export function LegalPage({ kind }: { kind: LegalKind }) {
  return (
    <LanguageProvider title={(_t, lang) => legalTitle(lang, kind)}>
      <LegalBody kind={kind} />
    </LanguageProvider>
  );
}
