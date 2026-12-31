import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import type {
  Expense,
  ExpenseCategory,
  ExpenseShare,
  SplitGroup,
  SplitMode,
} from '../types/splitflow';
import {
  CATEGORIES,
  CURRENCIES,
  computeEqualShares,
  computePercentageShares,
  formatBps,
  formatMajorInput,
  formatMoney,
  parsePercentageBps,
  toMinorUnits,
  validateExpenseDraft,
} from '../lib';
import { createId, getTodayIsoDate } from '../utils/id';
import { MemberAvatar } from './MemberAvatar';
import { ModalShell } from './ModalShell';

interface ExpenseModalProps {
  open: boolean;
  onClose: () => void;
  group: SplitGroup;
  editingExpense: Expense | null;
  onSave: (expense: Expense) => void;
}

const SPLIT_MODES: { id: SplitMode; label: string }[] = [
  { id: 'equal', label: 'Equal' },
  { id: 'exact', label: 'Exact' },
  { id: 'percentage', label: 'Percentage' },
];

export function ExpenseModal({
  open,
  onClose,
  group,
  editingExpense,
  onSave,
}: ExpenseModalProps) {
  const currencyMeta = CURRENCIES[group.currency];
  const memberIds = useMemo(() => group.members.map((m) => m.id), [group.members]);

  const [title, setTitle] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [paidById, setPaidById] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('food');
  const [date, setDate] = useState(getTodayIsoDate());
  const [notes, setNotes] = useState('');
  const [splitMode, setSplitMode] = useState<SplitMode>('equal');
  const [includedIds, setIncludedIds] = useState<string[]>([]);
  const [exactInputs, setExactInputs] = useState<Record<string, string>>({});
  const [pctInputs, setPctInputs] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;

    if (editingExpense) {
      setTitle(editingExpense.title);
      setAmountInput(formatMajorInput(editingExpense.amountMinor));
      setPaidById(editingExpense.paidById);
      setCategory(editingExpense.category);
      setDate(editingExpense.date);
      setNotes(editingExpense.notes ?? '');
      setSplitMode(editingExpense.splitMode);

      const shareMap = new Map(editingExpense.shares.map((s) => [s.memberId, s]));
      const activeIds = editingExpense.shares
        .filter((s) => s.amountMinor > 0)
        .map((s) => s.memberId);
      setIncludedIds(activeIds.length > 0 ? activeIds : memberIds);

      const nextExact: Record<string, string> = {};
      const nextPct: Record<string, string> = {};
      for (const m of group.members) {
        const s = shareMap.get(m.id);
        nextExact[m.id] = s && s.amountMinor > 0 ? formatMajorInput(s.amountMinor) : '0.00';
        if (s?.percentageBps !== undefined) {
          nextPct[m.id] = (s.percentageBps / 100).toFixed(2);
        } else if (editingExpense.amountMinor > 0 && s) {
          nextPct[m.id] = ((s.amountMinor / editingExpense.amountMinor) * 100).toFixed(2);
        } else {
          nextPct[m.id] = '0.00';
        }
      }
      setExactInputs(nextExact);
      setPctInputs(nextPct);
    } else {
      setTitle('');
      setAmountInput('');
      setPaidById(group.members[0]?.id ?? '');
      setCategory('food');
      setDate(getTodayIsoDate());
      setNotes('');
      setSplitMode('equal');
      setIncludedIds(memberIds);

      const count = Math.max(1, group.members.length);
      const evenPct = (100 / count).toFixed(2);
      const nextExact: Record<string, string> = {};
      const nextPct: Record<string, string> = {};
      group.members.forEach((m, idx) => {
        nextExact[m.id] = '';
        if (idx === group.members.length - 1) {
          const used = Number(evenPct) * (group.members.length - 1);
          nextPct[m.id] = Math.max(0, 100 - used).toFixed(2);
        } else {
          nextPct[m.id] = evenPct;
        }
      });
      setExactInputs(nextExact);
      setPctInputs(nextPct);
    }
  }, [open, editingExpense, group.members, memberIds]);

  const parsedAmountMinor = useMemo(() => toMinorUnits(amountInput), [amountInput]);
  const effectiveAmountMinor = parsedAmountMinor ?? 0;

  const computedShares = useMemo<ExpenseShare[]>(() => {
    if (splitMode === 'equal') {
      if (effectiveAmountMinor <= 0 || includedIds.length === 0) {
        return includedIds.map((memberId) => ({ memberId, amountMinor: 0 }));
      }
      return computeEqualShares(effectiveAmountMinor, includedIds);
    }

    if (splitMode === 'exact') {
      return group.members.map((m) => ({
        memberId: m.id,
        amountMinor: toMinorUnits(exactInputs[m.id] ?? '') ?? 0,
      }));
    }

    const entries = group.members.map((m) => ({
      memberId: m.id,
      percentageBps: parsePercentageBps(pctInputs[m.id] ?? '') ?? 0,
    }));
    if (effectiveAmountMinor <= 0) {
      return entries.map((e) => ({
        memberId: e.memberId,
        amountMinor: 0,
        percentageBps: e.percentageBps,
      }));
    }
    return computePercentageShares(effectiveAmountMinor, entries);
  }, [splitMode, effectiveAmountMinor, includedIds, group.members, exactInputs, pctInputs]);

  const validation = useMemo(() => {
    return validateExpenseDraft({
      title,
      amountMinor: effectiveAmountMinor,
      paidById,
      splitMode,
      shares: computedShares,
      memberIdsInGroup: memberIds,
    });
  }, [title, effectiveAmountMinor, paidById, splitMode, computedShares, memberIds]);

  const toggleEqualMember = (memberId: string) => {
    setIncludedIds((prev) =>
      prev.includes(memberId) ? prev.filter((id) => id !== memberId) : [...prev, memberId],
    );
  };

  const handleSplitModeChange = (nextMode: SplitMode) => {
    setSplitMode(nextMode);
    if (nextMode === 'exact' && effectiveAmountMinor > 0) {
      const hasAnyExact = Object.values(exactInputs).some((v) => (toMinorUnits(v) ?? 0) > 0);
      if (!hasAnyExact) {
        const even = computeEqualShares(effectiveAmountMinor, memberIds);
        const mapped: Record<string, string> = {};
        for (const s of even) {
          mapped[s.memberId] = formatMajorInput(s.amountMinor);
        }
        setExactInputs(mapped);
      }
    }
  };

  const handleSplitPercentageEvenly = () => {
    if (group.members.length === 0) return;
    const baseBps = Math.floor(10000 / group.members.length);
    let remainder = 10000 - baseBps * group.members.length;
    const next: Record<string, string> = {};
    for (const m of group.members) {
      const bps = baseBps + (remainder > 0 ? 1 : 0);
      if (remainder > 0) remainder -= 1;
      next[m.id] = (bps / 100).toFixed(2);
    }
    setPctInputs(next);
  };

  const handleAssignRemainingExact = (targetMemberId: string) => {
    if (effectiveAmountMinor <= 0) return;
    const othersSum = group.members.reduce((sum, m) => {
      if (m.id === targetMemberId) return sum;
      return sum + (toMinorUnits(exactInputs[m.id] ?? '') ?? 0);
    }, 0);
    const remaining = Math.max(0, effectiveAmountMinor - othersSum);
    setExactInputs((prev) => ({
      ...prev,
      [targetMemberId]: formatMajorInput(remaining),
    }));
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!validation.valid || parsedAmountMinor === null || parsedAmountMinor <= 0) return;

    const now = new Date().toISOString();
    const cleanedShares =
      splitMode === 'equal'
        ? computedShares
        : computedShares.filter((s) => s.amountMinor > 0 || (s.percentageBps ?? 0) > 0);

    const payload: Expense = {
      id: editingExpense?.id ?? createId('exp'),
      title: title.trim(),
      amountMinor: parsedAmountMinor,
      paidById,
      category,
      splitMode,
      shares: cleanedShares,
      date,
      notes: notes.trim() ? notes.trim() : undefined,
      createdAt: editingExpense?.createdAt ?? now,
      updatedAt: now,
    };

    onSave(payload);
    onClose();
  };

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title={editingExpense ? 'Edit Expense' : 'Add Expense'}
      subtitle={`Splitting in ${currencyMeta.name} (${currencyMeta.code})`}
      maxWidthClass="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-12">
          <div className="sm:col-span-7">
            <label
              htmlFor="expense-title"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Description
            </label>
            <input
              id="expense-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Beach shack dinner, Cab to airport"
              className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="sm:col-span-5">
            <label
              htmlFor="expense-amount"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Amount ({currencyMeta.code})
            </label>
            <div className="relative mt-1">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-500">
                {currencyMeta.symbol}
              </span>
              <input
                id="expense-amount"
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0.01"
                required
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                placeholder="0.00"
                className="tabular-nums w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 pl-8 pr-3 py-2 text-sm font-semibold text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          <div>
            <label
              htmlFor="expense-payer"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Paid By
            </label>
            <select
              id="expense-payer"
              value={paidById}
              onChange={(e) => setPaidById(e.target.value)}
              className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
            >
              {group.members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="expense-category"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Category
            </label>
            <select
              id="expense-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
              className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
            >
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="expense-date"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Date
            </label>
            <input
              id="expense-date"
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Split Mode Segmented Control */}
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Split Method
            </span>
            {splitMode === 'percentage' && (
              <button
                type="button"
                onClick={handleSplitPercentageEvenly}
                className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                Split 100% evenly
              </button>
            )}
          </div>

          <div className="mt-1.5 grid grid-cols-3 rounded-xl bg-slate-100 dark:bg-slate-900 p-1">
            {SPLIT_MODES.map((mode) => {
              const active = splitMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => handleSplitModeChange(mode.id)}
                  className={`relative z-10 min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? 'text-slate-900 dark:text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="expense-split-mode-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 -z-10 rounded-lg bg-white dark:bg-slate-800 shadow-xs"
                    />
                  )}
                  {mode.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Per-Member Split Editor */}
        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 p-3.5 space-y-2.5">
          {splitMode === 'equal' &&
            group.members.map((member) => {
              const checked = includedIds.includes(member.id);
              const share = computedShares.find((s) => s.memberId === member.id);
              return (
                <label
                  key={member.id}
                  className="flex cursor-pointer items-center justify-between gap-3 rounded-xl bg-white dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60 px-3 py-2.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleEqualMember(member.id)}
                      className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <MemberAvatar name={member.name} color={member.color} size="xs" />
                    <span className="truncate text-sm font-medium text-slate-800 dark:text-slate-200">
                      {member.name}
                    </span>
                  </div>
                  <span className="tabular-nums text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {checked && effectiveAmountMinor > 0
                      ? formatMoney(share?.amountMinor ?? 0, group.currency)
                      : formatMoney(0, group.currency)}
                  </span>
                </label>
              );
            })}

          {splitMode === 'exact' &&
            group.members.map((member) => (
              <div
                key={member.id}
                className="flex items-center justify-between gap-2 rounded-xl bg-white dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60 px-3 py-2"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <MemberAvatar name={member.name} color={member.color} size="xs" />
                  <span className="truncate text-sm font-medium text-slate-800 dark:text-slate-200">
                    {member.name}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleAssignRemainingExact(member.id)}
                    title="Fill remaining balance"
                    className="rounded-md bg-slate-100 dark:bg-slate-700 px-2 py-1 text-[10px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-indigo-500/15 hover:text-indigo-600 dark:hover:text-indigo-300"
                  >
                    Fill
                  </button>
                  <div className="relative w-28">
                    <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400">
                      {currencyMeta.symbol}
                    </span>
                    <input
                      type="number"
                      inputMode="decimal"
                      step="0.01"
                      min="0"
                      value={exactInputs[member.id] ?? ''}
                      onChange={(e) =>
                        setExactInputs((prev) => ({ ...prev, [member.id]: e.target.value }))
                      }
                      aria-label={`Exact amount for ${member.name}`}
                      className="tabular-nums w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 pl-6 pr-2 py-1.5 text-right text-xs font-semibold text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            ))}

          {splitMode === 'percentage' &&
            group.members.map((member) => {
              const share = computedShares.find((s) => s.memberId === member.id);
              return (
                <div
                  key={member.id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-white dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60 px-3 py-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <MemberAvatar name={member.name} color={member.color} size="xs" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-200">
                        {member.name}
                      </p>
                      <p className="tabular-nums text-[11px] text-slate-500 dark:text-slate-400">
                        {formatMoney(share?.amountMinor ?? 0, group.currency)}
                      </p>
                    </div>
                  </div>
                  <div className="relative w-24 shrink-0">
                    <input
                      type="number"
                      inputMode="decimal"
                      step="0.01"
                      min="0"
                      max="100"
                      value={pctInputs[member.id] ?? ''}
                      onChange={(e) =>
                        setPctInputs((prev) => ({ ...prev, [member.id]: e.target.value }))
                      }
                      aria-label={`Percentage share for ${member.name}`}
                      className="tabular-nums w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 pl-2 pr-6 py-1.5 text-right text-xs font-semibold text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
                    />
                    <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400">
                      %
                    </span>
                  </div>
                </div>
              );
            })}

          {/* Live Delta & Validation Feedback */}
          <div
            className={`flex flex-wrap items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs ${
              validation.valid
                ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                : 'bg-amber-500/12 text-amber-800 dark:text-amber-300'
            }`}
          >
            <span className="inline-flex items-center gap-1.5 font-medium">
              {validation.valid ? (
                <>
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  Split balanced
                </>
              ) : (
                <>
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  {validation.errors[0] ?? 'Check split values'}
                </>
              )}
            </span>

            {splitMode === 'exact' && effectiveAmountMinor > 0 && (
              <span className="tabular-nums font-semibold">
                {validation.deltaMinor === 0
                  ? 'Delta: 0.00'
                  : validation.deltaMinor > 0
                    ? `Short by ${formatMoney(validation.deltaMinor, group.currency)}`
                    : `Over by ${formatMoney(Math.abs(validation.deltaMinor), group.currency)}`}
              </span>
            )}

            {splitMode === 'percentage' && (
              <span className="tabular-nums font-semibold">
                {validation.deltaBps === 0
                  ? 'Total: 100.00%'
                  : validation.deltaBps > 0
                    ? `Remaining: ${formatBps(validation.deltaBps)}`
                    : `Over by: ${formatBps(Math.abs(validation.deltaBps))}`}
              </span>
            )}
          </div>
        </div>

        {/* Notes */}
        <div>
          <label
            htmlFor="expense-notes"
            className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
          >
            Notes (optional)
          </label>
          <input
            id="expense-notes"
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Receipt ref, dish details, or context..."
            className="mt-1 w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!validation.valid || parsedAmountMinor === null || parsedAmountMinor <= 0}
            className="min-h-[42px] rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {editingExpense ? 'Save Changes' : 'Add Expense'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
