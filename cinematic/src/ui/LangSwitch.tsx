import { useLang } from './LanguageContext';

/* One button that names the other language, in that language. */
export function LangSwitch() {
  const { lang, setLang } = useLang();
  const next = lang === 'en' ? 'es' : 'en';
  return (
    <button type="button" className="quiet lang-switch" lang={next} aria-label={next === 'es' ? 'Ver en español' : 'View in English'} onClick={() => setLang(next)}>
      {next === 'es' ? 'Español' : 'English'}
    </button>
  );
}
