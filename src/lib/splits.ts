import type { ExpenseShare, SplitMode, SplitValidationResult } from '../types/splitflow';

export function computeEqualShares(_amountMinor: number, _memberIds: string[]): ExpenseShare[] {
  throw new Error('Not implemented: computeEqualShares');
}

export function computePercentageShares(
  _amountMinor: number,
  _entries: { memberId: string; percentageBps: number }[],
): ExpenseShare[] {
  throw new Error('Not implemented: computePercentageShares');
}

export function validateExpenseDraft(_draft: {
  title: string;
  amountMinor: number;
  paidById: string;
  splitMode: SplitMode;
  shares: ExpenseShare[];
  memberIdsInGroup: string[];
}): SplitValidationResult {
  throw new Error('Not implemented: validateExpenseDraft');
}
