import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRightLeft,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  Compass,
  HandCoins,
  Link2,
  Menu,
  Pencil,
  Plus,
  Receipt,
  Rocket,
  Share2,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type {
  Expense,
  Member,
  SettlementRecord,
  SimplifiedTransfer,
  SplitFlowState,
  SplitGroup,
  ThemeMode,
} from './types/splitflow';
import {
  CURRENCIES,
  GROUP_TYPES,
  computeGroupLedgerSummary,
  createInitialState,
  createSampleTripGroup,
  decodeSharePayload,
  extractShareFromHash,
  loadState,
  saveState,
} from './lib';
import { createId } from './utils/id';
import { AnimatedCounter } from './components/AnimatedCounter';
import { AnalyticsView } from './components/AnalyticsView';
import { ExpenseModal } from './components/ExpenseModal';
import { ExpensesView } from './components/ExpensesView';
import { GroupModal } from './components/GroupModal';
import { MemberManagerModal } from './components/MemberManagerModal';
import { OverviewView } from './components/OverviewView';
import { ProRoadmapDrawer } from './components/ProRoadmapDrawer';
import { SettleUpModal } from './components/SettleUpModal';
import { SettleUpView } from './components/SettleUpView';
import { ShareExportModal } from './components/ShareExportModal';
import { Sidebar, ThemeToggle, getGroupStatus } from './components/Sidebar';
import { WelcomeEmptyState } from './components/WelcomeEmptyState';

type WorkspaceTab = 'overview' | 'expenses' | 'settle' | 'analytics';

type PendingShareBanner =
  | { kind: 'ready'; group: SplitGroup }
  | { kind: 'error'; error: string }
  | null;

const WORKSPACE_TABS: {
  id: WorkspaceTab;
  label: string;
  mobileLabel: string;
  icon: typeof ArrowRightLeft;
}[] = [
  { id: 'overview', label: 'Overview & Flow', mobileLabel: 'Overview', icon: ArrowRightLeft },
  { id: 'expenses', label: 'Expenses', mobileLabel: 'Expenses', icon: Receipt },
  { id: 'settle', label: 'Settle Up', mobileLabel: 'Settle', icon: HandCoins },
  { id: 'analytics', label: 'Analytics', mobileLabel: 'Analytics', icon: BarChart3 },
];

function getInitialWorkspaceState(): SplitFlowState {
  try {
    return loadState();
  } catch {
    try {
      return createInitialState();
    } catch {
      return {
        version: 1,
        activeGroupId: null,
        groups: [],
        theme: 'system',
      };
    }
  }
}

export default function App() {
  const [state, setState] = useState<SplitFlowState>(() => getInitialWorkspaceState());
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('overview');

  // Modals & Drawers
  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<SplitGroup | null>(null);
  const [memberModalOpen, setMemberModalOpen] = useState(false);
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [settleModalOpen, setSettleModalOpen] = useState(false);
  const [prefillTransfer, setPrefillTransfer] = useState<SimplifiedTransfer | null>(null);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [shareModalTab, setShareModalTab] = useState<'share' | 'export' | 'import'>('share');
  const [proDrawerOpen, setProDrawerOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [confirmDeleteGroup, setConfirmDeleteGroup] = useState(false);

  // Share Hash Banner
  const [pendingShare, setPendingShare] = useState<PendingShareBanner>(null);

  // Sync theme onto document.documentElement.classList
  useEffect(() => {
    const root = document.documentElement;
    const mediaQuery =
      typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-color-scheme: dark)')
        : null;

    const applyTheme = () => {
      const resolvedDark =
        state.theme === 'dark' || (state.theme === 'system' && Boolean(mediaQuery?.matches));
      root.classList.toggle('dark', resolvedDark);
      root.style.colorScheme = resolvedDark ? 'dark' : 'light';
    };

    applyTheme();
    if (!mediaQuery) return;
    const handleChange = () => {
      if (state.theme === 'system') applyTheme();
    };
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, [state.theme]);

  // Persist workspace state via saveState
  useEffect(() => {
    try {
      saveState(state);
    } catch {
      // Ignore storage write errors in restricted environments
    }
  }, [state]);

  // Detect #share=... hash on mount & hashchange
  const checkShareHash = useCallback(() => {
    if (typeof window === 'undefined') return;
    try {
      const encoded = extractShareFromHash(window.location.hash);
      if (!encoded) return;
      const decoded = decodeSharePayload(encoded);
      if (decoded.ok) {
        setPendingShare({ kind: 'ready', group: decoded.group });
      } else {
        setPendingShare({ kind: 'error', error: decoded.error });
      }
    } catch {
      // Graceful guard if storage/hash helper is unavailable
    }
  }, []);

  useEffect(() => {
    checkShareHash();
    window.addEventListener('hashchange', checkShareHash);
    return () => window.removeEventListener('hashchange', checkShareHash);
  }, [checkShareHash]);

  const activeGroup = useMemo(() => {
    if (state.groups.length === 0) return null;
    return state.groups.find((g) => g.id === state.activeGroupId) ?? state.groups[0];
  }, [state.groups, state.activeGroupId]);

  const activeSummary = useMemo(() => {
    if (!activeGroup) return null;
    return computeGroupLedgerSummary(activeGroup);
  }, [activeGroup]);

  const updateActiveGroup = useCallback(
    (updater: (group: SplitGroup) => SplitGroup) => {
      if (!activeGroup) return;
      setState((prev) => ({
        ...prev,
        groups: prev.groups.map((g) =>
          g.id === activeGroup.id
            ? { ...updater(g), updatedAt: new Date().toISOString() }
            : g,
        ),
      }));
    },
    [activeGroup],
  );

  // Handlers
  const handleSelectGroup = (groupId: string) => {
    setState((prev) => ({ ...prev, activeGroupId: groupId }));
    setConfirmDeleteGroup(false);
    setMobileMenuOpen(false);
  };

  const handleChangeTheme = (theme: ThemeMode) => {
    setState((prev) => ({ ...prev, theme }));
  };

  const handleCreateGroup = (group: SplitGroup) => {
    setState((prev) => ({
      ...prev,
      activeGroupId: group.id,
      groups: [group, ...prev.groups],
    }));
    setActiveTab('overview');
  };

  const handleUpdateGroup = (
    groupId: string,
    updates: Pick<SplitGroup, 'name' | 'type' | 'currency' | 'description'>,
  ) => {
    setState((prev) => ({
      ...prev,
      groups: prev.groups.map((g) =>
        g.id === groupId ? { ...g, ...updates, updatedAt: new Date().toISOString() } : g,
      ),
    }));
  };

  const handleDeleteActiveGroup = () => {
    if (!activeGroup) return;
    setState((prev) => {
      const remaining = prev.groups.filter((g) => g.id !== activeGroup.id);
      return {
        ...prev,
        groups: remaining,
        activeGroupId: remaining[0]?.id ?? null,
      };
    });
    setConfirmDeleteGroup(false);
  };

  const handleLoadSampleTrip = () => {
    const sample = createSampleTripGroup();
    const idExists = state.groups.some((g) => g.id === sample.id);
    const readyGroup = idExists ? { ...sample, id: createId('grp') } : sample;
    setState((prev) => ({
      ...prev,
      activeGroupId: readyGroup.id,
      groups: [readyGroup, ...prev.groups],
    }));
    setActiveTab('overview');
    setMobileMenuOpen(false);
  };

  const handleImportGroup = (importedGroup: SplitGroup) => {
    setState((prev) => {
      const collides = prev.groups.some((g) => g.id === importedGroup.id);
      const nextGroup = collides
        ? { ...importedGroup, id: createId('grp') }
        : importedGroup;
      return {
        ...prev,
        activeGroupId: nextGroup.id,
        groups: [nextGroup, ...prev.groups],
      };
    });
    setActiveTab('overview');
  };

  const handleImportWorkspace = (nextState: SplitFlowState) => {
    setState(nextState);
    setActiveTab('overview');
  };

  const clearShareHash = () => {
    if (typeof window !== 'undefined' && window.location.hash) {
      window.history.replaceState(
        null,
        '',
        window.location.pathname + window.location.search,
      );
    }
    setPendingShare(null);
  };

  const handleAcceptShareImport = () => {
    if (pendingShare?.kind !== 'ready') return;
    handleImportGroup(pendingShare.group);
    clearShareHash();
  };

  // Member mutations
  const handleAddMember = (member: Member) => {
    updateActiveGroup((g) => ({ ...g, members: [...g.members, member] }));
  };

  const handleUpdateMember = (
    memberId: string,
    updates: Pick<Member, 'name' | 'color' | 'upiId'>,
  ) => {
    updateActiveGroup((g) => ({
      ...g,
      members: g.members.map((m) => (m.id === memberId ? { ...m, ...updates } : m)),
    }));
  };

  const handleRemoveMember = (memberId: string) => {
    updateActiveGroup((g) => ({
      ...g,
      members: g.members.filter((m) => m.id !== memberId),
    }));
  };

  // Expense mutations
  const handleSaveExpense = (expense: Expense) => {
    updateActiveGroup((g) => {
      const exists = g.expenses.some((e) => e.id === expense.id);
      return {
        ...g,
        expenses: exists
          ? g.expenses.map((e) => (e.id === expense.id ? expense : e))
          : [expense, ...g.expenses],
      };
    });
  };

  const handleDeleteExpense = (expenseId: string) => {
    updateActiveGroup((g) => ({
      ...g,
      expenses: g.expenses.filter((e) => e.id !== expenseId),
    }));
  };

  // Settlement mutations
  const handleSaveSettlement = (record: SettlementRecord) => {
    updateActiveGroup((g) => ({
      ...g,
      settlements: [record, ...g.settlements],
    }));
  };

  const handleDeleteSettlement = (settlementId: string) => {
    updateActiveGroup((g) => ({
      ...g,
      settlements: g.settlements.filter((s) => s.id !== settlementId),
    }));
  };

  const openSettleForTransfer = (transfer: SimplifiedTransfer) => {
    setPrefillTransfer(transfer);
    setSettleModalOpen(true);
  };

  const groupTypeLabel = useMemo(() => {
    if (!activeGroup) return '';
    return GROUP_TYPES.find((gt) => gt.id === activeGroup.type)?.label ?? activeGroup.type;
  }, [activeGroup]);

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-slate-50 dark:bg-[#090d16] text-slate-900 dark:text-slate-100 flex flex-col md:flex-row">
      {/* Desktop Sidebar */}
      <Sidebar
        state={state}
        onSelectGroup={handleSelectGroup}
        onCreateGroup={() => {
          setEditingGroup(null);
          setGroupModalOpen(true);
        }}
        onLoadSampleTrip={handleLoadSampleTrip}
        onOpenShareExport={() => {
          setShareModalTab(activeGroup ? 'share' : 'import');
          setShareModalOpen(true);
        }}
        onOpenProRoadmap={() => setProDrawerOpen(true)}
        onChangeTheme={handleChangeTheme}
      />

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile Sticky Header */}
        <header className="sticky top-0 z-30 flex md:hidden items-center justify-between gap-2 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-[#0f172a]/90 px-3.5 py-2.5 backdrop-blur-md">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open groups and settings menu"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Menu className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-2 py-1 text-left min-w-0"
            >
              <div className="min-w-0">
                <span className="block truncate text-sm font-bold text-slate-900 dark:text-white">
                  {activeGroup ? activeGroup.name : 'SplitFlow'}
                </span>
                <span className="block truncate text-[11px] text-slate-500 dark:text-slate-400">
                  {activeGroup
                    ? `${activeGroup.currency} · ${activeGroup.members.length} members`
                    : 'Local-first expense splitter'}
                </span>
              </div>
              <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
            </button>
          </div>

          {activeGroup ? (
            <button
              type="button"
              onClick={() => {
                setEditingExpense(null);
                setExpenseModalOpen(true);
              }}
              disabled={activeGroup.members.length === 0}
              className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-500 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              Expense
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setEditingGroup(null);
                setGroupModalOpen(true);
              }}
              className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm"
            >
              <Plus className="h-4 w-4" />
              Group
            </button>
          )}
        </header>

        {/* Mobile Group Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <div className="fixed inset-0 z-50 flex md:hidden" role="dialog" aria-modal="true">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setMobileMenuOpen(false)}
                className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
              />
              <motion.div
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={{ type: 'spring', stiffness: 320, damping: 32 }}
                className="relative z-10 flex h-full w-80 max-w-[85vw] flex-col bg-white dark:bg-[#0f172a] border-r border-slate-200 dark:border-slate-800 shadow-2xl"
              >
                <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-slate-800/80 px-4 py-3.5">
                  <span className="text-base font-bold text-slate-900 dark:text-white">
                    SplitFlow Groups
                  </span>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-label="Close drawer"
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-500"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-4">
                  <div className="space-y-1.5">
                    {state.groups.map((g) => {
                      const isActive = g.id === activeGroup?.id;
                      const status = getGroupStatus(g);
                      return (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => handleSelectGroup(g.id)}
                          className={`w-full min-h-[48px] rounded-xl px-3 py-2.5 text-left border ${
                            isActive
                              ? 'border-indigo-300 dark:border-indigo-500/40 bg-indigo-50 dark:bg-indigo-500/15'
                              : 'border-slate-200/70 dark:border-slate-800'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-sm font-semibold">{g.name}</span>
                            <span className="text-[11px] font-bold text-slate-500">
                              {g.currency}
                            </span>
                          </div>
                          <div className="mt-1 flex items-center justify-between text-[11px]">
                            <span className="text-slate-500 dark:text-slate-400 capitalize">
                              {g.type}
                            </span>
                            <span className={status.badgeClass}>{status.label}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="space-y-2 border-t border-slate-200 dark:border-slate-800 pt-4">
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        setEditingGroup(null);
                        setGroupModalOpen(true);
                      }}
                      className="flex w-full min-h-[44px] items-center gap-2 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white"
                    >
                      <Plus className="h-4 w-4" />
                      New Group
                    </button>
                    <button
                      type="button"
                      onClick={handleLoadSampleTrip}
                      className="flex w-full min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 px-3.5 py-2 text-xs font-semibold"
                    >
                      <Compass className="h-4 w-4 text-emerald-500" />
                      Load Sample Trip
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        setShareModalTab(activeGroup ? 'share' : 'import');
                        setShareModalOpen(true);
                      }}
                      className="flex w-full min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 px-3.5 py-2 text-xs font-semibold"
                    >
                      <Share2 className="h-4 w-4 text-indigo-500" />
                      Backup &amp; Share
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        setProDrawerOpen(true);
                      }}
                      className="flex w-full min-h-[44px] items-center gap-2 rounded-xl border border-indigo-200 dark:border-indigo-500/30 bg-indigo-50/70 dark:bg-indigo-500/10 px-3.5 py-2 text-xs font-semibold text-indigo-700 dark:text-indigo-300"
                    >
                      <Rocket className="h-4 w-4" />
                      Pro Roadmap
                    </button>
                  </div>
                </div>

                <div className="border-t border-slate-200 dark:border-slate-800 p-4">
                  <ThemeToggle
                    theme={state.theme}
                    onChange={handleChangeTheme}
                    layoutId="mobile-theme-pill"
                  />
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Main Scrollable Workspace */}
        <main className="flex-1 px-4 py-5 pb-24 sm:px-6 lg:px-8 md:pb-10 max-w-6xl w-full mx-auto space-y-6">
          {/* Shared Group Import Banner (#share=...) */}
          <AnimatePresence>
            {pendingShare && (
              <motion.div
                initial={{ opacity: 0, y: -12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                className={`rounded-2xl border p-4 shadow-sm ${
                  pendingShare.kind === 'ready'
                    ? 'border-indigo-300 dark:border-indigo-500/40 bg-indigo-50/90 dark:bg-indigo-500/12'
                    : 'border-rose-300 dark:border-rose-500/40 bg-rose-50/90 dark:bg-rose-500/12'
                }`}
              >
                {pendingShare.kind === 'ready' ? (
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-3">
                      <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white">
                        <Link2 className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-slate-900 dark:text-white">
                            Shared Group Ready: {pendingShare.group.name}
                          </span>
                          <span className="rounded-md bg-white/80 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
                            {pendingShare.group.currency}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                          {pendingShare.group.members.length} members ·{' '}
                          {pendingShare.group.expenses.length} expenses ·{' '}
                          {pendingShare.group.settlements.length} settlements
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={clearShareHash}
                        className="min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200"
                      >
                        Dismiss
                      </button>
                      <button
                        type="button"
                        onClick={handleAcceptShareImport}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-500"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        Import Group
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 text-xs text-rose-800 dark:text-rose-200">
                      <AlertTriangle className="h-4 w-4 shrink-0" />
                      <span>Could not read shared link: {pendingShare.error}</span>
                    </div>
                    <button
                      type="button"
                      onClick={clearShareHash}
                      className="rounded-lg px-2.5 py-1 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-500/10"
                    >
                      Dismiss
                    </button>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Empty Workspace vs Active Group */}
          {!activeGroup || !activeSummary ? (
            <WelcomeEmptyState
              onCreateGroup={() => {
                setEditingGroup(null);
                setGroupModalOpen(true);
              }}
              onLoadSampleTrip={handleLoadSampleTrip}
              onOpenImport={() => {
                setShareModalTab('import');
                setShareModalOpen(true);
              }}
            />
          ) : (
            <>
              {/* Group Header */}
              <section className="rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#111827] p-5 shadow-sm">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h1 className="truncate text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                        {activeGroup.name}
                      </h1>
                      <span className="rounded-lg bg-indigo-500/12 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                        {groupTypeLabel}
                      </span>
                      <span className="rounded-lg bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-xs font-bold text-slate-700 dark:text-slate-300">
                        {CURRENCIES[activeGroup.currency].symbol} {activeGroup.currency}
                      </span>
                      {activeSummary.isAllSettled && activeGroup.expenses.length > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          All Settled
                        </span>
                      )}
                    </div>
                    {activeGroup.description && (
                      <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                        {activeGroup.description}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setMemberModalOpen(true)}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                      <Users className="h-3.5 w-3.5" />
                      Members ({activeGroup.members.length})
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setShareModalTab('share');
                        setShareModalOpen(true);
                      }}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                      <Share2 className="h-3.5 w-3.5" />
                      Share / Export
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setEditingGroup(activeGroup);
                        setGroupModalOpen(true);
                      }}
                      aria-label="Edit group settings"
                      className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>

                    {confirmDeleteGroup ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={handleDeleteActiveGroup}
                          className="min-h-[40px] rounded-xl bg-rose-600 px-3 py-2 text-xs font-semibold text-white hover:bg-rose-500"
                        >
                          Delete Group
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteGroup(false)}
                          className="min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs text-slate-600 dark:text-slate-300"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteGroup(true)}
                        aria-label="Delete group"
                        className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-slate-500 hover:border-rose-300 hover:text-rose-600 dark:hover:text-rose-400 transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setEditingExpense(null);
                        setExpenseModalOpen(true);
                      }}
                      disabled={activeGroup.members.length === 0}
                      className="hidden md:inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-indigo-600/20 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      <Plus className="h-4 w-4" />
                      Add Expense
                    </button>
                  </div>
                </div>

                {/* KPI Strip */}
                <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
                  <div className="rounded-xl border border-slate-100 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-900/50 p-3.5">
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      Total Group Spend
                    </span>
                    <div className="mt-1 text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                      <AnimatedCounter
                        value={activeSummary.totalSpendMinor}
                        currency={activeGroup.currency}
                      />
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-100 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-900/50 p-3.5">
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      Total Settled
                    </span>
                    <div className="mt-1 text-lg sm:text-xl font-bold text-emerald-600 dark:text-emerald-400">
                      <AnimatedCounter
                        value={activeSummary.totalSettledMinor}
                        currency={activeGroup.currency}
                      />
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-100 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-900/50 p-3.5">
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      Outstanding Debt
                    </span>
                    <div className="mt-1 text-lg sm:text-xl font-bold text-amber-600 dark:text-amber-400">
                      <AnimatedCounter
                        value={activeSummary.outstandingDebtMinor}
                        currency={activeGroup.currency}
                      />
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-100 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-900/50 p-3.5">
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      Pending Transfers
                    </span>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                        <AnimatedCounter value={activeSummary.pendingTransferCount} />
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        {activeSummary.isAllSettled ? 'All squared' : 'min cash flow'}
                      </span>
                    </div>
                  </div>
                </div>
              </section>

              {/* Desktop Sliding Tab Bar */}
              <div
                className="hidden md:inline-flex rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#111827] p-1.5 shadow-xs"
                role="tablist"
                aria-label="Workspace sections"
              >
                {WORKSPACE_TABS.map((tab) => {
                  const Icon = tab.icon;
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveTab(tab.id)}
                      className={`relative z-10 inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                        active
                          ? 'text-white'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="desktop-workspace-tab-pill"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 -z-10 rounded-xl bg-indigo-600 shadow-sm shadow-indigo-600/25"
                        />
                      )}
                      <Icon className="h-3.5 w-3.5" />
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {/* Active View */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={`${activeGroup.id}-${activeTab}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18 }}
                >
                  {activeTab === 'overview' && (
                    <OverviewView
                      group={activeGroup}
                      summary={activeSummary}
                      onSelectTransfer={openSettleForTransfer}
                      onAddExpense={() => {
                        setEditingExpense(null);
                        setExpenseModalOpen(true);
                      }}
                      onManageMembers={() => setMemberModalOpen(true)}
                      onGoToExpenses={() => setActiveTab('expenses')}
                      onGoToSettleUp={() => setActiveTab('settle')}
                    />
                  )}

                  {activeTab === 'expenses' && (
                    <ExpensesView
                      group={activeGroup}
                      onAddExpense={() => {
                        setEditingExpense(null);
                        setExpenseModalOpen(true);
                      }}
                      onEditExpense={(exp) => {
                        setEditingExpense(exp);
                        setExpenseModalOpen(true);
                      }}
                      onDeleteExpense={handleDeleteExpense}
                    />
                  )}

                  {activeTab === 'settle' && (
                    <SettleUpView
                      group={activeGroup}
                      summary={activeSummary}
                      onSettleTransfer={openSettleForTransfer}
                      onOpenCustomSettlement={() => {
                        setPrefillTransfer(null);
                        setSettleModalOpen(true);
                      }}
                      onDeleteSettlement={handleDeleteSettlement}
                    />
                  )}

                  {activeTab === 'analytics' && (
                    <AnalyticsView group={activeGroup} summary={activeSummary} />
                  )}
                </motion.div>
              </AnimatePresence>
            </>
          )}
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation Bar */}
      {activeGroup && (
        <nav
          aria-label="Mobile navigation"
          className="fixed bottom-0 inset-x-0 z-30 flex md:hidden items-center justify-around border-t border-slate-200/80 dark:border-slate-800/80 bg-white/95 dark:bg-[#0f172a]/95 px-2 py-1.5 backdrop-blur-md"
        >
          {WORKSPACE_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex min-h-[44px] flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[11px] font-semibold transition-colors ${
                  active
                    ? 'text-indigo-600 dark:text-indigo-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="h-4.5 w-4.5" />
                <span>{tab.mobileLabel}</span>
                {active && (
                  <motion.span
                    layoutId="mobile-bottom-tab-indicator"
                    className="absolute top-0.5 h-0.5 w-8 rounded-full bg-indigo-600 dark:bg-indigo-400"
                  />
                )}
              </button>
            );
          })}
        </nav>
      )}

      {/* Modals & Drawers */}
      <GroupModal
        open={groupModalOpen}
        onClose={() => setGroupModalOpen(false)}
        editingGroup={editingGroup}
        onCreateGroup={handleCreateGroup}
        onUpdateGroup={handleUpdateGroup}
      />

      {activeGroup && (
        <>
          <MemberManagerModal
            open={memberModalOpen}
            onClose={() => setMemberModalOpen(false)}
            group={activeGroup}
            onAddMember={handleAddMember}
            onUpdateMember={handleUpdateMember}
            onRemoveMember={handleRemoveMember}
          />

          <ExpenseModal
            open={expenseModalOpen}
            onClose={() => {
              setExpenseModalOpen(false);
              setEditingExpense(null);
            }}
            group={activeGroup}
            editingExpense={editingExpense}
            onSave={handleSaveExpense}
          />

          <SettleUpModal
            open={settleModalOpen}
            onClose={() => {
              setSettleModalOpen(false);
              setPrefillTransfer(null);
            }}
            group={activeGroup}
            prefillTransfer={prefillTransfer}
            onSave={handleSaveSettlement}
          />
        </>
      )}

      <ShareExportModal
        open={shareModalOpen}
        onClose={() => setShareModalOpen(false)}
        state={state}
        activeGroup={activeGroup}
        activeSummary={activeSummary}
        initialTab={shareModalTab}
        onImportGroup={handleImportGroup}
        onImportWorkspace={handleImportWorkspace}
      />

      <ProRoadmapDrawer open={proDrawerOpen} onClose={() => setProDrawerOpen(false)} />
    </div>
  );
}
