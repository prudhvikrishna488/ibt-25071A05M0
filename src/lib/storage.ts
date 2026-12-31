import type { SplitFlowState, SplitGroup } from '../types/splitflow';

export function createInitialState(): SplitFlowState {
  throw new Error('Not implemented: createInitialState');
}

export function loadState(): SplitFlowState {
  throw new Error('Not implemented: loadState');
}

export function saveState(_state: SplitFlowState): void {
  throw new Error('Not implemented: saveState');
}

export function encodeSharePayload(_group: SplitGroup): string {
  throw new Error('Not implemented: encodeSharePayload');
}

export function decodeSharePayload(
  _encoded: string,
): { ok: true; group: SplitGroup } | { ok: false; error: string } {
  throw new Error('Not implemented: decodeSharePayload');
}

export function extractShareFromHash(_hash: string): string | null {
  throw new Error('Not implemented: extractShareFromHash');
}

export function buildShareUrl(_group: SplitGroup, _baseUrl?: string): string {
  throw new Error('Not implemented: buildShareUrl');
}
