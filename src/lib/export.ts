import type { GroupLedgerSummary, SplitFlowState, SplitGroup } from '../types/splitflow';

export type ImportJsonResult =
  | { ok: true; kind: 'group'; group: SplitGroup }
  | { ok: true; kind: 'workspace'; state: SplitFlowState }
  | { ok: false; error: string };

export function formatWhatsAppSummary(_group: SplitGroup, _summary?: GroupLedgerSummary): string {
  throw new Error('Not implemented: formatWhatsAppSummary');
}

export function exportGroupJson(_group: SplitGroup): string {
  throw new Error('Not implemented: exportGroupJson');
}

export function exportWorkspaceJson(_state: SplitFlowState): string {
  throw new Error('Not implemented: exportWorkspaceJson');
}

export function importJsonPayload(_jsonText: string): ImportJsonResult {
  throw new Error('Not implemented: importJsonPayload');
}

export function exportGroupCsv(_group: SplitGroup): string {
  throw new Error('Not implemented: exportGroupCsv');
}
