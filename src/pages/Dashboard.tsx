import { useState } from 'react';
import { BarChart3 } from 'lucide-react';
import { useRegisters } from '../App';
import BrandImage from '../components/BrandImage';
import { Sheet } from '../components/ui';
import { address, calc, COMMISSION_PER_LITRE, daySummary, isBilled, SALE_BRANDS } from '../lib/billing';
import { dateKey, money, monthLabel } from '../lib/format';
import rider from '../assets/rider.png';
import type { PageProps } from './common';

const litresText = (n: number) => `${Number(n.toFixed(2))} L`;

export default function Dashboard({ customers, payments, mode, actions }: PageProps) {
  const [sales, setSales] = useState(false), [list, setList] = useState<'dates' | 'customers'>();
  const today = dateKey(), month = today.slice(0, 7), day = String(Number(today.slice(8)));
  const registers = useRegisters(month, e => actions.notify(e.message));
  const rows = registers || [];
  const active = customers.filter(c => c.active);
  const unmarked = active.filter(c => !rows.find(r => r.customerId === c.id)?.days?.[day]).length;
  const billed = active.filter(isBilled);
  // This month up to today, counting only the days marked present.
  const days = Array.from({ length: Number(day) }, (_, i) => String(i + 1));
  const everBilled = customers.filter(isBilled);
  // Attendance and milk amount of every date, newest first.
  const byDate = [...days].reverse().map(d => {
    const marks = everBilled.map(c => rows.find(r => r.customerId === c.id)?.days?.[d]?.status);
    return { d, present: marks.filter(m => m === 'delivered').length, absent: marks.filter(m => m === 'absent').length, amount: daySummary(everBilled, rows, d).amount };
  });
  const billToDate = byDate.reduce((sum, x) => sum + x.amount, 0);
  const byCustomer = everBilled.map(c => ({ c, amount: days.reduce((sum, d) => sum + daySummary([c], rows, d).amount, 0) }))
    .filter(x => x.c.active || x.amount > 0).sort((a, b) => a.c.name.localeCompare(b.c.name));
  const commissionToDate = days.reduce((s, d) => s + daySummary(customers, rows, d).litres, 0) * COMMISSION_PER_LITRE;
  const delivery = billed.reduce((s, c) => s + calc(c, month, rows.find(r => r.customerId === c.id), mode).delivery, 0);
  const paidTillNow = payments.reduce((s, p) => s + p.amount, 0);
  const paidThisMonth = payments.filter(p => p.date?.startsWith(month)).reduce((s, p) => s + p.amount, 0);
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
      <div><span>{name}</span><strong>{registers ? litresText(summary.brands[name]?.litres || 0) : <i className="skeleton line" />}</strong></div>
    </div>)}</div>
    <button className="btn wide gradient" disabled={!registers} onClick={() => setSales(true)}><BarChart3 size={18} /> Today milk sales</button>

    <div className="money-cards">
      {([
        ['Daily payment', billToDate, `Till today · today ${money(byDate[0].amount)}`, () => setList('dates')],
        ['Customers bill', billToDate, 'Each customer, without delivery', () => setList('customers')],
        ['Payments recorded', paidTillNow, `Till now · ${money(paidThisMonth)} this month`, () => actions.go('payments')],
        ['Delivery + commission', delivery + commissionToDate, `Delivery ${money(delivery)} + commission ${money(commissionToDate)}`, () => actions.go('bills')],
      ] as const).map(([title, value, note, open]) =>
        <button type="button" className="card money-card" key={title} disabled={!registers} onClick={open}>
          <small>{title}</small><strong>{registers ? money(value) : <i className="skeleton line wide" />}</strong><span>{note}</span>
        </button>)}
    </div>

    {list === 'dates' && <Sheet title="Daily payment" onClose={() => setList(undefined)}>
      <ul className="day-list">{byDate.map(x => <li key={x.d}>
        <div><b>{x.d} {monthLabel(month)}</b><small>{x.present} present · {x.absent} absent</small></div><strong>{money(x.amount)}</strong>
      </li>)}</ul>
      <p className="day-total"><span>Total till today</span><strong>{money(billToDate)}</strong></p>
    </Sheet>}

    {list === 'customers' && <Sheet title="Customers bill" onClose={() => setList(undefined)}>
      <p className="hint">{monthLabel(month)} till today, without delivery charge.</p>
      <ul className="day-list">{byCustomer.map(x => <li key={x.c.id}>
        <div><b>{x.c.name}</b><small>{address(x.c)}</small></div><strong>{money(x.amount)}</strong>
      </li>)}</ul>
      <p className="day-total"><span>All customers</span><strong>{money(billToDate)}</strong></p>
    </Sheet>}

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
