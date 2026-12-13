import { useState } from 'react';
import { BarChart3 } from 'lucide-react';
import { useRegisters } from '../App';
import BrandImage from '../components/BrandImage';
import { Sheet } from '../components/ui';
import { calc, COMMISSION_PER_LITRE, daySummary, isBilled, SALE_BRANDS } from '../lib/billing';
import { dateKey, money, monthLabel } from '../lib/format';
import rider from '../assets/rider.png';
import type { PageProps } from './common';

const litresText = (n: number) => `${Number(n.toFixed(2))} L`;

export default function Dashboard({ customers, payments, mode, actions }: PageProps) {
  const [sales, setSales] = useState(false);
  const today = dateKey(), month = today.slice(0, 7), day = String(Number(today.slice(8)));
  const registers = useRegisters(month, e => actions.notify(e.message));
  const rows = registers || [];
  const active = customers.filter(c => c.active);
  const unmarked = active.filter(c => !rows.find(r => r.customerId === c.id)?.days?.[day]).length;
  const billed = active.filter(isBilled);
  const total = billed.reduce((s, c) => s + calc(c, month, rows.find(r => r.customerId === c.id), mode).total, 0);
  const paid = payments.filter(p => p.date?.startsWith(month)).reduce((s, p) => s + p.amount, 0);
  const summary = daySummary(active, rows, day);
  // The main brands always show; any other brand appears only when it was delivered.
  const brands = [...new Set([...SALE_BRANDS, ...Object.keys(summary.brands).filter(name => summary.brands[name].litres > 0)])];
  const commission = summary.litres * COMMISSION_PER_LITRE;

  return <>
    <section className="banner">
      <span className="rider"><img src={rider} alt="Milk delivery rider on a scooter" /></span>
      <div><h1>Fresh milk<br /><em>every morning!</em></h1><p>{registers ? `${active.length - unmarked} of ${active.length} marked today` : 'Loading today…'}</p>
        <button className="cta" onClick={() => actions.go('register')}>DELIVER NOW</button></div>
    </section>

    <h2>Today's milk</h2>
    <div className="brand-boxes">{brands.map(name => <div className="card box" key={name}>
      <BrandImage brand={name} />
      <div><span>{name}</span><strong>{registers ? litresText(summary.brands[name]?.litres || 0) : '…'}</strong></div>
    </div>)}</div>
    <button className="btn wide gradient" disabled={!registers} onClick={() => setSales(true)}><BarChart3 size={18} /> Today milk sales</button>

    <div className="row between section"><h2>This month</h2><button className="btn text small link" onClick={() => actions.go('bills')}>Bills</button></div>
    <div className="scroller">
      {[[`${monthLabel(month)} billing`, money(total), `${billed.length} customers billed`], ['Collected', money(paid), 'Payments received'], ['Outstanding', money(Math.max(0, total - paid)), 'Estimate']].map(([k, v, n]) =>
        <div className="deal" key={k}><small>{k}</small><strong>{v}</strong><span>{n}</span></div>)}
    </div>

    {sales && <Sheet title="Today milk sales" onClose={() => setSales(false)}>
      {brands.map(name => {
        const sale = summary.brands[name], types = Object.entries(sale?.types || {}).sort(([a], [b]) => a.localeCompare(b));
        return <section className="sale-card" key={name} aria-label={name}>
          <header><BrandImage brand={name} /><h3>{name}</h3><div><strong>{money(sale?.amount || 0)}</strong><small>{litresText(sale?.litres || 0)}</small></div></header>
          {types.length > 0 && <ul>{types.map(([type, t]) => <li key={type}><b>{type}</b><span>{litresText(t.litres)}</span><strong>{money(t.amount)}</strong></li>)}</ul>}
        </section>;
      })}
      <dl className="sale-totals">
        <dt>Total litres</dt><dd>{litresText(summary.litres)}</dd>
        <dt>Total amount</dt><dd>{money(summary.amount)}</dd>
        <dt className="minus">Commission ({litresText(summary.litres)} × ₹{COMMISSION_PER_LITRE})</dt><dd className="minus">− {money(commission)}</dd>
        <dt className="net">Amount after commission</dt><dd className="net">{money(summary.amount - commission)}</dd>
      </dl>
      {unmarked > 0 && <p className="hint">{unmarked} customer{unmarked === 1 ? ' is' : 's are'} not marked yet, so not counted.</p>}
    </Sheet>}
  </>;
}
