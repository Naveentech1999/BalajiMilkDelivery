import { useEffect, useState, type ReactNode } from 'react';
import { ChevronDown, Search, X } from 'lucide-react';
import { address } from '../lib/billing';
import type { Customer } from '../lib/types';

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="field"><span>{label}</span>{children}</label>;
}
const EXAMPLES = [['customer name', 'Naveen'], ['flat number', '102'], ['apartment', 'Akash Residency']];
const HOLD = 12;
const stepsOf = ([, word]: string[]) => word.length * 2 + HOLD;
const CYCLE = EXAMPLES.reduce((sum, e) => sum + stepsOf(e), 0);
/** Placeholder that types each example, holds it, erases it and moves to the next. */
function useTypedExample(running: boolean) {
  const still = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!running || still) return;
    const timer = setInterval(() => setTick(t => (t + 1) % CYCLE), 130);
    return () => clearInterval(timer);
  }, [running, still]);
  if (still) return 'Search name, flat number, apartment';
  let step = tick, i = 0;
  while (step >= stepsOf(EXAMPLES[i])) step -= stepsOf(EXAMPLES[i++]);
  const [label, word] = EXAMPLES[i];
  const letters = Math.max(0, Math.min(step, word.length, stepsOf(EXAMPLES[i]) - step));
  return `Search ${label} "${word.slice(0, letters)}${letters < word.length ? '|' : '"'}`;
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
