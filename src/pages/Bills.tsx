import { useState } from 'react';
import { Download, Save, Share2 } from 'lucide-react';
import { useRegisters } from '../App';
import { CustomerCard, Empty, SearchBox } from '../components/ui';
import { calc, isBilled, matches, productSummary } from '../lib/billing';
import { billPdf, shareBill } from '../lib/exports';
import { money, monthKey, monthLabel } from '../lib/format';
import { store } from '../lib/store';
import type { PageProps } from './common';

export default function Bills({ customers, mode, actions }: PageProps) {
  const [month, setMonth] = useState(monthKey()), [open, setOpen] = useState(''), [term, setTerm] = useState('');
  const registers = useRegisters(month, e => actions.notify(e.message));
  const active = customers.filter(c => c.active && isBilled(c)), list = active.filter(c => matches(c, term));
  const attempt = async (task: () => Promise<unknown>) => { try { const m = await task(); if (typeof m === 'string' && m) actions.notify(m); } catch (e) { actions.notify('Failed: ' + (e as Error).message); } };

  return <>
    <h1>Monthly bills</h1>
    <div className="row between"><input type="month" aria-label="Billing month" value={month} onChange={e => { if (e.target.value) { setMonth(e.target.value); setOpen(''); } }} /><span className="pill">{monthLabel(month)}</span></div>
    <SearchBox value={term} onChange={setTerm} />
    {!registers ? <Empty>Loading register…</Empty> : list.map(c => {
      const r = registers.find(x => x.customerId === c.id), v = calc(c, month, r, mode);
      const lines: [string, string][] = [['Regular milk', money(v.regular)], ['Absent credit', '− ' + money(v.absent)], [`Extra milk (${v.extraQty})`, money(v.extra)], [`Returned (${v.returnedQty})`, '− ' + money(v.returned)], ['Delivery charge', money(v.delivery)], ...v.items.map(i => [`${i.name} × ${i.qty}`, money(i.amount)] as [string, string])];
      return <CustomerCard key={c.id} c={c} sub={productSummary(c)} open={open === c.id} onToggle={() => setOpen(open === c.id ? '' : c.id!)}
        right={<span className="due"><strong>{money(v.total)}</strong><small>due</small></span>}>
        <p className="hint">{v.deliveredDays} present days · {v.absentDays} absent days</p>
        <dl>{lines.map(([k, a]) => <div className="contents" key={k}><dt>{k}</dt><dd>{a}</dd></div>)}<dt className="total">Total due</dt><dd className="total">{money(v.total)}</dd></dl>
        <button className="btn wide" onClick={() => void attempt(() => shareBill(c, month, r, mode))}><Share2 size={17} /> Share bill on WhatsApp</button>
        <div className="row"><button className="btn ghost small grow" onClick={() => void attempt(() => billPdf(c, month, r, mode))}><Download size={15} /> PDF</button>
          <button className="btn ghost small grow" onClick={() => void attempt(async () => (await store.saveBill({ customerId: c.id!, customerName: c.name, month, ...v })) ? 'Draft bill saved' : 'A bill already exists for this month')}><Save size={15} /> Save draft bill</button></div>
      </CustomerCard>;
    })}
    {registers && !list.length && <Empty>{term ? 'No matching bills.' : 'No customers to bill yet.'}</Empty>}
  </>;
}
