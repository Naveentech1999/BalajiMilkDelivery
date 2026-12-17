import { useEffect, useMemo, useState } from 'react';
import type { Customer, MilkProduct } from '../lib/types';
import { getProducts } from '../lib/billing';
import { money } from '../lib/format';

type Props = { customers: Customer[]; date: string; notify: (message: string) => void };
type Qty = { taken: string; returned: string };
type Row = MilkProduct & { key: string; rate: number };

const dateLabel = (value: string) => new Date(value + 'T00:00:00').toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

export default function MilkCollectionCalculator({ customers, date, notify }: Props) {
  const [quantities, setQuantities] = useState<Record<string, Qty>>({});
  useEffect(() => setQuantities({}), [date]);
  const rows = useMemo(() => {
    const grouped = new Map<string, { product: MilkProduct; prices: number[] }>();
    customers.forEach(customer => getProducts(customer).forEach(product => {
      const brand = product.brand || 'Other';
      const key = [brand, product.milkType || 'Milk'].join('||');
      const pricePerLitre = product.unit === 'packet' ? (Number(product.unitPrice) || 0) / (brand.trim().toLowerCase() === 'mother dairy' ? 0.2 : 0.5) : (Number(product.unitPrice) || 0);
      const found = grouped.get(key);
      if (found) found.prices.push(pricePerLitre);
      else grouped.set(key, { product: { ...product, unit: 'litre' }, prices: [pricePerLitre] });
    }));
    return [...grouped.entries()].map(([key, item]) => ({
      ...item.product,
      brand: item.product.brand || 'Other',
      key,
      rate: item.prices.reduce((sum, price) => sum + price, 0) / item.prices.length,
    }));
  }, [customers]);

  const brands = [...new Set(rows.map(row => row.brand || 'Other'))];
  const calculations = rows.map(row => {
    const input = quantities[row.key] || { taken: '', returned: '' };
    const taken = Math.max(0, Number(input.taken) || 0);
    const returned = Math.max(0, Number(input.returned) || 0);
    const net = Math.max(0, taken - returned);
    return { row, taken, returned, net, amount: net * row.rate };
  });
  const totalTaken = calculations.reduce((sum, item) => sum + item.taken, 0);
  const totalReturned = calculations.reduce((sum, item) => sum + item.returned, 0);
  const totalQuantity = calculations.reduce((sum, item) => sum + item.net, 0);
  const totalAmount = calculations.reduce((sum, item) => sum + item.amount, 0);
  const commission = totalQuantity * 5;
  const finalAmount = totalAmount - commission;

  async function shareBill() {
    const lines = [
      'BALAJI MILK POINT',
      'TODAY MILK COLLECTION',
      dateLabel(date),
      '',
      ...brands.flatMap(brand => {
        const items = calculations.filter(item => item.row.brand === brand);
        return [brand, ...items.map(item => `${item.row.milkType}: Taken ${item.taken} L · Return ${item.returned} L · Net ${item.net} L · ${money(item.amount)}`),
          `Brand total: ${money(items.reduce((sum, item) => sum + item.amount, 0))}`, ''];
      }),
      `Total taken: ${totalTaken} L`,
      `Total returned: ${totalReturned} L`,
      `Net quantity: ${totalQuantity} L`,
      `Total amount: ${money(totalAmount)}`,
      `Commission (${totalQuantity} × ₹5): -${money(commission)}`,
      `FINAL AMOUNT: ${money(finalAmount)}`,
    ];
    const text = lines.join('\n');
    try {
      if (navigator.share) await navigator.share({ title: 'Today Milk Collection', text });
      else if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(text); notify('Collection bill copied. You can paste it into WhatsApp.'); }
      else notify('Sharing is not supported on this browser.');
    } catch (error) {
      if ((error as Error).name !== 'AbortError') notify('Could not share the collection bill.');
    }
  }

  return <section className="collection-calculator">
    <div className="collection-heading">
      <div><h2>Today Milk Collection</h2><p>Enter all quantities in litres.</p></div>
      <span>{dateLabel(date)}</span>
    </div>
    {brands.length === 0 ? <p className="hint">Add customer milk products to see the brand-wise calculator.</p> : brands.map(brand => {
      const items = calculations.filter(item => item.row.brand === brand);
      const brandAmount = items.reduce((sum, item) => sum + item.amount, 0);
      return <section className="collection-brand" key={brand}>
        <header><h3>{brand}</h3><strong>{money(brandAmount)}</strong></header>
        {items.map(item => <div className="collection-row" key={item.row.key}>
          <div className="collection-product"><strong>{item.row.milkType}</strong><small>{money(item.row.rate)} per litre</small></div>
          <label><span>Taken</span><input aria-label={brand + ' ' + item.row.milkType + ' taken'} type="number" min="0" step="0.01" inputMode="decimal" value={(quantities[item.row.key] || { taken: '', returned: '' }).taken} onChange={event => setQuantities(old => ({ ...old, [item.row.key]: { ...(old[item.row.key] || { taken: '', returned: '' }), taken: event.target.value } }))} /></label>
          <label><span>Return</span><input aria-label={brand + ' ' + item.row.milkType + ' returned'} type="number" min="0" step={item.row.unit === 'packet' ? '1' : '0.5'} inputMode="decimal" value={(quantities[item.row.key] || { taken: '', returned: '' }).returned} onChange={event => setQuantities(old => ({ ...old, [item.row.key]: { ...(old[item.row.key] || { taken: '', returned: '' }), returned: event.target.value } }))} /></label>
          <div className="collection-net"><small>Net litres</small><strong>{Number(item.net.toFixed(2))}</strong></div>
          <div className="collection-line-amount">{money(item.amount)}</div>
        </div>)}
        <footer>Amount after returns <strong>{money(brandAmount)}</strong></footer>
      </section>;
    })}
    <dl className="collection-totals">
      <dt>Total taken</dt><dd>{Number(totalTaken.toFixed(2))} L</dd>
      <dt>Total returned</dt><dd>{Number(totalReturned.toFixed(2))} L</dd>
      <dt>Net quantity</dt><dd>{Number(totalQuantity.toFixed(2))} L</dd>
      <dt>Total amount</dt><dd>{money(totalAmount)}</dd>
      <dt className="minus">Commission ({Number(totalQuantity.toFixed(2))} L × ₹5)</dt><dd className="minus">− {money(commission)}</dd>
      <dt className="final">Final amount</dt><dd className="final">{money(finalAmount)}</dd>
    </dl>
    <button type="button" className="btn wide gradient" onClick={() => void shareBill()}>Create &amp; share collection bill</button>
    <p className="hint">All quantities and commission are calculated in litres. Packet-based customer prices are converted to a per-litre rate before calculating the collection amount. If customer prices differ, the average converted price for that brand and milk type is used.</p>
  </section>;
}
