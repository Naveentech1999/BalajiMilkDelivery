import type { Customer } from './types';

type Place = Pick<Customer, 'name' | 'apartment' | 'floor' | 'address'>;
export const OTHER_HOMES = 'Other homes';
/** Buildings of the route in delivery order; the patterns allow for the ways their names get typed. */
const KNOWN: [string, RegExp][] = [
  ['KBR 1', /\bkbr[\s-]*1\b/i], ['KBR 2', /\bkbr[\s-]*2\b/i], ['KBR', /\bkbr\b/i],
  ['Shilpi', /shil+pi/i], ['Annapurna', /an+a?\s*p[uo]+r+a?na/i],
];
const known = (text: string) => KNOWN.find(([, r]) => r.test(text))?.[0];
const clean = (v?: string) => (v || '').trim().replace(/[\s-]+/g, ' ');
/** "Elite 3B" and "ELITE" are both Elite; short codes such as "A-101" stay as they are. */
const plain = (apartment: string) => { const base = apartment.replace(/[\s,]+[a-z]{0,2}\d+\s?[a-z]?$/i, ''); return base.replace(/[^a-z]/gi, '').length >= 3 ? base : apartment; };

/** The building of every customer. It is read from the apartment first, then from the name, flat and address. */
export function buildingsOf<T extends Place>(list: T[]): Map<T, string> {
  const names = new Map<string, string>();
  for (const c of list) { const a = plain(clean(c.apartment)); if (a && !known(a) && !names.has(a.toLowerCase())) names.set(a.toLowerCase(), a); }
  return new Map(list.map(c => {
    const a = plain(clean(c.apartment)), rest = [c.name, c.floor, c.address].map(clean);
    const numbered = known(`${clean(c.apartment)} ${clean(c.floor)}`);
    const found = a ? (numbered || names.get(a.toLowerCase()) || a)
      : rest.map(known).find(Boolean) || [...names].find(([k]) => k.length > 3 && rest.some(r => ` ${r.toLowerCase()} `.includes(` ${k} `)))?.[1];
    return [c, found || OTHER_HOMES];
  }));
}

export interface Group<B> { title: string; bills: B[] }
/** Bills by building, flats in number order. */
export function groupByBuilding<B extends { customer: Customer }>(bills: B[]): Group<B>[] {
  const at = buildingsOf(bills.map(b => b.customer)), groups = new Map<string, B[]>();
  for (const b of bills) { const t = at.get(b.customer)!; groups.set(t, [...(groups.get(t) || []), b]); }
  // The ground floor (G1) comes before 101; "Annapurna 202" has its flat inside the apartment.
  const flat = (c: Customer) => (clean(c.floor) || clean(c.apartment).split(' ').pop()!).replace(/^g(?=\W*\d|round|$)/i, '0 '), rank = (t: string) => { const i = KNOWN.findIndex(([n]) => n === t); return t === OTHER_HOMES ? 99 : i < 0 ? 50 : i; };
  return [...groups].map(([title, list]) => ({ title, bills: list.sort((a, b) => flat(a.customer).localeCompare(flat(b.customer), 'en', { numeric: true }) || a.customer.name.localeCompare(b.customer.name)) }))
    .sort((a, b) => rank(a.title) - rank(b.title) || a.title.localeCompare(b.title, 'en', { numeric: true }));
}

/** Buildings start on their own sheet; those with a single bill share the last sheets to save paper. */
export function sheetsOf<B>(groups: Group<B>[], perPage: number): Group<B>[] {
  const big = groups.filter(g => g.title !== OTHER_HOMES && (g.bills.length > 1 || groups.length === 1)), small = groups.filter(g => !big.includes(g)), pages: Group<B>[] = [];
  const add = (title: (part: B[]) => string, bills: B[]) => { const n = Math.ceil(bills.length / perPage); for (let i = 0; i < n; i++) { const part = bills.slice(i * perPage, (i + 1) * perPage); pages.push({ title: title(part) + (n > 1 ? ` · page ${i + 1} of ${n}` : ''), bills: part }); } };
  for (const g of big) add(() => `${g.title} · ${g.bills.length} ${g.bills.length === 1 ? 'bill' : 'bills'}`, g.bills);
  add(part => small.filter(g => g.bills.some(b => part.includes(b))).map(g => g.title).join(', '), small.flatMap(g => g.bills));
  return pages;
}
