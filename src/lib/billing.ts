import { daysInMonth } from './format';
import type { Customer, DayEntry, ExtraItem, MilkProduct, MonthlyRegister } from './types';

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
/** Apartment and flat as one word, e.g. Elite-3B. Empty for homes without one. */
export const flatNo = (c: Pick<Customer, 'apartment' | 'floor'>) => [c.apartment, c.floor].map(x => (x || '').trim()).filter(Boolean).join('-');
/** Name with the flat beside it, for lists where only the customer matters. */
export const nameFlat = (c?: Customer) => c ? [c.name, flatNo(c)].filter(Boolean).join(' · ') : 'Unknown';
/** Every typed word must be found, so "akash 102" finds flat 102 of Akash. */
export const matches = (c: Customer, term: string) => {
  const text = [c.name, c.apartment, c.floor, c.address].map(v => String(v || '').toLowerCase());
  return term.toLowerCase().split(/\s+/).every(word => text.some(v => v.includes(word)));
};

/** Extra and returned quantity of one product on one day (reads old and new record shapes). */
export function dayQty(e: DayEntry | undefined, p: MilkProduct, index: number) {
  if (!e) return { extra: 0, returned: 0 };
  if (e.extraByProduct || e.returnedByProduct) return { extra: Number(e.extraByProduct?.[p.id] || 0), returned: Number(e.returnedByProduct?.[p.id] || 0) };
  return index === 0 ? { extra: e.extraQuantity || 0, returned: e.returnedPackets || 0 } : { extra: 0, returned: 0 };
}

const CURD: ExtraItem = { id: 'curd-500', name: 'Heritage Curd 500 ml', price: 50 };
/** A customer's own extra items. Sarvotham Reddy (Kundanika) has the curd packet without any setup. */
export function getItems(c: Customer): ExtraItem[] {
  if (c.items?.length) return c.items;
  const known = /sarvoth/i.test([c.name, c.apartment, c.floor].join(' ')) || /kundanika/i.test(c.name);
  return known ? [CURD] : [];
}

/** The extra items (curd and so on) ticked on one day. */
export const itemsTaken = (c: Customer, e: DayEntry | undefined) =>
  getItems(c).map(item => ({ ...item, qty: Number(e?.items?.[item.id] || 0) })).filter(item => item.qty > 0);

type Named = Pick<Customer, 'name' | 'apartment' | 'floor'>;
/** Tea points pay each day, so their money is collected on the spot and never billed monthly. */
export const paysDaily = (c: Named) => [c.name, c.apartment, c.floor].some(v => /tea[\s-]*point/i.test(v || ''));
const TEA_POINT_FROM = '2026-12-13';
/** Tea Point is shown and counted only from Sunday 13 December 2026. */
export const startedBy = (c: Named, date: string) => !paysDaily(c) || date >= TEA_POINT_FROM;
/** Tea points, watchmen (Rajesh in Shilpi is one), KBR 1 and KBR 2 get no customer bill unless the customer's own setting says otherwise. */
export const noBillByName = (c: Named & { address?: string }) => paysDaily(c)
  || [c.name, c.apartment, c.floor, c.address].some(v => /wat?ch[\s-]*m[ae]n/i.test(v || ''))
  || (/\brajesh\b/i.test(c.name) && inShilpi({ ...c, address: c.address || '' }))
  || /^\s*kbr[\s-]*[12]\s*$/i.test(c.name);
/** Customers without a bill still count in today's milk sales. */
export const isBilled = (c: Customer) => !(c.noBill ?? noBillByName(c));

/** Delivery charge for each daily packet: Shilpi, KBR 1 and KBR 2 flats pay less than everyone else. */
export const SHILPI_RATE = 30, OTHER_RATE = 40;
type Place = Pick<Customer, 'name' | 'apartment' | 'floor' | 'address'>;
const says = (list: (string | undefined)[]) => list.some(v => /shil+pi/i.test(v || ''));
/** Some customers have the building written in their name, like "Shilpi" with flat 501. */
export const inShilpi = (c: Place) => says([c.name, c.apartment, c.floor, c.address]);
/** Shilpi, KBR 1 and KBR 2, wherever the building is written ("KBR 2", "kbr-2", "KBR" with flat 501). */
export const lowRate = (c: Place) => inShilpi(c) || [c.name, c.apartment, c.floor, c.address].some(v => /\bkbr(?![\s-]*[3-9]\b)/i.test(v || ''));
export const deliveryRateFor = (c: Place) => (lowRate(c) ? SHILPI_RATE : OTHER_RATE);
/** Saved with a charge under the present rule. Older marks are `true` and 2, from before KBR paid 30. */
export const RATE_MARK = 3;
/** Not yet moved to the new charges, or in a 30 building with another charge from before. */
export const needsRate = (c: Customer) => !c.rateSet || (c.rateSet !== RATE_MARK && lowRate(c) && Number(c.deliveryChargeRate) !== SHILPI_RATE);
/** Those customers are billed with the right charge already; charges set since then are kept. */
export const withNewRate = (c: Customer): Customer => (needsRate(c) ? { ...c, deliveryChargeRate: deliveryRateFor(c) } : c);

/**
 * Milk is billed ahead: a January bill charges January's milk and settles December's
 * absent days, extra milk, returns and items. So `register` is the month before `month`.
 */
export function calc(c: Customer, month: string, register?: MonthlyRegister, mode: DeliveryMode = 'monthly') {
  const products = getProducts(c), plain = !!c.plainBills?.includes(month);
  let absentDays = 0, deliveredDays = 0, extra = 0, returned = 0, extraQty = 0, returnedQty = 0;
  for (const day of Object.values(register?.days || {})) {
    if (day.status === 'absent') absentDays++; else deliveredDays++;
    if (!plain) products.forEach((p, i) => {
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
  const items = getItems(c).map(item => {
    const qty = Object.values(register?.days || {}).reduce((n, day) => n + Number(day.items?.[item.id] || 0), 0);
    return { name: item.name, qty, amount: qty * item.price };
  }).filter(item => item.qty > 0);
  const total = Math.max(0, regular + extra + delivery - absent - returned) + items.reduce((s, i) => s + i.amount, 0);
  return { regular, absent, extra, returned, delivery, items, total, extraQty, returnedQty, absentDays, deliveredDays, plain };
}
export type Bill = ReturnType<typeof calc>;

/** Litres in one packet: Mother Dairy is 5 packets to a litre, every other brand is 2. */
export const packetLitres = (brand: string) => (brand.trim().toLowerCase() === 'mother dairy' ? 1 / 5 : 1 / 2);
// "tm" and "TM " are the same type. Short codes are shown in capitals.
const typeName = (t: string) => { const s = (t || '').trim() || 'Milk'; return s.length <= 3 ? s.toUpperCase() : s.charAt(0).toUpperCase() + s.slice(1).toLowerCase(); };

export interface Sale { litres: number; amount: number }
export interface BrandSale extends Sale { types: Record<string, Sale> }

/** Sold litres and value for one day (daily + extra - returned), grouped by brand and then milk type. */
export function daySummary(customers: Customer[], registers: MonthlyRegister[], day: string) {
  const brands: Record<string, BrandSale> = {};
  let litres = 0, amount = 0, itemsAmount = 0;
  // Extra items are not milk: they are kept out of litres, milk amount and commission.
  const items: Record<string, { qty: number; amount: number }> = {};
  for (const c of customers) {
    const register = registers.find(r => r.customerId === c.id);
    const entry = register && startedBy(c, `${register.month}-${day.padStart(2, '0')}`) ? register.days?.[day] : undefined;
    for (const item of itemsTaken(c, entry)) {
      const row = (items[item.name] ??= { qty: 0, amount: 0 });
      row.qty += item.qty; row.amount += item.qty * item.price; itemsAmount += item.qty * item.price;
    }
    getProducts(c).forEach((p, i) => {
      const brand = p.brand || 'Other';
      const b = (brands[brand] ??= { litres: 0, amount: 0, types: {} });
      // Every subscribed type gets a row, even before anyone is marked.
      const t = (b.types[typeName(p.milkType)] ??= { litres: 0, amount: 0 });
      if (entry?.status !== 'delivered') return;
      const q = dayQty(entry, p, i);
      const qty = Math.max(0, p.dailyQuantity + q.extra - q.returned);
      const l = p.unit === 'packet' ? qty * packetLitres(brand) : qty, money = qty * p.unitPrice;
      for (const sale of [t, b]) { sale.litres += l; sale.amount += money; }
      litres += l; amount += money;
    });
  }
  return { brands, litres, amount, items, itemsAmount };
}
