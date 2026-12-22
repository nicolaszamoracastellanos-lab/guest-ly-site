import { useCallback, useEffect, useRef, useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { useLang } from './LanguageContext';
import { copy, fill } from '../copy';
import type { SiteCopy } from '../copy';
import { Lights } from './Lights';
import { drawRows } from './lights';

/* Six small working samples of the portal's tools, in tabs. All of it is
   made up and lives in memory; a tab starts over when it is opened again. */

type P = SiteCopy['platform'];
export const TABS = ['site', 'rsvp', 'coordinator', 'seating', 'budget', 'door'] as const;
export type TabId = (typeof TABS)[number];

const Head = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className="tool__head">
    <b>{title}</b>
    {children}
  </div>
);

function LightRows({ n, lit }: { n: number; lit: number }) {
  const draw = useCallback((cv: HTMLCanvasElement) => drawRows(cv, n, lit), [n, lit]);
  return <Lights className="tool__lights" draw={draw} />;
}

function Site({ openRsvp }: { openRsvp: () => void }) {
  const { lang } = useLang();
  const [other, setOther] = useState(false);
  const shown = other ? (lang === 'en' ? 'es' : 'en') : lang;
  const s = copy[shown].platform.site;
  return (
    <>
      <Head title="app.guest-ly.com/emma-james">
        <button type="button" className="quiet" onClick={() => setOther((v) => !v)}>
          {s.other}
        </button>
      </Head>
      <div className="tool__night night" lang={shown}>
        <p>{s.line}</p>
        <h4>Emma &amp; James</h4>
        <p>{s.date}</p>
        <div className="pair">
          <button type="button" className="btn btn--gold" onClick={openRsvp}>
            {s.rsvp}
          </button>
          <a className="btn btn--ghost" href="#hero">
            {s.ask}
          </a>
        </div>
        <LightRows n={160} lit={97} />
      </div>
    </>
  );
}

const FAMILY = ['Ana Torres', 'Luis Torres', 'Sofia Torres', 'Mateo Torres'];

function Rsvp({ p }: { p: P }) {
  const [yes, setYes] = useState([
    [true, true],
    [true, true],
    [true, false],
    [false, false],
  ]);
  const events = [p.rsvp.ceremony, p.rsvp.party];
  /* The rest of the wedding, plus this family. */
  const count = (e: number) => [118, 117][e] + yes.filter((r) => r[e]).length;
  const flip = (i: number, e: number) => setYes((v) => v.map((r, k) => (k === i ? r.map((x, j) => (j === e ? !x : x)) : r)));
  return (
    <>
      <Head title={p.rsvp.family}>
        <span aria-live="polite">{`${events[0]} ${count(0)}, ${events[1].toLowerCase()} ${count(1)}`}</span>
      </Head>
      <div className="tool__body">
        <div className="guest guest--head">
          <span>{p.rsvp.hint}</span>
          <span>{events[0]}</span>
          <span>{events[1]}</span>
        </div>
        {FAMILY.map((name, i) => (
          <div className="guest" key={name}>
            <span>{name}</span>
            {events.map((event, e) => (
              <button key={event} type="button" aria-pressed={yes[i][e]} aria-label={`${name}, ${event}`} onClick={() => flip(i, e)}>
                {yes[i][e] ? p.rsvp.yes : p.rsvp.no}
              </button>
            ))}
          </div>
        ))}
      </div>
    </>
  );
}

function Coordinator({ p }: { p: P }) {
  const c = p.coordinator;
  const [answer, setAnswer] = useState<'yes' | 'no' | null>(null);
  /* The button pressed goes away with its view, so focus moves to the one
     that takes its place, but not when the tab first opens. */
  const [used, setUsed] = useState(false);
  const say = (a: typeof answer) => {
    setUsed(true);
    setAnswer(a);
  };
  return (
    <>
      <Head title={c.tab}>
        <span>{fill(c.attending, { n: answer === 'yes' ? 121 : 122 })}</span>
      </Head>
      <div className="tool__body">
        <p className="talk talk--me">{c.said}</p>
        <p className="talk">{c.asks}</p>
        {answer === null ? (
          <div className="change">
            <b>Marco Rossi</b>
            <span>
              <s>{c.from}</s> {c.to}
            </span>
            <div className="pair">
              <button type="button" className="do" autoFocus={used} onClick={() => say('yes')}>
                {c.confirm}
              </button>
              <button type="button" className="do do--quiet" onClick={() => say('no')}>
                {c.cancel}
              </button>
            </div>
          </div>
        ) : (
          <>
            <p className="talk" role="status">
              {answer === 'yes' ? fill(c.done, { n: 121 }) : c.cancelled}
            </p>
            <button type="button" className="do do--quiet" autoFocus onClick={() => say(null)}>
              {p.undo}
            </button>
          </>
        )}
      </div>
    </>
  );
}

/* Table centre, then seats taken after and before the suggestion. */
const TABLES = [
  { x: 90, y: 86, after: 8, before: 8 },
  { x: 250, y: 86, after: 8, before: 5 },
  { x: 410, y: 86, after: 8, before: 0 },
  { x: 170, y: 216, after: 8, before: 8 },
  { x: 330, y: 216, after: 8, before: 3 },
];

function Seating({ p }: { p: P }) {
  const s = p.seating;
  const [done, setDone] = useState(false);
  const taken = (t: (typeof TABLES)[number]) => (done ? t.after : t.before);
  return (
    <>
      <Head title={s.room}>
        <span aria-live="polite">{fill(s.seated, { n: TABLES.reduce((n, t) => n + taken(t), 0) })}</span>
      </Head>
      <div className="tool__body">
        <svg viewBox="0 0 500 300" role="img" aria-label={s.plan}>
          {TABLES.map((t, k) => (
            <g key={k}>
              <circle cx={t.x} cy={t.y} r="35" className="table" />
              <text x={t.x} y={t.y + 7} textAnchor="middle" fontSize="21">
                {k + 1}
              </text>
              {Array.from({ length: 8 }, (_, i) => (
                <circle
                  key={i}
                  className={i < taken(t) ? 'seat on' : 'seat'}
                  cx={(t.x + 52 * Math.cos((i * Math.PI) / 4)).toFixed(1)}
                  cy={(t.y + 52 * Math.sin((i * Math.PI) / 4)).toFixed(1)}
                  r="10"
                />
              ))}
            </g>
          ))}
        </svg>
        <button type="button" className="do" onClick={() => setDone((v) => !v)}>
          {done ? p.undo : s.suggest}
        </button>
      </div>
    </>
  );
}

const COSTS = [
  { total: 12000, paid: 12000 },
  { total: 10740, paid: 5370 },
  { total: 1450, paid: 725 },
  { total: 2200, paid: 550 },
];
const money = (n: number) => `$${n.toLocaleString('en-US')}`;

function Budget({ p }: { p: P }) {
  const b = p.budget;
  const [done, setDone] = useState(false);
  const lines = COSTS.map((c, i) => ({ ...c, name: b.lines[i], paid: done && i === 1 ? c.total : c.paid }));
  return (
    <>
      <Head title={b.tab}>
        <span aria-live="polite">{fill(b.owed, { n: money(lines.reduce((n, l) => n + l.total - l.paid, 0)) })}</span>
      </Head>
      <div className="tool__body">
        {lines.map((l) => (
          <div className="cost" key={l.name}>
            <span>{l.name}</span>
            <span>{fill(b.of, { paid: money(l.paid), total: money(l.total) })}</span>
            <i aria-hidden="true">
              <i style={{ width: `${(l.paid / l.total) * 100}%` }} />
            </i>
          </div>
        ))}
        <button type="button" className="do" onClick={() => setDone((v) => !v)}>
          {done ? p.undo : b.pay}
        </button>
      </div>
    </>
  );
}

function Door({ p }: { p: P }) {
  const d = p.door;
  const expected = 121;
  const [here, setHere] = useState(86);
  return (
    <>
      <Head title={d.head}>
        <span>{fill(d.expected, { n: expected })}</span>
      </Head>
      <div className="tool__night night">
        <p className="door__count" aria-live="polite">
          {here}
        </p>
        <p>{d.arrived}</p>
        <div className="pair">
          <button type="button" className="btn btn--gold" aria-disabled={here === expected} onClick={() => setHere((n) => Math.min(expected, n + 1))}>
            {d.scan}
          </button>
        </div>
        <LightRows n={expected} lit={here} />
      </div>
    </>
  );
}

/* start: the tab an old link asks for (#coordinator, #platform=seating). */
export function Platform({ start }: { start: TabId | null }) {
  const { t } = useLang();
  const p = t.platform;
  const [tab, setTab] = useState<TabId>('site');
  const list = useRef<HTMLDivElement>(null);

  const open = (id: TabId, focus = false) => {
    setTab(id);
    const el = list.current;
    const b = el?.querySelector<HTMLElement>(`#tab-${id}`);
    if (!el || !b) return;
    el.scrollTo({ left: b.offsetLeft - el.offsetLeft - 40, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    if (focus) b.focus({ preventScroll: true });
  };
  useEffect(() => {
    if (start) open(start);
  }, [start]);

  const onKeyDown = (e: KeyboardEvent) => {
    const at = TABS.indexOf(tab);
    const to = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: TABS.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    open(TABS[(to + TABS.length) % TABS.length], true);
  };

  return (
    <section className="platform" id="platform">
      <div className="wrap">
        <h2>{p.title}</h2>
        <div className="tabs" role="tablist" aria-label={p.tabsLabel} ref={list} onKeyDown={onKeyDown}>
          {TABS.map((id) => (
            <button key={id} type="button" role="tab" id={`tab-${id}`} aria-controls="tool" aria-selected={id === tab} tabIndex={id === tab ? 0 : -1} data-track={`tab-${id}`} onClick={() => open(id)}>
              {p[id].tab}
            </button>
          ))}
        </div>
        <div className="panel" id="tool" role="tabpanel" aria-labelledby={`tab-${tab}`} tabIndex={0}>
          <div className="panel__text">
            <h3>{p[tab].title}</h3>
            <p>{p[tab].body}</p>
          </div>
          <div className="tool">
            {tab === 'site' && <Site openRsvp={() => open('rsvp', true)} />}
            {tab === 'rsvp' && <Rsvp p={p} />}
            {tab === 'coordinator' && <Coordinator p={p} />}
            {tab === 'seating' && <Seating p={p} />}
            {tab === 'budget' && <Budget p={p} />}
            {tab === 'door' && <Door p={p} />}
          </div>
        </div>
        <p className="small">{p.note}</p>
      </div>
    </section>
  );
}
