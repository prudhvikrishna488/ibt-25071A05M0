import { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { BarChart3, PieChart } from 'lucide-react';
import type {
  ExpenseCategory,
  GroupLedgerSummary,
  SplitGroup,
} from '../types/splitflow';
import { CATEGORY_MAP, formatMoney } from '../lib';
import { MemberAvatar } from './MemberAvatar';

interface AnalyticsViewProps {
  group: SplitGroup;
  summary: GroupLedgerSummary;
}

const DONUT_RADIUS = 72;
const DONUT_CIRCUMFERENCE = 2 * Math.PI * DONUT_RADIUS;

export function AnalyticsView({ group, summary }: AnalyticsViewProps) {
  const shouldReduceMotion = useReducedMotion();
  const [hoveredMemberId, setHoveredMemberId] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<ExpenseCategory | null>(null);

  const maxMemberAmount = useMemo(() => {
    let max = 1;
    for (const b of summary.balances) {
      max = Math.max(max, b.totalPaidMinor, b.totalOwedMinor);
    }
    return max;
  }, [summary.balances]);

  const donutSegments = useMemo(() => {
    const items = summary.categoryBreakdown.filter((c) => c.totalMinor > 0);
    const total = items.reduce((sum, item) => sum + item.totalMinor, 0) || 1;

    let cumulativeRatio = 0;
    return items.map((item) => {
      const ratio = item.totalMinor / total;
      const length = ratio * DONUT_CIRCUMFERENCE;
      const offset = -cumulativeRatio * DONUT_CIRCUMFERENCE;
      cumulativeRatio += ratio;
      const meta = CATEGORY_MAP[item.category] ?? CATEGORY_MAP.other;
      return {
        ...item,
        meta,
        length,
        offset,
      };
    });
  }, [summary.categoryBreakdown]);

  const activeCategoryData = useMemo(() => {
    if (!activeCategory) return null;
    return donutSegments.find((s) => s.category === activeCategory) ?? null;
  }, [activeCategory, donutSegments]);

  const topExpense = useMemo(() => {
    if (group.expenses.length === 0) return null;
    return group.expenses.reduce((best, cur) =>
      cur.amountMinor > best.amountMinor ? cur : best,
    );
  }, [group.expenses]);

  const avgExpenseMinor =
    group.expenses.length > 0 ? Math.round(summary.totalSpendMinor / group.expenses.length) : 0;

  return (
    <div className="space-y-6">
      {/* Quick Insights Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#111827] p-4 shadow-xs">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Average Expense
          </p>
          <p className="tabular-nums mt-1 text-xl font-bold text-slate-900 dark:text-white">
            {formatMoney(avgExpenseMinor, group.currency)}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            Across {group.expenses.length} item{group.expenses.length === 1 ? '' : 's'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#111827] p-4 shadow-xs">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Largest Single Bill
          </p>
          <p className="tabular-nums mt-1 text-xl font-bold text-slate-900 dark:text-white">
            {topExpense ? formatMoney(topExpense.amountMinor, group.currency) : formatMoney(0, group.currency)}
          </p>
          <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
            {topExpense ? topExpense.title : 'No expenses yet'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#111827] p-4 shadow-xs">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Top Spend Category
          </p>
          <p className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
            {donutSegments[0]?.meta.label ?? 'None yet'}
          </p>
          <p className="tabular-nums mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            {donutSegments[0]
              ? `${formatMoney(donutSegments[0].totalMinor, group.currency)} (${donutSegments[0].percentage.toFixed(0)}%)`
              : 'Log expenses to see breakdown'}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Paid vs Owed Comparison Chart */}
        <section className="lg:col-span-7 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#111827] p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-indigo-500" />
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Paid vs. Share by Member
              </h3>
            </div>

            <div className="flex items-center gap-4 text-[11px] font-medium text-slate-600 dark:text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-indigo-500" />
                Total Paid
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-cyan-500" />
                Total Owed (Share)
              </span>
            </div>
          </div>

          {summary.balances.length === 0 ? (
            <p className="py-14 text-center text-xs text-slate-500 dark:text-slate-400">
              Add members and expenses to compare individual contributions.
            </p>
          ) : (
            <div className="mt-5 space-y-4">
              {summary.balances.map((bal) => {
                const paidPct = Math.min(100, (bal.totalPaidMinor / maxMemberAmount) * 100);
                const owedPct = Math.min(100, (bal.totalOwedMinor / maxMemberAmount) * 100);
                const isHovered = hoveredMemberId === bal.memberId;

                return (
                  <div
                    key={bal.memberId}
                    onMouseEnter={() => setHoveredMemberId(bal.memberId)}
                    onMouseLeave={() => setHoveredMemberId(null)}
                    onClick={() =>
                      setHoveredMemberId((prev) =>
                        prev === bal.memberId ? null : bal.memberId,
                      )
                    }
                    className={`rounded-xl border p-3 transition-colors cursor-pointer ${
                      isHovered
                        ? 'border-indigo-300 dark:border-indigo-500/40 bg-indigo-50/40 dark:bg-indigo-500/5'
                        : 'border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/30'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <MemberAvatar name={bal.memberName} color={bal.color} size="xs" />
                        <span className="truncate text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {bal.memberName}
                        </span>
                      </div>
                      <span
                        className={`tabular-nums text-xs font-semibold ${
                          bal.netMinor > 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : bal.netMinor < 0
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        Net:{' '}
                        {bal.netMinor === 0
                          ? formatMoney(0, group.currency)
                          : formatMoney(bal.netMinor, group.currency, { showSign: true })}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      {/* Paid Bar */}
                      <div className="flex items-center gap-2.5">
                        <span className="w-10 text-[10px] font-medium text-slate-500 dark:text-slate-400">
                          Paid
                        </span>
                        <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800">
                          <motion.div
                            className="h-full rounded-full bg-indigo-500"
                            initial={{ width: shouldReduceMotion ? `${paidPct}%` : 0 }}
                            animate={{ width: `${paidPct}%` }}
                            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                          />
                        </div>
                        <span className="tabular-nums w-20 text-right text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                          {formatMoney(bal.totalPaidMinor, group.currency)}
                        </span>
                      </div>

                      {/* Owed Bar */}
                      <div className="flex items-center gap-2.5">
                        <span className="w-10 text-[10px] font-medium text-slate-500 dark:text-slate-400">
                          Share
                        </span>
                        <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800">
                          <motion.div
                            className="h-full rounded-full bg-cyan-500"
                            initial={{ width: shouldReduceMotion ? `${owedPct}%` : 0 }}
                            animate={{ width: `${owedPct}%` }}
                            transition={{ duration: 0.5, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
                          />
                        </div>
                        <span className="tabular-nums w-20 text-right text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                          {formatMoney(bal.totalOwedMinor, group.currency)}
                        </span>
                      </div>
                    </div>

                    {isHovered &&
                      (bal.settlementsPaidMinor > 0 || bal.settlementsReceivedMinor > 0) && (
                        <div className="mt-2.5 flex flex-wrap gap-3 border-t border-slate-200/70 dark:border-slate-800 pt-2 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                          <span>
                            Settlements paid:{' '}
                            <strong className="text-slate-700 dark:text-slate-200">
                              {formatMoney(bal.settlementsPaidMinor, group.currency)}
                            </strong>
                          </span>
                          <span>
                            Settlements received:{' '}
                            <strong className="text-slate-700 dark:text-slate-200">
                              {formatMoney(bal.settlementsReceivedMinor, group.currency)}
                            </strong>
                          </span>
                        </div>
                      )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Category Breakdown Donut + Progress Bars */}
        <section className="lg:col-span-5 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#111827] p-5 shadow-sm">
          <div className="flex items-center gap-2">
            <PieChart className="h-4 w-4 text-emerald-500" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Category Breakdown
            </h3>
          </div>

          {donutSegments.length === 0 ? (
            <p className="py-16 text-center text-xs text-slate-500 dark:text-slate-400">
              No category data yet. Add expenses to see spending distribution.
            </p>
          ) : (
            <div className="mt-4 space-y-5">
              {/* Interactive SVG Donut */}
              <div className="relative mx-auto flex h-48 w-48 items-center justify-center">
                <svg
                  viewBox="0 0 190 190"
                  className="h-full w-full -rotate-90"
                  role="img"
                  aria-label="Expense category breakdown donut chart"
                >
                  <circle
                    cx="95"
                    cy="95"
                    r={DONUT_RADIUS}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="22"
                    className="text-slate-100 dark:text-slate-800"
                  />
                  {donutSegments.map((seg) => {
                    const isActive = activeCategory === seg.category;
                    const isDimmed = activeCategory !== null && !isActive;
                    return (
                      <motion.circle
                        key={seg.category}
                        cx="95"
                        cy="95"
                        r={DONUT_RADIUS}
                        fill="none"
                        stroke={seg.meta.color}
                        strokeWidth={isActive ? 26 : 22}
                        strokeDasharray={`${seg.length} ${DONUT_CIRCUMFERENCE}`}
                        strokeDashoffset={seg.offset}
                        strokeLinecap="butt"
                        opacity={isDimmed ? 0.3 : 1}
                        initial={{ opacity: shouldReduceMotion ? 1 : 0 }}
                        animate={{ opacity: isDimmed ? 0.3 : 1 }}
                        transition={{ duration: 0.35 }}
                        onMouseEnter={() => setActiveCategory(seg.category)}
                        onMouseLeave={() => setActiveCategory(null)}
                        onClick={() =>
                          setActiveCategory((prev) =>
                            prev === seg.category ? null : seg.category,
                          )
                        }
                        className="cursor-pointer transition-all"
                      />
                    );
                  })}
                </svg>

                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {activeCategoryData ? activeCategoryData.meta.label : 'Total Spend'}
                  </span>
                  <span className="tabular-nums mt-0.5 text-base font-bold text-slate-900 dark:text-white">
                    {activeCategoryData
                      ? formatMoney(activeCategoryData.totalMinor, group.currency, {
                          compact: true,
                        })
                      : formatMoney(summary.totalSpendMinor, group.currency, { compact: true })}
                  </span>
                  {activeCategoryData && (
                    <span className="tabular-nums text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                      {activeCategoryData.percentage.toFixed(1)}%
                    </span>
                  )}
                </div>
              </div>

              {/* Animated Category Progress Bars */}
              <div className="space-y-3">
                {donutSegments.map((seg) => {
                  const isActive = activeCategory === seg.category;
                  return (
                    <div
                      key={seg.category}
                      onMouseEnter={() => setActiveCategory(seg.category)}
                      onMouseLeave={() => setActiveCategory(null)}
                      onClick={() =>
                        setActiveCategory((prev) =>
                          prev === seg.category ? null : seg.category,
                        )
                      }
                      className={`cursor-pointer rounded-xl px-2.5 py-2 transition-colors ${
                        isActive
                          ? 'bg-slate-100 dark:bg-slate-800/80'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-900/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: seg.meta.color }}
                          />
                          <span className="truncate font-medium text-slate-800 dark:text-slate-200">
                            {seg.meta.label}
                          </span>
                          <span className="text-[11px] text-slate-400">({seg.count})</span>
                        </div>
                        <div className="tabular-nums flex items-center gap-2 shrink-0">
                          <span className="text-[11px] text-slate-500 dark:text-slate-400">
                            {seg.percentage.toFixed(1)}%
                          </span>
                          <span className="font-semibold text-slate-900 dark:text-slate-100">
                            {formatMoney(seg.totalMinor, group.currency)}
                          </span>
                        </div>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/70 dark:bg-slate-800">
                        <motion.div
                          className="h-full rounded-full"
                          style={{ backgroundColor: seg.meta.color }}
                          initial={{
                            width: shouldReduceMotion ? `${seg.percentage}%` : 0,
                          }}
                          animate={{ width: `${seg.percentage}%` }}
                          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
