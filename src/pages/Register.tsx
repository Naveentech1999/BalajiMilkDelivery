import { useEffect, useRef, useState } from 'react';
import { Check, CheckCheck, ChevronDown, X } from 'lucide-react';
import { useRegisters } from '../App';
import { Empty, SearchBox, Stepper } from '../components/ui';
import { dayQty, getProducts, matches, unitLabel } from '../lib/billing';
import { dateKey } from '../lib/format';
import { store } from '../lib/store';
import type { Customer, DayEntry } from '../lib/types';
import type { PageProps } from './common';

const HIDE_MS = 650;

export default function Register({ customers, actions }: PageProps) {
  const [date, setDate] = useState(dateKey()), [open, setOpen] = useState(''), [term, setTerm] = useState('');
  const [leaving, setLeaving] = useState<string[]>([]), [showMarked, setShowMarked] = useState(false);
  // A pending customer stays in the pending list while their extra/returned panel is open.
  const [held, setHeld] = useState('');
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const month = date.slice(0, 7), day = String(Number(date.slice(8)));
  const registers = useRegisters(month, e => actions.notify(e.message));
  const active = customers.filter(c => c.active);
  const entryOf = (c: Customer) => registers?.find(r => r.customerId === c.id)?.days?.[day];
  const unmarked = active.filter(c => !entryOf(c));
  const present = active.filter(c => entryOf(c)?.status === 'delivered').length, absent = active.filter(c => entryOf(c)?.status === 'absent').length;
  const isPending = (c: Customer) => !entryOf(c) || leaving.includes(c.id!) || held === c.id;
  const shown = active.filter(c => matches(c, term));
  const pending = shown.filter(isPending), marked = shown.filter(c => !isPending(c));
  const markedOpen = showMarked || term.trim() !== '';

  const save = (c: Customer, entry: DayEntry) => void actions.run(() => store.setDay(c.id!, month, day, entry));
  function hide(ids: string[]) {
    setLeaving(list => [...list, ...ids]);
    timers.current.push(window.setTimeout(() => setLeaving(list => list.filter(id => !ids.includes(id))), HIDE_MS));
  }
  function mark(c: Customer, status: DayEntry['status']) {
    if (isPending(c)) { hide([c.id!]); setOpen(''); setHeld(''); }
    save(c, { extraQuantity: 0, returnedPackets: 0, ...entryOf(c), status, deliveredQuantity: status === 'delivered' ? c.dailyQuantity : 0 });
  }
  function toggle(c: Customer) {
    const next = open === c.id ? '' : c.id!;
    setOpen(next);
    setHeld(next && isPending(c) ? next : '');
  }
  function setQty(c: Customer, id: string, field: 'extra' | 'returned', value: number) {
    const current = entryOf(c), extraByProduct: Record<string, number> = {}, returnedByProduct: Record<string, number> = {};
    getProducts(c).forEach((p, i) => { const q = dayQty(current, p, i); extraByProduct[p.id] = q.extra; returnedByProduct[p.id] = q.returned; });
    (field === 'extra' ? extraByProduct : returnedByProduct)[id] = value;
    save(c, { status: 'delivered', deliveredQuantity: c.dailyQuantity, extraQuantity: 0, returnedPackets: 0, ...current, extraByProduct, returnedByProduct });
  }
  function markRest() {
    hide(unmarked.map(c => c.id!)); setOpen(''); setHeld('');
    void actions.run(() => Promise.all(unmarked.map(c => store.setDay(c.id!, month, day, { status: 'delivered', deliveredQuantity: c.dailyQuantity, extraQuantity: 0, returnedPackets: 0 }))), `${unmarked.length} marked present`);
  }

  const row = (c: Customer) => {
    const x = entryOf(c), expanded = open === c.id;
    return <div className={'reg-wrap' + (leaving.includes(c.id!) ? ' leaving' : '')} key={c.id}><div>
      <article className="card reg">
        <div className="reg-main">
          <button type="button" className="reg-name" aria-expanded={expanded} onClick={() => toggle(c)}><strong>{c.name}</strong><ChevronDown size={15} /></button>
          <button type="button" className={'mark' + (x?.status === 'delivered' ? ' on' : '')} aria-pressed={x?.status === 'delivered'} onClick={() => mark(c, 'delivered')}><Check size={15} /> Present</button>
          <button type="button" className={'mark' + (x?.status === 'absent' ? ' on bad' : '')} aria-pressed={x?.status === 'absent'} onClick={() => mark(c, 'absent')}><X size={15} /> Absent</button>
        </div>
        {expanded && <div className="reg-body">
          {getProducts(c).map((p, i) => { const q = dayQty(x, p, i); return <div className="product-line" key={p.id}>
            <strong>{p.brand} · {p.milkType}</strong><small>{p.dailyQuantity} {unitLabel(p.unit, p.dailyQuantity)} per day</small>
            <div className="grid2"><Stepper label="Extra" step={0.5} value={q.extra} onChange={n => setQty(c, p.id, 'extra', n)} />
              <Stepper label="Returned" step={1} value={q.returned} onChange={n => setQty(c, p.id, 'returned', n)} /></div>
          </div>; })}
        </div>}
      </article>
    </div></div>;
  };

  return <>
    <h1>Daily register</h1>
    <div className="row between"><input type="date" aria-label="Attendance date" value={date} onChange={e => { if (e.target.value) { setDate(e.target.value); setOpen(''); setHeld(''); setLeaving([]); setShowMarked(false); } }} />
      <button className="btn small" disabled={!registers || !unmarked.length} onClick={markRest}><CheckCheck size={16} /> Mark all present</button></div>
    <p className="hint">{present} present · {absent} absent · {registers ? unmarked.length : '…'} not marked</p>
    <SearchBox value={term} onChange={setTerm} />
    {!registers ? <Empty>Loading register…</Empty> : <>
      <div>{pending.map(row)}</div>
      {!pending.length && !!active.length && !term && <p className="card done">✓ Attendance complete for this day.</p>}
      {!!marked.length && <>
        <button type="button" className="btn wide ghost" aria-expanded={markedOpen} disabled={!!term.trim()} onClick={() => { setShowMarked(!showMarked); setOpen(''); setHeld(''); }}>
          {markedOpen ? 'Hide' : 'Show'} marked ({marked.length}) <ChevronDown size={16} className={'turn' + (markedOpen ? ' up' : '')} />
        </button>
        {markedOpen && <div className="reveal">{marked.map(row)}</div>}
      </>}
    </>}
    {registers && !active.length && <Empty>No active customers yet.</Empty>}
  </>;
}
