import { useState } from 'react';
import { Check, CheckCheck, X } from 'lucide-react';
import { useRegisters } from '../App';
import { CustomerCard, Empty, SearchBox, Stepper } from '../components/ui';
import { dayQty, getProducts, matches, productSummary, unitLabel } from '../lib/billing';
import { dateKey } from '../lib/format';
import { store } from '../lib/store';
import type { Customer, DayEntry } from '../lib/types';
import type { PageProps } from './common';

export default function Register({ customers, actions }: PageProps) {
  const [date, setDate] = useState(dateKey()), [open, setOpen] = useState(''), [term, setTerm] = useState('');
  const month = date.slice(0, 7), day = String(Number(date.slice(8)));
  const registers = useRegisters(month, e => actions.notify(e.message));
  const active = customers.filter(c => c.active);
  const entryOf = (c: Customer) => registers?.find(r => r.customerId === c.id)?.days?.[day];
  const unmarked = active.filter(c => !entryOf(c));
  const present = active.filter(c => entryOf(c)?.status === 'delivered').length, absent = active.filter(c => entryOf(c)?.status === 'absent').length;

  const save = (c: Customer, entry: DayEntry) => void actions.run(() => store.setDay(c.id!, month, day, entry));
  const mark = (c: Customer, status: DayEntry['status']) => save(c, { extraQuantity: 0, returnedPackets: 0, ...entryOf(c), status, deliveredQuantity: status === 'delivered' ? c.dailyQuantity : 0 });
  function setQty(c: Customer, id: string, field: 'extra' | 'returned', value: number) {
    const current = entryOf(c), extraByProduct: Record<string, number> = {}, returnedByProduct: Record<string, number> = {};
    getProducts(c).forEach((p, i) => { const q = dayQty(current, p, i); extraByProduct[p.id] = q.extra; returnedByProduct[p.id] = q.returned; });
    (field === 'extra' ? extraByProduct : returnedByProduct)[id] = value;
    save(c, { status: 'delivered', deliveredQuantity: c.dailyQuantity, extraQuantity: 0, returnedPackets: 0, ...current, extraByProduct, returnedByProduct });
  }
  const markRest = () => void actions.run(() => Promise.all(unmarked.map(c => store.setDay(c.id!, month, day, { status: 'delivered', deliveredQuantity: c.dailyQuantity, extraQuantity: 0, returnedPackets: 0 }))), `${unmarked.length} marked present`);

  return <>
    <h1>Daily register</h1>
    <div className="row between"><input type="date" aria-label="Attendance date" value={date} onChange={e => { if (e.target.value) { setDate(e.target.value); setOpen(''); } }} />
      <button className="btn small" disabled={!registers || !unmarked.length} onClick={markRest}><CheckCheck size={16} /> Mark all present</button></div>
    <p className="hint">{present} present · {absent} absent · {registers ? unmarked.length : '…'} not marked</p>
    <SearchBox value={term} onChange={setTerm} />
    {!registers ? <Empty>Loading register…</Empty> : active.filter(c => matches(c, term)).map(c => {
      const x = entryOf(c);
      return <div className="register-item" key={c.id}><CustomerCard c={c} sub={productSummary(c)} open={open === c.id} onToggle={() => setOpen(open === c.id ? '' : c.id!)}
        right={<span className={'badge ' + (x?.status === 'delivered' ? 'ok' : x ? 'bad' : '')}>{x?.status === 'delivered' ? 'Present' : x ? 'Absent' : 'Not marked'}</span>}>
        {getProducts(c).map((p, i) => { const q = dayQty(x, p, i); return <div className="product-line" key={p.id}>
          <strong>{p.brand} · {p.milkType}</strong><small>{p.dailyQuantity} {unitLabel(p.unit, p.dailyQuantity)} per day</small>
          <div className="grid2"><Stepper label="Extra" step={0.5} value={q.extra} onChange={n => setQty(c, p.id, 'extra', n)} />
            <Stepper label="Returned" step={1} value={q.returned} onChange={n => setQty(c, p.id, 'returned', n)} /></div>
        </div>; })}
        <p className="hint">Saved automatically. Absent applies to all products.</p>
      </CustomerCard>
      <div className="toggle">
        <button className={x?.status === 'delivered' ? 'on' : ''} aria-pressed={x?.status === 'delivered'} onClick={() => mark(c, 'delivered')}><Check size={16} /> Present</button>
        <button className={x?.status === 'absent' ? 'on bad' : ''} aria-pressed={x?.status === 'absent'} onClick={() => mark(c, 'absent')}><X size={16} /> Absent</button>
      </div></div>;
    })}
    {registers && !active.length && <Empty>No active customers yet.</Empty>}
  </>;
}
