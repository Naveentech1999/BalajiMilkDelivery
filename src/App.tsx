import { useEffect, useState } from 'react';
import Layout, { type Page } from './components/Layout';
import Login from './components/Login';
import Splash from './components/Splash';
import CustomerForm from './components/CustomerForm';
import { Sheet } from './components/ui';
import Dashboard from './pages/Dashboard';
import Customers from './pages/Customers';
import Register from './pages/Register';
import Bills from './pages/Bills';
import { Ledger, Payments, Reports, Settings } from './pages/Money';
import type { DeliveryMode } from './lib/billing';
import { registerDocx } from './lib/exports';
import { dateKey } from './lib/format';
import { store } from './lib/store';
import type { Customer, MonthlyRegister, Payment } from './lib/types';

export interface Actions {
  openForm(c: Customer | null): void;
  confirmDelete(c: Customer): void;
  go(p: Page): void;
  notify(message: string): void;
  run(task: () => Promise<unknown>, success?: string): Promise<boolean>;
}

function readMode(): DeliveryMode {
  try { return localStorage.getItem('balaji-mode') === 'daily' ? 'daily' : 'monthly'; } catch { return 'monthly'; }
}

export default function App() {
  const [user, setUser] = useState<{ email: string } | null>();
  // Signed-in users only see the splash briefly; the full ride plays before the login page.
  const [brief, setBrief] = useState(true), [full, setFull] = useState(true);
  useEffect(() => store.onUser(setUser), []);
  useEffect(() => { const a = setTimeout(() => setBrief(false), 1200), b = setTimeout(() => setFull(false), 3400); return () => { clearTimeout(a); clearTimeout(b); }; }, []);
  if (user === undefined || brief || (!user && full)) return <Splash />;
  return user ? <Main email={user.email} /> : <Login />;
}

/** Live monthly register for one month; undefined while loading. */
export function useRegisters(month: string, fail: (e: Error) => void) {
  const [state, setState] = useState<{ month: string; rows: MonthlyRegister[] }>();
  useEffect(() => store.registers(month, rows => setState({ month, rows }), e => { setState({ month, rows: [] }); fail(e); }), [month]);
  return state?.month === month ? state.rows : undefined;
}

/** Live registers of several months at once; a month is missing until it has loaded. */
export function useMonths(months: string[], fail: (e: Error) => void) {
  const [state, setState] = useState<Record<string, MonthlyRegister[]>>({});
  const key = [...new Set(months)].sort().join();
  useEffect(() => {
    const stops = key.split(',').filter(Boolean).map(m => store.registers(m, rows => setState(s => ({ ...s, [m]: rows })), fail));
    return () => stops.forEach(stop => stop());
  }, [key]);
  return state;
}

function HomeSkeleton() {
  return <div className="skeleton-page" role="status" aria-label="Loading">
    <div className="skeleton top" /><div className="skeleton hero" />
    <div className="brand-boxes">{[1, 2, 3, 4, 5, 6].map(n => <div className="skeleton tile" key={n} />)}</div>
    <div className="skeleton bar" />
  </div>;
}

function Main({ email }: { email: string }) {
  // The register, milk boxes and bills move to the new date by themselves at midnight.
  const [, setDay] = useState(dateKey());
  useEffect(() => {
    const check = () => setDay(dateKey());
    const t = setInterval(check, 5000);
    document.addEventListener('visibilitychange', check);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', check); };
  }, []);
  const [page, setPage] = useState<Page>('dashboard');
  const [customers, setCustomers] = useState<Customer[]>();
  const [customerLoadError, setCustomerLoadError] = useState('');
  const [customerRetry, setCustomerRetry] = useState(0);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [notice, setNotice] = useState('');
  const [sync, setSync] = useState<'synced' | 'saving' | 'error'>('synced');
  const [form, setForm] = useState<{ customer: Customer | null }>();
  const [doomed, setDoomed] = useState<Customer>();
  // The date chosen in Register, also shown by the Home milk boxes and sales. Empty means today.
  const [picked, setPicked] = useState('');
  const date = picked || dateKey(), setDate = (d: string) => setPicked(d === dateKey() ? '' : d);
  const [mode, setModeState] = useState<DeliveryMode>(readMode);
  const setMode = (m: DeliveryMode) => { setModeState(m); try { localStorage.setItem('balaji-mode', m); } catch { /* ignore */ } };
  const fail = (e: Error) => setNotice(e.message);

  useEffect(() => {
    let settled = false;
    const timeout = setTimeout(() => {
      if (settled) return;
      settled = true;
      setCustomerLoadError('Customer data is taking too long to load. Check your internet connection and Firebase access, then retry.');
    }, 15000);
    const unsubscribe = store.customers(rows => {
      settled = true;
      clearTimeout(timeout);
      setCustomerLoadError('');
      setCustomers(rows);
    }, e => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      setCustomerLoadError(e.message || 'Unable to load customer data from Firebase.');
    });
    return () => { clearTimeout(timeout); unsubscribe(); };
  }, [customerRetry]);
  useEffect(() => store.payments(setPayments, fail), []);
  useEffect(() => { if (!notice) return; const t = setTimeout(() => setNotice(''), 4000); return () => clearTimeout(t); }, [notice]);

  const actions: Actions = {
    openForm: customer => setForm({ customer }),
    confirmDelete: setDoomed,
    go: p => { setPage(p); window.scrollTo(0, 0); },
    notify: setNotice,
    async run(task, success) {
      setSync('saving');
      try { await task(); setSync('synced'); if (success) setNotice(success); return true; }
      catch (e) { setSync('error'); setNotice('Failed: ' + (e as Error).message); return false; }
    },
  };

  async function exportRegister() {
    try {
      const month = dateKey().slice(0, 7);
      const rows = await store.registersOnce(month);
      await registerDocx(customers || [], rows, month, mode);
    } catch (e) { setNotice('Word export failed: ' + (e as Error).message); }
  }

  if (customerLoadError) return <div className="skeleton-page">
    <p role="alert">{customerLoadError}</p>
    <button className="btn" onClick={() => { setCustomers(undefined); setCustomerLoadError(''); setCustomerRetry(n => n + 1); }}>Retry loading</button>
  </div>;
  if (!customers) return <HomeSkeleton />;
  const props = { customers, payments: payments.filter(p => !p.deletedAt), deletedPayments: payments.filter(p => p.deletedAt), mode, actions };

  return <Layout page={page} setPage={actions.go} email={email} demo={store.demo} sync={sync} onExport={() => void exportRegister()} onLogout={() => void store.logout()}>
    {page === 'dashboard' && <Dashboard {...props} date={date} setDate={setDate} />}
    {page === 'customers' && <Customers {...props} />}
    {page === 'register' && <Register {...props} sync={sync} date={date} setDate={setDate} />}
    {page === 'bills' && <Bills {...props} />}
    {page === 'payments' && <Payments {...props} />}
    {page === 'ledger' && <Ledger {...props} />}
    {page === 'reports' && <Reports {...props} />}
    {page === 'settings' && <Settings mode={mode} setMode={setMode} />}
    {notice && <button className="toast" role="status" onClick={() => setNotice('')}>{notice}</button>}
    {form && <CustomerForm customer={form.customer} onClose={() => setForm(undefined)} onSave={async data => {
      const ok = await actions.run(() => store.saveCustomer(data, form.customer?.id), 'Customer saved');
      if (ok) setForm(undefined);
      return ok;
    }} />}
    {doomed && <Sheet title="Delete permanently?" onClose={() => setDoomed(undefined)}>
      <p><strong>{doomed.name}</strong> and all their attendance, bills and payment history will be deleted. This cannot be undone.</p>
      <footer><button className="btn ghost" onClick={() => setDoomed(undefined)}>Keep customer</button>
        <button className="btn danger" onClick={() => { const id = doomed.id!; setDoomed(undefined); void actions.run(() => store.deleteCustomer(id), 'Customer and records deleted'); }}>Delete</button></footer>
    </Sheet>}
  </Layout>;
}
