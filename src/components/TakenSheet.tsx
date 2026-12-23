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

const titleCase = (t: string) => { const s = (t || '').trim() || 'Milk'; return s.length <= 3 ? s.toUpperCase() : s.charAt(0).toUpperCase() + s.slice(1).toLowerCase(); };

/** Every milk type a brand has, with a usual price per litre taken from the customers who buy it. */
function lines(customers: Customer[]) {
  const out: { id: string; brand: string; type: string; rate: string }[] = [];
  for (const brand of SALE_BRANDS) {
    const seen = new Map<string, string>();
    for (const c of customers) for (const p of getProducts(c)) {
      if (p.brand !== brand) continue;
      const t = titleCase(p.milkType), perLitre = p.unit === 'packet' ? p.unitPrice / packetLitres(brand) : p.unitPrice;
      if (!seen.has(t) || (!seen.get(t) && perLitre > 0)) seen.set(t, perLitre > 0 ? String(Number(perLitre.toFixed(2))) : '');
    }
    if (!seen.size) seen.set('Milk', '');
    for (const [type, rate] of seen) out.push({ id: `${brand}|${type}`, brand, type, rate });
  }
  return out;
}

export default function TakenSheet({ date, customers, onClose, notify }: { date: string; customers: Customer[]; onClose: () => void; notify: (m: string) => void }) {
  const all = useMemo(() => lines(customers), [customers]);
  const blank = useMemo(() => Object.fromEntries(all.map(l => [l.id, { taken: '', extra: '', returned: '', rate: l.rate }])) as Record<string, Entry>, [all]);
  const [data, setData] = useState<Record<string, Entry>>(blank);
  useEffect(() => {
    try { const saved = JSON.parse(localStorage.getItem(key(date)) || 'null'); setData(saved ? { ...blank, ...saved } : blank); } catch { setData(blank); }
  }, [date, blank]);
  const set = (id: string, field: keyof Entry, value: string) => setData(d => {
    const next = { ...d, [id]: { ...(d[id] || blank[id]), [field]: value.replace(/[^\d.]/g, '') } };
    try { localStorage.setItem(key(date), JSON.stringify(next)); } catch { /* ignore */ }
    return next;
  });

  const rows = all.map(l => {
    const e = data[l.id] || blank[l.id], taken = num(e.taken), extra = num(e.extra), returned = num(e.returned), net = Math.max(0, taken + extra - returned), litres = net * packetLitres(l.brand);
    return { ...l, e, taken, extra, returned, net, litres, amount: litres * num(e.rate), used: taken + extra + returned > 0 };
  });
  const brands = SALE_BRANDS.map(name => {
    const types = rows.filter(r => r.brand === name);
    const net = types.reduce((a, r) => a + r.net, 0), litres = types.reduce((a, r) => a + r.litres, 0), amount = types.reduce((a, r) => a + r.amount, 0);
    return { name, types, net, litres, amount, used: types.some(r => r.used) };
  });
  const used = brands.filter(b => b.used);
  const litres = used.reduce((a, r) => a + r.litres, 0), amount = used.reduce((a, r) => a + r.amount, 0), commission = litres * COMMISSION_PER_LITRE;
  const dateLong = new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  async function image(share: boolean) {
    try {
      if (!used.length) throw new Error('Enter some milk first.');
      const blob = await takenPng({
        dateLabel: dateLong,
        brands: used.map(b => ({ name: b.name, net: String(b.net), litres: litresText(b.litres), amount: money(b.amount),
          types: b.types.filter(r => r.used).map(r => ({ type: r.type, taken: String(r.taken), extra: String(r.extra), returned: String(r.returned), net: String(r.net), litres: litresText(r.litres), rate: String(num(r.e.rate)), amount: money(r.amount) })) })),
        totals: { litres: litresText(litres), amount: money(amount), commissionLabel: `Commission (${litresText(litres)} × ₹${COMMISSION_PER_LITRE})`, commission: money(commission), net: money(amount - commission) },
      });
      if (share && await shareTakenPng(blob, date)) return;
      await saveTakenPng(blob, date);
    } catch (e) { notify((e as Error).message); }
  }

  return <Sheet title="Milk taken & returned" onClose={onClose}>
    <p className="hint">{dateLong}. Enter packets for each milk type. Rate is per litre and can be edited. Saved on this phone.</p>
    {brands.map(b => <section className="sale-card" key={b.name} aria-label={b.name}>
      <header><BrandImage brand={b.name} /><h3>{b.name}</h3><div><strong>{money(b.amount)}</strong><small>{b.net} packets · {litresText(b.litres)}</small></div></header>
      {b.types.map(r => <div className="taken-type" key={r.id}>
        <b>{r.type}<small>{r.net} pkt · {litresText(r.litres)} · {money(r.amount)}</small></b>
        <div className="taken-grid">
          {([['taken', 'Taken'], ['extra', 'Extra'], ['returned', 'Return'], ['rate', 'Rate ₹/L']] as const).map(([f, label]) =>
            <label key={f}><span>{label}</span><input inputMode="decimal" aria-label={`${b.name} ${r.type} ${label}`} value={r.e[f]} placeholder="0" onChange={e => set(r.id, f, e.target.value)} /></label>)}
        </div>
      </div>)}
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
