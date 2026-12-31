import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronDown,
  Pencil,
  Plus,
  Receipt,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { Expense, ExpenseCategory, SplitGroup } from '../types/splitflow';
import { CATEGORIES, CATEGORY_MAP, formatBps, formatMoney } from '../lib';
import { MemberAvatar } from './MemberAvatar';

interface ExpensesViewProps {
  group: SplitGroup;
  onAddExpense: () => void;
  onEditExpense: (expense: Expense) => void;
  onDeleteExpense: (expenseId: string) => void;
}

type SortKey = 'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc';

export function ExpensesView({
  group,
  onAddExpense,
  onEditExpense,
  onDeleteExpense,
}: ExpensesViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ExpenseCategory | 'all'>('all');
  const [selectedPayerId, setSelectedPayerId] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortKey>('date-desc');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const memberMap = useMemo(
    () => new Map(group.members.map((m) => [m.id, m])),
    [group.members],
  );

  const filteredExpenses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = group.expenses.filter((exp) => {
      if (selectedCategory !== 'all' && exp.category !== selectedCategory) return false;
      if (selectedPayerId !== 'all' && exp.paidById !== selectedPayerId) return false;
      if (!q) return true;
      const payerName = memberMap.get(exp.paidById)?.name.toLowerCase() ?? '';
      const catLabel = (CATEGORY_MAP[exp.category]?.label ?? '').toLowerCase();
      return (
        exp.title.toLowerCase().includes(q) ||
        (exp.notes ?? '').toLowerCase().includes(q) ||
        payerName.includes(q) ||
        catLabel.includes(q)
      );
    });

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case 'date-asc':
          return a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt);
        case 'amount-desc':
          return b.amountMinor - a.amountMinor;
        case 'amount-asc':
          return a.amountMinor - b.amountMinor;
        case 'date-desc':
        default:
          return b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt);
      }
    });
  }, [group.expenses, searchQuery, selectedCategory, selectedPayerId, sortBy, memberMap]);

  const filteredTotalMinor = useMemo(
    () => filteredExpenses.reduce((sum, e) => sum + e.amountMinor, 0),
    [filteredExpenses],
  );

  const hasActiveFilters =
    searchQuery.trim() !== '' || selectedCategory !== 'all' || selectedPayerId !== 'all';

  return (
    <div className="space-y-4">
      {/* Search & Filter Toolbar */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#111827] p-4 shadow-sm space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search expenses, notes, or payer..."
              aria-label="Search expenses"
              className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-900/60 pl-9 pr-9 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedPayerId}
              onChange={(e) => setSelectedPayerId(e.target.value)}
              aria-label="Filter by payer"
              className="min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-900/60 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 focus:border-indigo-500 focus:outline-none"
            >
              <option value="all">All payers</option>
              {group.members.map((m) => (
                <option key={m.id} value={m.id}>
                  Paid by {m.name}
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              aria-label="Sort expenses"
              className="min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-900/60 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 focus:border-indigo-500 focus:outline-none"
            >
              <option value="date-desc">Newest first</option>
              <option value="date-asc">Oldest first</option>
              <option value="amount-desc">Highest amount</option>
              <option value="amount-asc">Lowest amount</option>
            </select>

            <button
              type="button"
              onClick={onAddExpense}
              disabled={group.members.length === 0}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <Plus className="h-4 w-4" />
              Add Expense
            </button>
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto custom-scrollbar pb-1">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
              selectedCategory === 'all'
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
            }`}
          >
            All Categories
          </button>
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(active ? 'all' : cat.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: active ? '#ffffff' : cat.color }}
                />
                {cat.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-slate-500 dark:text-slate-400">
          <span>
            Showing <strong className="text-slate-700 dark:text-slate-200">{filteredExpenses.length}</strong>{' '}
            of {group.expenses.length} expense{group.expenses.length === 1 ? '' : 's'}
          </span>
          <span className="tabular-nums">
            Filtered total:{' '}
            <strong className="text-slate-800 dark:text-slate-100">
              {formatMoney(filteredTotalMinor, group.currency)}
            </strong>
          </span>
        </div>
      </div>

      {/* Expense List */}
      {filteredExpenses.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white/60 dark:bg-[#111827]/60 px-6 py-14 text-center">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
            <Receipt className="h-6 w-6" />
          </div>
          <h3 className="mt-3 text-base font-semibold text-slate-900 dark:text-white">
            {hasActiveFilters ? 'No matching expenses' : 'No expenses recorded yet'}
          </h3>
          <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
            {hasActiveFilters
              ? 'Try clearing your search query or category filter.'
              : group.members.length === 0
                ? 'Add group members first, then log your shared expenses.'
                : 'Add your first shared bill—split equally, by exact amounts, or by percentage.'}
          </p>
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('all');
                setSelectedPayerId('all');
              }}
              className="mt-4 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Reset Filters
            </button>
          ) : (
            group.members.length > 0 && (
              <button
                type="button"
                onClick={onAddExpense}
                className="mt-4 inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
              >
                <Plus className="h-4 w-4" />
                Add First Expense
              </button>
            )
          )}
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredExpenses.map((expense, index) => {
            const payer = memberMap.get(expense.paidById);
            const category = CATEGORY_MAP[expense.category] ?? CATEGORY_MAP.other;
            const isExpanded = expandedId === expense.id;
            const isConfirmingDelete = confirmDeleteId === expense.id;

            return (
              <motion.article
                key={expense.id}
                layout="position"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, delay: Math.min(index * 0.035, 0.22) }}
                className="overflow-hidden rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#111827] shadow-xs hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => setExpandedId(isExpanded ? null : expense.id)}
                  aria-expanded={isExpanded}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-xs"
                      style={{ backgroundColor: category.color }}
                      aria-hidden="true"
                    >
                      <Receipt className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {expense.title}
                        </h4>
                        <span className="rounded-md bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-slate-600 dark:text-slate-300">
                          {expense.splitMode}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                        Paid by{' '}
                        <span className="font-medium text-slate-700 dark:text-slate-200">
                          {payer?.name ?? 'Unknown'}
                        </span>{' '}
                        · {category.label} · {expense.date}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right">
                      <p className="tabular-nums text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                        {formatMoney(expense.amountMinor, group.currency)}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {expense.shares.length} participant{expense.shares.length === 1 ? '' : 's'}
                      </p>
                    </div>
                    <motion.span
                      animate={{ rotate: isExpanded ? 180 : 0 }}
                      transition={{ duration: 0.2 }}
                      className="text-slate-400"
                    >
                      <ChevronDown className="h-4 w-4" />
                    </motion.span>
                  </div>
                </button>

                <AnimatePresence initial={false}>
                  {isExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden border-t border-slate-100 dark:border-slate-800/80"
                    >
                      <div className="bg-slate-50/70 dark:bg-slate-900/40 px-4 py-3.5 space-y-3">
                        {expense.notes && (
                          <p className="rounded-xl bg-white dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60 px-3 py-2 text-xs text-slate-600 dark:text-slate-300">
                            {expense.notes}
                          </p>
                        )}

                        <div>
                          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            Split Breakdown
                          </p>
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            {expense.shares.map((share) => {
                              const member = memberMap.get(share.memberId);
                              return (
                                <div
                                  key={share.memberId}
                                  className="flex items-center justify-between gap-2 rounded-xl bg-white dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60 px-3 py-2"
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    <MemberAvatar
                                      name={member?.name ?? '?'}
                                      color={member?.color ?? '#64748b'}
                                      size="xs"
                                    />
                                    <span className="truncate text-xs font-medium text-slate-800 dark:text-slate-200">
                                      {member?.name ?? 'Unknown'}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    {share.percentageBps !== undefined && (
                                      <span className="tabular-nums text-[11px] text-slate-500 dark:text-slate-400">
                                        ({formatBps(share.percentageBps)})
                                      </span>
                                    )}
                                    <span className="tabular-nums text-xs font-semibold text-slate-900 dark:text-slate-100">
                                      {formatMoney(share.amountMinor, group.currency)}
                                    </span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => onEditExpense(expense)}
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </button>

                          {isConfirmingDelete ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteExpense(expense.id);
                                  setConfirmDeleteId(null);
                                }}
                                className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-500 transition-colors"
                              >
                                Confirm Delete
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="inline-flex min-h-[38px] items-center rounded-xl border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(expense.id)}
                              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-500/20 transition-colors"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Delete
                            </button>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.article>
            );
          })}
        </div>
      )}
    </div>
  );
}
