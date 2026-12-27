export type MilkUnit = 'packet' | 'litre';
export interface MilkProduct { id: string; brand: string; milkType: string; dailyQuantity: number; unit: MilkUnit; unitPrice: number; }
/** Something bought only on some days, like a curd packet. It is charged only when ticked in Register. */
export interface ExtraItem { id: string; name: string; price: number; }
export interface Customer { id?: string; name: string; address: string; apartment?: string; floor?: string; brand: string; milkType: string; dailyQuantity: number; unit: MilkUnit; unitPrice: number; deliveryChargeRate: number; active: boolean; noBill?: boolean; openingBalance: number; advanceBalance: number; products?: MilkProduct[]; items?: ExtraItem[]; createdAt?: unknown; }
export interface DayEntry { status: 'delivered' | 'absent'; extraQuantity: number; returnedPackets: number; deliveredQuantity: number; extraByProduct?: Record<string, number>; returnedByProduct?: Record<string, number>; items?: Record<string, number>; }
export interface MonthlyRegister { id?: string; customerId: string; month: string; days: Record<string, DayEntry>; }
export interface Payment { id?: string; customerId: string; amount: number; date: string; method: string; reference?: string; note?: string; /** Set while the payment sits in Deleted payments. */ deletedAt?: string | null; }