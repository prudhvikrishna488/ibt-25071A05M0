import { motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, Plus, Receipt, Users } from 'lucide-react';
import type {
  GroupLedgerSummary,
  SimplifiedTransfer,
  SplitGroup,
} from '../types/splitflow';
import { CATEGORY_MAP, formatMoney } from '../lib';
import { MemberAvatar } from './MemberAvatar';
import { SettlementFlowGraph } from './SettlementFlowGraph';

interface OverviewViewProps {
  group: SplitGroup;
  summary: GroupLedgerSummary;
  onSelectTransfer: (transfer: SimplifiedTransfer) => void;
  onAddExpense: () => void;
  onManageMembers: () => void;
  onGoToExpenses: () => void;
  onGoToSettleUp: () => void;
}

export function OverviewView({
  group,
  summary,
  onSelectTransfer,
  onAddExpense,
  onManageMembers,
  onGoToExpenses,
  onGoToSettleUp,
}: OverviewViewProps) {
  const recentExpenses = [...group.expenses]
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
    .slice(0, 4);

  const memberMap = new Map(group.members.map((m) => [m.id, m]));

  return (
    <div className="space-y-6">
      {/* Interactive Orbital Flow Graph */}
      <SettlementFlowGraph
        group={group}
        summary={summary}
        onSelectTransfer={onSelectTransfer}
        onAddExpense={onAddExpense}
        onManageMembers={onManageMembers}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Member Balances Card */}
        <section className="lg:col-span-7 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#111827] p-5 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Member Net Positions
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Paid vs. share + recorded settlements
              </p>
            </div>
            <button
              type="button"
              onClick={onManageMembers}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <Users className="h-3.5 w-3.5" />
              Members ({group.members.length})
            </button>
          </div>

          {summary.balances.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
              No members yet. Add members to start tracking balances.
            </p>
          ) : (
            <div className="mt-4 space-y-2.5">
              {summary.balances.map((bal, idx) => {
                const isPos = bal.netMinor > 0;
                const isNeg = bal.netMinor < 0;
                return (
                  <motion.div
                    key={bal.memberId}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(idx * 0.04, 0.25) }}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-900/40 px-3.5 py-2.5"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <MemberAvatar name={bal.memberName} color={bal.color} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                          {bal.memberName}
                        </p>
                        <p className="tabular-nums text-[11px] text-slate-500 dark:text-slate-400">
                          Paid {formatMoney(bal.totalPaidMinor, group.currency)} · Share{' '}
                          {formatMoney(bal.totalOwedMinor, group.currency)}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span
                        className={`tabular-nums inline-flex items-center rounded-lg px-2.5 py-1 text-xs font-semibold ${
                          isPos
                            ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-400'
                            : isNeg
                              ? 'bg-rose-500/12 text-rose-700 dark:text-rose-400'
                              : 'bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {bal.netMinor === 0
                          ? 'Settled'
                          : formatMoney(bal.netMinor, group.currency, { showSign: true })}
                      </span>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </section>

        {/* Quick Transfers + Recent Expenses */}
        <div className="lg:col-span-5 space-y-6">
          <section className="rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#111827] p-5 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Suggested Settlements
              </h3>
              <button
                type="button"
                onClick={onGoToSettleUp}
                className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                View all
              </button>
            </div>

            {summary.transfers.length === 0 ? (
              <div className="mt-4 flex items-center gap-3 rounded-xl bg-emerald-500/10 px-4 py-3.5 text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="h-5 w-5 shrink-0" />
                <p className="text-xs font-medium">
                  Everyone is settled up. No transfers needed right now!
                </p>
              </div>
            ) : (
              <div className="mt-3.5 space-y-2.5">
                {summary.transfers.slice(0, 4).map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-900/40 p-3"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <MemberAvatar name={t.fromName} color={t.fromColor} size="xs" />
                      <span className="truncate text-xs font-medium text-slate-800 dark:text-slate-200">
                        {t.fromName}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <MemberAvatar name={t.toName} color={t.toColor} size="xs" />
                      <span className="truncate text-xs font-medium text-slate-800 dark:text-slate-200">
                        {t.toName}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectTransfer(t)}
                      className="tabular-nums shrink-0 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500 transition-colors"
                    >
                      Settle {formatMoney(t.amountMinor, group.currency)}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#111827] p-5 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Recent Expenses
              </h3>
              <button
                type="button"
                onClick={onGoToExpenses}
                className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                All ({group.expenses.length})
              </button>
            </div>

            {recentExpenses.length === 0 ? (
              <div className="mt-4 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 dark:border-slate-800 py-6 text-center">
                <Receipt className="h-6 w-6 text-slate-400" />
                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                  No expenses logged yet
                </p>
                <button
                  type="button"
                  onClick={onAddExpense}
                  className="mt-2.5 inline-flex items-center gap-1 rounded-lg bg-indigo-500/10 px-3 py-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/20"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Expense
                </button>
              </div>
            ) : (
              <div className="mt-3.5 space-y-2">
                {recentExpenses.map((exp) => {
                  const payer = memberMap.get(exp.paidById);
                  const cat = CATEGORY_MAP[exp.category] ?? CATEGORY_MAP.other;
                  return (
                    <div
                      key={exp.id}
                      className="flex items-center justify-between gap-3 rounded-xl px-2.5 py-2 hover:bg-slate-50 dark:hover:bg-slate-900/50 transition-colors"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: cat.color }}
                        />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                            {exp.title}
                          </p>
                          <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                            {payer?.name ?? 'Member'} · {exp.date}
                          </p>
                        </div>
                      </div>
                      <span className="tabular-nums shrink-0 text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {formatMoney(exp.amountMinor, group.currency)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
