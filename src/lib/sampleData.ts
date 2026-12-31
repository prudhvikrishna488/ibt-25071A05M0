import { MEMBER_COLORS } from './constants';
import { computeEqualShares, computePercentageShares } from './splits';
import type { SplitGroup } from '../types/splitflow';

/**
 * Creates a realistic sample "Goa Weekend Getaway" group in INR with 4 members,
 * 6 expenses spanning equal, exact, and percentage splits, and 1 partial settlement.
 */
export function createSampleTripGroup(): SplitGroup {
  const now = '2026-02-14T10:00:00.000Z';

  const aaravId = 'mem-aarav';
  const diyaId = 'mem-diya';
  const kabirId = 'mem-kabir';
  const meeraId = 'mem-meera';
  const allMemberIds = [aaravId, diyaId, kabirId, meeraId];

  return {
    id: 'grp-goa-getaway',
    name: 'Goa Weekend Getaway',
    type: 'trip',
    currency: 'INR',
    description: '3-day Candolim beach villa, scooters, seafood & water sports',
    members: [
      {
        id: aaravId,
        name: 'Aarav',
        color: MEMBER_COLORS[0],
        upiId: 'aarav@okicici',
        createdAt: '2026-02-12T08:00:00.000Z',
      },
      {
        id: diyaId,
        name: 'Diya',
        color: MEMBER_COLORS[1],
        upiId: 'diya@okaxis',
        createdAt: '2026-02-12T08:01:00.000Z',
      },
      {
        id: kabirId,
        name: 'Kabir',
        color: MEMBER_COLORS[2],
        createdAt: '2026-02-12T08:02:00.000Z',
      },
      {
        id: meeraId,
        name: 'Meera',
        color: MEMBER_COLORS[3],
        upiId: 'meera@ybl',
        createdAt: '2026-02-12T08:03:00.000Z',
      },
    ],
    expenses: [
      {
        id: 'exp-villa-stay',
        title: 'Candolim Beach Villa (2 Nights)',
        amountMinor: 1480000, // ₹14,800.00
        paidById: aaravId,
        category: 'stay',
        splitMode: 'equal',
        shares: computeEqualShares(1480000, allMemberIds),
        date: '2026-02-12',
        notes: 'Includes early check-in & pool access',
        createdAt: '2026-02-12T14:00:00.000Z',
        updatedAt: '2026-02-12T14:00:00.000Z',
      },
      {
        id: 'exp-airport-cab',
        title: 'Mopa Airport Cab & Scooter Rentals',
        amountMinor: 350000, // ₹3,500.00
        paidById: diyaId,
        category: 'transport',
        splitMode: 'equal',
        shares: computeEqualShares(350000, [aaravId, diyaId, kabirId]),
        date: '2026-02-12',
        notes: 'Meera arrived separately',
        createdAt: '2026-02-12T16:30:00.000Z',
        updatedAt: '2026-02-12T16:30:00.000Z',
      },
      {
        id: 'exp-shack-dinner',
        title: 'Thalassa Sunset Dinner & Drinks',
        amountMinor: 642500, // ₹6,425.00
        paidById: kabirId,
        category: 'food',
        splitMode: 'exact',
        shares: [
          { memberId: aaravId, amountMinor: 175000 },
          { memberId: diyaId, amountMinor: 142500 },
          { memberId: kabirId, amountMinor: 185000 },
          { memberId: meeraId, amountMinor: 140000 },
        ],
        date: '2026-02-12',
        notes: 'Itemized split for cocktails vs mocktails',
        createdAt: '2026-02-12T22:15:00.000Z',
        updatedAt: '2026-02-12T22:15:00.000Z',
      },
      {
        id: 'exp-water-sports',
        title: 'Parasailing & Jet Ski Combo',
        amountMinor: 499900, // ₹4,999.00
        paidById: aaravId,
        category: 'entertainment',
        splitMode: 'percentage',
        shares: computePercentageShares(499900, [
          { memberId: aaravId, percentageBps: 3334 },
          { memberId: diyaId, percentageBps: 3333 },
          { memberId: kabirId, percentageBps: 3333 },
        ]),
        date: '2026-02-13',
        notes: '3-way percentage split',
        createdAt: '2026-02-13T11:45:00.000Z',
        updatedAt: '2026-02-13T11:45:00.000Z',
      },
      {
        id: 'exp-villa-groceries',
        title: 'Breakfast Supplies, Water & Snacks',
        amountMinor: 186000, // ₹1,860.00
        paidById: meeraId,
        category: 'groceries',
        splitMode: 'equal',
        shares: computeEqualShares(186000, allMemberIds),
        date: '2026-02-13',
        createdAt: '2026-02-13T09:15:00.000Z',
        updatedAt: '2026-02-13T09:15:00.000Z',
      },
      {
        id: 'exp-brunch-cafe',
        title: 'Artjuna Sunday Brunch',
        amountMinor: 274000, // ₹2,740.00
        paidById: diyaId,
        category: 'food',
        splitMode: 'percentage',
        shares: computePercentageShares(274000, [
          { memberId: aaravId, percentageBps: 2500 },
          { memberId: diyaId, percentageBps: 2500 },
          { memberId: kabirId, percentageBps: 2500 },
          { memberId: meeraId, percentageBps: 2500 },
        ]),
        date: '2026-02-14',
        createdAt: '2026-02-14T12:00:00.000Z',
        updatedAt: '2026-02-14T12:00:00.000Z',
      },
    ],
    settlements: [
      {
        id: 'set-meera-to-aarav-1',
        fromMemberId: meeraId,
        toMemberId: aaravId,
        amountMinor: 200000, // ₹2,000.00 partial settle-up
        method: 'upi',
        date: '2026-02-14',
        note: 'Partial villa advance via UPI',
        createdAt: '2026-02-14T15:00:00.000Z',
      },
    ],
    createdAt: '2026-02-12T08:00:00.000Z',
    updatedAt: now,
  };
}
