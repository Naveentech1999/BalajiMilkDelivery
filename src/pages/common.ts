import type { Actions } from '../App';
import type { DeliveryMode } from '../lib/billing';
import type { Customer, Payment } from '../lib/types';
export interface PageProps { customers: Customer[]; payments: Payment[]; mode: DeliveryMode; actions: Actions }
