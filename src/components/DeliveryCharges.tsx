import { useState } from 'react';
import { type DeliveryMode, deliveryRateFor, getProducts, lowRate, nameFlat, SHILPI_RATE, OTHER_RATE, unitLabel } from '../lib/billing';
import { money } from '../lib/format';
import { store } from '../lib/store';
import type { Customer } from '../lib/types';
import type { Actions } from '../App';
import { Sheet } from './ui';

export const KEY = 'old-delivery-charges';
type Rates = Record<string, number>;
const readOld = (): Rates | undefined => { try { return JSON.parse(localStorage.getItem(KEY) || 'null') || undefined; } catch { return undefined; } };
const short = (n: number) => money(n).replace(/\.00$/, '');

/** Shows every customer's new delivery charge first; nothing is saved until the button is tapped. */
export default function DeliveryCharges({ customers, mode, actions, onClose }: { customers: Customer[]; mode: DeliveryMode; actions: Actions; onClose: () => void }) {
  const [busy, setBusy] = useState(false), [old, setOld] = useState(readOld);
  const rows = customers.map(c => {
    const products = getProducts(c), units = products.reduce((s, p) => s + p.dailyQuantity, 0), rate = deliveryRateFor(c);
    return { c, units, rate, litres: products.some(p => p.unit !== 'packet'), changed: Number(c.deliveryChargeRate) !== rate };
  }).sort((a, b) => nameFlat(a.c).localeCompare(nameFlat(b.c), 'en', { numeric: true }));
  const groups = [{ title: 'Shilpi, KBR 1 and KBR 2', rate: SHILPI_RATE, list: rows.filter(r => lowRate(r.c)) }, { title: 'All other customers', rate: OTHER_RATE, list: rows.filter(r => !lowRate(r.c)) }];
  const changes = rows.filter(r => r.changed);

  async function apply(rates: Rates, message: string, keep?: Rates) {
    setBusy(true);
    const ok = await actions.run(() => store.setDeliveryRates(rates), message);
    setBusy(false);
    if (!ok) return;
    try { if (keep) localStorage.setItem(KEY, JSON.stringify(keep)); else localStorage.removeItem(KEY); } catch { /* ignore */ }
    setOld(keep); onClose();
  }
  const update = () => apply(Object.fromEntries(changes.map(r => [r.c.id!, r.rate])), `Delivery charges updated for ${changes.length} ${changes.length === 1 ? 'customer' : 'customers'}`, Object.fromEntries(changes.map(r => [r.c.id!, Number(r.c.deliveryChargeRate) || 0])));
  // Only customers who are still in the list can be put back.
  const back = old && Object.fromEntries(Object.entries(old).filter(([id]) => customers.some(c => c.id === id)));

  return <Sheet title="Delivery charges" onClose={onClose}>
    <p>Charge for each packet taken daily, {mode === 'monthly' ? 'added once a month' : 'added for every delivered day'}. Check the list, then tap Update.</p>
    {groups.map(g => <section key={g.title} className="rate-group"><h3>{g.title} <b>{short(g.rate)} each</b></h3>
      {g.list.length ? <ul>{g.list.map(({ c, units, rate, litres, changed }) => <li key={c.id}>
        <span><strong>{nameFlat(c)}</strong><small>{units} {unitLabel(litres ? 'litre' : 'packet', units)} × {short(rate)}{changed ? ` · was ${short(c.deliveryChargeRate)}` : ''}</small></span><b>{short(units * rate)}</b></li>)}</ul> : <p className="hint">No customers here.</p>}</section>)}
    {rows.some(r => r.litres) && <p className="rate-note">Customers saved in litres are charged for each litre, not each packet. To charge by packet, change their unit to Packet in People.</p>}
    <button type="button" className="btn wide" disabled={busy || !changes.length} onClick={() => void update()}>{busy ? 'Saving…' : changes.length ? `Update ${changes.length} ${changes.length === 1 ? 'customer' : 'customers'}` : 'All charges are up to date'}</button>
    {back && Object.keys(back).length > 0 && <button type="button" className="btn wide ghost" disabled={busy} onClick={() => void apply(back, 'Old delivery charges are back')}>Undo last update</button>}
  </Sheet>;
}
