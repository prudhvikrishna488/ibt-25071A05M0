import type {
  CategoryTotal,
  ExpenseCategory,
  GroupLedgerSummary,
  MemberBalance,
  SimplifiedTransfer,
  SplitGroup,
} from '../types/splitflow';

/**
 * Computes each member's paid, owed, settlement, and net balance in minor units.
 * `netMinor = totalPaidMinor - totalOwedMinor + settlementsPaidMinor - settlementsReceivedMinor`.
 */
export function computeMemberBalances(group: SplitGroup): MemberBalance[] {
  const map = new Map<string, MemberBalance>();

  for (const member of group.members) {
    map.set(member.id, {
      memberId: member.id,
      memberName: member.name,
      color: member.color,
      totalPaidMinor: 0,
      totalOwedMinor: 0,
      settlementsPaidMinor: 0,
      settlementsReceivedMinor: 0,
      netMinor: 0,
    });
  }

  for (const expense of group.expenses) {
    const payer = map.get(expense.paidById);
    if (payer) {
      payer.totalPaidMinor += expense.amountMinor;
    }

    for (const share of expense.shares) {
      const owedMember = map.get(share.memberId);
      if (owedMember) {
        owedMember.totalOwedMinor += share.amountMinor;
      }
    }
  }

  for (const settlement of group.settlements) {
    const from = map.get(settlement.fromMemberId);
    if (from) {
      from.settlementsPaidMinor += settlement.amountMinor;
    }

    const to = map.get(settlement.toMemberId);
    if (to) {
      to.settlementsReceivedMinor += settlement.amountMinor;
    }
  }

  return group.members.map((member) => {
    const balance = map.get(member.id)!;
    balance.netMinor =
      balance.totalPaidMinor -
      balance.totalOwedMinor +
      balance.settlementsPaidMinor -
      balance.settlementsReceivedMinor;
    return balance;
  });
}

interface Participant {
  memberId: string;
  memberName: string;
  color: string;
  amount: number;
}

function compareParticipants(a: Participant, b: Participant): number {
  if (b.amount !== a.amount) {
    return b.amount - a.amount;
  }
  return a.memberId < b.memberId ? -1 : a.memberId > b.memberId ? 1 : 0;
}

/**
 * Greedy min-cash-flow simplification: repeatedly pairs the largest creditor with
 * the largest debtor (deterministic tie-breaking by `memberId`), producing at most
 * `N - 1` transfers with zero self-transfers.
 */
export function simplifyDebts(balances: MemberBalance[]): SimplifiedTransfer[] {
  const creditors: Participant[] = [];
  const debtors: Participant[] = [];

  for (const balance of balances) {
    if (balance.netMinor > 0) {
      creditors.push({
        memberId: balance.memberId,
        memberName: balance.memberName,
        color: balance.color,
        amount: balance.netMinor,
      });
    } else if (balance.netMinor < 0) {
      debtors.push({
        memberId: balance.memberId,
        memberName: balance.memberName,
        color: balance.color,
        amount: -balance.netMinor,
      });
    }
  }

  const transfers: SimplifiedTransfer[] = [];

  while (creditors.length > 0 && debtors.length > 0) {
    creditors.sort(compareParticipants);
    debtors.sort(compareParticipants);

    const creditor = creditors[0];
    const debtor = debtors[0];
    const transferAmount = Math.min(creditor.amount, debtor.amount);

    if (transferAmount > 0 && debtor.memberId !== creditor.memberId) {
      transfers.push({
        id: `${debtor.memberId}->${creditor.memberId}`,
        fromMemberId: debtor.memberId,
        fromName: debtor.memberName,
        fromColor: debtor.color,
        toMemberId: creditor.memberId,
        toName: creditor.memberName,
        toColor: creditor.color,
        amountMinor: transferAmount,
      });
    }

    creditor.amount -= transferAmount;
    debtor.amount -= transferAmount;

    if (creditor.amount === 0) {
      creditors.shift();
    }
    if (debtor.amount === 0) {
      debtors.shift();
    }
  }

  return transfers;
}

/**
 * Computes full ledger summary for a group: balances, simplified transfers,
 * totals, settlement status, and descending category breakdown.
 */
export function computeGroupLedgerSummary(group: SplitGroup): GroupLedgerSummary {
  const balances = computeMemberBalances(group);
  const transfers = simplifyDebts(balances);

  const totalSpendMinor = group.expenses.reduce((sum, exp) => sum + exp.amountMinor, 0);
  const totalSettledMinor = group.settlements.reduce((sum, s) => sum + s.amountMinor, 0);
  const pendingTransferCount = transfers.length;
  const outstandingDebtMinor = transfers.reduce((sum, t) => sum + t.amountMinor, 0);
  const isAllSettled =
    outstandingDebtMinor === 0 && (group.expenses.length > 0 || group.settlements.length > 0);

  const categoryTotals = new Map<ExpenseCategory, { totalMinor: number; count: number }>();
  for (const expense of group.expenses) {
    const existing = categoryTotals.get(expense.category);
    if (existing) {
      existing.totalMinor += expense.amountMinor;
      existing.count += 1;
    } else {
      categoryTotals.set(expense.category, {
        totalMinor: expense.amountMinor,
        count: 1,
      });
    }
  }

  const categoryBreakdown: CategoryTotal[] = Array.from(categoryTotals.entries())
    .map(([category, stats]) => ({
      category,
      totalMinor: stats.totalMinor,
      count: stats.count,
      percentage:
        totalSpendMinor > 0
          ? Math.round((stats.totalMinor / totalSpendMinor) * 10000) / 100
          : 0,
    }))
    .sort((a, b) => {
      if (b.totalMinor !== a.totalMinor) {
        return b.totalMinor - a.totalMinor;
      }
      return a.category < b.category ? -1 : a.category > b.category ? 1 : 0;
    });

  return {
    totalSpendMinor,
    totalSettledMinor,
    pendingTransferCount,
    outstandingDebtMinor,
    isAllSettled,
    balances,
    transfers,
    categoryBreakdown,
  };
}

/**
 * Validates a settlement payment draft between two distinct group members.
 */
export function validateSettlementDraft(draft: {
  fromMemberId: string;
  toMemberId: string;
  amountMinor: number;
  memberIdsInGroup: string[];
}): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  const memberSet = new Set(draft.memberIdsInGroup);

  if (!draft.fromMemberId || !memberSet.has(draft.fromMemberId)) {
    errors.push('Payer must be a valid member of the group.');
  }

  if (!draft.toMemberId || !memberSet.has(draft.toMemberId)) {
    errors.push('Recipient must be a valid member of the group.');
  }

  if (draft.fromMemberId && draft.toMemberId && draft.fromMemberId === draft.toMemberId) {
    errors.push('Payer and recipient must be different members.');
  }

  if (!Number.isInteger(draft.amountMinor) || draft.amountMinor <= 0) {
    errors.push('Settlement amount must be a positive integer in minor units.');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
