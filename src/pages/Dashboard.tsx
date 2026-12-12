import { useState } from 'react';
import { Check, Plus, X } from 'lucide-react';
import { useRegisters } from '../App';
import MilkArt from '../components/MilkArt';
import { Empty } from '../components/ui';
import { calc, daySummary, getProducts, unitLabel } from '../lib/billing';
import { dateKey, money, monthLabel } from '../lib/format';
import { store } from '../lib/store';
import type { Customer, DayEntry } from '../lib/types';
import rider from '../assets/rider.png';
import type { PageProps } from './common';

const BASE = ['Heritage', 'Vijaya', 'Amul', 'Jersey'];

export default function Dashboard({ customers, payments, mode, actions }: PageProps) {
  const [brand, setBrand] = useState('All');
  const today = dateKey(), month = today.slice(0, 7), day = String(Number(today.slice(8)));
  const registers = useRegisters(month, e => actions.notify(e.message));
  const rows = registers || [];
  const active = customers.filter(c => c.active);
  const entry = (c: Customer) => rows.find(r => r.customerId === c.id)?.days?.[day];
  const bill = (c: Customer) => calc(c, month, rows.find(r => r.customerId === c.id), mode).total;
  const total = active.reduce((s, c) => s + bill(c), 0);
  const paid = payments.filter(p => p.date?.startsWith(month)).reduce((s, p) => s + p.amount, 0);
  const summary = daySummary(active, rows, day);
  const brands = [...new Set([...BASE, ...active.flatMap(c => getProducts(c).map(p => p.brand || 'Other'))])];
  const shown = active.filter(c => brand === 'All' || getProducts(c).some(p => (p.brand || 'Other') === brand));
  const pending = registers ? shown.filter(c => !entry(c)) : [];
  const mark = (c: Customer, status: DayEntry['status']) => void actions.run(() => store.setDay(c.id!, month, day, { extraQuantity: 0, returnedPackets: 0, ...entry(c), status, deliveredQuantity: status === 'delivered' ? c.dailyQuantity : 0 }));
  const head = (title: string, link: string, onClick: () => void) => <div className="row between section"><h2>{title}</h2><button className="btn text small link" onClick={onClick}>{link}</button></div>;

  return <>
    <section className="banner">
      <img src={rider} alt="Milk delivery rider on a scooter" />
      <div><h1>Fresh milk<br /><em>every morning!</em></h1><p>{registers ? `${active.length - active.filter(c => !entry(c)).length} of ${active.length} marked today` : 'Loading today…'}</p>
        <button className="cta" onClick={() => actions.go('register')}>DELIVER NOW</button></div>
    </section>

    {head('Categories', 'See All', () => actions.go('customers'))}
    <div className="scroller chips">{['All', ...brands].map(b => <button key={b} className={brand === b ? 'on' : ''} aria-pressed={brand === b} onClick={() => setBrand(b)}>
      <MilkArt brand={b} unit={b === 'All' ? 'packet' : 'litre'} size={40} /><span>{b}</span></button>)}</div>

    {head('Pending today', 'Register', () => actions.go('register'))}
    {pending.length ? <div className="scroller">{pending.map(c => { const p = getProducts(c)[0]; return <div className="card again" key={c.id}>
      <MilkArt brand={p.brand} unit={p.unit} size={46} /><div><strong>{c.name}</strong><small>{c.apartment || c.address} · {money(p.dailyQuantity * p.unitPrice)}</small></div>
      <button className="round soft" aria-label={`Mark ${c.name} absent`} onClick={() => mark(c, 'absent')}><X size={16} /></button>
      <button className="round" aria-label={`Mark ${c.name} present`} onClick={() => mark(c, 'delivered')}><Check size={16} /></button>
    </div>; })}</div> : <p className="card done">{!registers ? 'Loading…' : shown.length ? 'Everyone here is marked for today.' : 'No customers here yet.'}</p>}

    {head('This month', 'Bills', () => actions.go('bills'))}
    <div className="scroller">
      {[[`${monthLabel(month)} billing`, money(total), `${active.length} active customers`], ['Collected', money(paid), 'Payments received'], ['Outstanding', money(Math.max(0, total - paid)), 'Estimate']].map(([k, v, n]) =>
        <div className="deal" key={k}><small>{k}</small><strong>{v}</strong><span>{n}</span></div>)}
    </div>

    <div className="row between section"><h2>Milk by brand today</h2><span className="pill">{summary.litres.toFixed(2)} L · {money(summary.amount)}</span></div>
    <div className="scroller">{[...new Set([...BASE, ...Object.keys(summary.brands)])].map(name => { const b = summary.brands[name]; return <div className="card shop" key={name}>
      <div className="shot"><span>{(b?.litres || 0).toFixed(2)} L</span><MilkArt brand={name} size={68} /></div>
      <strong>{name}</strong><small>{b ? Object.entries(b.types).map(([t, l]) => `${t} ${l.toFixed(2)} L`).join(' · ') : 'No deliveries yet'}</small><small>{money(b?.amount || 0)}</small>
    </div>; })}</div>

    {head(brand === 'All' ? 'Your customers' : `${brand} customers`, 'See All', () => actions.go('customers'))}
    <div className="grid-cards">{shown.map((c, i) => { const p = getProducts(c)[0], x = entry(c); return <article className="card item" key={c.id} style={{ animationDelay: `${Math.min(i, 8) * 60}ms` }}>
      <strong>{c.name}</strong><span className="price">{money(bill(c))}</span>
      <MilkArt brand={p.brand} unit={p.unit} size={84} />
      <small>{getProducts(c).map(q => `${q.dailyQuantity} ${unitLabel(q.unit, q.dailyQuantity)} ${q.brand}`).join(' + ')}</small>
      <div className="row between"><small>{x ? (x.status === 'absent' ? 'Absent' : 'Delivered') : c.apartment || 'Pending'}</small>
        <button className={'round' + (x?.status === 'absent' ? ' bad' : x ? ' soft' : '')} aria-label={x?.status === 'delivered' ? `${c.name} is delivered` : `Mark ${c.name} present`} onClick={() => mark(c, 'delivered')}>{x?.status === 'delivered' ? <Check size={17} /> : x ? <X size={17} /> : <Plus size={17} />}</button></div>
    </article>; })}</div>
    {!shown.length && <Empty>No customers in this category.</Empty>}
    <button className="btn wide ghost" onClick={() => actions.openForm(null)}><Plus size={17} /> Add customer</button>
  </>;
}
