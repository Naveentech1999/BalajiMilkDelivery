import { useState } from 'react';
import { Plus } from 'lucide-react';
import { CustomerCard, Empty, SearchBox } from '../components/ui';
import { getItems, getProducts, matches, productSummary, unitLabel, isBilled } from '../lib/billing';
import { money } from '../lib/format';
import { store } from '../lib/store';
import type { PageProps } from './common';

export default function Customers({ customers, actions }: PageProps) {
  const [term, setTerm] = useState(''), [open, setOpen] = useState('');
  const list = customers.filter(c => matches(c, term));
  return <>
    <div className="row between"><h1>People</h1><button className="btn small" onClick={() => actions.openForm(null)}><Plus size={16} /> Add</button></div>
    <SearchBox value={term} onChange={setTerm} />
    <p className="hint">Showing {list.length} of {customers.length}</p>
    {list.map(c => <CustomerCard key={c.id} c={c} sub={productSummary(c)} open={open === c.id} onToggle={() => setOpen(open === c.id ? '' : c.id!)}
      right={<span className={'badge ' + (c.active ? 'ok' : '')}>{c.active ? 'Active' : 'Paused'}</span>}>
      {getProducts(c).map(p => <div className="product-line" key={p.id}><strong>{p.brand} · {p.milkType}</strong><small>{p.dailyQuantity} {unitLabel(p.unit, p.dailyQuantity)} daily · {money(p.unitPrice)} per unit</small></div>)}
      {getItems(c).map(i => <div className="product-line" key={i.id}><strong>{i.name}</strong><small>{money(i.price)} · only when taken</small></div>)}
      <dl><dt>Delivery charge per unit</dt><dd>{money(c.deliveryChargeRate)}</dd><dt>Monthly bill</dt><dd>{isBilled(c) ? 'Yes' : 'No bill'}</dd></dl>
      <div className="row wrap">
        <button className="btn small" onClick={() => actions.openForm(c)}>Edit</button>
        <button className="btn ghost small" onClick={() => void actions.run(() => store.saveCustomer({ active: !c.active }, c.id), c.active ? `${c.name} paused` : `${c.name} is active again`)}>{c.active ? 'Pause subscription' : 'Activate'}</button>
        <button className="btn text danger small" onClick={() => actions.confirmDelete(c)}>Delete permanently</button>
      </div>
    </CustomerCard>)}
    {!list.length && <Empty>{term ? 'No matching customers.' : 'No customers yet. Tap Add to create the first one.'}</Empty>}
  </>;
}
