import { demoStore } from './demo';
import { firebaseStore } from './firebase';
import type { Customer, DayEntry, MonthlyRegister, Payment } from './types';

type Watch<T> = (next: (rows: T[]) => void, fail: (e: Error) => void) => () => void;
export interface Store {
  demo: boolean;
  onUser(cb: (user: { email: string } | null) => void): () => void;
  login(email: string, password: string, remember: boolean): Promise<void>;
  loginGoogle(remember: boolean): Promise<void>;
  sendOtp(phone: string, remember: boolean, holderId: string): Promise<void>;
  verifyOtp(code: string): Promise<void>;
  resetPassword(email: string): Promise<void>;
  logout(): Promise<void>;
  customers: Watch<Customer>;
  payments: Watch<Payment>;
  registers(month: string, next: (rows: MonthlyRegister[]) => void, fail: (e: Error) => void): () => void;
  registersOnce(month: string): Promise<MonthlyRegister[]>;
  saveCustomer(data: Partial<Customer>, id?: string): Promise<void>;
  /** Saves a new delivery charge for each customer id. */
  setDeliveryRates(rates: Record<string, number>): Promise<void>;
  deleteCustomer(id: string): Promise<void>;
  setDay(customerId: string, month: string, day: string, entry: DayEntry): Promise<void>;
  addPayment(p: Omit<Payment, 'id'>): Promise<void>;
  /** Moves payments to Deleted payments (true) or puts them back (false). Nothing is erased. */
  trashPayments(ids: string[], trash: boolean): Promise<void>;
  saveBill(bill: { customerId: string; month: string } & Record<string, unknown>): Promise<boolean>;
}
export const store: Store = import.meta.env.VITE_DEMO ? demoStore() : firebaseStore();
