import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { AlertCircle } from 'lucide-react';
import type {
  SettlementMethod,
  SettlementRecord,
  SimplifiedTransfer,
  SplitGroup,
} from '../types/splitflow';
import {
  CURRENCIES,
  SETTLEMENT_METHODS,
  formatMajorInput,
  formatMoney,
  toMinorUnits,
  validateSettlementDraft,
} from '../lib';
import { createId, getTodayIsoDate } from '../utils/id';
import { ModalShell } from './ModalShell';

interface SettleUpModalProps {
  open: boolean;
  onClose: () => void;
  group: SplitGroup;
  prefillTransfer: SimplifiedTransfer | null;
  onSave: (record: SettlementRecord) => void;
}

export function SettleUpModal({
  open,
  onClose,
  group,
  prefillTransfer,
  onSave,
}: SettleUpModalProps) {
  const currencyMeta = CURRENCIES[group.currency];
  const memberIds = useMemo(() => group.members.map((m) => m.id), [group.members]);

  const [fromMemberId, setFromMemberId] = useState('');
  const [toMemberId, setToMemberId] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [method, setMethod] = useState<SettlementMethod>('upi');
  const [date, setDate] = useState(getTodayIsoDate());
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!open) return;

    if (prefillTransfer) {
      setFromMemberId(prefillTransfer.fromMemberId);
      setToMemberId(prefillTransfer.toMemberId);
      setAmountInput(formatMajorInput(prefillTransfer.amountMinor));
      setMethod('upi');
      setDate(getTodayIsoDate());
      setNote('');
    } else {
      setFromMemberId(group.members[0]?.id ?? '');
      setToMemberId(group.members[1]?.id ?? group.members[0]?.id ?? '');
      setAmountInput('');
      setMethod('upi');
      setDate(getTodayIsoDate());
      setNote('');
    }
  }, [open, prefillTransfer, group.members]);

  const parsedMinor = useMemo(() => toMinorUnits(amountInput), [amountInput]);
  const validation = useMemo(
    () =>
      validateSettlementDraft({
        fromMemberId,
        toMemberId,
        amountMinor: parsedMinor ?? 0,
        memberIdsInGroup: memberIds,
      }),
    [fromMemberId, toMemberId, parsedMinor, memberIds],
  );

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!validation.valid || parsedMinor === null || parsedMinor <= 0) return;

    onSave({
      id: createId('settle'),
      fromMemberId,
      toMemberId,
      amountMinor: parsedMinor,
      method,
      date,
      note: note.trim() ? note.trim() : undefined,
      createdAt: new Date().toISOString(),
    });
    onClose();
  };

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title="Record Settlement"
      subtitle={
        prefillTransfer
          ? `Suggested balance: ${formatMoney(prefillTransfer.amountMinor, group.currency)}`
          : 'Log a full or partial payment between members'
      }
      maxWidthClass="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="settle-from"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              From (Payer)
            </label>
            <select
              id="settle-from"
              value={fromMemberId}
              onChange={(e) => setFromMemberId(e.target.value)}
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
              htmlFor="settle-to"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              To (Receiver)
            </label>
            <select
              id="settle-to"
              value={toMemberId}
              onChange={(e) => setToMemberId(e.target.value)}
              className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
            >
              {group.members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label
              htmlFor="settle-amount"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Amount ({currencyMeta.code})
            </label>
            {prefillTransfer && (
              <button
                type="button"
                onClick={() => setAmountInput(formatMajorInput(prefillTransfer.amountMinor))}
                className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                Use full {formatMoney(prefillTransfer.amountMinor, group.currency)}
              </button>
            )}
          </div>
          <div className="relative mt-1">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-500">
              {currencyMeta.symbol}
            </span>
            <input
              id="settle-amount"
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

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="settle-method"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Payment Method
            </label>
            <select
              id="settle-method"
              value={method}
              onChange={(e) => setMethod(e.target.value as SettlementMethod)}
              className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
            >
              {SETTLEMENT_METHODS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="settle-date"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Date
            </label>
            <input
              id="settle-date"
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="settle-note"
            className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
          >
            Note / Reference (optional)
          </label>
          <input
            id="settle-note"
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. GPay ref #4821"
            className="mt-1 w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
          />
        </div>

        {!validation.valid && validation.errors.length > 0 && (
          <div className="flex items-center gap-2 rounded-xl bg-amber-500/12 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{validation.errors[0]}</span>
          </div>
        )}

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
            disabled={!validation.valid || parsedMinor === null || parsedMinor <= 0}
            className="min-h-[42px] rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Record Payment
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
