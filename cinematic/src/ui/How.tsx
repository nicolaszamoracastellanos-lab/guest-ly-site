import { useLang } from './LanguageContext';

export function How() {
  const { t } = useLang();
  return (
    <section className="how night" id="how">
      <div className="wrap">
        <h2>{t.how.title}</h2>
        <ol>
          {t.how.steps.map((s) => (
            <li key={s.when} className={s.you ? 'you' : undefined}>
              <b>{s.when}</b>
              <h3>{s.title}</h3>
              <p>{s.body}</p>
            </li>
          ))}
        </ol>
        <p className="how__key">
          <i aria-hidden="true" />
          {t.how.key}
        </p>
      </div>
    </section>
  );
}
