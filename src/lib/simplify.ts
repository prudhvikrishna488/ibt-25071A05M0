import type {
  GroupLedgerSummary,
  MemberBalance,
  SimplifiedTransfer,
  SplitGroup,
} from '../types/splitflow';

export function computeMemberBalances(_group: SplitGroup): MemberBalance[] {
  throw new Error('Not implemented: computeMemberBalances');
}

export function simplifyDebts(_balances: MemberBalance[]): SimplifiedTransfer[] {
  throw new Error('Not implemented: simplifyDebts');
}

export function computeGroupLedgerSummary(_group: SplitGroup): GroupLedgerSummary {
  throw new Error('Not implemented: computeGroupLedgerSummary');
}

export function validateSettlementDraft(_draft: {
  fromMemberId: string;
  toMemberId: string;
  amountMinor: number;
  memberIdsInGroup: string[];
}): { valid: boolean; errors: string[] } {
  throw new Error('Not implemented: validateSettlementDraft');
}
