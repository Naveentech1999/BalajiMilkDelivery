import { useState } from 'react';
import { BarChart3, Download, Share2, Undo2 } from 'lucide-react';
import { useRegisters } from '../App';
import BrandImage from '../components/BrandImage';
import { Sheet } from '../components/ui';
import { address, calc, COMMISSION_PER_LITRE, daySummary, dayTakenReturned, isBilled, SALE_BRANDS, startedBy } from '../lib/billing';
import { salesPng, saveSalesPng, shareSalesPng, saveTakenPng, shareTakenPng, takenPng } from '../lib/exports';
import { dateKey, money, monthLabel } from '../lib/format';
import rider from '../assets/rider.png';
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
  const everBilled = customers.filter(isBilled);
  // What customers owe for one day: milk plus any extra items.
  const billOf = (list: typeof customers, d: string) => { const s = daySummary(list, rows, d); return s.amount + s.itemsAmount; };
  // Attendance and milk amount of every date, newest first.
  const byDate = [...days].reverse().map(d => {
    const marks = everBilled.map(c => rows.find(r => r.customerId === c.id)?.days?.[d]?.status);
    return { d, present: marks.filter(m => m === 'delivered').length, absent: marks.filter(m => m === 'absent').length, amount: billOf(everBilled, d) };
  });
  const billToDate = byDate.reduce((sum, x) => sum + x.amount, 0);
  const byCustomer = everBilled.map(c => ({ c, amount: days.reduce((sum, d) => sum + billOf([c], d), 0) }))
    .filter(x => x.c.active || x.amount > 0).sort((a, b) => a.c.name.localeCompare(b.c.name));
  const commissionToDate = days.reduce((s, d) => s + daySummary(customers, rows, d).litres, 0) * COMMISSION_PER_LITRE;
  const delivery = billed.reduce((s, c) => s + calc(c, month, rows.find(r => r.customerId === c.id), mode).delivery, 0);
  // A past date also counts customers who have been paused since.
  const summary = daySummary(isToday ? active : customers, pickedRows, pickedDay);
  // The main brands always show; any other brand appears only when it was delivered.
  const brands = [...new Set([...SALE_BRANDS, ...Object.keys(summary.brands).filter(name => summary.brands[name].litres > 0)])];
  const commission = summary.litres * COMMISSION_PER_LITRE;
  const tr = dayTakenReturned(isToday ? active : customers, pickedRows, pickedDay);
  const trBrands = Object.entries(tr.brands).filter(([, b]) => b.takenL > 0).map(([name, b]) => ({ name, taken: litresText(b.takenL), returned: litresText(b.returnedL), sold: litresText(b.takenL - b.returnedL), amount: money(b.takenAmt - b.returnedAmt) }));
  const dateLong = new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  async function takenImage(share: boolean) {
    try {
      const t = tr.total;
      const blob = await takenPng({ dateLabel: dateLong, brands: trBrands, totals: { taken: litresText(t.takenL), returned: litresText(t.returnedL), sold: litresText(t.takenL - t.returnedL), takenAmt: money(t.takenAmt), returnedAmt: money(t.returnedAmt), soldAmt: money(t.takenAmt - t.returnedAmt) } });
      if (share && await shareTakenPng(blob, date)) return;
      await saveTakenPng(blob, date);
    } catch (e) { actions.notify((e as Error).message); }
  }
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
    <section className="banner">
      <span className="rider"><img src={rider} alt="Milk delivery rider on a scooter" /></span>
      <div><h1>Fresh milk<br /><em>every morning!</em></h1><p>{registers ? `${active.length - unmarked} of ${active.length} marked today` : 'Loading today…'}</p>
        <button className="cta" onClick={() => actions.go('register')}>DELIVER NOW</button></div>
    </section>

    <div className="row between"><h2>{isToday ? "Today's milk" : `Milk on ${shortDate(date)}`}</h2>
      {!isToday && <button className="btn small" onClick={() => setDate(today)}>Show today</button>}</div>
    <div className="brand-boxes">{brands.map(name => <div className="card box" key={name}>
      <BrandImage brand={name} />
      <div><span>{name}</span><strong>{pickedRegisters ? litresText(summary.brands[name]?.litres || 0) : <i className="skeleton line" />}</strong></div>
    </div>)}</div>
    <button className="btn wide gradient" disabled={!pickedRegisters} onClick={() => setSales(true)}><BarChart3 size={18} /> {isToday ? 'Today milk sales' : `${shortDate(date)} milk sales`}</button>
    <button className="btn wide" disabled={!pickedRegisters} onClick={() => setTaken(true)}><Undo2 size={18} /> Milk taken &amp; returned</button>
    <div className="money-cards">
      {([
        ['Daily payment', billToDate, `Till today · today ${money(byDate[0].amount)}`, () => setList('dates')],
        ['Customers bill', billToDate, 'Each customer, without delivery', () => setList('customers')],
        ['Delivery charges', delivery, `All customers, ${monthLabel(month)}`, () => actions.go('bills')],
        ['Commission', commissionToDate, `Till today · today ${money(todayLitres * COMMISSION_PER_LITRE)}`, () => setSales(true)],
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

    {taken && <Sheet title={isToday ? 'Milk taken & returned' : `${shortDate(date)} taken & returned`} onClose={() => setTaken(false)}>
      <input type="date" className="sale-date" aria-label="Date" value={date} onChange={e => { if (e.target.value) setDate(e.target.value); }} />
      {trBrands.length === 0 && <p className="hint">No milk taken on this date yet.</p>}
      {trBrands.map(b => <section className="sale-card" key={b.name} aria-label={b.name}>
        <header><BrandImage brand={b.name} /><h3>{b.name}</h3><div><strong>{b.sold}</strong><small>sold · {b.amount}</small></div></header>
        <ul><li><b>Taken</b><span /><strong>{b.taken}</strong></li><li><b>Returned</b><span /><strong>{b.returned}</strong></li></ul>
      </section>)}
      <dl className="sale-totals">
        <dt>Total taken</dt><dd>{litresText(tr.total.takenL)} · {money(tr.total.takenAmt)}</dd>
        <dt className="minus">Total returned</dt><dd className="minus">− {litresText(tr.total.returnedL)} · {money(tr.total.returnedAmt)}</dd>
        <dt>Sold</dt><dd>{litresText(tr.total.takenL - tr.total.returnedL)}</dd>
        <dt className="net">Amount after returns</dt><dd className="net">{money(tr.total.takenAmt - tr.total.returnedAmt)}</dd>
      </dl>
      <div className="row">
        <button className="btn ghost small grow" onClick={() => void takenImage(false)}><Download size={15} /> Save image (PNG)</button>
        <button className="btn gradient small grow" onClick={() => void takenImage(true)}><Share2 size={15} /> Share image</button>
      </div>
    </Sheet>}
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
