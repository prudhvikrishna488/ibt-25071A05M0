import { motion } from 'framer-motion';
import {
  ArrowRightLeft,
  Compass,
  Monitor,
  Moon,
  Plus,
  Rocket,
  Share2,
  Sun,
} from 'lucide-react';
import type { SplitFlowState, SplitGroup, ThemeMode } from '../types/splitflow';
import { GROUP_TYPES, computeGroupLedgerSummary } from '../lib';

interface SidebarProps {
  state: SplitFlowState;
  onSelectGroup: (groupId: string) => void;
  onCreateGroup: () => void;
  onLoadSampleTrip: () => void;
  onOpenShareExport: () => void;
  onOpenProRoadmap: () => void;
  onChangeTheme: (theme: ThemeMode) => void;
}

const THEME_OPTIONS: { id: ThemeMode; label: string; icon: typeof Sun }[] = [
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'dark', label: 'Dark', icon: Moon },
  { id: 'system', label: 'System', icon: Monitor },
];

export function ThemeToggle({
  theme,
  onChange,
  layoutId = 'theme-pill',
}: {
  theme: ThemeMode;
  onChange: (t: ThemeMode) => void;
  layoutId?: string;
}) {
  return (
    <div
      className="grid grid-cols-3 rounded-xl bg-slate-100 dark:bg-slate-900 p-1"
      role="group"
      aria-label="Color theme"
    >
      {THEME_OPTIONS.map((opt) => {
        const Icon = opt.icon;
        const active = theme === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange(opt.id)}
            className={`relative z-10 inline-flex min-h-[34px] items-center justify-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition-colors ${
              active
                ? 'text-slate-900 dark:text-white'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className="absolute inset-0 -z-10 rounded-lg bg-white dark:bg-slate-800 shadow-xs"
              />
            )}
            <Icon className="h-3.5 w-3.5" />
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function getGroupStatus(group: SplitGroup): {
  label: string;
  dotClass: string;
  badgeClass: string;
} {
  if (group.expenses.length === 0) {
    return {
      label: 'Empty',
      dotClass: 'bg-slate-400',
      badgeClass: 'text-slate-500 dark:text-slate-400',
    };
  }
  const summary = computeGroupLedgerSummary(group);
  if (summary.isAllSettled) {
    return {
      label: 'Settled',
      dotClass: 'bg-emerald-500',
      badgeClass: 'text-emerald-600 dark:text-emerald-400',
    };
  }
  return {
    label: 'Active',
    dotClass: 'bg-amber-500',
    badgeClass: 'text-amber-600 dark:text-amber-400',
  };
}

export function Sidebar({
  state,
  onSelectGroup,
  onCreateGroup,
  onLoadSampleTrip,
  onOpenShareExport,
  onOpenProRoadmap,
  onChangeTheme,
}: SidebarProps) {
  const typeLabelMap = new Map(GROUP_TYPES.map((gt) => [gt.id, gt.label]));

  return (
    <aside className="hidden md:flex md:sticky md:top-0 md:h-screen md:w-72 md:shrink-0 md:flex-col border-r border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-[#0f172a]/90 backdrop-blur-md">
      {/* Brand Header */}
      <div className="flex items-center gap-3 border-b border-slate-200/70 dark:border-slate-800/70 px-5 py-4">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-indigo-600 to-emerald-500 text-white shadow-sm shadow-indigo-500/25">
          <ArrowRightLeft className="h-4.5 w-4.5" />
        </div>
        <div>
          <span className="block text-base font-bold tracking-tight text-slate-900 dark:text-white">
            SplitFlow
          </span>
          <span className="block text-[11px] text-slate-500 dark:text-slate-400">
            Trip &amp; Room Splitter
          </span>
        </div>
      </div>

      {/* Group List */}
      <div className="flex-1 overflow-y-auto custom-scrollbar px-3.5 py-4 space-y-4">
        <div>
          <div className="mb-2 flex items-center justify-between px-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Groups ({state.groups.length})
            </span>
            <button
              type="button"
              onClick={onCreateGroup}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              New
            </button>
          </div>

          {state.groups.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 p-4 text-center">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No groups yet. Create one or load the sample trip below.
              </p>
            </div>
          ) : (
            <div className="space-y-1.5">
              {state.groups.map((group) => {
                const isActive = group.id === state.activeGroupId;
                const status = getGroupStatus(group);
                return (
                  <button
                    key={group.id}
                    type="button"
                    onClick={() => onSelectGroup(group.id)}
                    className={`w-full rounded-xl px-3 py-2.5 text-left transition-all border ${
                      isActive
                        ? 'border-indigo-200 dark:border-indigo-500/40 bg-indigo-50/80 dark:bg-indigo-500/12 shadow-xs'
                        : 'border-transparent hover:bg-slate-100/80 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`truncate text-sm font-semibold ${
                          isActive
                            ? 'text-indigo-950 dark:text-white'
                            : 'text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        {group.name}
                      </span>
                      <span className="shrink-0 rounded-md bg-slate-200/70 dark:bg-slate-800 px-1.5 py-0.5 text-[10px] font-bold text-slate-700 dark:text-slate-300">
                        {group.currency}
                      </span>
                    </div>

                    <div className="mt-1.5 flex items-center justify-between gap-2">
                      <span className="rounded-md bg-white/80 dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-700/70 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:text-slate-300">
                        {typeLabelMap.get(group.type) ?? group.type}
                      </span>

                      <span
                        className={`inline-flex items-center gap-1.5 text-[11px] font-medium ${status.badgeClass}`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${status.dotClass}`} />
                        {status.label}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Quick Workspace Actions */}
        <div className="space-y-1.5 border-t border-slate-200/70 dark:border-slate-800/70 pt-4">
          <button
            type="button"
            onClick={onCreateGroup}
            className="flex w-full min-h-[40px] items-center gap-2.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-500 transition-colors"
          >
            <Plus className="h-4 w-4" />
            New Group
          </button>

          <button
            type="button"
            onClick={onLoadSampleTrip}
            className="flex w-full min-h-[40px] items-center gap-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <Compass className="h-4 w-4 text-emerald-500" />
            Load Sample Trip
          </button>

          <button
            type="button"
            onClick={onOpenShareExport}
            className="flex w-full min-h-[40px] items-center gap-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <Share2 className="h-4 w-4 text-indigo-500" />
            Backup &amp; Share
          </button>

          <button
            type="button"
            onClick={onOpenProRoadmap}
            className="flex w-full min-h-[40px] items-center justify-between gap-2 rounded-xl border border-indigo-200/80 dark:border-indigo-500/30 bg-indigo-50/60 dark:bg-indigo-500/10 px-3 py-2 text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100/70 dark:hover:bg-indigo-500/20 transition-colors"
          >
            <span className="inline-flex items-center gap-2.5">
              <Rocket className="h-4 w-4" />
              Pro Roadmap
            </span>
            <span className="rounded-md bg-indigo-600 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white">
              Soon
            </span>
          </button>
        </div>
      </div>

      {/* Theme Toggle Footer */}
      <div className="border-t border-slate-200/70 dark:border-slate-800/70 p-3.5">
        <ThemeToggle theme={state.theme} onChange={onChangeTheme} layoutId="sidebar-theme-pill" />
      </div>
    </aside>
  );
}
