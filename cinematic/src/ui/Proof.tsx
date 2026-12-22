import { useLang } from './LanguageContext';

/* Totals from the first Guest-ly wedding, counted in its own records. */
export function Proof() {
  const { t } = useLang();
  const p = t.proof;
  const most = Math.max(...p.asked.map((a) => a.n));
  return (
    <section className="proof" id="proof">
      <div className="wrap">
        <div>
          <h2>{p.title}</h2>
          <p className="lead">{p.lead}</p>
          <dl className="figures">
            {p.figures.map((f) => (
              <div key={f.label}>
                <dt>{f.label}</dt>
                <dd>{f.n}</dd>
              </div>
            ))}
          </dl>
        </div>
        <figure>
          <figcaption>{p.askedTitle}</figcaption>
          <ul className="bars">
            {p.asked.map((a) => (
              <li key={a.label}>
                <span>{a.label}</span>
                <b>{a.n}</b>
                <i style={{ width: `${(a.n / most) * 100}%` }} aria-hidden="true" />
              </li>
            ))}
          </ul>
          <p className="small">{p.askedNote}</p>
        </figure>
      </div>
    </section>
  );
}
