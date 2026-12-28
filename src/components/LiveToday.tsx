import { useEffect, useMemo, useRef, useState } from 'react';
import { daySummary, flatNo, getProducts, packetLitres, startedBy } from '../lib/billing';
import { money } from '../lib/format';
import type { Customer, MonthlyRegister } from '../lib/types';
import CountUp from './CountUp';

const litresText = (n: number) => `${Number(n.toFixed(2))} L`;
const STOPS = 6;

function Clock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);
  return <time className="live-clock">{now.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: true })}</time>;
}

/** Milk can that fills with the share of today's litres already delivered. */
function Can({ level }: { level: number }) {
  return <svg className="live-can" viewBox="0 0 90 116" aria-hidden="true">
    <defs><clipPath id="can-in"><path d="M31 25h28v11q16 7 16 23v39q0 9-9 9H24q-9 0-9-9V59q0-16 16-23z" /></clipPath></defs>
    <path d="M31 25h28v11q16 7 16 23v39q0 9-9 9H24q-9 0-9-9V59q0-16 16-23z" className="can-back" />
    <g clipPath="url(#can-in)"><g className="can-level" style={{ transform: `translateY(${(1 - level) * 80}px)` }}>
      <path className="can-wave back" d="M-90 32q11-6 22.5 0t22.5 0 22.5 0 22.5 0 22.5 0 22.5 0 22.5 0 22.5 0V130H-90z" />
      <path className="can-wave" d="M-90 34q11 6 22.5 0t22.5 0 22.5 0 22.5 0 22.5 0 22.5 0 22.5 0 22.5 0V130H-90z" />
    </g></g>
    <path d="M31 25h28v11q16 7 16 23v39q0 9-9 9H24q-9 0-9-9V59q0-16 16-23z" className="can-line" />
    <rect x="26" y="13" width="38" height="12" rx="5" className="can-lid" /><path d="M36 13q9-12 18 0" className="can-line" />
    <path d="M23 60q0 20 0 32" className="can-shine" />
  </svg>;
}

function Scooter() {
  return <svg className="live-scooter" viewBox="0 0 54 42" aria-hidden="true">
    <rect x="3" y="9" width="18" height="15" rx="3" fill="#e8561f" /><path d="M9 13h6v7H9z" fill="#fff" />
    <path d="M8 30q2-8 14-7h10l5-11h5" fill="none" stroke="#355e1d" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M27 23V13q0-4 4-4t4 4l3 4" fill="none" stroke="#8cbc3c" strokeWidth="5" strokeLinecap="round" /><circle cx="31" cy="5" r="4.5" fill="#355e1d" />
    <g className="wheel" style={{ transformOrigin: '12px 34px' }}><circle cx="12" cy="34" r="6" fill="#fff" stroke="#1d2b16" strokeWidth="3" /><path d="M12 30v8" stroke="#1d2b16" strokeWidth="1.5" /></g>
    <g className="wheel" style={{ transformOrigin: '42px 34px' }}><circle cx="42" cy="34" r="6" fill="#fff" stroke="#1d2b16" strokeWidth="3" /><path d="M42 30v8" stroke="#1d2b16" strokeWidth="1.5" /></g>
  </svg>;
}

/** Home card that moves with the register: every mark, from this phone or another, shows here at once. */
export default function LiveToday({ customers, registers, day, dateKey, onOpen }: { customers: Customer[]; registers?: MonthlyRegister[]; day: string; dateKey: string; onOpen: () => void }) {
  const rows = registers || [];
  const entryOf = (c: Customer) => rows.find(r => r.customerId === c.id)?.days?.[day];
  const due = customers.filter(c => startedBy(c, dateKey));
  const waiting = due.filter(c => !entryOf(c)), done = due.length - waiting.length;
  const sale = daySummary(customers, rows, day);
  const plannedOf = (c: Customer) => getProducts(c).reduce((s, p) => s + p.dailyQuantity * (p.unit === 'packet' ? packetLitres(p.brand || 'Other') : 1), 0);
  const planned = due.filter(c => entryOf(c)?.status !== 'absent').reduce((s, c) => s + plannedOf(c), 0);
  const level = planned > 0 ? Math.min(1, sale.litres / planned) : 0, share = due.length ? done / due.length : 0;
  const complete = !!registers && due.length > 0 && waiting.length === 0;

  // What changed since the last update, so the newest mark can be announced.
  const seen = useRef<{ dateKey: string; map: Record<string, string> }>(undefined);
  const [news, setNews] = useState<{ id: number; text: string; ok: boolean }>();
  const marks = JSON.stringify(Object.fromEntries(due.map(c => [c.id, entryOf(c)?.status || ''])));
  useEffect(() => {
    if (!registers) return;
    const map = JSON.parse(marks) as Record<string, string>, old = seen.current;
    seen.current = { dateKey, map };
    if (!old || old.dateKey !== dateKey) return;
    const changed = due.filter(c => map[c.id!] && old.map[c.id!] !== undefined && old.map[c.id!] !== map[c.id!]);
    const c = changed[changed.length - 1];
    if (c) setNews({ id: Date.now(), ok: map[c.id!] === 'delivered', text: `${[c.name, flatNo(c)].filter(Boolean).join(' · ')} ${map[c.id!] === 'delivered' ? 'delivered' : 'absent'}` });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [marks, dateKey, !registers]);
  useEffect(() => { if (!news) return; const t = setTimeout(() => setNews(undefined), 6000); return () => clearTimeout(t); }, [news]);

  const next = waiting[0];
  const lines = useMemo(() => complete
    ? ['All customers marked for today', `${litresText(sale.litres)} delivered today`, `Today's milk: ${money(sale.amount + sale.itemsAmount)}`]
    : [next ? `Next: ${[next.name, flatNo(next)].filter(Boolean).join(' · ')}` : 'No customers for today', `${waiting.length} customers left`, `${litresText(Math.max(0, planned - sale.litres))} still to deliver`, `Today's milk: ${money(sale.amount + sale.itemsAmount)}`],
  [complete, next, waiting.length, planned, sale.litres, sale.amount, sale.itemsAmount]);
  const [turn, setTurn] = useState(0);
  useEffect(() => { const t = setInterval(() => setTurn(n => n + 1), 3500); return () => clearInterval(t); }, []);
  const line = news?.text || lines[turn % lines.length];

  return <button type="button" className={`card live${complete ? ' complete' : ''}`} onClick={onOpen} aria-label={`Live today: ${done} of ${due.length} marked, ${litresText(sale.litres)} delivered. Open register`}>
    <span className="live-head"><span className="live-dot"><i />LIVE</span><Clock /></span>
    <span className="live-main">
      <Can level={registers ? level : 0} />
      <span className="live-nums">
        <small>Milk delivered today</small>
        <strong>{registers ? <CountUp value={sale.litres} format={litresText} /> : '…'}<em> of {registers ? litresText(planned) : '…'}</em></strong>
        <span className="live-chips"><b>{done} marked</b><b className="left">{waiting.length} left</b></span>
      </span>
    </span>
    <span className="live-road" aria-hidden="true">
      {Array.from({ length: STOPS }, (_, i) => <svg key={i} className={`live-house${share >= (i + 1) / STOPS - 0.001 ? ' lit' : ''}`} viewBox="0 0 24 24" style={{ left: `${((i + 1) / STOPS) * 100}%` }}><path d="M3 12l9-8 9 8v10H3z" /><path className="door" d="M10 22v-6h4v6z" /><path className="win" d="M6 13h3v3H6zM15 13h3v3h-3z" /></svg>)}
      <span className="live-line" />
      <span className="live-rider" style={{ left: `${share * 100}%` }}><Scooter /></span>
    </span>
    <span className={`live-news${news ? news.ok ? ' ok' : ' off' : ''}`}><span key={news ? news.id : `${turn}`}>{news && <i>{news.ok ? '✓' : '–'}</i>}{line}</span></span>
    {complete && <span className="live-drops" aria-hidden="true">{Array.from({ length: 14 }, (_, i) => <i key={i} style={{ left: `${(i * 37 + 6) % 96}%`, animationDelay: `${(i * 0.23) % 2.4}s` }} />)}</span>}
  </button>;
}
