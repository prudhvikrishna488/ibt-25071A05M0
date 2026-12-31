import { motion } from 'framer-motion';
import {
  ArrowRightLeft,
  Compass,
  FileUp,
  Lock,
  Plus,
  Share2,
  Sparkles,
} from 'lucide-react';

interface WelcomeEmptyStateProps {
  onCreateGroup: () => void;
  onLoadSampleTrip: () => void;
  onOpenImport: () => void;
}

export function WelcomeEmptyState({
  onCreateGroup,
  onLoadSampleTrip,
  onOpenImport,
}: WelcomeEmptyStateProps) {
  return (
    <div className="mx-auto flex max-w-3xl flex-col items-center justify-center py-8 sm:py-16 px-4">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="w-full rounded-3xl border border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-[#111827]/90 p-6 sm:p-10 shadow-xl shadow-slate-900/5 dark:shadow-black/30 backdrop-blur-sm"
      >
        <div className="flex flex-col items-center text-center">
          <div className="relative mb-6 inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 via-indigo-600 to-emerald-500 text-white shadow-lg shadow-indigo-500/25">
            <ArrowRightLeft className="h-8 w-8" />
            <span className="absolute -right-1.5 -top-1.5 inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 text-white ring-4 ring-white dark:ring-[#111827]">
              <Sparkles className="h-3.5 w-3.5" />
            </span>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 dark:border-indigo-500/30 bg-indigo-50 dark:bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-700 dark:text-indigo-300">
            <Lock className="h-3 w-3" />
            Local-first ledger · Zero accounts required
          </span>

          <h1 className="mt-4 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Split trips &amp; shared expenses with zero friction
          </h1>
          <p className="mt-2.5 max-w-xl text-sm sm:text-base text-slate-600 dark:text-slate-400">
            Track shared costs in minor-unit precision, visualize who owes whom with minimal
            transfers, and share snapshots via URL or WhatsApp. Your workspace starts clean—choose
            how you want to begin.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row w-full sm:w-auto items-stretch sm:items-center justify-center gap-3">
            <button
              type="button"
              onClick={onCreateGroup}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-600/25 hover:bg-indigo-500 active:scale-[0.99] transition-all"
            >
              <Plus className="h-4 w-4" />
              Create Group
            </button>

            <button
              type="button"
              onClick={onLoadSampleTrip}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-emerald-300 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/10 px-5 py-2.5 text-sm font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-500/20 active:scale-[0.99] transition-all"
            >
              <Compass className="h-4 w-4" />
              Load Sample Trip
            </button>

            <button
              type="button"
              onClick={onOpenImport}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/70 px-5 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 active:scale-[0.99] transition-all"
            >
              <FileUp className="h-4 w-4" />
              Import JSON
            </button>
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-4 border-t border-slate-200/80 dark:border-slate-800/80 pt-7 sm:grid-cols-3">
          <div className="rounded-2xl bg-slate-50 dark:bg-slate-900/60 p-4">
            <div className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
              <ArrowRightLeft className="h-4 w-4" />
            </div>
            <h3 className="mt-2.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
              Min-Cash-Flow Simplifier
            </h3>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              Collapses tangled group IOUs into the fewest possible settlement transfers.
            </p>
          </div>

          <div className="rounded-2xl bg-slate-50 dark:bg-slate-900/60 p-4">
            <div className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <Sparkles className="h-4 w-4" />
            </div>
            <h3 className="mt-2.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
              Exact Penny/Paise Math
            </h3>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              Equal, exact, and percentage splits stored in integer minor units with zero drift.
            </p>
          </div>

          <div className="rounded-2xl bg-slate-50 dark:bg-slate-900/60 p-4">
            <div className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <Share2 className="h-4 w-4" />
            </div>
            <h3 className="mt-2.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
              Instant URL &amp; WhatsApp Export
            </h3>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              Share ready-to-import group links or clean WhatsApp settlement summaries in one tap.
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
