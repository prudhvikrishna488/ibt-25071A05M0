import type { ExpenseShare, SplitMode, SplitValidationResult } from '../types/splitflow';

/**
 * Splits `amountMinor` equally among `memberIds`, distributing any remainder
 * (+1 minor unit each) deterministically to the first `amountMinor % n` members.
 */
export function computeEqualShares(amountMinor: number, memberIds: string[]): ExpenseShare[] {
  if (memberIds.length === 0) {
    return [];
  }

  const n = memberIds.length;
  const safeTotal = Number.isInteger(amountMinor) && amountMinor > 0 ? amountMinor : 0;
  const base = Math.floor(safeTotal / n);
  const remainder = safeTotal % n;

  return memberIds.map((memberId, index) => ({
    memberId,
    amountMinor: base + (index < remainder ? 1 : 0),
  }));
}

/**
 * Splits `amountMinor` by percentage basis points (10000 bps = 100.00%) using
 * the Largest Remainder (Hamilton) method with exact integer arithmetic.
 * Guarantees `sum(shares.amountMinor) === amountMinor` whenever `sum(percentageBps) === 10000`.
 */
export function computePercentageShares(
  amountMinor: number,
  entries: { memberId: string; percentageBps: number }[],
): ExpenseShare[] {
  if (entries.length === 0) {
    return [];
  }

  const safeTotal = Number.isInteger(amountMinor) && amountMinor > 0 ? amountMinor : 0;
  let sumBase = 0;
  let sumBps = 0;
  let sumRemainder = 0;

  const computed = entries.map((entry, index) => {
    const bps = Number.isInteger(entry.percentageBps) && entry.percentageBps > 0 ? entry.percentageBps : 0;
    const numerator = safeTotal * bps;
    const base = Math.floor(numerator / 10000);
    const remainder = numerator % 10000;

    sumBase += base;
    sumBps += bps;
    sumRemainder += remainder;

    return {
      memberId: entry.memberId,
      percentageBps: bps,
      base,
      remainder,
      index,
    };
  });

  const extraUnits =
    sumBps === 10000 ? safeTotal - sumBase : Math.floor(sumRemainder / 10000);

  if (extraUnits > 0) {
    const ranked = [...computed].sort((a, b) => {
      if (b.remainder !== a.remainder) {
        return b.remainder - a.remainder;
      }
      return a.index - b.index;
    });

    for (let i = 0; i < Math.min(extraUnits, ranked.length); i += 1) {
      ranked[i].base += 1;
    }
  }

  return computed.map((item) => ({
    memberId: item.memberId,
    amountMinor: item.base,
    percentageBps: item.percentageBps,
  }));
}

/**
 * Validates an expense draft, checking title, positive integer amount, group member
 * references, duplicate shares, share sum reconciliation, and percentage bps sum.
 */
export function validateExpenseDraft(draft: {
  title: string;
  amountMinor: number;
  paidById: string;
  splitMode: SplitMode;
  shares: ExpenseShare[];
  memberIdsInGroup: string[];
}): SplitValidationResult {
  const errors: string[] = [];
  const memberSet = new Set(draft.memberIdsInGroup);

  if (!draft.title || draft.title.trim().length === 0) {
    errors.push('Expense title is required.');
  }

  const hasValidAmount = Number.isInteger(draft.amountMinor) && draft.amountMinor > 0;
  if (!hasValidAmount) {
    errors.push('Expense amount must be a positive integer in minor units.');
  }

  if (!draft.paidById || !memberSet.has(draft.paidById)) {
    errors.push('Payer must be a valid member of the group.');
  }

  if (!Array.isArray(draft.shares) || draft.shares.length === 0) {
    errors.push('At least one member share is required.');
  }

  const seenMemberIds = new Set<string>();
  let sumShares = 0;
  let sumBps = 0;
  let hasInvalidBps = false;

  for (const share of draft.shares) {
    if (!memberSet.has(share.memberId)) {
      errors.push(`Share references unknown member "${share.memberId}".`);
    }

    if (seenMemberIds.has(share.memberId)) {
      errors.push(`Duplicate share for member "${share.memberId}".`);
    } else {
      seenMemberIds.add(share.memberId);
    }

    if (!Number.isInteger(share.amountMinor) || share.amountMinor < 0) {
      errors.push(`Share amount for member "${share.memberId}" must be a non-negative integer.`);
    } else {
      sumShares += share.amountMinor;
    }

    if (draft.splitMode === 'percentage') {
      if (
        typeof share.percentageBps !== 'number' ||
        !Number.isInteger(share.percentageBps) ||
        share.percentageBps < 0 ||
        share.percentageBps > 10000
      ) {
        hasInvalidBps = true;
        errors.push(`Percentage for member "${share.memberId}" must be between 0% and 100%.`);
      } else {
        sumBps += share.percentageBps;
      }
    }
  }

  const targetAmount = Number.isFinite(draft.amountMinor) ? draft.amountMinor : 0;
  const deltaMinor = targetAmount - sumShares;
  if (draft.shares.length > 0 && hasValidAmount && deltaMinor !== 0) {
    errors.push(`Split shares must sum to the expense total (delta: ${deltaMinor}).`);
  }

  const deltaBps = draft.splitMode === 'percentage' ? 10000 - sumBps : 0;
  if (draft.splitMode === 'percentage' && draft.shares.length > 0 && !hasInvalidBps && deltaBps !== 0) {
    errors.push(`Split percentages must sum to 100.00% (delta: ${deltaBps} bps).`);
  }

  return {
    valid: errors.length === 0,
    errors,
    deltaMinor,
    deltaBps,
  };
}
