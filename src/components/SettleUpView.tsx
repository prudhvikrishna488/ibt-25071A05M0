import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  GroupLedgerSummary,
  SettlementMethod,
  SimplifiedTransfer,
  SplitGroup,
} from '../types/splitflow';
import { SETTLEMENT_METHODS, formatMoney } from '../lib';
import { MemberAvatar } from './MemberAvatar';

interface SettleUpViewProps {
  group: SplitGroup;
  summary: GroupLedgerSummary;
  onSettleTransfer: (transfer: SimplifiedTransfer) => void;
  onOpenCustomSettlement: () => void;
  onDeleteSettlement: (settlementId: string) => void;
}

const METHOD_BADGE: Record<SettlementMethod, string> = {
  upi: 'bg-indigo-500/12 text-indigo-700 dark:text-indigo-300',
  cash: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300',
  bank: 'bg-cyan-500/12 text-cyan-700 dark:text-cyan-300',
  card: 'bg-violet-500/12 text-violet-700 dark:text-violet-300',
  other: 'bg-slate-500/12 text-slate-700 dark:text-slate-300',
};

export function SettleUpView({
  group,
  summary,
  onSettleTransfer,
  onOpenCustomSettlement,
  onDeleteSettlement,
}: SettleUpViewProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const memberMap = useMemo(
    () => new Map(group.members.map((m) => [m.id, m])),
    [group.members],
  );

  const methodLabelMap = useMemo(
    () => new Map(SETTLEMENT_METHODS.map((m) => [m.id, m.label])),
    [],
  );

  const sortedSettlements = useMemo(
    () =>
      [...group.settlements].sort(
        (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt),
      ),
    [group.settlements],
  );

  return (
    <div className="space-y-6">
      {/* Pending Simplified Transfers or Celebratory Card */}
      <section className="rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#111827] p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100">
              Minimum Cash-Flow Transfers
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Optimal settlement plan eliminating redundant back-and-forth payments
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenCustomSettlement}
            disabled={group.members.length < 2}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            Record Custom Payment
          </button>
        </div>

        <AnimatePresence mode="wait">
          {summary.isAllSettled ? (
            <motion.div
              key="all-settled"
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.25 }}
              className="mt-5 relative overflow-hidden rounded-2xl border border-emerald-200 dark:border-emerald-500/30 bg-gradient-to-br from-emerald-50 via-teal-50/70 to-white dark:from-emerald-500/12 dark:via-teal-500/8 dark:to-slate-900/60 p-6 text-center"
            >
              <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500 text-white shadow-lg shadow-emerald-500/25">
                <CheckCircle2 className="h-7 w-7" />
              </div>
              <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                <Sparkles className="h-3 w-3" />
                Zero Outstanding Debt
              </div>
              <h4 className="mt-2 text-lg font-bold text-slate-900 dark:text-white">
                All Settled Up!
              </h4>
              <p className="mx-auto mt-1 max-w-md text-xs text-slate-600 dark:text-slate-300">
                {group.expenses.length > 0
                  ? `Every member balance in ${group.name} is completely squared away.`
                  : 'No expenses or pending transfers yet. Add an expense whenever you are ready.'}
              </p>
            </motion.div>
          ) : summary.transfers.length === 0 ? (
            <motion.div
              key="no-transfers-yet"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="mt-5 rounded-2xl border border-dashed border-slate-200 dark:border-slate-700/80 bg-slate-50/60 dark:bg-slate-900/40 p-6 text-center"
            >
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                No pending settlements yet
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Add group expenses first — SplitFlow will automatically compute the fewest transfers needed.
              </p>
            </motion.div>
          ) : (
            <motion.div
              key="transfers-list"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2"
            >
              {summary.transfers.map((transfer, idx) => {
                const creditor = memberMap.get(transfer.toMemberId);
                return (
                  <motion.div
                    key={transfer.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(idx * 0.04, 0.24) }}
                    className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-4"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <MemberAvatar
                          name={transfer.fromName}
                          color={transfer.fromColor}
                          size="md"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {transfer.fromName}
                          </p>
                          <p className="text-[11px] text-rose-600 dark:text-rose-400 font-medium">
                            Pays
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-col items-center shrink-0 px-1">
                        <span className="tabular-nums text-sm font-bold text-indigo-600 dark:text-indigo-400">
                          {formatMoney(transfer.amountMinor, group.currency)}
                        </span>
                        <ArrowRight className="mt-0.5 h-4 w-4 text-slate-400" />
                      </div>

                      <div className="flex items-center gap-2.5 min-w-0 justify-end text-right">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {transfer.toName}
                          </p>
                          <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                            Receives
                          </p>
                        </div>
                        <MemberAvatar
                          name={transfer.toName}
                          color={transfer.toColor}
                          size="md"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 border-t border-slate-200/70 dark:border-slate-800/80 pt-3">
                      <div className="min-w-0">
                        {creditor?.upiId ? (
                          <span className="inline-block max-w-full truncate rounded-md bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 px-2 py-0.5 font-mono text-[11px] text-slate-600 dark:text-slate-300">
                            UPI: {creditor.upiId}
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-500 dark:text-slate-400">
                            Full or partial settlement
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => onSettleTransfer(transfer)}
                        className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-500 active:scale-[0.98] transition-all"
                      >
                        Settle Now
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* Recorded Settlements Timeline */}
      <section className="rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#111827] p-5 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100">
              Settlement History
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Recorded payments reducing outstanding group balances
            </p>
          </div>
          <span className="tabular-nums rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:text-slate-300">
            Total settled: {formatMoney(summary.totalSettledMinor, group.currency)}
          </span>
        </div>

        {sortedSettlements.length === 0 ? (
          <div className="mt-4 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 dark:border-slate-800 py-10 text-center">
            <CreditCard className="h-6 w-6 text-slate-400" />
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              No settlements recorded yet.
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-2.5">
            {sortedSettlements.map((settlement) => {
              const from = memberMap.get(settlement.fromMemberId);
              const to = memberMap.get(settlement.toMemberId);
              const isConfirming = confirmDeleteId === settlement.id;
              return (
                <div
                  key={settlement.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-900/40 px-4 py-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex -space-x-2 shrink-0">
                      <MemberAvatar
                        name={from?.name ?? '?'}
                        color={from?.color ?? '#64748b'}
                        size="sm"
                        ring
                      />
                      <MemberAvatar
                        name={to?.name ?? '?'}
                        color={to?.color ?? '#64748b'}
                        size="sm"
                        ring
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm font-medium text-slate-900 dark:text-slate-100">
                        <span>{from?.name ?? 'Member'}</span>
                        <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                        <span>{to?.name ?? 'Member'}</span>
                        <span
                          className={`rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase ${
                            METHOD_BADGE[settlement.method]
                          }`}
                        >
                          {methodLabelMap.get(settlement.method) ?? settlement.method}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                        {settlement.date}
                        {settlement.note ? ` · ${settlement.note}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0 ml-auto">
                    <span className="tabular-nums text-sm font-bold text-emerald-600 dark:text-emerald-400">
                      {formatMoney(settlement.amountMinor, group.currency)}
                    </span>

                    {isConfirming ? (
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteSettlement(settlement.id);
                            setConfirmDeleteId(null);
                          }}
                          className="rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-rose-500"
                        >
                          Remove
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-lg border border-slate-200 dark:border-slate-700 px-2 py-1 text-[11px] text-slate-600 dark:text-slate-300"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(settlement.id)}
                        aria-label="Delete settlement record"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400 transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
