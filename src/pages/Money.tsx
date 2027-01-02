import { useState, type FormEvent } from 'react';
import { Download, Monitor, Moon, RotateCcw, Sun, Trash2 } from 'lucide-react';
import { getTheme, setTheme, type Theme } from '../lib/theme';
import CountUp from '../components/CountUp';
import { Empty, Field, Sheet } from '../components/ui';
import { nameFlat } from '../lib/billing';
import type { DeliveryMode } from '../lib/billing';
import { customerListDocx, customersCsv } from '../lib/exports';
import { dateKey, money, monthKey } from '../lib/format';
import { store } from '../lib/store';
import type { Customer, Payment } from '../lib/types';
import type { PageProps } from './common';

function PaymentList({ payments, customers, onDelete }: { payments: Payment[]; customers: Customer[]; onDelete?: (p: Payment) => void }) {
  if (!payments.length) return <Empty>No payments recorded.</Empty>;
  return <ul className="card list">{[...payments].sort((a, b) => String(b.date || '').localeCompare(String(a.date || ''))).map(p => <li key={p.id}>
    <span><strong>{nameFlat(customers.find(c => c.id === p.customerId))}</strong><small>{p.date} · {p.method}{p.reference ? ' · ' + p.reference : ''}</small></span><span className="pay-end"><b>{money(p.amount)}</b>{onDelete && <button type="button" className="pay-del" aria-label={`Delete payment of ${money(p.amount)} from ${nameFlat(customers.find(c => c.id === p.customerId))}`} onClick={() => onDelete(p)}><Trash2 size={17} /></button>}</span>
  </li>)}</ul>;
}

export function Payments({ customers, payments, deletedPayments, actions }: PageProps) {
  const [busy, setBusy] = useState(false), [clear, setClear] = useState<Payment[]>();
  const [undo, setUndo] = useState(false);
  const nameOf = (p: Payment) => nameFlat(customers.find(c => c.id === p.customerId));
  const restore = (ids: string[]) => actions.run(() => store.trashPayments(ids, false), ids.length === 1 ? 'Payment restored' : `${ids.length} payments restored`);
  const one = clear?.length === 1 ? clear[0] : undefined;
  const thisMonth = payments.filter(p => p.date?.startsWith(monthKey()));
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const form = e.currentTarget, f = new FormData(form); setBusy(true);
    const ok = await actions.run(() => store.addPayment({ customerId: String(f.get('customerId')), amount: Number(f.get('amount')), date: String(f.get('date')), method: String(f.get('method')), reference: String(f.get('reference') || '') }), 'Payment recorded');
    if (ok) form.reset();
    setBusy(false);
  }
  return <>
    <h1>Payments</h1>
    <div className="card total-strip"><span>Collected this month<strong><CountUp value={thisMonth.reduce((s, p) => s + p.amount, 0)} format={money} /></strong></span><span>Transactions<strong><CountUp value={thisMonth.length} /></strong></span></div>
    <form className="card pad" onSubmit={submit}>
      <h3>Record payment</h3>
      <Field label="Customer"><select name="customerId" required><option value="">Select customer</option>{customers.map(c => <option key={c.id} value={c.id}>{nameFlat(c)}</option>)}</select></Field>
      <div className="grid2">
        <Field label="Amount (₹)"><input name="amount" type="number" min="0.01" step="0.01" inputMode="decimal" required /></Field>
        <Field label="Date"><input name="date" type="date" defaultValue={dateKey()} required /></Field>
        <Field label="Method"><select name="method"><option>Cash</option><option>UPI</option><option>Bank transfer</option></select></Field>
        <Field label="Reference"><input name="reference" placeholder="Optional" /></Field>
      </div>
      <button className="btn wide" disabled={busy}>Save payment</button>
    </form>
    <div className="row between"><h2>History</h2>
      <span className="pay-tools">{deletedPayments.length > 0 && <button type="button" className="btn ghost small" onClick={() => { actions.notify(''); setUndo(true); }}><RotateCcw size={15} /> Undo</button>}
      {payments.length > 0 && <button type="button" className="btn text danger small" onClick={() => { actions.notify(''); setClear(payments); }}><Trash2 size={15} /> Clear all</button>}</span></div>
    <PaymentList payments={payments} customers={customers} onDelete={p => { actions.notify(''); setClear([p]); }} />
    {undo && deletedPayments.length > 0 && <Sheet title="Undo deleted payments" onClose={() => setUndo(false)}>
      <ul className="list undo-list">{[...deletedPayments].sort((a, b) => String(b.deletedAt).localeCompare(String(a.deletedAt))).map(p => <li key={p.id}>
        <span><strong>{nameOf(p)}</strong><small>{p.date} · {p.method} · {money(p.amount)}</small></span>
        <button type="button" className="btn ghost small" aria-label={`Bring back payment of ${money(p.amount)} from ${nameOf(p)}`} onClick={() => { if (deletedPayments.length === 1) setUndo(false); void restore([p.id!]); }}><RotateCcw size={15} /> Undo</button>
      </li>)}</ul>
      {deletedPayments.length > 1 && <button type="button" className="btn wide" onClick={() => { setUndo(false); void restore(deletedPayments.map(p => p.id!)); }}><RotateCcw size={16} /> Undo all {deletedPayments.length}</button>}
    </Sheet>}
    {clear && <Sheet title={one ? 'Delete this payment?' : 'Clear all payments?'} onClose={() => setClear(undefined)}>
      <p>{one ? <><strong>{nameOf(one)}</strong> · {money(one.amount)} · {one.date}</> : <>All <strong>{clear.length} payments</strong> ({money(clear.reduce((s, p) => s + p.amount, 0))}) from every month will be removed.</>} If this is a mistake, tap Undo to bring it back. Customers, register and bills stay as they are.</p>
      <footer><button type="button" className="btn ghost" onClick={() => setClear(undefined)}>Keep</button>
        <button type="button" className="btn danger" onClick={() => { const ids = clear.map(p => p.id!); setClear(undefined); void actions.run(() => store.trashPayments(ids, true), ids.length === 1 ? 'Payment deleted. Tap Undo to bring it back' : 'Payments cleared. Tap Undo to bring them back'); }}>{one ? 'Delete' : 'Clear all'}</button></footer>
    </Sheet>}
  </>;
}

export function Ledger({ customers, payments }: PageProps) {
  const [id, setId] = useState('');
  const c = customers.find(x => x.id === id), own = payments.filter(p => p.customerId === id);
  return <>
    <h1>Customer ledger</h1>
    <select aria-label="Customer" value={id} onChange={e => setId(e.target.value)}><option value="">Select customer</option>{customers.map(c => <option key={c.id} value={c.id}>{nameFlat(c)}</option>)}</select>
    {c ? <>
      <div className="card total-strip"><span>Paid<strong><CountUp value={own.reduce((s, p) => s + p.amount, 0)} format={money} /></strong></span></div>
      <PaymentList payments={own} customers={customers} />
    </> : <Empty>Choose a customer to see payments.</Empty>}
  </>;
}

export function Reports({ customers, payments, actions }: PageProps) {
  return <>
    <h1>Reports</h1>
    <button className="btn wide gradient" onClick={() => { customerListDocx(customers).catch(e => actions.notify((e as Error).message)); }}><Download size={17} /> Customer list (Word)</button>
    <p className="hint">Name, apartment and flat, home name and location, milk type and quantity.</p>
    <button className="btn wide" onClick={() => { try { customersCsv(customers); } catch (e) { actions.notify((e as Error).message); } }}><Download size={17} /> Download customer CSV</button>
    <p className="hint">The monthly Word register is in the menu (top right).</p>
    <h2>All payments</h2>
    <PaymentList payments={payments} customers={customers} />
  </>;
}

export function Settings({ mode, setMode }: { mode: DeliveryMode; setMode: (m: DeliveryMode) => void }) {
  return <>
    <h1>Settings</h1>
    <div className="card pad">
      <Field label="Delivery charge calculation"><select value={mode} onChange={e => setMode(e.target.value as DeliveryMode)}>
        <option value="monthly">Per subscribed unit per month</option><option value="daily">Per delivered unit per day</option></select></Field>
      <p className="hint">New customers start at ₹30 per unit in Shilpi, KBR 1 and KBR 2, and ₹40 elsewhere. Change the rate on each customer. This setting is remembered on this device.</p>
    </div>
    <div className="card pad"><Appearance /></div>
  </>;
}

function Appearance() {
  const [t, setT] = useState<Theme>(getTheme());
  const pick = (v: Theme) => { setTheme(v); setT(v); };
  return <>
    <strong>Appearance</strong>
    <div className="theme-opts" role="group" aria-label="Theme">
      <button type="button" aria-pressed={t === 'system'} onClick={() => pick('system')}><Monitor size={17} /> Auto</button>
      <button type="button" aria-pressed={t === 'light'} onClick={() => pick('light')}><Sun size={17} /> Light</button>
      <button type="button" aria-pressed={t === 'dark'} onClick={() => pick('dark')}><Moon size={17} /> Dark</button>
    </div>
    <p className="hint">Auto follows your phone or computer setting.</p>
  </>;
}
