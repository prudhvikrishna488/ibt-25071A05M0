export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP';

export type GroupType = 'trip' | 'room' | 'event' | 'other';

export type SplitMode = 'equal' | 'exact' | 'percentage';

export type ExpenseCategory =
  | 'food'
  | 'stay'
  | 'transport'
  | 'groceries'
  | 'utilities'
  | 'entertainment'
  | 'shopping'
  | 'other';

export type SettlementMethod = 'upi' | 'cash' | 'bank' | 'card' | 'other';

export type ThemeMode = 'light' | 'dark' | 'system';

export interface Member {
  id: string;
  name: string;
  color: string;
  upiId?: string;
  createdAt: string;
}

export interface ExpenseShare {
  memberId: string;
  /** Integer minor units (e.g. paise for INR, cents for USD). */
  amountMinor: number;
  /** Basis points when splitMode === 'percentage' (10000 = 100.00%). */
  percentageBps?: number;
}

export interface Expense {
  id: string;
  title: string;
  /** Integer minor units (> 0). Must equal sum(shares.map(s => s.amountMinor)). */
  amountMinor: number;
  paidById: string;
  category: ExpenseCategory;
  splitMode: SplitMode;
  shares: ExpenseShare[];
  /** ISO date string (YYYY-MM-DD). */
  date: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SettlementRecord {
  id: string;
  fromMemberId: string;
  toMemberId: string;
  /** Integer minor units (> 0). */
  amountMinor: number;
  method: SettlementMethod;
  /** ISO date string (YYYY-MM-DD). */
  date: string;
  note?: string;
  createdAt: string;
}

export interface SplitGroup {
  id: string;
  name: string;
  type: GroupType;
  currency: CurrencyCode;
  description?: string;
  members: Member[];
  expenses: Expense[];
  settlements: SettlementRecord[];
  createdAt: string;
  updatedAt: string;
}

export interface SplitFlowState {
  version: 1;
  activeGroupId: string | null;
  groups: SplitGroup[];
  theme: ThemeMode;
}

export interface MemberBalance {
  memberId: string;
  memberName: string;
  color: string;
  totalPaidMinor: number;
  totalOwedMinor: number;
  settlementsPaidMinor: number;
  settlementsReceivedMinor: number;
  /** netMinor = totalPaidMinor - totalOwedMinor + settlementsPaidMinor - settlementsReceivedMinor */
  netMinor: number;
}

export interface SimplifiedTransfer {
  id: string;
  fromMemberId: string;
  fromName: string;
  fromColor: string;
  toMemberId: string;
  toName: string;
  toColor: string;
  amountMinor: number;
}

export interface CategoryTotal {
  category: ExpenseCategory;
  totalMinor: number;
  count: number;
  percentage: number;
}

export interface GroupLedgerSummary {
  totalSpendMinor: number;
  totalSettledMinor: number;
  pendingTransferCount: number;
  outstandingDebtMinor: number;
  isAllSettled: boolean;
  balances: MemberBalance[];
  transfers: SimplifiedTransfer[];
  categoryBreakdown: CategoryTotal[];
}

export interface SplitValidationResult {
  valid: boolean;
  errors: string[];
  deltaMinor: number;
  deltaBps: number;
}

export interface CurrencyMeta {
  code: CurrencyCode;
  symbol: string;
  locale: string;
  name: string;
}

export interface CategoryMeta {
  id: ExpenseCategory;
  label: string;
  color: string;
}
