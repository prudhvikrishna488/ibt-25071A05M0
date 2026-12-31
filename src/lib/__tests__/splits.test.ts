import { describe, expect, it } from 'vitest';
import {
  computeEqualShares,
  computePercentageShares,
  validateExpenseDraft,
} from '../splits';

describe('split math engine', () => {
  describe('computeEqualShares', () => {
    it('returns empty array when memberIds is empty', () => {
      expect(computeEqualShares(10000, [])).toEqual([]);
    });

    it('splits ₹100 (10000 minor) among 3 members cleanly with deterministic remainder', () => {
      const shares = computeEqualShares(10000, ['m1', 'm2', 'm3']);
      expect(shares).toEqual([
        { memberId: 'm1', amountMinor: 3334 },
        { memberId: 'm2', amountMinor: 3333 },
        { memberId: 'm3', amountMinor: 3333 },
      ]);
      expect(shares.reduce((s, x) => s + x.amountMinor, 0)).toBe(10000);
    });

    it('distributes +1 minor unit to first (amountMinor % n) members for any remainder', () => {
      const shares = computeEqualShares(2, ['a', 'b', 'c', 'd', 'e']);
      expect(shares.map((s) => s.amountMinor)).toEqual([1, 1, 0, 0, 0]);
      expect(shares.reduce((s, x) => s + x.amountMinor, 0)).toBe(2);
    });
  });

  describe('computePercentageShares (Hamilton / Largest Remainder)', () => {
    it('returns empty array when entries is empty', () => {
      expect(computePercentageShares(10000, [])).toEqual([]);
    });

    it('assigns remainder to entries with largest fractional remainders', () => {
      // 100 * 3333 / 10000 = 33.33, 100 * 3334 / 10000 = 33.34 -> last member wins +1
      const shares = computePercentageShares(100, [
        { memberId: 'a', percentageBps: 3333 },
        { memberId: 'b', percentageBps: 3333 },
        { memberId: 'c', percentageBps: 3334 },
      ]);
      expect(shares).toEqual([
        { memberId: 'a', amountMinor: 33, percentageBps: 3333 },
        { memberId: 'b', amountMinor: 33, percentageBps: 3333 },
        { memberId: 'c', amountMinor: 34, percentageBps: 3334 },
      ]);

      // 1 minor unit split 10% / 40% / 50% -> 50% has largest remainder
      const singleUnit = computePercentageShares(1, [
        { memberId: 'a', percentageBps: 1000 },
        { memberId: 'b', percentageBps: 4000 },
        { memberId: 'c', percentageBps: 5000 },
      ]);
      expect(singleUnit.map((s) => s.amountMinor)).toEqual([0, 0, 1]);
    });

    it('strictly sums to amountMinor across tricky amounts and bps distributions', () => {
      const distributions = [
        [3334, 3333, 3333],
        [1429, 2857, 5714],
        [1, 2, 9997],
        [2501, 2499, 2501, 2499],
      ];

      for (const bpsList of distributions) {
        for (let amount = 1; amount <= 250; amount += 1) {
          const shares = computePercentageShares(
            amount,
            bpsList.map((percentageBps, i) => ({ memberId: `m${i}`, percentageBps })),
          );
          const total = shares.reduce((sum, s) => sum + s.amountMinor, 0);
          expect(total).toBe(amount);
        }
      }
    });
  });

  describe('validateExpenseDraft', () => {
    const members = ['m1', 'm2', 'm3'];

    it('accepts valid equal, exact, and percentage drafts', () => {
      const equalRes = validateExpenseDraft({
        title: 'Dinner',
        amountMinor: 10000,
        paidById: 'm1',
        splitMode: 'equal',
        shares: computeEqualShares(10000, members),
        memberIdsInGroup: members,
      });
      expect(equalRes).toEqual({ valid: true, errors: [], deltaMinor: 0, deltaBps: 0 });

      const pctRes = validateExpenseDraft({
        title: 'Cab',
        amountMinor: 4999,
        paidById: 'm2',
        splitMode: 'percentage',
        shares: computePercentageShares(4999, [
          { memberId: 'm1', percentageBps: 5000 },
          { memberId: 'm2', percentageBps: 3000 },
          { memberId: 'm3', percentageBps: 2000 },
        ]),
        memberIdsInGroup: members,
      });
      expect(pctRes).toEqual({ valid: true, errors: [], deltaMinor: 0, deltaBps: 0 });
    });

    it('reports exact deltaMinor and deltaBps on mismatched splits', () => {
      const underExact = validateExpenseDraft({
        title: 'Snacks',
        amountMinor: 1000,
        paidById: 'm1',
        splitMode: 'exact',
        shares: [
          { memberId: 'm1', amountMinor: 400 },
          { memberId: 'm2', amountMinor: 350 },
        ],
        memberIdsInGroup: members,
      });
      expect(underExact.valid).toBe(false);
      expect(underExact.deltaMinor).toBe(250);
      expect(underExact.deltaBps).toBe(0);

      const overPct = validateExpenseDraft({
        title: 'Hotel',
        amountMinor: 1000,
        paidById: 'm1',
        splitMode: 'percentage',
        shares: [
          { memberId: 'm1', amountMinor: 600, percentageBps: 6000 },
          { memberId: 'm2', amountMinor: 500, percentageBps: 5000 },
        ],
        memberIdsInGroup: members,
      });
      expect(overPct.valid).toBe(false);
      expect(overPct.deltaMinor).toBe(-100);
      expect(overPct.deltaBps).toBe(-1000);
    });

    it('rejects empty title, non-positive/float amount, unknown members, duplicates, and negative shares', () => {
      const res = validateExpenseDraft({
        title: '   ',
        amountMinor: 100.5,
        paidById: 'unknown',
        splitMode: 'exact',
        shares: [
          { memberId: 'm1', amountMinor: -10 },
          { memberId: 'm1', amountMinor: 50 },
          { memberId: 'ghost', amountMinor: 60 },
        ],
        memberIdsInGroup: members,
      });

      expect(res.valid).toBe(false);
      expect(res.errors.length).toBeGreaterThanOrEqual(5);
    });
  });
});
