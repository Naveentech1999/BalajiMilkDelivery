import { useState, type FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { BRANDS, getProducts } from '../lib/billing';
import type { Customer, MilkProduct } from '../lib/types';
import { Field, Sheet } from './ui';

const newProduct = (): MilkProduct => ({ id: 'product-' + Date.now(), brand: 'Heritage', milkType: 'Full Cream', dailyQuantity: 1, unit: 'litre', unitPrice: 60 });

export default function CustomerForm({ customer, onSave, onClose }: { customer: Customer | null; onSave: (data: Partial<Customer>) => Promise<boolean>; onClose: () => void }) {
  const [form, setForm] = useState(() => ({
    name: customer?.name || '', apartment: customer?.apartment || '', floor: customer?.floor || '', address: customer?.address || '',
    deliveryChargeRate: String(customer?.deliveryChargeRate ?? 30), openingBalance: String(customer?.openingBalance ?? 0),
    advanceBalance: String(customer?.advanceBalance ?? 0), active: customer?.active ?? true,
  }));
  // Numbers stay as text while typing so a field can be cleared and retyped.
  const [products, setProducts] = useState(() => (customer ? getProducts(customer) : [newProduct()]).map(p => ({ ...p, dailyQuantity: String(p.dailyQuantity), unitPrice: String(p.unitPrice) })));
  const [busy, setBusy] = useState(false);
  const set = (k: string, v: string | boolean) => setForm(f => ({ ...f, [k]: v }));
  const setProduct = (id: string, k: string, v: string) => setProducts(list => list.map(p => (p.id === id ? { ...p, [k]: v } : p)));
  const toText = (p: MilkProduct) => ({ ...p, dailyQuantity: String(p.dailyQuantity), unitPrice: String(p.unitPrice) });

  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy(true);
    const list = products.map(p => ({ ...p, dailyQuantity: Number(p.dailyQuantity), unitPrice: Number(p.unitPrice) }));
    const { id: _, ...first } = list[0];
    const ok = await onSave({ ...form, ...first, products: list, deliveryChargeRate: Number(form.deliveryChargeRate), openingBalance: Number(form.openingBalance), advanceBalance: Number(form.advanceBalance) });
    if (!ok) setBusy(false);
  }
  const text = (k: 'name' | 'apartment' | 'floor' | 'address', label: string, required = false) =>
    <Field label={label}><input required={required} value={form[k]} onChange={e => set(k, e.target.value)} /></Field>;
  const num = (k: 'deliveryChargeRate' | 'openingBalance' | 'advanceBalance', label: string) =>
    <Field label={label}><input type="number" step="0.01" min={k === 'openingBalance' ? undefined : 0} required inputMode="decimal" value={form[k]} onChange={e => set(k, e.target.value)} /></Field>;

  return <Sheet title={customer ? 'Edit customer' : 'Add customer'} onClose={onClose}>
    <form onSubmit={submit}>
      <div className="grid2">{text('name', 'Customer name', true)}{text('apartment', 'Apartment / flat')}{text('floor', 'Floor')}{text('address', 'Address', true)}</div>
      <div className="row between"><h3>Daily milk products</h3><button type="button" className="btn ghost small" onClick={() => setProducts(l => [...l, toText(newProduct())])}><Plus size={15} /> Add milk type</button></div>
      {products.map((p, i) => <fieldset key={p.id} className="product">
        <legend>Product {i + 1}</legend>
        <div className="grid2">
          <Field label="Brand"><select value={p.brand} onChange={e => setProduct(p.id, 'brand', e.target.value)}>{[...new Set([...BRANDS, p.brand])].map(b => <option key={b}>{b}</option>)}</select></Field>
          <Field label="Milk type"><input required value={p.milkType} onChange={e => setProduct(p.id, 'milkType', e.target.value)} /></Field>
          <Field label="Daily quantity"><input type="number" min="0.01" step="0.01" required inputMode="decimal" value={p.dailyQuantity} onChange={e => setProduct(p.id, 'dailyQuantity', e.target.value)} /></Field>
          <Field label="Unit"><select value={p.unit} onChange={e => setProduct(p.id, 'unit', e.target.value)}><option value="litre">Litre</option><option value="packet">Packet</option></select></Field>
          <Field label="Price per unit (₹)"><input type="number" min="0" step="0.01" required inputMode="decimal" value={p.unitPrice} onChange={e => setProduct(p.id, 'unitPrice', e.target.value)} /></Field>
        </div>
        {products.length > 1 && <button type="button" className="btn text danger small" onClick={() => setProducts(l => l.filter(x => x.id !== p.id))}><Trash2 size={14} /> Remove</button>}
      </fieldset>)}
      <div className="grid2">{num('deliveryChargeRate', 'Delivery charge per unit (₹)')}{num('openingBalance', 'Opening balance (₹)')}{num('advanceBalance', 'Advance balance (₹)')}
        <label className="check"><input type="checkbox" checked={form.active} onChange={e => set('active', e.target.checked)} /> Active subscription</label></div>
      <footer><button type="button" className="btn ghost" onClick={onClose}>Cancel</button><button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save customer'}</button></footer>
    </form>
  </Sheet>;
}
