import { useEffect, useMemo, useState } from 'react';
import { Download, Share2 } from 'lucide-react';
import BrandImage from './BrandImage';
import { Sheet } from './ui';
import { COMMISSION_PER_LITRE, getProducts, packetLitres, SALE_BRANDS } from '../lib/billing';
import { money } from '../lib/format';
import { saveTakenPng, shareTakenPng, takenPng } from '../lib/exports';
import type { Customer } from '../lib/types';

type Entry = { taken: string; extra: string; returned: string; rate: string };
const num = (s: string) => { const n = Number(s); return Number.isFinite(n) && n > 0 ? n : 0; };
const litresText = (n: number) => `${Number(n.toFixed(2))} L`;
const key = (date: string) => `taken-${date}`;

/** A usual price per packet for a brand, taken from the customers who buy it. */
function usualRate(brand: string, customers: Customer[]) {
  for (const c of customers) for (const p of getProducts(c)) if (p.brand === brand && p.unitPrice > 0) return String(Number((p.unit === 'packet' ? p.unitPrice : p.unitPrice * packetLitres(brand)).toFixed(2)));
  return '';
}

export default function TakenSheet({ date, customers, onClose, notify }: { date: string; customers: Customer[]; onClose: () => void; notify: (m: string) => void }) {
  const blank = useMemo(() => Object.fromEntries(SALE_BRANDS.map(b => [b, { taken: '', extra: '', returned: '', rate: usualRate(b, customers) }])) as Record<string, Entry>, [customers]);
  const [data, setData] = useState<Record<string, Entry>>(blank);
  useEffect(() => {
    try { const saved = JSON.parse(localStorage.getItem(key(date)) || 'null'); setData(saved ? { ...blank, ...saved } : blank); } catch { setData(blank); }
  }, [date, blank]);
  const set = (brand: string, field: keyof Entry, value: string) => setData(d => {
    const next = { ...d, [brand]: { ...d[brand], [field]: value.replace(/[^\d.]/g, '') } };
    try { localStorage.setItem(key(date), JSON.stringify(next)); } catch { /* ignore */ }
    return next;
  });

  const rows = SALE_BRANDS.map(name => {
    const e = data[name] || blank[name], taken = num(e.taken), extra = num(e.extra), returned = num(e.returned), net = Math.max(0, taken + extra - returned);
    return { name, e, taken, extra, returned, net, litres: net * packetLitres(name), amount: net * num(e.rate), used: taken + extra + returned > 0 };
  });
  const used = rows.filter(r => r.used);
  const litres = used.reduce((a, r) => a + r.litres, 0), amount = used.reduce((a, r) => a + r.amount, 0), commission = litres * COMMISSION_PER_LITRE;
  const dateLong = new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  async function image(share: boolean) {
    try {
      if (!used.length) throw new Error('Enter some milk first.');
      const blob = await takenPng({
        dateLabel: dateLong,
        brands: used.map(r => ({ name: r.name, taken: String(r.taken), extra: String(r.extra), returned: String(r.returned), net: String(r.net), litres: litresText(r.litres), amount: money(r.amount) })),
        totals: { litres: litresText(litres), amount: money(amount), commissionLabel: `Commission (${litresText(litres)} × ₹${COMMISSION_PER_LITRE})`, commission: money(commission), net: money(amount - commission) },
      });
      if (share && await shareTakenPng(blob, date)) return;
      await saveTakenPng(blob, date);
    } catch (e) { notify((e as Error).message); }
  }

  return <Sheet title="Milk taken & returned" onClose={onClose}>
    <p className="hint">{dateLong}. Enter packets for each brand. Saved on this phone.</p>
    {rows.map(r => <section className="sale-card" key={r.name} aria-label={r.name}>
      <header><BrandImage brand={r.name} /><h3>{r.name}</h3><div><strong>{money(r.amount)}</strong><small>{r.net} packets · {litresText(r.litres)}</small></div></header>
      <div className="taken-grid">
        {([['taken', 'Taken'], ['extra', 'Extra'], ['returned', 'Return'], ['rate', 'Rate ₹']] as const).map(([f, label]) =>
          <label key={f}><span>{label}</span><input inputMode="decimal" aria-label={`${r.name} ${label}`} value={r.e[f]} placeholder="0" onChange={e => set(r.name, f, e.target.value)} /></label>)}
      </div>
    </section>)}
    <dl className="sale-totals">
      <dt>Total litres</dt><dd>{litresText(litres)}</dd>
      <dt>Total amount</dt><dd>{money(amount)}</dd>
      <dt className="minus">Commission ({litresText(litres)} × ₹{COMMISSION_PER_LITRE})</dt><dd className="minus">− {money(commission)}</dd>
      <dt className="net">Amount after commission</dt><dd className="net">{money(amount - commission)}</dd>
    </dl>
    <div className="row">
      <button className="btn ghost small grow" onClick={() => void image(false)}><Download size={15} /> Save image (PNG)</button>
      <button className="btn gradient small grow" onClick={() => void image(true)}><Share2 size={15} /> Share image</button>
    </div>
  </Sheet>;
}
