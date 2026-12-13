import { useEffect, useRef, useState } from 'react';
import { Check, CheckCheck, ChevronDown, Cloud as CloudIcon, CloudOff, RefreshCw, X } from 'lucide-react';
import { useRegisters } from '../App';
import { Empty, SearchBox, Stepper } from '../components/ui';
import { dayQty, getProducts, matches, unitLabel } from '../lib/billing';
import { dateKey } from '../lib/format';
import { store } from '../lib/store';
import type { Customer, DayEntry } from '../lib/types';
import type { PageProps } from './common';

// Long enough to see the choice light up before the card folds shut.
const CLOSE_MS = 350;

export default function Register({ customers, actions, sync }: PageProps & { sync: 'synced' | 'saving' | 'error' }) {
  const [date, setDate] = useState(dateKey()), [open, setOpen] = useState(''), [term, setTerm] = useState('');
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const month = date.slice(0, 7), day = String(Number(date.slice(8)));
  const registers = useRegisters(month, e => actions.notify(e.message));
  const active = customers.filter(c => c.active);
  const entryOf = (c: Customer) => registers?.find(r => r.customerId === c.id)?.days?.[day];
  const unmarked = active.filter(c => !entryOf(c));
  const shown = active.filter(c => matches(c, term));

  const save = (c: Customer, entry: DayEntry) => void actions.run(() => store.setDay(c.id!, month, day, entry));
  function toggle(id: string) { clearTimeout(timer.current); setOpen(open === id ? '' : id); }
  function mark(c: Customer, status: DayEntry['status']) {
    save(c, { extraQuantity: 0, returnedPackets: 0, ...entryOf(c), status, deliveredQuantity: status === 'delivered' ? c.dailyQuantity : 0 });
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setOpen(''), CLOSE_MS);
  }
  function setQty(c: Customer, id: string, field: 'extra' | 'returned', value: number) {
    const current = entryOf(c), extraByProduct: Record<string, number> = {}, returnedByProduct: Record<string, number> = {};
    getProducts(c).forEach((p, i) => { const q = dayQty(current, p, i); extraByProduct[p.id] = q.extra; returnedByProduct[p.id] = q.returned; });
    (field === 'extra' ? extraByProduct : returnedByProduct)[id] = value;
    clearTimeout(timer.current);
    save(c, { status: 'delivered', deliveredQuantity: c.dailyQuantity, extraQuantity: 0, returnedPackets: 0, ...current, extraByProduct, returnedByProduct });
  }
  function markRest() {
    setOpen('');
    void actions.run(() => Promise.all(unmarked.map(c => store.setDay(c.id!, month, day, { status: 'delivered', deliveredQuantity: c.dailyQuantity, extraQuantity: 0, returnedPackets: 0 }))), `${unmarked.length} marked present`);
  }

  const card = (c: Customer) => {
    const x = entryOf(c), expanded = open === c.id;
    const state = x?.status === 'delivered' ? 'ok' : x?.status === 'absent' ? 'bad' : '';
    return <article className={'card reg' + (expanded ? ' open' : '')} key={c.id}>
      <button type="button" className="reg-head" aria-expanded={expanded} onClick={() => toggle(c.id!)}>
        <span className="reg-who">
          <strong>{c.name}</strong>
          <small>{[c.apartment, c.floor, c.address].filter(Boolean).join(' ')}</small>
          {getProducts(c).map(p => <em key={p.id}>{p.brand} · {p.milkType} · {p.dailyQuantity} {p.unit === 'packet' ? 'packet' : unitLabel(p.unit, p.dailyQuantity)} daily</em>)}
        </span>
        <span className={'badge ' + state}>{state === 'ok' ? 'Present' : state === 'bad' ? 'Absent' : 'Not marked'}</span>
        <ChevronDown size={28} strokeWidth={3} className="reg-chev" />
      </button>
      <div className="fold"><div><div className="reg-body">
        <div className="reg-marks">
          <button type="button" className={'mark' + (state === 'ok' ? ' on' : '')} aria-pressed={state === 'ok'} onClick={() => mark(c, 'delivered')}><Check size={17} /> Present</button>
          <button type="button" className={'mark' + (state === 'bad' ? ' on bad' : '')} aria-pressed={state === 'bad'} onClick={() => mark(c, 'absent')}><X size={17} /> Absent</button>
        </div>
        {getProducts(c).map((p, i) => { const q = dayQty(x, p, i); return <div className="product-line" key={p.id}>
          <strong>{p.brand} · {p.milkType}</strong>
          <div className="grid2"><Stepper label="Extra" step={0.5} value={q.extra} onChange={n => setQty(c, p.id, 'extra', n)} />
            <Stepper label="Returned" step={1} value={q.returned} onChange={n => setQty(c, p.id, 'returned', n)} /></div>
        </div>; })}
      </div></div></div>
    </article>;
  };

  const Status = sync === 'saving' ? RefreshCw : sync === 'error' ? CloudOff : CloudIcon;
  return <>
    <h1>Daily register</h1>
    <div className="row between"><input type="date" aria-label="Attendance date" value={date} onChange={e => { if (e.target.value) { setDate(e.target.value); setOpen(''); } }} />
      <button className="btn small" disabled={!registers || !unmarked.length} onClick={markRest}><CheckCheck size={16} /> Mark all present</button></div>
    <SearchBox value={term} onChange={setTerm} />
    <div className="reg-status"><span>{active.length} active customers · {date}</span>
      <span className={'cloud' + (sync === 'error' ? ' bad' : '')}><Status size={16} /> {sync === 'saving' ? 'Syncing…' : sync === 'error' ? 'Sync failed' : store.demo ? 'Demo data' : 'Saved to cloud'}</span></div>
    {!registers ? <Empty>Loading register…</Empty> : <div className="reg-list">{shown.map(card)}</div>}
    {registers && !shown.length && <Empty>{active.length ? 'No customer matches.' : 'No active customers yet.'}</Empty>}
  </>;
}
