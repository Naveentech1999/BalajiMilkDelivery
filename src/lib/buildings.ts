import type { Customer } from './types';

type Place = Pick<Customer, 'name' | 'apartment' | 'floor' | 'address'>;
/** Delivery order of the buildings; the others follow by name and homes without a building come last. */
const ORDER = ['kbr', 'shilpi', 'elite', 'golden'];
const SPELLING: [RegExp, string][] = [[/^shil+pi/, 'shilpi'], [/^an+a?p[uo]+r+a?na/, 'annapurna'], [/^el+ite?s?$/, 'elite'], [/^golden/, 'golden']];
const FILLER = /^(apartments?|apts?|appartments?|block|phase|towers?|flats?|no)$/;
const ROMAN: Record<string, number> = { i: 1, ii: 2, iii: 3, iv: 4, '!': 1 };
const words = (v?: string) => (v || '').toLowerCase().replace(/([a-z])(\d)/, '$1 $2').split(/[\s\-_/,.()]+/).filter(Boolean);
const blockOf = (w?: string) => (w ? ROMAN[w] || (/^[1-9]$/.test(w) ? Number(w) : 0) : 0);

/** Building, its number (KBR 1, Golden II) and the flat, however they were typed: "KBR-1" 302, "KBR" 1-302, "golden ii" 5A. */
export function placeOf(c: Place): { building: string; block: number; flat: string } {
  const ap = words(c.apartment), fl = words(c.floor), name: string[] = [];
  while (ap.length && /^[a-z]{2,}$/.test(ap[0]) && !(name.length && ROMAN[ap[0]])) { const w = ap.shift()!; if (!FILLER.test(w)) name.push(w); }
  let building = name.join(' ');
  if (!building) {
    // No apartment saved: it is sometimes written with the name, flat or address.
    const text = [c.floor, c.address, c.name].map(v => (v || '').toLowerCase()).join(' | '), m = /\bkbr[\s-]*([12])?\b/.exec(text);
    if (m) return { building: 'kbr', block: Number(m[1] || 0), flat: fl.filter(w => !/^kbr/.test(w)).slice(-1).join('') };
    if (/shil+pi/.test(text)) return { building: 'shilpi', block: 0, flat: fl.filter(w => !/^shil/.test(w)).join(' ') };
    return { building: ap.join(' '), block: 0, flat: fl.join(' ') };
  }
  building = SPELLING.find(([r]) => r.test(name[0]))?.[1] || building;
  let block = 0;
  if (building !== 'shilpi') {
    if (blockOf(ap[0])) block = blockOf(ap.shift());
    else if (!ap.length && blockOf(fl[0]) && (fl.length > 1 || ROMAN[fl[0]])) block = blockOf(fl.shift());
  }
  return { building, block, flat: [...ap, ...fl].join(' ').replace(/^g(?=\s*\d|round|$)/, '0 ') };
}

/** Bills building by building in flat order; every building starts on a new sheet. */
export function sheetsOf<B extends { customer: Customer }>(bills: B[], perPage: number): B[][] {
  const rank = (b: string) => { const i = ORDER.indexOf(b); return !b ? 99 : i < 0 ? 50 : i; };
  const rows = bills.map(bill => ({ bill, p: placeOf(bill.customer) })).sort((a, b) => rank(a.p.building) - rank(b.p.building) || a.p.building.localeCompare(b.p.building, 'en', { numeric: true })
    || a.p.block - b.p.block || a.p.flat.localeCompare(b.p.flat, 'en', { numeric: true }) || a.bill.customer.name.localeCompare(b.bill.customer.name));
  const sheets: B[][] = []; let last = '';
  for (const { bill, p } of rows) {
    const key = `${p.building}|${p.block}`, sheet = sheets[sheets.length - 1];
    if (!sheet || key !== last || sheet.length >= perPage) sheets.push([bill]); else sheet.push(bill);
    last = key;
  }
  return sheets;
}
