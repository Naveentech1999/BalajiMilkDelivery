import { useState } from 'react';
import { Bike, Download, FileText, Save, Share2 } from 'lucide-react';
import { useRegisters } from '../App';
import DeliveryCharges, { KEY as OLD_RATES } from '../components/DeliveryCharges';
import { CustomerCard, Empty, SearchBox } from '../components/ui';
import { calc, flatNo, isBilled, matches, nameFlat, productSummary, withNewRate } from '../lib/billing';
import { billGreeting, PER_PAGE } from '../lib/billCards';
import { allBillsPdf, billPdf, shareBill } from '../lib/exports';
import { daysInMonth, money, monthKey, monthLabel } from '../lib/format';
import { store } from '../lib/store';
import type { PageProps } from './common';

/** In the first ten days of a month the bills people want are last month's. */
const billMonth = (now = new Date()) => monthKey(now.getDate() <= 10 ? new Date(now.getFullYear(), now.getMonth() - 1, 1) : now);

export default function Bills({ customers, mode, actions }: PageProps) {
  const [month, setMonth] = useState(() => billMonth()), [open, setOpen] = useState(''), [term, setTerm] = useState('');
  const registers = useRegisters(month, e => actions.notify(e.message));
  // Every amount on this page already uses the new delivery charges.
  const active = customers.map(withNewRate).filter(c => c.active && isBilled(c)), list = active.filter(c => matches(c, term));
  /** Saves the new charges to the customers when bills are made. Not waited for, so bills also work without internet. */
  const saveRates = () => {
    const todo = customers.filter(c => c.id && !c.rateSet);
    if (!todo.length) return 0;
    const changed = todo.filter(c => Number(c.deliveryChargeRate) !== withNewRate(c).deliveryChargeRate);
    try { if (changed.length) localStorage.setItem(OLD_RATES, JSON.stringify(Object.fromEntries(changed.map(c => [c.id, Number(c.deliveryChargeRate) || 0])))); } catch { /* ignore */ }
    store.setDeliveryRates(Object.fromEntries(todo.map(c => [c.id!, withNewRate(c).deliveryChargeRate]))).catch(e => actions.notify('Delivery charges were not saved: ' + (e as Error).message));
    return changed.length;
  };
  const attempt = async (task: () => Promise<unknown>) => { try { const m = await task(); if (typeof m === 'string' && m) actions.notify(m); } catch (e) { actions.notify('Failed: ' + (e as Error).message); } };

  const [making, setMaking] = useState(''), [charges, setCharges] = useState(false);
  // Flat order, so printed bills can be handed out door by door.
  const everyone = active.map(c => ({ customer: c, register: registers?.find(r => r.customerId === c.id) }))
    .filter(b => calc(b.customer, month, b.register, mode).total > 0)
    .sort((a, b) => (flatNo(a.customer) || '~').localeCompare(flatNo(b.customer) || '~', 'en', { numeric: true }) || a.customer.name.localeCompare(b.customer.name));
  const greet = billGreeting(month), lastDay = month === monthKey() ? new Date().getDate() : month > monthKey() ? 0 : daysInMonth(month);
  const unmarked = everyone.map(b => ({ c: b.customer, days: Array.from({ length: lastDay }, (_, i) => String(i + 1)).filter(d => !b.register?.days?.[d]).length })).filter(x => x.days > 0);
  const makeAll = (share: boolean) => attempt(async () => {
    const n = saveRates();
    try { const done = await allBillsPdf(everyone, month, mode, share, (p, n) => setMaking(`Making page ${p} of ${n}…`)); return n ? `${done ? done + '. ' : ''}Delivery charges updated for ${n} ${n === 1 ? 'customer' : 'customers'}` : done; } finally { setMaking(''); }
  });

  return <>
    <h1>Monthly bills</h1>
    <div className="row between"><input type="month" aria-label="Billing month" value={month} onChange={e => { if (e.target.value) { setMonth(e.target.value); setOpen(''); } }} /><span className="pill">{monthLabel(month)}</span></div>
    {registers && everyone.length > 0 && <section className="card all-bills">
      <h2>{greet.newYear ? `${greet.lines.join(' ')} bills` : 'All bills together'}</h2>
      <p>{everyone.length} {everyone.length === 1 ? 'bill' : 'bills'} for {monthLabel(month)} on {Math.ceil(everyone.length / PER_PAGE)} A4 {everyone.length > PER_PAGE ? 'pages' : 'page'}, {PER_PAGE} on each page. Delivery charge: Shilpi ₹30, others ₹40 for each packet.</p>
      {unmarked.length > 0 && <details><summary>{unmarked.length} {unmarked.length === 1 ? 'customer has' : 'customers have'} days not marked</summary>
        <p>Days not marked are charged as delivered. Mark absent days in Register before you share.</p>
        <ul>{unmarked.map(x => <li key={x.c.id}>{nameFlat(x.c)}<b>{x.days} {x.days === 1 ? 'day' : 'days'}</b></li>)}</ul></details>}
      <button className="btn wide gradient" disabled={!!making} onClick={() => void makeAll(false)}><FileText size={18} /> {making || 'Download all bills (A4 PDF)'}</button>
      <button className="btn wide ghost" disabled={!!making} onClick={() => void makeAll(true)}><Share2 size={17} /> Share all bills PDF</button>
      <button className="btn wide ghost" onClick={() => setCharges(true)}><Bike size={18} /> Check delivery charges</button>
    </section>}
    {charges && <DeliveryCharges customers={customers} mode={mode} actions={actions} onClose={() => setCharges(false)} />}
    <SearchBox value={term} onChange={setTerm} />
    {!registers ? <Empty>Loading register…</Empty> : list.map(c => {
      const r = registers.find(x => x.customerId === c.id), v = calc(c, month, r, mode);
      const lines: [string, string][] = [['Regular milk', money(v.regular)], ['Absent credit', '− ' + money(v.absent)], [`Extra milk (${v.extraQty})`, money(v.extra)], [`Returned (${v.returnedQty})`, '− ' + money(v.returned)], ['Delivery charge', money(v.delivery)], ...v.items.map(i => [`${i.name} × ${i.qty}`, money(i.amount)] as [string, string])];
      return <CustomerCard key={c.id} c={c} sub={productSummary(c)} open={open === c.id} onToggle={() => setOpen(open === c.id ? '' : c.id!)}
        right={<span className="due"><strong>{money(v.total)}</strong><small>due</small></span>}>
        <p className="hint">{v.deliveredDays} present days · {v.absentDays} absent days</p>
        <dl>{lines.map(([k, a]) => <div className="contents" key={k}><dt>{k}</dt><dd>{a}</dd></div>)}<dt className="total">Total due</dt><dd className="total">{money(v.total)}</dd></dl>
        <button className="btn wide" onClick={() => void attempt(() => { saveRates(); return shareBill(c, month, r, mode); })}><Share2 size={17} /> Share bill on WhatsApp</button>
        <div className="row"><button className="btn ghost small grow" onClick={() => void attempt(() => { saveRates(); return billPdf(c, month, r, mode); })}><Download size={15} /> PDF</button>
          <button className="btn ghost small grow" onClick={() => void attempt(async () => (await store.saveBill({ customerId: c.id!, customerName: c.name, month, ...v })) ? 'Draft bill saved' : 'A bill already exists for this month')}><Save size={15} /> Save draft bill</button></div>
      </CustomerCard>;
    })}
    {registers && !list.length && <Empty>{term ? 'No matching bills.' : 'No customers to bill yet.'}</Empty>}
  </>;
}
