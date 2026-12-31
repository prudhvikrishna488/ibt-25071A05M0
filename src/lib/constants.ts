import type {
  CategoryMeta,
  CurrencyCode,
  CurrencyMeta,
  ExpenseCategory,
  GroupType,
  SettlementMethod,
} from '../types/splitflow';

export const STORAGE_KEY = 'splitflow.state.v1';
export const SHARE_HASH_PREFIX = '#share=';

export const CURRENCIES: Record<CurrencyCode, CurrencyMeta> = {
  INR: { code: 'INR', symbol: '₹', locale: 'en-IN', name: 'Indian Rupee' },
  USD: { code: 'USD', symbol: '$', locale: 'en-US', name: 'US Dollar' },
  EUR: { code: 'EUR', symbol: '€', locale: 'en-IE', name: 'Euro' },
  GBP: { code: 'GBP', symbol: '£', locale: 'en-GB', name: 'British Pound' },
};

export const CATEGORIES: CategoryMeta[] = [
  { id: 'food', label: 'Food & Dining', color: '#f97316' },
  { id: 'stay', label: 'Stay & Rent', color: '#6366f1' },
  { id: 'transport', label: 'Transport', color: '#06b6d4' },
  { id: 'groceries', label: 'Groceries', color: '#10b981' },
  { id: 'utilities', label: 'Utilities', color: '#eab308' },
  { id: 'entertainment', label: 'Activities', color: '#ec4899' },
  { id: 'shopping', label: 'Shopping', color: '#8b5cf6' },
  { id: 'other', label: 'Other', color: '#64748b' },
];

export const CATEGORY_MAP: Record<ExpenseCategory, CategoryMeta> = CATEGORIES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<ExpenseCategory, CategoryMeta>,
);

export const MEMBER_COLORS: string[] = [
  '#6366f1', // Indigo
  '#10b981', // Emerald
  '#f59e0b', // Amber
  '#ec4899', // Pink
  '#06b6d4', // Cyan
  '#8b5cf6', // Violet
  '#f97316', // Orange
  '#14b8a6', // Teal
];

export const SETTLEMENT_METHODS: { id: SettlementMethod; label: string }[] = [
  { id: 'upi', label: 'UPI' },
  { id: 'cash', label: 'Cash' },
  { id: 'bank', label: 'Bank Transfer' },
  { id: 'card', label: 'Card' },
  { id: 'other', label: 'Other' },
];

export const GROUP_TYPES: { id: GroupType; label: string }[] = [
  { id: 'trip', label: 'Trip' },
  { id: 'room', label: 'Room / Flat' },
  { id: 'event', label: 'Event' },
  { id: 'other', label: 'Other' },
];
