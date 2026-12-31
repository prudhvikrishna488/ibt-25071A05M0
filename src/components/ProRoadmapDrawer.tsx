import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BellRing,
  CheckCircle2,
  CloudCog,
  Globe2,
  ReceiptText,
  Rocket,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';

interface ProRoadmapDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function ProRoadmapDrawer({ open, onClose }: ProRoadmapDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Pro / Beyond Free Limits Roadmap"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-200/80 dark:border-slate-800/80 px-6 py-5">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/10 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  <Rocket className="h-3 w-3" />
                  Product Roadmap
                </span>
                <h2 className="mt-2 text-lg font-bold text-slate-900 dark:text-white">
                  Pro / Beyond Free Limits
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Core SplitFlow stays 100% free &amp; local-first forever. Here is what powers
                  the upcoming cloud &amp; automation tier.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Pro Roadmap"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar px-6 py-5 space-y-5">
              {/* Current Free Tier Status */}
              <div className="rounded-2xl border border-emerald-200 dark:border-emerald-500/25 bg-emerald-50/70 dark:bg-emerald-500/10 p-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-emerald-800 dark:text-emerald-300">
                  <ShieldCheck className="h-4 w-4" />
                  Active Now: Free Local-First Edition
                </div>
                <ul className="mt-2.5 space-y-1.5 text-xs text-emerald-900/80 dark:text-emerald-200/80">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    Unlimited groups, members, expenses &amp; settlement records
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    Min-cash-flow debt simplification &amp; interactive flow graph
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    Instant JSON, CSV, WhatsApp &amp; shareable URL snapshots
                  </li>
                </ul>
              </div>

              {/* Pillar 1 */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/70 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-sm">
                    <ReceiptText className="h-5 w-5" />
                  </div>
                  <span className="rounded-full bg-indigo-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-600 dark:text-indigo-300">
                    Milestone 01
                  </span>
                </div>
                <h3 className="mt-3.5 text-base font-semibold text-slate-900 dark:text-white">
                  1. AI Receipt OCR &amp; Real-Time Multi-Device Cloud Sync
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  Eliminate manual itemized data entry and keep every trip participant on the exact
                  same live ledger without passing snapshot links back and forth.
                </p>
                <div className="mt-4 space-y-2.5">
                  <div className="flex items-start gap-2.5 rounded-xl bg-white dark:bg-slate-800/70 p-3 border border-slate-200/70 dark:border-slate-700/60">
                    <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" />
                    <div>
                      <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                        Line-Item Receipt Scanning
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Snap a restaurant or grocery bill to extract items, tax, and tip—then tap
                        who ordered what for automatic exact minor-unit splits.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5 rounded-xl bg-white dark:bg-slate-800/70 p-3 border border-slate-200/70 dark:border-slate-700/60">
                    <CloudCog className="mt-0.5 h-4 w-4 shrink-0 text-violet-500" />
                    <div>
                      <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                        End-to-End Encrypted CRDT Sync
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Offline edits while on flights or remote trails automatically merge when
                        anyone reconnects—zero overwrite conflicts.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Pillar 2 */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/70 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-cyan-600 text-white shadow-sm">
                    <Globe2 className="h-5 w-5" />
                  </div>
                  <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-300">
                    Milestone 02
                  </span>
                </div>
                <h3 className="mt-3.5 text-base font-semibold text-slate-900 dark:text-white">
                  2. Multi-Currency Live FX Conversion &amp; Automated UPI / WhatsApp Reminders
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  Built for international trips and recurring roommate rent cycles where currency
                  conversions and polite payment nudges save hours of awkward follow-ups.
                </p>
                <div className="mt-4 space-y-2.5">
                  <div className="flex items-start gap-2.5 rounded-xl bg-white dark:bg-slate-800/70 p-3 border border-slate-200/70 dark:border-slate-700/60">
                    <Globe2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                    <div>
                      <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                        Live Historical &amp; Settlement FX Rates
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Log expenses in THB, JPY, EUR, or USD inside the same trip and settle in a
                        single base currency with locked transaction-date rates.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5 rounded-xl bg-white dark:bg-slate-800/70 p-3 border border-slate-200/70 dark:border-slate-700/60">
                    <BellRing className="mt-0.5 h-4 w-4 shrink-0 text-cyan-500" />
                    <div>
                      <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                        One-Tap UPI Deep Links &amp; Gentle Reminders
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Generate pre-filled <code className="font-mono">upi://pay</code> QR/links
                        and scheduled WhatsApp settlement digests after trips wrap up.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="border-t border-slate-200/80 dark:border-slate-800/80 px-6 py-4 bg-slate-50/60 dark:bg-slate-900/50">
              <button
                type="button"
                onClick={onClose}
                className="w-full min-h-[44px] rounded-xl bg-slate-900 dark:bg-white px-4 py-2.5 text-sm font-semibold text-white dark:text-slate-900 hover:opacity-90 transition-opacity"
              >
                Back to SplitFlow Workspace
              </button>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
