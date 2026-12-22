import { useCallback } from 'react';
import { useLang } from './LanguageContext';
import { fill } from '../copy';
import { Lights } from './Lights';
import { drawRing } from './lights';

function WeddingRing({ all, yes }: { all: number; yes: number }) {
  const draw = useCallback((cv: HTMLCanvasElement) => drawRing(cv, all, yes, 0.36), [all, yes]);
  return <Lights className="desk__ring" draw={draw} />;
}

export function Planners() {
  const { t } = useLang();
  const p = t.planners;
  const email = t.footer.contact.email;
  return (
    <section className="planners" id="planners">
      <div className="wrap">
        <div>
          <h2>{p.title}</h2>
          <p className="lead">{p.lead}</p>
          <ul className="ticks">
            {p.points.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
          <p>{p.pricing}</p>
          <a className="btn btn--dark" href={`mailto:${email}`}>
            {email}
          </a>
        </div>
        <div className="desk night">
          {p.weddings.map((w) => (
            <div key={w.couple}>
              <WeddingRing all={w.all} yes={w.yes} />
              <div>
                <h3>{w.couple}</h3>
                <p>{`${w.date}, ${fill(p.yes, w)}`}</p>
                <p>{w.next}</p>
              </div>
            </div>
          ))}
          <p className="small">{p.sample}</p>
        </div>
      </div>
    </section>
  );
}
