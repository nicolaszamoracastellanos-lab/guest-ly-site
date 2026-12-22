import { useLang } from './LanguageContext';
import { BookCta, BookGate } from '../booking/BookingContext';

export function Faq() {
  const { t } = useLang();
  const f = t.faq;
  return (
    <section className="faq" id="faq">
      <div className="wrap">
        <h2>{f.title}</h2>
        <div className="faq-list">
          {f.items.map((item, i) => (
            <details key={i} className="faq-item">
              <summary className="faq-q" aria-controls={`faq-a-${i}`}>
                <span>{item.q}</span>
              </summary>
              <div className="faq-a__inner" id={`faq-a-${i}`}>
                <p>{item.a}</p>
              </div>
            </details>
          ))}
        </div>
        <div className="faq-human">
          <h3>{f.human.title}</h3>
          <p>{f.human.body}</p>
          <a href={`mailto:${f.human.email}`}>{f.human.email}</a>
          {import.meta.env.VITE_BOOKING_ENABLED && (
            <BookGate>
              <div className="faq-human__book">
                <BookCta id="faq" />
              </div>
            </BookGate>
          )}
        </div>
      </div>
    </section>
  );
}
