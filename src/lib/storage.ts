import { CATEGORY_MAP, CURRENCIES, SHARE_HASH_PREFIX, STORAGE_KEY } from './constants';
import type {
  CurrencyCode,
  Expense,
  ExpenseCategory,
  ExpenseShare,
  GroupType,
  Member,
  SettlementMethod,
  SettlementRecord,
  SplitFlowState,
  SplitGroup,
  SplitMode,
  ThemeMode,
} from '../types/splitflow';

const VALID_GROUP_TYPES = new Set<GroupType>(['trip', 'room', 'event', 'other']);
const VALID_SPLIT_MODES = new Set<SplitMode>(['equal', 'exact', 'percentage']);
const VALID_SETTLEMENT_METHODS = new Set<SettlementMethod>([
  'upi',
  'cash',
  'bank',
  'card',
  'other',
]);
const VALID_THEMES = new Set<ThemeMode>(['light', 'dark', 'system']);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isOptionalString(value: unknown): value is string | undefined {
  return value === undefined || typeof value === 'string';
}

function validateMember(value: unknown): { ok: true; member: Member } | { ok: false; error: string } {
  if (!isRecord(value)) {
    return { ok: false, error: 'Member must be an object.' };
  }
  if (!isNonEmptyString(value.id)) {
    return { ok: false, error: 'Member is missing a valid id.' };
  }
  if (!isNonEmptyString(value.name)) {
    return { ok: false, error: `Member "${value.id}" is missing a valid name.` };
  }
  if (typeof value.color !== 'string' || typeof value.createdAt !== 'string') {
    return { ok: false, error: `Member "${value.id}" has invalid metadata.` };
  }
  if (!isOptionalString(value.upiId)) {
    return { ok: false, error: `Member "${value.id}" has an invalid UPI ID.` };
  }

  return {
    ok: true,
    member: {
      id: value.id,
      name: value.name,
      color: value.color,
      upiId: value.upiId,
      createdAt: value.createdAt,
    },
  };
}

function validateExpense(
  value: unknown,
  memberIds: Set<string>,
): { ok: true; expense: Expense } | { ok: false; error: string } {
  if (!isRecord(value)) {
    return { ok: false, error: 'Expense must be an object.' };
  }
  if (!isNonEmptyString(value.id)) {
    return { ok: false, error: 'Expense is missing a valid id.' };
  }
  if (!isNonEmptyString(value.title)) {
    return { ok: false, error: `Expense "${value.id}" is missing a title.` };
  }
  if (typeof value.amountMinor !== 'number' || !Number.isInteger(value.amountMinor) || value.amountMinor <= 0) {
    return { ok: false, error: `Expense "${value.id}" must have a positive integer amountMinor.` };
  }
  if (typeof value.paidById !== 'string' || !memberIds.has(value.paidById)) {
    return { ok: false, error: `Expense "${value.id}" references an unknown payer.` };
  }
  if (typeof value.category !== 'string' || !(value.category in CATEGORY_MAP)) {
    return { ok: false, error: `Expense "${value.id}" has an invalid category.` };
  }
  if (typeof value.splitMode !== 'string' || !VALID_SPLIT_MODES.has(value.splitMode as SplitMode)) {
    return { ok: false, error: `Expense "${value.id}" has an invalid splitMode.` };
  }
  if (
    typeof value.date !== 'string' ||
    typeof value.createdAt !== 'string' ||
    typeof value.updatedAt !== 'string' ||
    !isOptionalString(value.notes)
  ) {
    return { ok: false, error: `Expense "${value.id}" has invalid date or notes fields.` };
  }
  if (!Array.isArray(value.shares) || value.shares.length === 0) {
    return { ok: false, error: `Expense "${value.id}" must include at least one share.` };
  }

  const splitMode = value.splitMode as SplitMode;
  const seenShareMembers = new Set<string>();
  const shares: ExpenseShare[] = [];
  let sumSharesMinor = 0;
  let sumBps = 0;

  for (const rawShare of value.shares) {
    if (!isRecord(rawShare)) {
      return { ok: false, error: `Expense "${value.id}" contains an invalid share entry.` };
    }
    if (typeof rawShare.memberId !== 'string' || !memberIds.has(rawShare.memberId)) {
      return { ok: false, error: `Expense "${value.id}" share references an unknown member.` };
    }
    if (seenShareMembers.has(rawShare.memberId)) {
      return { ok: false, error: `Expense "${value.id}" contains duplicate member shares.` };
    }
    seenShareMembers.add(rawShare.memberId);

    if (
      typeof rawShare.amountMinor !== 'number' ||
      !Number.isInteger(rawShare.amountMinor) ||
      rawShare.amountMinor < 0
    ) {
      return { ok: false, error: `Expense "${value.id}" share has an invalid amountMinor.` };
    }
    sumSharesMinor += rawShare.amountMinor;

    if (splitMode === 'percentage') {
      if (
        typeof rawShare.percentageBps !== 'number' ||
        !Number.isInteger(rawShare.percentageBps) ||
        rawShare.percentageBps < 0 ||
        rawShare.percentageBps > 10000
      ) {
        return { ok: false, error: `Expense "${value.id}" share has invalid percentageBps.` };
      }
      sumBps += rawShare.percentageBps;
    } else if (rawShare.percentageBps !== undefined && typeof rawShare.percentageBps !== 'number') {
      return { ok: false, error: `Expense "${value.id}" share has invalid percentageBps.` };
    }

    shares.push({
      memberId: rawShare.memberId,
      amountMinor: rawShare.amountMinor,
      ...(rawShare.percentageBps !== undefined ? { percentageBps: rawShare.percentageBps } : {}),
    });
  }

  if (sumSharesMinor !== value.amountMinor) {
    return {
      ok: false,
      error: `Expense "${value.id}" shares sum (${sumSharesMinor}) does not equal amountMinor (${value.amountMinor}).`,
    };
  }

  if (splitMode === 'percentage' && sumBps !== 10000) {
    return {
      ok: false,
      error: `Expense "${value.id}" percentage shares sum (${sumBps}) must equal 10000 bps.`,
    };
  }

  return {
    ok: true,
    expense: {
      id: value.id,
      title: value.title,
      amountMinor: value.amountMinor,
      paidById: value.paidById,
      category: value.category as ExpenseCategory,
      splitMode,
      shares,
      date: value.date,
      notes: value.notes,
      createdAt: value.createdAt,
      updatedAt: value.updatedAt,
    },
  };
}

function validateSettlement(
  value: unknown,
  memberIds: Set<string>,
): { ok: true; settlement: SettlementRecord } | { ok: false; error: string } {
  if (!isRecord(value)) {
    return { ok: false, error: 'Settlement must be an object.' };
  }
  if (!isNonEmptyString(value.id)) {
    return { ok: false, error: 'Settlement is missing a valid id.' };
  }
  if (typeof value.fromMemberId !== 'string' || !memberIds.has(value.fromMemberId)) {
    return { ok: false, error: `Settlement "${value.id}" references an unknown fromMemberId.` };
  }
  if (typeof value.toMemberId !== 'string' || !memberIds.has(value.toMemberId)) {
    return { ok: false, error: `Settlement "${value.id}" references an unknown toMemberId.` };
  }
  if (value.fromMemberId === value.toMemberId) {
    return { ok: false, error: `Settlement "${value.id}" cannot have the same payer and recipient.` };
  }
  if (typeof value.amountMinor !== 'number' || !Number.isInteger(value.amountMinor) || value.amountMinor <= 0) {
    return { ok: false, error: `Settlement "${value.id}" must have a positive integer amountMinor.` };
  }
  if (
    typeof value.method !== 'string' ||
    !VALID_SETTLEMENT_METHODS.has(value.method as SettlementMethod)
  ) {
    return { ok: false, error: `Settlement "${value.id}" has an invalid method.` };
  }
  if (
    typeof value.date !== 'string' ||
    typeof value.createdAt !== 'string' ||
    !isOptionalString(value.note)
  ) {
    return { ok: false, error: `Settlement "${value.id}" has invalid metadata.` };
  }

  return {
    ok: true,
    settlement: {
      id: value.id,
      fromMemberId: value.fromMemberId,
      toMemberId: value.toMemberId,
      amountMinor: value.amountMinor,
      method: value.method as SettlementMethod,
      date: value.date,
      note: value.note,
      createdAt: value.createdAt,
    },
  };
}

/**
 * Strictly validates an untrusted object as a `SplitGroup`, including member
 * references, integer minor units, and expense share sum reconciliation.
 */
export function validateSplitGroup(
  value: unknown,
): { ok: true; group: SplitGroup } | { ok: false; error: string } {
  if (!isRecord(value)) {
    return { ok: false, error: 'Group payload must be a JSON object.' };
  }
  if (!isNonEmptyString(value.id)) {
    return { ok: false, error: 'Group is missing a valid id.' };
  }
  if (!isNonEmptyString(value.name)) {
    return { ok: false, error: 'Group is missing a valid name.' };
  }
  if (typeof value.type !== 'string' || !VALID_GROUP_TYPES.has(value.type as GroupType)) {
    return { ok: false, error: 'Group has an invalid type.' };
  }
  if (typeof value.currency !== 'string' || !(value.currency in CURRENCIES)) {
    return { ok: false, error: 'Group has an unsupported currency.' };
  }
  if (
    !isOptionalString(value.description) ||
    typeof value.createdAt !== 'string' ||
    typeof value.updatedAt !== 'string'
  ) {
    return { ok: false, error: 'Group has invalid timestamps or description.' };
  }
  if (!Array.isArray(value.members)) {
    return { ok: false, error: 'Group members must be an array.' };
  }
  if (!Array.isArray(value.expenses)) {
    return { ok: false, error: 'Group expenses must be an array.' };
  }
  if (!Array.isArray(value.settlements)) {
    return { ok: false, error: 'Group settlements must be an array.' };
  }

  const members: Member[] = [];
  const memberIds = new Set<string>();
  for (const rawMember of value.members) {
    const res = validateMember(rawMember);
    if (!res.ok) {
      return res;
    }
    if (memberIds.has(res.member.id)) {
      return { ok: false, error: `Duplicate member id "${res.member.id}".` };
    }
    memberIds.add(res.member.id);
    members.push(res.member);
  }

  const expenses: Expense[] = [];
  const expenseIds = new Set<string>();
  for (const rawExpense of value.expenses) {
    const res = validateExpense(rawExpense, memberIds);
    if (!res.ok) {
      return res;
    }
    if (expenseIds.has(res.expense.id)) {
      return { ok: false, error: `Duplicate expense id "${res.expense.id}".` };
    }
    expenseIds.add(res.expense.id);
    expenses.push(res.expense);
  }

  const settlements: SettlementRecord[] = [];
  const settlementIds = new Set<string>();
  for (const rawSettlement of value.settlements) {
    const res = validateSettlement(rawSettlement, memberIds);
    if (!res.ok) {
      return res;
    }
    if (settlementIds.has(res.settlement.id)) {
      return { ok: false, error: `Duplicate settlement id "${res.settlement.id}".` };
    }
    settlementIds.add(res.settlement.id);
    settlements.push(res.settlement);
  }

  return {
    ok: true,
    group: {
      id: value.id,
      name: value.name,
      type: value.type as GroupType,
      currency: value.currency as CurrencyCode,
      description: value.description,
      members,
      expenses,
      settlements,
      createdAt: value.createdAt,
      updatedAt: value.updatedAt,
    },
  };
}

/**
 * Strictly validates an untrusted object as a `SplitFlowState`.
 */
export function validateSplitFlowState(
  value: unknown,
): { ok: true; state: SplitFlowState } | { ok: false; error: string } {
  if (!isRecord(value)) {
    return { ok: false, error: 'Workspace state must be a JSON object.' };
  }
  if (value.version !== 1) {
    return { ok: false, error: 'Unsupported workspace version.' };
  }
  if (typeof value.theme !== 'string' || !VALID_THEMES.has(value.theme as ThemeMode)) {
    return { ok: false, error: 'Invalid workspace theme.' };
  }
  if (!Array.isArray(value.groups)) {
    return { ok: false, error: 'Workspace groups must be an array.' };
  }

  const groups: SplitGroup[] = [];
  const groupIds = new Set<string>();
  for (const rawGroup of value.groups) {
    const res = validateSplitGroup(rawGroup);
    if (!res.ok) {
      return res;
    }
    if (groupIds.has(res.group.id)) {
      return { ok: false, error: `Duplicate group id "${res.group.id}".` };
    }
    groupIds.add(res.group.id);
    groups.push(res.group);
  }

  if (value.activeGroupId !== null && typeof value.activeGroupId !== 'string') {
    return { ok: false, error: 'Invalid activeGroupId.' };
  }

  if (value.activeGroupId !== null && !groupIds.has(value.activeGroupId)) {
    return { ok: false, error: `activeGroupId "${value.activeGroupId}" does not exist in groups.` };
  }

  return {
    ok: true,
    state: {
      version: 1,
      activeGroupId: value.activeGroupId,
      groups,
      theme: value.theme as ThemeMode,
    },
  };
}

export function createInitialState(): SplitFlowState {
  return {
    version: 1,
    activeGroupId: null,
    groups: [],
    theme: 'system',
  };
}

function getLocalStorage(): Storage | null {
  const candidates: unknown[] = [];
  try {
    if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis) {
      candidates.push(globalThis.localStorage);
    }
  } catch {
    // Ignore restricted globalThis.localStorage access.
  }
  try {
    if (typeof window !== 'undefined' && 'localStorage' in window) {
      candidates.push(window.localStorage);
    }
  } catch {
    // Ignore restricted window.localStorage access.
  }

  for (const candidate of candidates) {
    if (
      candidate &&
      typeof (candidate as Storage).getItem === 'function' &&
      typeof (candidate as Storage).setItem === 'function'
    ) {
      return candidate as Storage;
    }
  }
  return null;
}

export function loadState(): SplitFlowState {
  const storage = getLocalStorage();
  if (!storage) {
    return createInitialState();
  }

  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) {
      return createInitialState();
    }
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed) || parsed.version !== 1 || !Array.isArray(parsed.groups)) {
      return createInitialState();
    }

    const validGroups: SplitGroup[] = [];
    const seenIds = new Set<string>();
    for (const rawGroup of parsed.groups) {
      const checked = validateSplitGroup(rawGroup);
      if (checked.ok && !seenIds.has(checked.group.id)) {
        seenIds.add(checked.group.id);
        validGroups.push(checked.group);
      }
    }

    const theme: ThemeMode =
      typeof parsed.theme === 'string' && VALID_THEMES.has(parsed.theme as ThemeMode)
        ? (parsed.theme as ThemeMode)
        : 'system';

    const activeGroupId =
      typeof parsed.activeGroupId === 'string' && seenIds.has(parsed.activeGroupId)
        ? parsed.activeGroupId
        : validGroups[0]?.id ?? null;

    return {
      version: 1,
      activeGroupId,
      groups: validGroups,
      theme,
    };
  } catch {
    return createInitialState();
  }
}

export function saveState(state: SplitFlowState): void {
  const storage = getLocalStorage();
  if (!storage) {
    return;
  }

  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota / privacy mode errors safely.
  }
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(encoded: string): Uint8Array {
  if (!/^[A-Za-z0-9\-_]+$/.test(encoded)) {
    throw new Error('Invalid base64url characters.');
  }
  const base64 = encoded.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Encodes a `SplitGroup` into a UTF-8 safe base64url string.
 */
export function encodeSharePayload(group: SplitGroup): string {
  const json = JSON.stringify(group);
  const bytes = new TextEncoder().encode(json);
  return bytesToBase64Url(bytes);
}

/**
 * Decodes and strictly validates a base64url-encoded `SplitGroup` share payload.
 */
export function decodeSharePayload(
  encoded: string,
): { ok: true; group: SplitGroup } | { ok: false; error: string } {
  const trimmed = typeof encoded === 'string' ? encoded.trim() : '';
  if (trimmed.length === 0) {
    return { ok: false, error: 'Share payload is empty.' };
  }

  try {
    const bytes = base64UrlToBytes(trimmed);
    const json = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    const parsed: unknown = JSON.parse(json);
    return validateSplitGroup(parsed);
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to decode share payload.',
    };
  }
}

export function extractShareFromHash(hash: string): string | null {
  if (typeof hash !== 'string') {
    return null;
  }
  const idx = hash.indexOf(SHARE_HASH_PREFIX);
  if (idx === -1) {
    return null;
  }
  const payload = hash.slice(idx + SHARE_HASH_PREFIX.length).trim();
  return payload.length > 0 ? payload : null;
}

export function buildShareUrl(group: SplitGroup, baseUrl?: string): string {
  const encoded = encodeSharePayload(group);
  const rawBase =
    baseUrl !== undefined
      ? baseUrl
      : typeof window !== 'undefined'
        ? window.location.href
        : '';
  const cleanBase = rawBase.split('#')[0];
  return `${cleanBase}${SHARE_HASH_PREFIX}${encoded}`;
}
