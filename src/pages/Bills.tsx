import { useState } from 'react';
import { Bike, ChevronLeft, ChevronRight, Download, Eraser, FileText, Save, Share2, Undo2 } from 'lucide-react';
import { useMonths } from '../App';
import DeliveryCharges, { KEY as OLD_RATES } from '../components/DeliveryCharges';
import { CustomerCard, Empty, SearchBox } from '../components/ui';
import { calc, isBilled, matches, nameFlat, needsRate, productSummary, withNewRate } from '../lib/billing';
import { groupByBuilding, sheetsOf } from '../lib/buildings';
import { billGreeting, PER_PAGE } from '../lib/billCards';
import { allBillsPdf, billPdf, shareBill } from '../lib/exports';
import { daysInMonth, money, monthKey, monthLabel, monthName, stepMonth } from '../lib/format';
import { store } from '../lib/store';
import type { Customer } from '../lib/types';
import type { PageProps } from './common';

/** From the 25th people prepare the next month's bills. */
const billMonth = (now = new Date()) => stepMonth(monthKey(now), now.getDate() >= 25 ? 1 : 0);

/** Month with arrows on both sides, up to next month. */
function MonthPicker({ label, value, onChange }: { label: string; value: string; onChange: (month: string) => void }) {
  const now = stepMonth(monthKey(), 1);
  return <div className="month-pick" role="group" aria-label={label}>
    <button type="button" aria-label="Previous month" onClick={() => onChange(stepMonth(value, -1))}><ChevronLeft /></button>
    <label><strong>{monthLabel(value)}</strong><small>Tap to change</small><input type="month" aria-label={label} value={value} max={now} onClick={e => { try { e.currentTarget.showPicker?.(); } catch { /* opens by itself */ } }} onChange={e => { const m = e.target.value; if (m) onChange(m > now ? now : m); }} /></label>
    <button type="button" aria-label="Next month" disabled={value >= now} onClick={() => onChange(stepMonth(value, 1))}><ChevronRight /></button>
  </div>;
}

export default function Bills({ customers, mode, actions }: PageProps) {
  const [month, setMonth] = useState(() => billMonth()), [open, setOpen] = useState(''), [term, setTerm] = useState('');
  // Customers whose bill is for another month than the one chosen at the top.
  const [own, setOwn] = useState<Record<string, string>>({});
  const monthOf = (c: Customer) => own[c.id!] || month;
  const setOwnMonth = (c: Customer, m?: string) => setOwn(({ [c.id!]: _, ...rest }) => (m && m !== month ? { ...rest, [c.id!]: m } : rest));
  // A bill settles the days of the month before it.
  const loaded = useMonths([month, ...Object.values(own)].map(m => stepMonth(m, -1)), e => actions.notify(e.message));
  const registers = loaded[stepMonth(month, -1)];
  const registerOf = (c: Customer) => loaded[stepMonth(monthOf(c), -1)]?.find(r => r.customerId === c.id);
  // Every amount on this page already uses the new delivery charges.
  const active = customers.map(withNewRate).filter(c => c.active && isBilled(c)), list = active.filter(c => matches(c, term));
  /** Saves the new charges to the customers when bills are made. Not waited for, so bills also work without internet. */
  const saveRates = () => {
    const todo = customers.filter(c => c.id && needsRate(c));
    if (!todo.length) return 0;
    const changed = todo.filter(c => Number(c.deliveryChargeRate) !== withNewRate(c).deliveryChargeRate);
    try { if (changed.length) localStorage.setItem(OLD_RATES, JSON.stringify(Object.fromEntries(changed.map(c => [c.id, Number(c.deliveryChargeRate) || 0])))); } catch { /* ignore */ }
    store.setDeliveryRates(Object.fromEntries(todo.map(c => [c.id!, withNewRate(c).deliveryChargeRate]))).catch(e => actions.notify('Delivery charges were not saved: ' + (e as Error).message));
    return changed.length;
  };
  /** This one bill charges regular milk, absent days, items and delivery only. */
  const setPlain = (c: Customer, m: string, on: boolean) => void actions.run(() => store.saveCustomer({ plainBills: [...(c.plainBills || []).filter(x => x !== m), ...(on ? [m] : [])] }, c.id), on ? 'Extra and returned milk removed from this bill' : 'Extra and returned milk are back on this bill');
  const attempt = async (task: () => Promise<unknown>) => { try { const m = await task(); if (typeof m === 'string' && m) actions.notify(m); } catch (e) { actions.notify('Failed: ' + (e as Error).message); } };

  const [making, setMaking] = useState(''), [charges, setCharges] = useState(false);
  const everyone = active.map(c => ({ customer: c, register: registerOf(c), month: monthOf(c) }))
    .filter(b => calc(b.customer, b.month, b.register, mode).total > 0);
  // Building by building in flat order, so printed bills can be handed out door by door.
  const groups = groupByBuilding(everyone), pages = sheetsOf(groups, PER_PAGE).length;
  const left = customers.filter(c => !everyone.some(b => b.customer.id === c.id)).map(c => ({ c, why: !c.active ? 'Paused' : !isBilled(c) ? 'No bill' : 'Amount is ₹0' }));
  // The list in front of the bills has every customer, also those without a bill.
  const people = [...everyone.map(b => ({ customer: b.customer, amount: calc(b.customer, b.month, b.register, mode).total })), ...left.map(x => ({ customer: x.c, amount: 0, note: x.why }))];
  const greet = billGreeting(month), ready = everyone.every(b => loaded[stepMonth(b.month, -1)]), others = everyone.filter(b => b.month !== month);
  const lastDay = (m: string) => (m === monthKey() ? new Date().getDate() : m > monthKey() ? 0 : daysInMonth(m));
  const unmarked = everyone.map(b => ({ c: b.customer, days: Array.from({ length: lastDay(stepMonth(b.month, -1)) }, (_, i) => String(i + 1)).filter(d => !b.register?.days?.[d]).length })).filter(x => x.days > 0);
  const makeAll = (share: boolean, bills = everyone, title = '') => attempt(async () => {
    const n = saveRates();
    try { const done = await allBillsPdf(bills, month, mode, share, title, title ? [] : people, (p, n) => setMaking(`Making page ${p} of ${n}…`)); return n ? `${done ? done + '. ' : ''}Delivery charges updated for ${n} ${n === 1 ? 'customer' : 'customers'}` : done; } finally { setMaking(''); }
  });

  return <>
    <h1>Monthly bills</h1>
    <section className="card month-card"><h2>Month for all bills</h2>
      <MonthPicker label="Month for all bills" value={month} onChange={m => { setMonth(m); setOwn(o => Object.fromEntries(Object.entries(o).filter(([, x]) => x !== m))); }} />
      <p>Bills charge {monthName(month)} milk and take off {monthName(stepMonth(month, -1))} absent days.</p></section>
    {registers && everyone.length > 0 && <section className="card all-bills">
      <h2>{greet.newYear ? `${greet.lines.join(' ')} bills` : 'All bills together'}</h2>
      <p>{everyone.length} {everyone.length === 1 ? 'bill' : 'bills'} for {monthLabel(month)} on {pages} A4 {pages > 1 ? 'pages' : 'page'}, apartment by apartment, up to {PER_PAGE} on each page. The PDF starts with a list of all {customers.length} customers. Delivery charge: Shilpi, KBR 1 and KBR 2 ₹30, others ₹40 for each packet.</p>
      {others.length > 0 && <div className="other-months"><b>Different month</b>{others.map(b => <span key={b.customer.id}>{nameFlat(b.customer)}: {monthLabel(b.month)}</span>)}
        <button type="button" className="btn text small" onClick={() => setOwn({})}>Use {monthLabel(month)} for all</button></div>}
      {unmarked.length > 0 && <details><summary>{unmarked.length} {unmarked.length === 1 ? 'customer has' : 'customers have'} {monthName(stepMonth(month, -1))} days not marked</summary>
        <p>Days not marked are charged as delivered. Mark absent days in Register before you share.</p>
        <ul>{unmarked.map(x => <li key={x.c.id}>{nameFlat(x.c)}<b>{x.days} {x.days === 1 ? 'day' : 'days'}</b></li>)}</ul></details>}
      <button className="btn wide gradient" disabled={!!making || !ready} onClick={() => void makeAll(false)}><FileText size={18} /> {making || 'Download all bills (A4 PDF)'}</button>
      <button className="btn wide ghost" disabled={!!making || !ready} onClick={() => void makeAll(true)}><Share2 size={17} /> Share all bills PDF</button>
      <h3 className="by-building-title">Apartment wise</h3>
      <ul className="by-building">{groups.map(g => <li key={g.title}><details><summary><strong>{g.title}</strong><small>{g.bills.length} {g.bills.length === 1 ? 'bill' : 'bills'} · see flats</small></summary>
        <p>{g.bills.map(b => [b.customer.floor || b.customer.apartment, b.customer.name].filter(Boolean).join(' ')).join(', ')}</p></details>
        <button type="button" className="btn ghost small" aria-label={`Download ${g.title} bills`} disabled={!!making || !ready} onClick={() => void makeAll(false, g.bills, g.title)}><Download size={15} /> PDF</button></li>)}</ul>
      {left.length > 0 && <details><summary>{left.length} {left.length === 1 ? 'customer is' : 'customers are'} not in the PDF</summary><ul>{left.map(x => <li key={x.c.id}>{nameFlat(x.c)}<b>{x.why}</b></li>)}</ul></details>}
      <button className="btn wide ghost" onClick={() => setCharges(true)}><Bike size={18} /> Check delivery charges</button>
    </section>}
    {charges && <DeliveryCharges customers={customers} mode={mode} actions={actions} onClose={() => setCharges(false)} />}
    <SearchBox value={term} onChange={setTerm} />
    {!registers ? <Empty>Loading register…</Empty> : list.map(c => {
      const billFor = monthOf(c), r = registerOf(c), v = calc(c, billFor, r, mode), before = monthName(stepMonth(billFor, -1)), wait = !loaded[stepMonth(billFor, -1)];
      const lines: [string, string][] = [[`Regular milk, ${monthName(billFor)}`, money(v.regular)], [`${before} absent credit`, '− ' + money(v.absent)], [`${before} extra milk (${v.extraQty})`, money(v.extra)], [`${before} returned (${v.returnedQty})`, '− ' + money(v.returned)], ['Delivery charge', money(v.delivery)], ...v.items.map(i => [`${before} ${i.name} × ${i.qty}`, money(i.amount)] as [string, string])];
      return <CustomerCard key={c.id} c={c} sub={productSummary(c)} open={open === c.id} onToggle={() => setOpen(open === c.id ? '' : c.id!)}
        right={<span className="due"><strong>{money(v.total)}</strong><small>{own[c.id!] ? monthLabel(billFor) : 'due'}</small></span>}>
        <h3 className="own-month">Month on this bill</h3>
        <MonthPicker label={`Month on the bill of ${c.name}`} value={billFor} onChange={m => setOwnMonth(c, m)} />
        <p className="hint">{before}: {v.deliveredDays} present days · {v.absentDays} absent days</p>
        <dl>{lines.map(([k, a]) => <div className="contents" key={k}><dt>{k}</dt><dd>{a}</dd></div>)}<dt className="total">Total due</dt><dd className="total">{money(v.total)}</dd></dl>
        {(v.plain || v.extraQty > 0 || v.returnedQty > 0) && <button type="button" className="btn wide ghost plain-bill" disabled={wait} onClick={() => setPlain(c, billFor, !v.plain)}>{v.plain ? <><Undo2 size={16} /> Put back extra and returned milk</> : <><Eraser size={16} /> Remove extra and returned milk</>}</button>}
        <button className="btn wide" disabled={wait} onClick={() => void attempt(() => { saveRates(); return shareBill(c, billFor, r, mode); })}><Share2 size={17} /> Share {monthLabel(billFor)} bill</button>
        <div className="row"><button className="btn ghost small grow" disabled={wait} onClick={() => void attempt(() => { saveRates(); return billPdf(c, billFor, r, mode); })}><Download size={15} /> PDF</button>
          <button className="btn ghost small grow" disabled={wait} onClick={() => void attempt(async () => (await store.saveBill({ customerId: c.id!, customerName: c.name, month: billFor, ...v })) ? 'Draft bill saved' : 'A bill already exists for this month')}><Save size={15} /> Save draft bill</button></div>
      </CustomerCard>;
    })}
    {registers && !list.length && <Empty>{term ? 'No matching bills.' : 'No customers to bill yet.'}</Empty>}
  </>;
}
