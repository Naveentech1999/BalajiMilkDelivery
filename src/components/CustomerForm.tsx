import { useState, type FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { BRANDS, deliveryRateFor, getItems, getProducts, noBillByName, RATE_MARK, withNewRate } from '../lib/billing';
import type { Customer, ExtraItem, MilkProduct } from '../lib/types';
import { Field, Sheet } from './ui';

const newProduct = (): MilkProduct => ({ id: 'product-' + Date.now(), brand: 'Heritage', milkType: 'Full Cream', dailyQuantity: 1, unit: 'litre', unitPrice: 60 });

export default function CustomerForm({ customer, onSave, onClose }: { customer: Customer | null; onSave: (data: Partial<Customer>) => Promise<boolean>; onClose: () => void }) {
  const [form, setForm] = useState(() => ({
    name: customer?.name || '', apartment: customer?.apartment || '', floor: customer?.floor || '', address: customer?.address || '',
    // Empty for a new customer: the charge then follows the apartment until it is typed by hand.
    deliveryChargeRate: customer ? String(withNewRate(customer).deliveryChargeRate) : undefined as string | undefined,
    active: customer?.active ?? true,
  }));
  // Numbers stay as text while typing so a field can be cleared and retyped.
  const [products, setProducts] = useState(() => (customer ? getProducts(customer) : [newProduct()]).map(p => ({ ...p, dailyQuantity: String(p.dailyQuantity), unitPrice: String(p.unitPrice) })));
  const [busy, setBusy] = useState(false);
  const [items, setItems] = useState(() => (customer ? getItems(customer) : []).map(i => ({ ...i, price: String(i.price) })));
  const setItem = (id: string, k: keyof ExtraItem, v: string) => setItems(list => list.map(i => (i.id === id ? { ...i, [k]: v } : i)));
  // Left unset until the box is tapped, so the name rule (watchman, KBR 1, KBR 2) applies.
  const [noBill, setNoBill] = useState(customer?.noBill);
  const rate = form.deliveryChargeRate ?? String(deliveryRateFor(form));
  const set = (k: string, v: string | boolean) => setForm(f => ({ ...f, [k]: v }));
  const setProduct = (id: string, k: string, v: string) => setProducts(list => list.map(p => (p.id === id ? { ...p, [k]: v } : p)));
  const toText = (p: MilkProduct) => ({ ...p, dailyQuantity: String(p.dailyQuantity), unitPrice: String(p.unitPrice) });

  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy(true);
    const list = products.map(p => ({ ...p, dailyQuantity: Number(p.dailyQuantity), unitPrice: Number(p.unitPrice) }));
    const { id: _, ...first } = list[0];
    const ok = await onSave({ ...form, ...first, products: list, items: items.map(i => ({ ...i, name: i.name.trim(), price: Number(i.price) })), deliveryChargeRate: Number(rate), rateSet: RATE_MARK, openingBalance: customer?.openingBalance ?? 0, advanceBalance: customer?.advanceBalance ?? 0, ...(noBill === undefined ? {} : { noBill }) });
    if (!ok) setBusy(false);
  }
  const text = (k: 'name' | 'apartment' | 'floor' | 'address', label: string, required = false) =>
    <Field label={label}><input required={required} value={form[k]} onChange={e => set(k, e.target.value)} /></Field>;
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
      <div className="row between"><h3>Only when taken</h3><button type="button" className="btn ghost small" onClick={() => setItems(l => [...l, { id: 'item-' + Date.now(), name: '', price: '' }])}><Plus size={15} /> Add item</button></div>
      {!items.length && <p className="hint">For things like a curd packet. It is charged only on the days you tap it in Register.</p>}
      {items.map(item => <fieldset key={item.id} className="product">
        <legend>Item</legend>
        <div className="grid2">
          <Field label="Item name"><input required placeholder="Heritage Curd 500 ml" value={item.name} onChange={e => setItem(item.id, 'name', e.target.value)} /></Field>
          <Field label="Item price (₹)"><input type="number" min="0" step="0.01" required inputMode="decimal" value={item.price} onChange={e => setItem(item.id, 'price', e.target.value)} /></Field>
        </div>
        <button type="button" className="btn text danger small" onClick={() => setItems(l => l.filter(x => x.id !== item.id))}><Trash2 size={14} /> Remove</button>
      </fieldset>)}
      <div className="grid2"><Field label="Delivery charge per unit (₹)"><input type="number" step="0.01" min="0" required inputMode="decimal" value={rate} onChange={e => set('deliveryChargeRate', e.target.value)} /></Field>
        <label className="check"><input type="checkbox" checked={form.active} onChange={e => set('active', e.target.checked)} /> Active subscription</label>
        <label className="check"><input type="checkbox" checked={noBill ?? noBillByName(form)} onChange={e => setNoBill(e.target.checked)} /> No bill (only today sales)</label></div>
      <footer><button type="button" className="btn ghost" onClick={onClose}>Cancel</button><button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save customer'}</button></footer>
    </form>
  </Sheet>;
}
