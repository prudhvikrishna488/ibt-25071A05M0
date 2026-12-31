import { describe, expect, it } from 'vitest';
import { createSampleTripGroup } from '../sampleData';
import {
  computeGroupLedgerSummary,
  computeMemberBalances,
  simplifyDebts,
  validateSettlementDraft,
} from '../simplify';
import type { SplitGroup } from '../../types/splitflow';

function makeBaseGroup(memberIds: string[]): SplitGroup {
  return {
    id: 'grp-test',
    name: 'Test Group',
    type: 'trip',
    currency: 'INR',
    members: memberIds.map((id, idx) => ({
      id,
      name: id.toUpperCase(),
      color: `#00000${idx}`,
      createdAt: '2026-01-01T00:00:00.000Z',
    })),
    expenses: [],
    settlements: [],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

describe('ledger balances & debt simplification', () => {
  it('collapses a circular 3-person debt cycle to zero transfers', () => {
    const group = makeBaseGroup(['a', 'b', 'c']);
    group.expenses = [
      {
        id: 'e1',
        title: 'A pays for B',
        amountMinor: 10000,
        paidById: 'a',
        category: 'food',
        splitMode: 'exact',
        shares: [{ memberId: 'b', amountMinor: 10000 }],
        date: '2026-01-01',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
      {
        id: 'e2',
        title: 'B pays for C',
        amountMinor: 10000,
        paidById: 'b',
        category: 'food',
        splitMode: 'exact',
        shares: [{ memberId: 'c', amountMinor: 10000 }],
        date: '2026-01-01',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
      {
        id: 'e3',
        title: 'C pays for A',
        amountMinor: 10000,
        paidById: 'c',
        category: 'food',
        splitMode: 'exact',
        shares: [{ memberId: 'a', amountMinor: 10000 }],
        date: '2026-01-01',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    ];

    const summary = computeGroupLedgerSummary(group);
    expect(summary.balances.every((b) => b.netMinor === 0)).toBe(true);
    expect(summary.transfers).toEqual([]);
    expect(summary.outstandingDebtMinor).toBe(0);
    expect(summary.isAllSettled).toBe(true);
  });

  it('collapses a debt chain A -> B -> C into a single transfer A -> C', () => {
    const group = makeBaseGroup(['a', 'b', 'c']);
    group.expenses = [
      {
        id: 'e1',
        title: 'B pays for A',
        amountMinor: 5000,
        paidById: 'b',
        category: 'transport',
        splitMode: 'exact',
        shares: [{ memberId: 'a', amountMinor: 5000 }],
        date: '2026-01-01',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
      {
        id: 'e2',
        title: 'C pays for B',
        amountMinor: 5000,
        paidById: 'c',
        category: 'transport',
        splitMode: 'exact',
        shares: [{ memberId: 'b', amountMinor: 5000 }],
        date: '2026-01-01',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    ];

    const transfers = simplifyDebts(computeMemberBalances(group));
    expect(transfers).toHaveLength(1);
    expect(transfers[0]).toMatchObject({
      fromMemberId: 'a',
      toMemberId: 'c',
      amountMinor: 5000,
    });
  });

  it('uses deterministic tie-breaking by memberId and obeys <= N-1 and zero-sum invariants', () => {
    const balances = [
      {
        memberId: 'm-z',
        memberName: 'Zed',
        color: '#111',
        totalPaidMinor: 1000,
        totalOwedMinor: 0,
        settlementsPaidMinor: 0,
        settlementsReceivedMinor: 0,
        netMinor: 1000,
      },
      {
        memberId: 'm-a',
        memberName: 'Amy',
        color: '#222',
        totalPaidMinor: 1000,
        totalOwedMinor: 0,
        settlementsPaidMinor: 0,
        settlementsReceivedMinor: 0,
        netMinor: 1000,
      },
      {
        memberId: 'm-d',
        memberName: 'Dan',
        color: '#333',
        totalPaidMinor: 0,
        totalOwedMinor: 1000,
        settlementsPaidMinor: 0,
        settlementsReceivedMinor: 0,
        netMinor: -1000,
      },
      {
        memberId: 'm-b',
        memberName: 'Ben',
        color: '#444',
        totalPaidMinor: 0,
        totalOwedMinor: 1000,
        settlementsPaidMinor: 0,
        settlementsReceivedMinor: 0,
        netMinor: -1000,
      },
    ];

    const transfers = simplifyDebts(balances);
    expect(transfers.length).toBeLessThanOrEqual(balances.length - 1);
    expect(transfers.every((t) => t.fromMemberId !== t.toMemberId)).toBe(true);
    // m-b < m-d and m-a < m-z
    expect(transfers).toEqual([
      expect.objectContaining({ fromMemberId: 'm-b', toMemberId: 'm-a', amountMinor: 1000 }),
      expect.objectContaining({ fromMemberId: 'm-d', toMemberId: 'm-z', amountMinor: 1000 }),
    ]);
  });

  it('tracks partial and full settle-ups on the sample trip group until isAllSettled is true', () => {
    const sample = createSampleTripGroup();
    const initialSummary = computeGroupLedgerSummary(sample);

    // Zero-sum invariant across all member balances
    const netSum = initialSummary.balances.reduce((sum, b) => sum + b.netMinor, 0);
    expect(netSum).toBe(0);

    // Every sample expense strictly reconciles
    for (const exp of sample.expenses) {
      expect(exp.shares.reduce((s, sh) => s + sh.amountMinor, 0)).toBe(exp.amountMinor);
    }

    expect(sample.expenses).toHaveLength(6);
    expect(sample.settlements).toHaveLength(1);
    expect(initialSummary.isAllSettled).toBe(false);
    expect(initialSummary.pendingTransferCount).toBeGreaterThan(0);
    expect(initialSummary.pendingTransferCount).toBeLessThanOrEqual(sample.members.length - 1);
    expect(initialSummary.categoryBreakdown[0].totalMinor).toBeGreaterThanOrEqual(
      initialSummary.categoryBreakdown[1].totalMinor,
    );

    // Record every simplified transfer to settle the group completely
    const settledGroup: SplitGroup = {
      ...sample,
      settlements: [
        ...sample.settlements,
        ...initialSummary.transfers.map((t, idx) => ({
          id: `set-final-${idx}`,
          fromMemberId: t.fromMemberId,
          toMemberId: t.toMemberId,
          amountMinor: t.amountMinor,
          method: 'upi' as const,
          date: '2026-02-15',
          createdAt: '2026-02-15T10:00:00.000Z',
        })),
      ],
    };

    const settledSummary = computeGroupLedgerSummary(settledGroup);
    expect(settledSummary.balances.every((b) => b.netMinor === 0)).toBe(true);
    expect(settledSummary.transfers).toEqual([]);
    expect(settledSummary.outstandingDebtMinor).toBe(0);
    expect(settledSummary.pendingTransferCount).toBe(0);
    expect(settledSummary.isAllSettled).toBe(true);
  });

  it('keeps empty groups unsettled=false and validates settlement drafts', () => {
    const empty = makeBaseGroup(['a', 'b']);
    const summary = computeGroupLedgerSummary(empty);
    expect(summary.isAllSettled).toBe(false);
    expect(summary.totalSpendMinor).toBe(0);

    expect(
      validateSettlementDraft({
        fromMemberId: 'a',
        toMemberId: 'b',
        amountMinor: 500,
        memberIdsInGroup: ['a', 'b'],
      }),
    ).toEqual({ valid: true, errors: [] });

    const invalid = validateSettlementDraft({
      fromMemberId: 'a',
      toMemberId: 'a',
      amountMinor: 0,
      memberIdsInGroup: ['a', 'b'],
    });
    expect(invalid.valid).toBe(false);
    expect(invalid.errors.length).toBeGreaterThanOrEqual(2);
  });
});
