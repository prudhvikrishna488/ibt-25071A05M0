import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  FileSpreadsheet,
  FileUp,
  Link2,
  MessageSquareText,
} from 'lucide-react';
import type {
  GroupLedgerSummary,
  SplitFlowState,
  SplitGroup,
} from '../types/splitflow';
import {
  buildShareUrl,
  exportGroupCsv,
  exportGroupJson,
  exportWorkspaceJson,
  formatWhatsAppSummary,
  importJsonPayload,
  type ImportJsonResult,
} from '../lib';
import { copyTextToClipboard, downloadTextFile } from '../utils/id';
import { ModalShell } from './ModalShell';

interface ShareExportModalProps {
  open: boolean;
  onClose: () => void;
  state: SplitFlowState;
  activeGroup: SplitGroup | null;
  activeSummary: GroupLedgerSummary | null;
  initialTab?: 'share' | 'export' | 'import';
  onImportGroup: (group: SplitGroup) => void;
  onImportWorkspace: (nextState: SplitFlowState) => void;
}

export function ShareExportModal({
  open,
  onClose,
  state,
  activeGroup,
  activeSummary,
  initialTab = 'share',
  onImportGroup,
  onImportWorkspace,
}: ShareExportModalProps) {
  const [tab, setTab] = useState<'share' | 'export' | 'import'>(
    activeGroup ? initialTab : 'import',
  );
  const [copiedWhatsApp, setCopiedWhatsApp] = useState(false);
  const [copiedShareUrl, setCopiedShareUrl] = useState(false);
  const [jsonInput, setJsonInput] = useState('');
  const [importPreview, setImportPreview] = useState<ImportJsonResult | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setTab(activeGroup ? initialTab : 'import');
    setImportPreview(null);
    setJsonInput('');
    setCopiedWhatsApp(false);
    setCopiedShareUrl(false);
  }, [open, initialTab, activeGroup]);

  const effectiveTab = !activeGroup && tab !== 'import' ? 'import' : tab;

  const whatsappText = useMemo(() => {
    if (!open || !activeGroup) return '';
    return formatWhatsAppSummary(activeGroup, activeSummary ?? undefined);
  }, [open, activeGroup, activeSummary]);

  const shareUrl = useMemo(() => {
    if (!open || !activeGroup) return '';
    return buildShareUrl(activeGroup);
  }, [open, activeGroup]);

  const handleCopyWhatsApp = async () => {
    if (!whatsappText) return;
    const ok = await copyTextToClipboard(whatsappText);
    if (ok) {
      setCopiedWhatsApp(true);
      setTimeout(() => setCopiedWhatsApp(false), 2000);
    }
  };

  const handleCopyShareUrl = async () => {
    if (!shareUrl) return;
    const ok = await copyTextToClipboard(shareUrl);
    if (ok) {
      setCopiedShareUrl(true);
      setTimeout(() => setCopiedShareUrl(false), 2000);
    }
  };

  const handleDownloadGroupJson = () => {
    if (!activeGroup) return;
    const slug = activeGroup.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'group';
    downloadTextFile(`${slug}-splitflow.json`, exportGroupJson(activeGroup), 'application/json');
  };

  const handleDownloadGroupCsv = () => {
    if (!activeGroup) return;
    const slug = activeGroup.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'group';
    downloadTextFile(`${slug}-expenses.csv`, exportGroupCsv(activeGroup), 'text/csv;charset=utf-8');
  };

  const handleDownloadWorkspaceJson = () => {
    downloadTextFile('splitflow-workspace-backup.json', exportWorkspaceJson(state), 'application/json');
  };

  const parseJsonText = (raw: string) => {
    setJsonInput(raw);
    if (!raw.trim()) {
      setImportPreview(null);
      return;
    }
    setImportPreview(importJsonPayload(raw));
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      parseJsonText(content);
    };
    reader.readAsText(file);
  };

  const handleConfirmImport = () => {
    if (!importPreview || !importPreview.ok) return;
    if (importPreview.kind === 'group') {
      onImportGroup(importPreview.group);
    } else {
      onImportWorkspace(importPreview.state);
    }
    setJsonInput('');
    setImportPreview(null);
    onClose();
  };

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title="Backup, Share & Import"
      subtitle="Share live group snapshots, export CSV/JSON, or restore a backup"
      maxWidthClass="max-w-xl"
    >
      <div className="space-y-4">
        {/* Modal Tabs */}
        <div className="grid grid-cols-3 rounded-xl bg-slate-100 dark:bg-slate-900 p-1">
          <button
            type="button"
            disabled={!activeGroup}
            onClick={() => setTab('share')}
            className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-40 ${
              effectiveTab === 'share'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Share
          </button>
          <button
            type="button"
            disabled={!activeGroup && state.groups.length === 0}
            onClick={() => setTab('export')}
            className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-40 ${
              effectiveTab === 'export'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Export
          </button>
          <button
            type="button"
            onClick={() => setTab('import')}
            className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              effectiveTab === 'import'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Import JSON
          </button>
        </div>

        {effectiveTab === 'share' && activeGroup && (
          <div className="space-y-4">
            {/* Shareable URL */}
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
                  <Link2 className="h-4 w-4 text-indigo-500" />
                  Shareable Snapshot URL
                </div>
                <span className="tabular-nums text-[11px] text-slate-500 dark:text-slate-400">
                  {shareUrl.length} chars
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Encodes <strong className="text-slate-700 dark:text-slate-300">{activeGroup.name}</strong>{' '}
                into the URL hash—zero servers, recipients can preview &amp; import instantly.
              </p>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={shareUrl}
                  aria-label="Shareable URL"
                  className="flex-1 min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 font-mono text-xs text-slate-600 dark:text-slate-300"
                />
                <button
                  type="button"
                  onClick={handleCopyShareUrl}
                  className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500"
                >
                  {copiedShareUrl ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy Link
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* WhatsApp / Text Summary */}
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
                  <MessageSquareText className="h-4 w-4 text-emerald-500" />
                  WhatsApp / Plain-Text Summary
                </div>
                <button
                  type="button"
                  onClick={handleCopyWhatsApp}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-500"
                >
                  {copiedWhatsApp ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy Summary
                    </>
                  )}
                </button>
              </div>
              <pre className="max-h-52 overflow-y-auto custom-scrollbar whitespace-pre-wrap rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-3 font-mono text-xs text-slate-700 dark:text-slate-200">
                {whatsappText}
              </pre>
            </div>
          </div>
        )}

        {effectiveTab === 'export' && (
          <div className="space-y-3">
            {activeGroup && (
              <>
                <button
                  type="button"
                  onClick={handleDownloadGroupCsv}
                  className="flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-4 text-left hover:border-indigo-400 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
                      <FileSpreadsheet className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        Export {activeGroup.name} CSV
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Spreadsheet-ready expense rows with payer, category, and shares
                      </p>
                    </div>
                  </div>
                  <Download className="h-4 w-4 text-slate-400" />
                </button>

                <button
                  type="button"
                  onClick={handleDownloadGroupJson}
                  className="flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-4 text-left hover:border-indigo-400 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/12 text-indigo-600 dark:text-indigo-400">
                      <Download className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        Export {activeGroup.name} JSON
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Full lossless group backup for sharing or re-importing
                      </p>
                    </div>
                  </div>
                  <Download className="h-4 w-4 text-slate-400" />
                </button>
              </>
            )}

            <button
              type="button"
              onClick={handleDownloadWorkspaceJson}
              className="flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-4 text-left hover:border-indigo-400 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/12 text-violet-600 dark:text-violet-400">
                  <Download className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Export Entire Workspace JSON ({state.groups.length} group
                    {state.groups.length === 1 ? '' : 's'})
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Backup all groups, members, expenses, and settings in one file
                  </p>
                </div>
              </div>
              <Download className="h-4 w-4 text-slate-400" />
            </button>
          </div>
        )}

        {effectiveTab === 'import' && (
          <div className="space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Upload a SplitFlow <code className="font-mono">.json</code> file or paste JSON
                below.
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
              >
                <FileUp className="h-3.5 w-3.5" />
                Choose JSON File
              </button>
            </div>

            <textarea
              rows={5}
              value={jsonInput}
              onChange={(e) => parseJsonText(e.target.value)}
              placeholder='Paste exported group or workspace JSON here...'
              aria-label="Paste JSON backup"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 p-3 font-mono text-xs text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />

            {importPreview && !importPreview.ok && (
              <div className="flex items-start gap-2 rounded-xl bg-rose-500/12 p-3 text-xs text-rose-700 dark:text-rose-300">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{importPreview.error}</span>
              </div>
            )}

            {importPreview && importPreview.ok && (
              <div className="rounded-xl border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/70 dark:bg-emerald-500/10 p-3.5 text-xs text-emerald-800 dark:text-emerald-200">
                {importPreview.kind === 'group' ? (
                  <p>
                    Ready to import group <strong>{importPreview.group.name}</strong> (
                    {importPreview.group.members.length} members,{' '}
                    {importPreview.group.expenses.length} expenses).
                  </p>
                ) : (
                  <p>
                    Ready to restore workspace ({importPreview.state.groups.length} group
                    {importPreview.state.groups.length === 1 ? '' : 's'}). Existing groups will be
                    replaced by this backup.
                  </p>
                )}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!importPreview || !importPreview.ok}
                onClick={handleConfirmImport}
                className="min-h-[40px] rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {importPreview?.ok && importPreview.kind === 'workspace'
                  ? 'Restore Workspace'
                  : 'Import Group'}
              </button>
            </div>
          </div>
        )}
      </div>
    </ModalShell>
  );
}
