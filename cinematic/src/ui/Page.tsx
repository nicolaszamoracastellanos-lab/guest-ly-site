import { useEffect, useState } from 'react';
import { LanguageProvider, useLang } from './LanguageContext';
import { Nav } from './Nav';
import { Hero } from './Hero';
import { Proof } from './Proof';
import { Platform, TABS } from './Platform';
import type { TabId } from './Platform';
import { How } from './How';
import { Planners } from './Planners';
import { Pricing } from './Pricing';
import { Faq } from './Faq';
import { FinalCta, Footer, PhoneBar } from './Closing';
import { BookingProvider } from '../booking/BookingContext';
import { GuidesSlot } from '../guides/GuidesSlot';
import { ReviewsSlot } from '../reviews/ReviewsSlot';

/* Sections of the site before December 2026, and where their links lead now.
   #hero, #platform, #how, #pricing and #faq kept their names. */
const MOVED: Record<string, string> = {
  scenarios: 'hero',
  pillars: 'platform',
  channels: 'platform',
  coordinator: 'platform',
  compare: 'pricing',
  founding: 'proof',
};
/* #platform=<pane> opened a pane of the old tour; budget and seating kept
   their names. */
const PANES: Record<string, TabId> = { guests: 'rsvp', import: 'rsvp', checkin: 'door' };

function SkipLink() {
  const { t } = useLang();
  return (
    <a className="skip-link" href="#main">
      {t.nav.skip}
    </a>
  );
}

/* Old links: scrolls to the section that took the place of the one asked
   for, and says which tool tab it means. */
function useOldLinks(): TabId | null {
  const [tab, setTab] = useState<TabId | null>(null);
  useEffect(() => {
    const read = () => {
      const [section, pane = ''] = decodeURIComponent(location.hash.slice(1)).split('=');
      const asked = section === 'coordinator' ? 'coordinator' : section === 'platform' ? (PANES[pane] ?? TABS.find((id) => id === pane)) : undefined;
      if (asked) setTab(asked);
      const to = pane === 'planner' ? 'planners' : (MOVED[section] ?? (pane ? section : null));
      if (to) document.getElementById(to)?.scrollIntoView();
    };
    try {
      read();
    } catch {
      /* a malformed hash asks for nothing */
    }
    addEventListener('hashchange', read);
    return () => removeEventListener('hashchange', read);
  }, []);
  return tab;
}

/* A press on a link within the page glides there. Only for that press: the
   sections that arrive later (guides, reviews) correct the scroll position
   themselves and need it to be instant. */
function useGlide() {
  useEffect(() => {
    let timer = 0;
    const html = document.documentElement;
    const stop = () => {
      clearTimeout(timer);
      html.classList.remove('gliding');
    };
    const onClick = (e: MouseEvent) => {
      if (!(e.target as Element).closest?.('a[href^="#"]')) return;
      html.classList.add('gliding');
      clearTimeout(timer);
      timer = window.setTimeout(stop, 1200);
    };
    document.addEventListener('click', onClick);
    document.addEventListener('scrollend', stop);
    return () => {
      stop();
      document.removeEventListener('click', onClick);
      document.removeEventListener('scrollend', stop);
    };
  }, []);
}

export default function Page() {
  const tab = useOldLinks();
  useGlide();
  return (
    <LanguageProvider>
      <BookingProvider>
        <SkipLink />
        <Nav />
        <main id="main">
          <Hero />
          <Proof />
          <Platform start={tab} />
          <How />
          <Planners />
          <Pricing />
          {import.meta.env.VITE_GUIDES_ENABLED && <GuidesSlot />}
          <Faq />
          {import.meta.env.VITE_REVIEWS_ENABLED && <ReviewsSlot />}
          <FinalCta />
        </main>
        <Footer />
        <PhoneBar />
      </BookingProvider>
    </LanguageProvider>
  );
}
