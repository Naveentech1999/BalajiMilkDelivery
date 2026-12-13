import { useEffect, useState, type ReactNode } from 'react';
import { ChevronDown, Search, X } from 'lucide-react';
import { address } from '../lib/billing';
import type { Customer } from '../lib/types';

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="field"><span>{label}</span>{children}</label>;
}
const EXAMPLE = 'Naveen';
/** Placeholder that types an example name, holds it, erases it and starts again. */
function useTypedExample(running: boolean) {
  const still = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [step, setStep] = useState(0);
  const hold = 12, total = EXAMPLE.length * 2 + hold;
  useEffect(() => {
    if (!running || still) return;
    const timer = setInterval(() => setStep(s => (s + 1) % total), 140);
    return () => clearInterval(timer);
  }, [running, still, total]);
  const letters = still ? EXAMPLE.length : Math.max(0, Math.min(step, EXAMPLE.length, total - step));
  return `Search customer name "${EXAMPLE.slice(0, letters)}${letters < EXAMPLE.length ? '|' : '"'}`;
}
export function SearchBox({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const placeholder = useTypedExample(!value);
  return <div className="search"><Search size={18} /><input type="search" aria-label="Search customers" placeholder={placeholder} value={value} onChange={e => onChange(e.target.value)} /></div>;
}
export function Empty({ children }: { children: ReactNode }) { return <p className="empty">{children}</p>; }

export function CustomerCard({ c, sub, right, open, onToggle, children }: { c: Customer; sub: string; right: ReactNode; open: boolean; onToggle: () => void; children: ReactNode }) {
  return <article className={'card customer' + (open ? ' open' : '')}>
    <button type="button" className="customer-head" aria-expanded={open} onClick={onToggle}>
      <span className="avatar">{c.name.replace(/^Sample: /, '').charAt(0).toUpperCase()}</span>
      <span className="who"><strong>{c.name}</strong><small>{address(c)}</small><em>{sub}</em></span>
      <span className="right">{right}</span>
      <ChevronDown size={18} className="chev" />
    </button>
    {open && <div className="customer-body">{children}</div>}
  </article>;
}

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [onClose]);
  return <div className="backdrop"><div className="sheet" role="dialog" aria-modal="true" aria-label={title}>
    <header><h2>{title}</h2><button type="button" className="icon" aria-label="Close" onClick={onClose}><X /></button></header>
    {children}
  </div></div>;
}

export function Stepper({ label, value, step, onChange }: { label: string; value: number; step: number; onChange: (n: number) => void }) {
  return <div className="stepper"><span>{label}</span><div>
    <button type="button" aria-label={`Less ${label}`} disabled={value <= 0} onClick={() => onChange(Math.max(0, value - step))}>−</button>
    <output>{value}</output>
    <button type="button" aria-label={`More ${label}`} onClick={() => onChange(value + step)}>+</button>
  </div></div>;
}
