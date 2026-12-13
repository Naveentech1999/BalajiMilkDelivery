import { daysInMonth } from './format';
import type { Customer, DayEntry, MilkProduct, MonthlyRegister } from './types';

export type DeliveryMode = 'monthly' | 'daily';
export const SALE_BRANDS = ['Heritage', 'Vijaya', 'Amul', 'Jersey', 'Nandini', 'Mother Dairy'];
export const BRANDS = [...SALE_BRANDS, 'Other'];
export const COMMISSION_PER_LITRE = 5;
export const unitLabel = (u: MilkProduct['unit'], qty = 2) => (u === 'packet' ? 'packet' : 'litre') + (qty === 1 ? '' : 's');

/** Older customer records have one product stored flat on the customer. */
export function getProducts(c: Customer): MilkProduct[] {
  return c.products?.length ? c.products : [{ id: 'legacy', brand: c.brand || 'Other', milkType: c.milkType || 'Milk', dailyQuantity: Number(c.dailyQuantity) || 0, unit: c.unit || 'litre', unitPrice: Number(c.unitPrice) || 0 }];
}
export const productSummary = (c: Customer) => getProducts(c).map(p => `${p.brand} ${p.milkType} · ${p.dailyQuantity} ${unitLabel(p.unit, p.dailyQuantity)}`).join(' + ');
export const address = (c: Customer) => [c.apartment, c.floor, c.address].filter(Boolean).join(' · ');
export const matches = (c: Customer, term: string) => [c.name, c.apartment, c.floor, c.address].some(v => String(v || '').toLowerCase().includes(term.trim().toLowerCase()));

/** Extra and returned quantity of one product on one day (reads old and new record shapes). */
export function dayQty(e: DayEntry | undefined, p: MilkProduct, index: number) {
  if (!e) return { extra: 0, returned: 0 };
  if (e.extraByProduct || e.returnedByProduct) return { extra: Number(e.extraByProduct?.[p.id] || 0), returned: Number(e.returnedByProduct?.[p.id] || 0) };
  return index === 0 ? { extra: e.extraQuantity || 0, returned: e.returnedPackets || 0 } : { extra: 0, returned: 0 };
}

export function calc(c: Customer, month: string, register?: MonthlyRegister, mode: DeliveryMode = 'monthly') {
  const products = getProducts(c);
  let absentDays = 0, deliveredDays = 0, extra = 0, returned = 0, extraQty = 0, returnedQty = 0;
  for (const day of Object.values(register?.days || {})) {
    if (day.status === 'absent') absentDays++; else deliveredDays++;
    products.forEach((p, i) => {
      const q = dayQty(day, p, i);
      extraQty += q.extra; returnedQty += q.returned;
      extra += q.extra * p.unitPrice; returned += q.returned * p.unitPrice;
    });
  }
  const dailyValue = products.reduce((s, p) => s + p.dailyQuantity * p.unitPrice, 0);
  const dailyUnits = products.reduce((s, p) => s + p.dailyQuantity, 0);
  const regular = dailyValue * daysInMonth(month);
  const absent = dailyValue * absentDays;
  const delivery = (mode === 'monthly' ? 1 : deliveredDays) * dailyUnits * c.deliveryChargeRate;
  const beforeAdvance = Math.max(0, regular + extra + delivery + (c.openingBalance || 0) - absent - returned);
  const advance = Math.min(c.advanceBalance || 0, beforeAdvance);
  return { regular, absent, extra, returned, delivery, opening: c.openingBalance || 0, advance, total: Math.max(0, beforeAdvance - advance), extraQty, returnedQty, absentDays, deliveredDays };
}
export type Bill = ReturnType<typeof calc>;

/** Sold litres and value for one day (daily + extra - returned), grouped by brand and type. 1 packet = 0.5 L. */
export function daySummary(customers: Customer[], registers: MonthlyRegister[], day: string) {
  const brands: Record<string, { litres: number; amount: number; types: Record<string, number> }> = {};
  let litres = 0, amount = 0;
  for (const c of customers) {
    const entry = registers.find(r => r.customerId === c.id)?.days?.[day];
    if (entry?.status !== 'delivered') continue;
    getProducts(c).forEach((p, i) => {
      const q = dayQty(entry, p, i);
      const qty = Math.max(0, p.dailyQuantity + q.extra - q.returned);
      const l = p.unit === 'packet' ? qty / 2 : qty;
      const b = (brands[p.brand || 'Other'] ??= { litres: 0, amount: 0, types: {} });
      b.litres += l; b.amount += qty * p.unitPrice; b.types[p.milkType || 'Other'] = (b.types[p.milkType || 'Other'] || 0) + l;
      litres += l; amount += qty * p.unitPrice;
    });
  }
  return { brands, litres, amount };
}
