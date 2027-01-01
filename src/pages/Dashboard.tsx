import { useState } from 'react';
import { BarChart3, Download, Share2, Undo2 } from 'lucide-react';
import { useRegisters } from '../App';
import BrandImage from '../components/BrandImage';
import { Sheet } from '../components/ui';
import { address, calc, COMMISSION_PER_LITRE, daySummary, isBilled, SALE_BRANDS, startedBy } from '../lib/billing';
import { salesPng, saveSalesPng, shareSalesPng } from '../lib/exports';
import TakenSheet from '../components/TakenSheet';
import { dateKey, money, monthLabel } from '../lib/format';
import CountUp from '../components/CountUp';
import HomeBanner from '../components/HomeBanner';
import type { DateProps, PageProps } from './common';

const shortDate = (key: string) => new Date(`${key}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
const litresText = (n: number) => `${Number(n.toFixed(2))} L`;

export default function Dashboard({ customers, mode, actions, date, setDate }: PageProps & DateProps) {
  const [sales, setSales] = useState(false), [taken, setTaken] = useState(false), [list, setList] = useState<'dates' | 'customers'>();
  const today = dateKey(), month = today.slice(0, 7), day = String(Number(today.slice(8)));
  const registers = useRegisters(month, e => actions.notify(e.message));
  const rows = registers || [];
  // The milk boxes and sales follow the date chosen in Register.
  const isToday = date === today, pickedDay = String(Number(date.slice(8)));
  const pickedRegisters = useRegisters(date.slice(0, 7), e => actions.notify(e.message));
  const pickedRows = pickedRegisters || [];
  const active = customers.filter(c => c.active);
  const unmarked = active.filter(c => !rows.find(r => r.customerId === c.id)?.days?.[day]).length;
  const pickedUnmarked = active.filter(c => startedBy(c, date) && !pickedRows.find(r => r.customerId === c.id)?.days?.[pickedDay]).length;
  const todayLitres = daySummary(active, rows, day).litres;
  const billed = active.filter(isBilled);
  // This month up to today, counting only the days marked present.
  const days = Array.from({ length: Number(day) }, (_, i) => String(i + 1));
  // The same people as the milk sales of that date, so both always show the same amount.
  const soldTo = (d: string) => (d === day ? active : customers);
  // Every date, newest first: the full milk sale of everyone and the commission that comes off it.
  const byDate = [...days].reverse().map(d => {
    const list = soldTo(d), marks = list.map(c => rows.find(r => r.customerId === c.id)?.days?.[d]?.status), s = daySummary(list, rows, d);
    return { d, present: marks.filter(m => m === 'delivered').length, absent: marks.filter(m => m === 'absent').length, sale: s.amount, commission: s.litres * COMMISSION_PER_LITRE, items: s.itemsAmount };
  });
  const sum = (list: number[]) => list.reduce((n, x) => n + x, 0);
  const saleToDate = sum(byDate.map(x => x.sale)), commissionToDate = sum(byDate.map(x => x.commission)), paidToDate = saleToDate - commissionToDate;
  const byCustomer = customers.filter(isBilled).map(c => ({ c, amount: sum(days.filter(d => soldTo(d).includes(c)).map(d => { const s = daySummary([c], rows, d); return s.amount + s.itemsAmount; })) }))
    .filter(x => x.c.active || x.amount > 0).sort((a, b) => a.c.name.localeCompare(b.c.name));
  const billToDate = sum(byCustomer.map(x => x.amount));
  const delivery = billed.reduce((s, c) => s + calc(c, month, rows.find(r => r.customerId === c.id), mode).delivery, 0);
  // A past date also counts customers who have been paused since.
  const summary = daySummary(isToday ? active : customers, pickedRows, pickedDay);
  // The main brands always show; any other brand appears only when it was delivered.
  const brands = [...new Set([...SALE_BRANDS, ...Object.keys(summary.brands).filter(name => summary.brands[name].litres > 0)])];
  const commission = summary.litres * COMMISSION_PER_LITRE;
  async function makeImage(share: boolean) {
    try {
      const blob = await salesPng({
        dateLabel: new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), litres: litresText(summary.litres),
        brands: brands.filter(n => (summary.brands[n]?.litres || 0) > 0).map(n => ({ name: n, litres: litresText(summary.brands[n].litres), amount: money(summary.brands[n].amount),
          types: Object.entries(summary.brands[n].types).filter(([, t]) => t.litres > 0).sort(([a], [b]) => a.localeCompare(b)).map(([name, t]) => ({ name, litres: litresText(t.litres), amount: money(t.amount) })) })),
        items: Object.entries(summary.items).map(([name, it]) => ({ name, qty: String(it.qty), amount: money(it.amount) })), itemsAmount: money(summary.itemsAmount),
        totalAmount: money(summary.amount), commissionLabel: `Commission (${litresText(summary.litres)} × ₹${COMMISSION_PER_LITRE})`, commission: money(commission), net: money(summary.amount - commission),
      });
      if (share && await shareSalesPng(blob, date)) return;
      await saveSalesPng(blob, date);
    } catch (e) { actions.notify((e as Error).message); }
  }

  return <>
    <HomeBanner ready={!!registers} done={active.length - unmarked} total={active.length} onOpen={() => actions.go('register')} onSales={() => setSales(true)} onBills={() => actions.go('bills')} onCustomers={() => actions.go('customers')} />

    <div className="row between"><h2>{isToday ? "Today's milk" : `Milk on ${shortDate(date)}`}</h2>
      {!isToday && <button className="btn small" onClick={() => setDate(today)}>Show today</button>}</div>
    <div className="brand-boxes">{brands.map(name => <div className={`card box${pickedRegisters && summary.brands[name]?.litres ? ' has' : ''}`} key={name}>
      <BrandImage brand={name} />
      <div><span>{name}</span><strong>{pickedRegisters ? <CountUp value={summary.brands[name]?.litres || 0} format={litresText} /> : <i className="skeleton line" />}</strong></div>
    </div>)}</div>
    <button className="btn wide gradient" disabled={!pickedRegisters} onClick={() => setSales(true)}><BarChart3 size={18} /> {isToday ? 'Today milk sales' : `${shortDate(date)} milk sales`}</button>
    <button className="btn wide gradient" disabled={!pickedRegisters} onClick={() => setTaken(true)}><Undo2 size={18} /> Milk taken &amp; returned</button>
    <div className="money-cards">
      {([
        ['Daily payment', paidToDate, `After commission · today ${money(byDate[0].sale - byDate[0].commission)}`, () => setList('dates')],
        ['Customers bill', billToDate, 'Each customer, without delivery', () => setList('customers')],
        ['Delivery charges', delivery, `All customers, ${monthLabel(month)}`, () => actions.go('bills')],
        ['Commission', commissionToDate, `Till today · today ${money(todayLitres * COMMISSION_PER_LITRE)}`, () => setSales(true)],
      ] as const).map(([title, value, note, open]) =>
        <button type="button" className="card money-card" key={title} disabled={!registers} onClick={open}>
          <small>{title}</small><strong>{registers ? <CountUp value={value} format={money} /> : <i className="skeleton line wide" />}</strong><span>{note}</span>
        </button>)}
    </div>

    {list === 'dates' && <Sheet title="Daily payment" onClose={() => setList(undefined)}>
      <p className="hint">Milk sales of each day after commission (₹{COMMISSION_PER_LITRE} a litre), for all customers.</p>
      <ul className="day-list">{byDate.map(x => <li key={x.d}>
        <div><b>{x.d} {monthLabel(month)}</b><small>{x.present} present · {x.absent} absent</small><small>Sale {money(x.sale)} − commission {money(x.commission)}{x.items > 0 && ` · other items ${money(x.items)}`}</small></div><strong>{money(x.sale - x.commission)}</strong>
      </li>)}</ul>
      <p className="day-total"><span>After commission</span><strong>{money(paidToDate)}</strong></p>
    </Sheet>}

    {list === 'customers' && <Sheet title="Customers bill" onClose={() => setList(undefined)}>
      <p className="hint">{monthLabel(month)} till today, without delivery charge. Tea Point, watchmen, KBR 1 and KBR 2 are not in this list.</p>
      <ul className="day-list">{byCustomer.map(x => <li key={x.c.id}>
        <div><b>{x.c.name}</b><small>{address(x.c)}</small></div><strong>{money(x.amount)}</strong>
      </li>)}</ul>
      <p className="day-total"><span>All customers</span><strong>{money(billToDate)}</strong></p>
    </Sheet>}

    {taken && <TakenSheet date={date} customers={customers} onClose={() => setTaken(false)} notify={actions.notify} />}
    {sales && <Sheet title={isToday ? 'Today milk sales' : `${shortDate(date)} milk sales`} onClose={() => setSales(false)}>
      <input type="date" className="sale-date" aria-label="Sales date" value={date} onChange={e => { if (e.target.value) setDate(e.target.value); }} />
      {!pickedRegisters && <p className="hint">Loading…</p>}
      {brands.map(name => {
        const sale = summary.brands[name], types = Object.entries(sale?.types || {}).sort(([a], [b]) => a.localeCompare(b));
        return <section className="sale-card" key={name} aria-label={name}>
          <header><BrandImage brand={name} /><h3>{name}</h3><div><strong>{money(sale?.amount || 0)}</strong><small>{litresText(sale?.litres || 0)}</small></div></header>
          {types.length > 0 && <ul>{types.map(([type, t]) => <li key={type}><b>{type}</b><span>{litresText(t.litres)}</span><strong>{money(t.amount)}</strong></li>)}</ul>}
        </section>;
      })}
      {Object.keys(summary.items).length > 0 && <section className="sale-card" aria-label="Other items">
        <header><h3>Other items</h3><div><strong>{money(summary.itemsAmount)}</strong><small>not in milk totals</small></div></header>
        <ul>{Object.entries(summary.items).map(([name, item]) => <li key={name}><b>{name}</b><span>× {item.qty}</span><strong>{money(item.amount)}</strong></li>)}</ul>
      </section>}
      <dl className="sale-totals">
        <dt>Total litres</dt><dd>{litresText(summary.litres)}</dd>
        <dt>Total amount</dt><dd>{money(summary.amount)}</dd>
        <dt className="minus">Commission ({litresText(summary.litres)} × ₹{COMMISSION_PER_LITRE})</dt><dd className="minus">− {money(commission)}</dd>
        <dt className="net">Amount after commission</dt><dd className="net">{money(summary.amount - commission)}</dd>
      </dl>
      {pickedRegisters && <div className="row">
        <button className="btn ghost small grow" onClick={() => void makeImage(false)}><Download size={15} /> Save image (PNG)</button>
        <button className="btn gradient small grow" onClick={() => void makeImage(true)}><Share2 size={15} /> Share image</button>
      </div>}
      {pickedRegisters && pickedUnmarked > 0 && <p className="hint">{pickedUnmarked} customer{pickedUnmarked === 1 ? ' is' : 's are'} not marked yet, so not counted.</p>}
    </Sheet>}
  </>;
}
