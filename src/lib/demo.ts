import { dateKey, monthKey } from './format';
import type { Customer, MonthlyRegister, Payment } from './types';
import type { Store } from './store';

type Data = { customers: Customer[]; payments: Payment[]; registers: MonthlyRegister[]; bills: string[] };
const KEY = 'balaji-demo-v1';
const USER = 'balaji-demo-user';

function seed(): Data {
  const make = (id: string, name: string, apartment: string, floor: string, products: [string, string, number, 'litre' | 'packet', number][], advance = 0): Customer => {
    const list = products.map(([brand, milkType, dailyQuantity, unit, unitPrice], i) => ({ id: `product-${i + 1}`, brand, milkType, dailyQuantity, unit, unitPrice }));
    return { ...list[0], id, name, apartment, floor, address: 'Sample Colony', products: list, deliveryChargeRate: 30, active: true, openingBalance: 0, advanceBalance: advance };
  };
  const customers = [
    make('c1', 'Sample: Anitha', 'A-101', '1st floor', [['Heritage', 'Full Cream', 1, 'litre', 72]]),
    make('c2', 'Sample: Kiran', 'B-204', '2nd floor', [['Vijaya', 'Toned', 2, 'packet', 30], ['Amul', 'Gold', 1, 'packet', 34]]),
    make('c3', 'Sample: Meena', 'C-302', '3rd floor', [['Jersey', 'Standard', 1.5, 'litre', 64]], 500),
    make('c4', 'Sample: Ravi', 'D-12', 'Ground', [['Amul', 'Taaza', 2, 'packet', 29]]),
  ];
  const today = new Date().getDate(), month = monthKey();
  const registers = customers.map(c => ({
    customerId: c.id!, month,
    days: Object.fromEntries(Array.from({ length: today - 1 }, (_, i) => {
      const absent = (i + Number(c.id!.slice(1))) % 9 === 0;
      return [String(i + 1), { status: absent ? 'absent' as const : 'delivered' as const, extraQuantity: 0, returnedPackets: 0, deliveredQuantity: absent ? 0 : c.dailyQuantity }];
    })),
  }));
  return { customers, registers, bills: [], payments: [{ id: 'p1', customerId: 'c1', amount: 1000, date: dateKey(), method: 'UPI', reference: 'SAMPLE' }] };
}

/** Sample data kept only in this browser. Nothing is sent to Firebase. */
export function demoStore(): Store {
  let data: Data;
  try { data = JSON.parse(localStorage.getItem(KEY) || 'null') || seed(); } catch { data = seed(); }
  const listeners = new Set<() => void>();
  const watch = <T,>(read: () => T[], next: (rows: T[]) => void) => {
    const run = () => next(structuredClone(read()));
    listeners.add(run); queueMicrotask(run);
    return () => { listeners.delete(run); };
  };
  const commit = async () => {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* preview without storage */ }
    listeners.forEach(f => f());
  };
  let onAuth: (u: { email: string } | null) => void = () => {};
  const session = () => { try { const email = localStorage.getItem(USER); return email ? { email } : null; } catch { return null; } };
  const signIn = async (email: string, remember: boolean) => {
    await new Promise(r => setTimeout(r, 700));
    if (remember) try { localStorage.setItem(USER, email); } catch { /* ignore */ }
    onAuth({ email });
  };
  let pending: { phone: string; remember: boolean } | null = null;
  const newId = () => Math.random().toString(36).slice(2);
  return {
    demo: true,
    onUser: cb => { onAuth = cb; cb(session()); return () => {}; },
    login: async (email, _password, remember) => signIn(email, remember),
    loginGoogle: async remember => signIn('demo@sample.test', remember),
    sendOtp: async (phone, remember) => { await new Promise(r => setTimeout(r, 700)); pending = { phone, remember }; },
    verifyOtp: async code => {
      await new Promise(r => setTimeout(r, 600));
      if (code !== '123456' || !pending) throw { code: 'auth/invalid-verification-code' };
      await signIn(pending.phone, pending.remember);
    },
    resetPassword: async () => {},
    logout: async () => {
      try { localStorage.removeItem(KEY); localStorage.removeItem(USER); } catch { /* ignore */ }
      data = seed(); onAuth(null);
    },
    customers: n => watch(() => [...data.customers].sort((a, b) => a.name.localeCompare(b.name)), n),
    payments: n => watch(() => data.payments, n),
    registers: (month, n) => watch(() => data.registers.filter(r => r.month === month), n),
    registersOnce: async month => structuredClone(data.registers.filter(r => r.month === month)),
    async saveCustomer(c, id) {
      if (id) data.customers = data.customers.map(x => (x.id === id ? { ...x, ...c } : x));
      else data.customers.push({ ...(c as Customer), id: newId() });
      await commit();
    },
    async deleteCustomer(id) {
      data.customers = data.customers.filter(c => c.id !== id);
      data.payments = data.payments.filter(p => p.customerId !== id);
      data.registers = data.registers.filter(r => r.customerId !== id);
      data.bills = data.bills.filter(k => !k.startsWith(`${id}_`));
      await commit();
    },
    async setDay(customerId, month, day, entry) {
      let r = data.registers.find(x => x.customerId === customerId && x.month === month);
      if (!r) data.registers.push((r = { customerId, month, days: {} }));
      r.days[day] = entry;
      await commit();
    },
    async setDeliveryRates(rates) { data.customers = data.customers.map(c => (c.id! in rates ? { ...c, deliveryChargeRate: rates[c.id!], rateSet: true } : c)); await commit(); },
    async trashPayments(ids, trash) { const at = trash ? new Date().toISOString() : null; data.payments = data.payments.map(p => (ids.includes(p.id!) ? { ...p, deletedAt: at } : p)); await commit(); },
    async addPayment(p) { data.payments.push({ ...p, id: newId() }); await commit(); },
    async saveBill(b) {
      const key = `${b.customerId}_${b.month}`;
      if (data.bills.includes(key)) return false;
      data.bills.push(key); await commit(); return true;
    },
  };
}
