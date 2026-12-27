import type { Actions } from '../App';
import type { DeliveryMode } from '../lib/billing';
import type { Customer, Payment } from '../lib/types';
export interface PageProps { customers: Customer[]; payments: Payment[]; deletedPayments: Payment[]; mode: DeliveryMode; actions: Actions }
export interface DateProps { date: string; setDate(date: string): void }
