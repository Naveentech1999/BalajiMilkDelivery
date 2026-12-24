import { FestiveBanner, Lights, greeting, isFestive, setEffects, useEffectsOn } from './Festive';
import { isDark, setTheme } from '../lib/theme';
import { useEffect, useState, type ReactNode } from 'react';
import { BarChart3, Bell, BookOpen, CalendarCheck, FileText, Home, LogOut, Moon, Snowflake, Sun, ReceiptIndianRupee, Settings, Users, Wallet } from 'lucide-react';
import { Sheet } from './ui';
import Wordmark from './Wordmark';

export const PAGES = {
  dashboard: ['Home', Home], customers: ['People', Users], register: ['Register', CalendarCheck], bills: ['Bills', ReceiptIndianRupee],
  payments: ['Payments', Wallet], ledger: ['Ledger', BookOpen], reports: ['Reports', BarChart3], settings: ['Settings', Settings],
} as const;
export type Page = keyof typeof PAGES;
const ids = Object.keys(PAGES) as Page[];
const TABS = ids.slice(0, 5);

export default function Layout({ page, setPage, email, demo, sync, onExport, onLogout, children }: {
  page: Page; setPage: (p: Page) => void; email: string; demo: boolean; sync: 'synced' | 'saving' | 'error'; onExport: () => void; onLogout: () => void; children: ReactNode;
}) {
  const [more, setMore] = useState(false);
  const [dark, setDark] = useState(isDark());
  const fx = useEffectsOn();
  useEffect(() => { const on = isFestive() && fx; if (on) document.documentElement.setAttribute('data-fest', '1'); else document.documentElement.removeAttribute('data-fest'); }, [fx]);
  useEffect(() => { const f = () => setDark(isDark()); window.addEventListener('themechange', f); return () => window.removeEventListener('themechange', f); }, []);
  const go = (p: Page) => { setPage(p); setMore(false); };
  const link = (p: Page) => { const [label, Icon] = PAGES[p]; return <button key={p} className={page === p ? 'active' : ''} aria-current={page === p ? 'page' : undefined} onClick={() => go(p)}><Icon size={21} /><span>{label}</span></button>; };
  const status = sync === 'saving' ? 'Syncing…' : sync === 'error' ? 'Sync failed' : demo ? 'Demo · sample data' : 'Saved to cloud';
  const account = <>
    <p className="account">{demo ? 'Demo mode · sample data only' : email}<small>{status}</small></p>
    <button onClick={() => { setMore(false); onExport(); }}><FileText size={20} /><span>Download Word register</span></button>
    <button onClick={onLogout}><LogOut size={20} /><span>Sign out</span></button>
  </>;
  return <div className="shell">
    <aside><div className="brand"><Wordmark /></div><nav>{ids.map(link)}</nav><div className="menu">{account}</div></aside>
    <header className={`topbar${isFestive() && fx ? ' fest' : ''}`}>
      <Lights />
      <button className="profile" aria-label="Menu and account" onClick={() => setMore(true)}>{email.includes('@') ? email[0].toUpperCase() : 'NB'}</button>
      <div><small>{greeting() ? `${new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} · ${greeting()}` : new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</small><strong>Balaji Milk Delivery</strong><span className="sr" role="status">{status}</span></div>
      {isFestive() && <button className={`bell fx-btn${fx ? ' on' : ''}`} aria-label={fx ? 'Turn off snow and Santa' : 'Show snow and Santa'} aria-pressed={fx} onClick={() => setEffects(!fx)}><Snowflake size={19} /></button>}
      <button className="bell" aria-label="Switch light or dark mode" onClick={() => setTheme(isDark() ? 'light' : 'dark')}>{dark ? <Sun size={19} /> : <Moon size={19} />}</button>
      <button className="bell" aria-label="Open today's register" onClick={() => go('register')}><Bell size={19} /></button>
      {isFestive() && fx && <FestiveBanner embedded />}
    </header>
    <main key={page}>{children}</main>
    <nav className="tabs">{TABS.map(link)}</nav>
    {more && <Sheet title="Menu" onClose={() => setMore(false)}><div className="menu">{ids.slice(5).map(link)}{account}</div></Sheet>}
  </div>;
}
