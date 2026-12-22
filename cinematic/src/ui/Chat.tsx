import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useLang } from './LanguageContext';
import { DEMO_LIMITS, SANDBOX_BOT_ENDPOINT } from '../config';
import { emit } from '../analytics/emit';

/* Questions a guest might send, each in the guest's own language whatever the
   page's. The answers are the demo wedding's facts, kept here so a tap always
   works and costs nothing. */
const QUESTIONS = [
  { chip: 'Is there a shuttle?', lang: 'en', q: 'Is there a shuttle from the hotel?', a: 'Yes, from Hotel Grand at 3:15 PM. It is free for all guests.' },
  { chip: '¿Dress code?', lang: 'es', q: '¿Cuál es el dress code?', a: 'Black tie opcional. Se recomienda vestimenta formal, sin jeans.' },
  { chip: 'Que horas?', lang: 'pt', q: 'A que horas é a cerimônia?', a: 'A cerimônia começa às 16h, no pavilhão do jardim. As portas abrem às 15h30.' },
  { chip: 'Where do we stay?', lang: 'en', q: 'Where should we stay?', a: 'Hotel Grand has a group rate. Use the code EMMAJAMES2027 when you book.' },
  { chip: 'Can I bring my dog?', lang: 'en', q: 'Can I bring my dog?', a: 'I do not have that answer yet, so I am checking with Emma and James.', flag: true },
];

/* "flag" is the page's own line under an answer that went to the couple. */
type Line = { from: 'guest' | 'ai'; text: string; lang?: string; fresh?: boolean } | { from: 'flag' };

const exchange = (i: number): Line[] => [
  { from: 'guest', text: QUESTIONS[i].q, lang: QUESTIONS[i].lang },
  { from: 'ai', text: QUESTIONS[i].a, lang: QUESTIONS[i].lang },
];

/* The hero chat. It opens on two answered questions (in the prerendered page
   too). The chips answer from the list above; typed questions go to the
   sandbox concierge of the fictional demo wedding, never a real one, within
   DEMO_LIMITS. Nothing is kept: the conversation lives in this component. */
export function Chat({ onAnswer }: { onAnswer: () => void }) {
  const { t } = useLang();
  const c = t.chat;
  const [lines, setLines] = useState<Line[]>(() => [...exchange(0), ...exchange(1)]);
  const [asked, setAsked] = useState<number[]>([0, 1]);
  const [typing, setTyping] = useState(false);
  const [note, setNote] = useState<'limitNote' | 'rateNote' | 'errorNote' | null>(null);
  const [input, setInput] = useState('');
  const sent = useRef({ count: 0, at: 0 });
  const log = useRef<HTMLDivElement>(null);
  const timer = useRef(0);

  useEffect(() => {
    log.current?.scrollTo(0, log.current.scrollHeight);
  }, [lines, typing]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const say = (...more: Line[]) => setLines((v) => [...v, ...more]);

  const tap = (i: number) => {
    if (typing) return;
    const { q, a, lang, flag } = QUESTIONS[i];
    setAsked((v) => [...v, i]);
    setNote(null);
    setTyping(true);
    say({ from: 'guest', text: q, lang, fresh: true });
    const wait = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 650;
    timer.current = window.setTimeout(() => {
      setTyping(false);
      say({ from: 'ai', text: a, lang, fresh: true }, ...(flag ? [{ from: 'flag' } as const] : []));
      onAnswer();
    }, wait);
  };

  const send = async (e: FormEvent) => {
    e.preventDefault();
    const text = input.trim().slice(0, DEMO_LIMITS.maxChars);
    if (!text || typing) return;
    if (sent.current.count >= DEMO_LIMITS.maxMessages) return setNote('limitNote');
    const now = Date.now();
    if (now - sent.current.at < DEMO_LIMITS.minIntervalMs) return setNote('rateNote');
    sent.current = { count: sent.current.count + 1, at: now };
    emit({ k: 'demo_chat', n: sent.current.count });
    setNote(null);
    setInput('');
    say({ from: 'guest', text, fresh: true });
    setTyping(true);
    try {
      const res = await fetch(SANDBOX_BOT_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text }),
      });
      const { reply } = (await res.json()) as { reply?: string };
      if (!res.ok || !reply) throw new Error(`demo endpoint ${res.status}`);
      say({ from: 'ai', text: reply, fresh: true });
      onAnswer();
    } catch {
      setNote('errorNote');
    }
    setTyping(false);
  };

  return (
    <div className="phone" data-area="chat">
      <div className="phone__head">
        <b>Emma &amp; James</b>
        <span>{c.assistant}</span>
      </div>
      <div className="chat" ref={log} role="log" aria-label={c.label} tabIndex={0}>
        <p className="chat__meta">{c.stamp}</p>
        {lines.map((l, i) =>
          l.from === 'flag' ? (
            <p key={i} className="chat__meta chat__meta--flag is-new">
              {c.flagged}
            </p>
          ) : (
            <p key={i} lang={l.lang} className={`bubble bubble--${l.from}${l.fresh ? ' is-new' : ''}`}>
              {l.text}
            </p>
          ),
        )}
        {typing ? (
          <p className="bubble bubble--ai bubble--typing is-new">
            <span className="visually-hidden">{c.typing}</span>
            <i aria-hidden="true" />
            <i aria-hidden="true" />
            <i aria-hidden="true" />
          </p>
        ) : null}
      </div>
      <div className="asks">
        <p id="asks-label">{c.tap}</p>
        <div className="asks__chips" role="group" aria-labelledby="asks-label">
          {QUESTIONS.map((q, i) => (
            <button key={q.chip} type="button" lang={q.lang} aria-pressed={asked.includes(i)} onClick={() => tap(i)}>
              {q.chip}
            </button>
          ))}
        </div>
        <form className="asks__form" onSubmit={send}>
          <input value={input} maxLength={DEMO_LIMITS.maxChars} placeholder={c.placeholder} aria-label={c.placeholder} enterKeyHint="send" autoComplete="off" onChange={(e) => setInput(e.target.value)} />
          <button type="submit" aria-label={c.send}>
            <svg width="20" height="20" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              <path d="M8 13V3.5M3.8 7.5 8 3.3l4.2 4.2" />
            </svg>
          </button>
        </form>
        <p className="asks__note" role="status">
          {note ? c[note] : ''}
        </p>
      </div>
    </div>
  );
}
