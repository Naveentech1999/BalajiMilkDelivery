import { useState, type FormEvent } from 'react';
import { Download, Monitor, Moon, Sun } from 'lucide-react';
import { getTheme, setTheme, type Theme } from '../lib/theme';
import { Empty, Field } from '../components/ui';
import type { DeliveryMode } from '../lib/billing';
import { customerListDocx, customersCsv } from '../lib/exports';
import { dateKey, money, monthKey } from '../lib/format';
import { store } from '../lib/store';
import type { Customer, Payment } from '../lib/types';
import type { PageProps } from './common';

function PaymentList({ payments, customers }: { payments: Payment[]; customers: Customer[] }) {
  if (!payments.length) return <Empty>No payments recorded.</Empty>;
  return <ul className="card list">{[...payments].sort((a, b) => String(b.date || '').localeCompare(String(a.date || ''))).map(p => <li key={p.id}>
    <span><strong>{customers.find(c => c.id === p.customerId)?.name || 'Unknown'}</strong><small>{p.date} · {p.method}{p.reference ? ' · ' + p.reference : ''}</small></span><b>{money(p.amount)}</b>
  </li>)}</ul>;
}

export function Payments({ customers, payments, actions }: PageProps) {
  const [busy, setBusy] = useState(false);
  const thisMonth = payments.filter(p => p.date?.startsWith(monthKey()));
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const form = e.currentTarget, f = new FormData(form); setBusy(true);
    const ok = await actions.run(() => store.addPayment({ customerId: String(f.get('customerId')), amount: Number(f.get('amount')), date: String(f.get('date')), method: String(f.get('method')), reference: String(f.get('reference') || '') }), 'Payment recorded');
    if (ok) form.reset();
    setBusy(false);
  }
  return <>
    <h1>Payments</h1>
    <div className="card total-strip"><span>Collected this month<strong>{money(thisMonth.reduce((s, p) => s + p.amount, 0))}</strong></span><span>Transactions<strong>{thisMonth.length}</strong></span></div>
    <form className="card pad" onSubmit={submit}>
      <h3>Record payment</h3>
      <Field label="Customer"><select name="customerId" required><option value="">Select customer</option>{customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
      <div className="grid2">
        <Field label="Amount (₹)"><input name="amount" type="number" min="0.01" step="0.01" inputMode="decimal" required /></Field>
        <Field label="Date"><input name="date" type="date" defaultValue={dateKey()} required /></Field>
        <Field label="Method"><select name="method"><option>Cash</option><option>UPI</option><option>Bank transfer</option></select></Field>
        <Field label="Reference"><input name="reference" placeholder="Optional" /></Field>
      </div>
      <button className="btn wide" disabled={busy}>Save payment</button>
    </form>
    <h2>History</h2>
    <PaymentList payments={payments} customers={customers} />
  </>;
}

export function Ledger({ customers, payments }: PageProps) {
  const [id, setId] = useState('');
  const c = customers.find(x => x.id === id), own = payments.filter(p => p.customerId === id);
  return <>
    <h1>Customer ledger</h1>
    <select aria-label="Customer" value={id} onChange={e => setId(e.target.value)}><option value="">Select customer</option>{customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
    {c ? <>
      <div className="card total-strip"><span>Paid<strong>{money(own.reduce((s, p) => s + p.amount, 0))}</strong></span></div>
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
      <p className="hint">New customers start at ₹30 per unit. Change the rate on each customer. This setting is remembered on this device.</p>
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
