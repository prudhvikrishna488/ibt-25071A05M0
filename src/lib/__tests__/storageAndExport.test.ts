import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { STORAGE_KEY } from '../constants';
import {
  exportGroupCsv,
  exportGroupJson,
  exportWorkspaceJson,
  formatWhatsAppSummary,
  importJsonPayload,
} from '../export';
import { createSampleTripGroup } from '../sampleData';
import { computeGroupLedgerSummary } from '../simplify';
import {
  buildShareUrl,
  createInitialState,
  decodeSharePayload,
  encodeSharePayload,
  extractShareFromHash,
  loadState,
  saveState,
} from '../storage';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
}

describe('storage, share URLs, and export/import', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', createMemoryStorage());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('creates clean zero-fake-data initial state and persists safely via localStorage', () => {
    const initial = createInitialState();
    expect(initial).toEqual({
      version: 1,
      activeGroupId: null,
      groups: [],
      theme: 'system',
    });
    expect(loadState()).toEqual(initial);

    const sample = createSampleTripGroup();
    const state = {
      version: 1 as const,
      activeGroupId: sample.id,
      groups: [sample],
      theme: 'dark' as const,
    };
    saveState(state);
    expect(loadState()).toEqual(state);

    // Corrupt JSON recovers cleanly
    localStorage.setItem(STORAGE_KEY, '{not-valid-json');
    expect(loadState()).toEqual(createInitialState());
  });

  it('roundtrips UTF-8 / Unicode / ₹ group share URLs and rejects tampered payloads', () => {
    const sample = createSampleTripGroup();
    sample.name = 'Goa Café & ₹500 Trip 🌴';
    sample.description = 'UTF-8 test: café, ₹, €50, 日本語';

    const encoded = encodeSharePayload(sample);
    expect(encoded).toMatch(/^[A-Za-z0-9\-_]+$/);

    const url = buildShareUrl(sample, 'https://splitflow.app/ledger#old=1');
    expect(url.startsWith('https://splitflow.app/ledger#share=')).toBe(true);

    const hashPart = url.slice(url.indexOf('#'));
    const extracted = extractShareFromHash(hashPart);
    expect(extracted).toBe(encoded);
    expect(extractShareFromHash('#other=123')).toBeNull();
    expect(extractShareFromHash('#share=   ')).toBeNull();

    const decoded = decodeSharePayload(extracted!);
    expect(decoded.ok).toBe(true);
    if (decoded.ok) {
      expect(decoded.group).toEqual(sample);
    }

    // Tampered share sum fails decode validation
    const tampered = structuredClone(sample);
    tampered.expenses[0].shares[0].amountMinor += 1;
    const tamperedResult = decodeSharePayload(encodeSharePayload(tampered));
    expect(tamperedResult.ok).toBe(false);

    expect(decodeSharePayload('!!!invalid-base64!!!').ok).toBe(false);
  });

  it('formats WhatsApp summary for pending and settled groups', () => {
    const sample = createSampleTripGroup();
    const summary = computeGroupLedgerSummary(sample);
    const text = formatWhatsAppSummary(sample, summary);

    expect(text).toContain('Goa Weekend Getaway');
    expect(text).toContain('Total Spend:');
    expect(text).toContain('Who Pays Whom:');
    expect(text).toContain('Aarav');

    const settled = {
      ...sample,
      settlements: [
        ...sample.settlements,
        ...summary.transfers.map((t, idx) => ({
          id: `s-${idx}`,
          fromMemberId: t.fromMemberId,
          toMemberId: t.toMemberId,
          amountMinor: t.amountMinor,
          method: 'upi' as const,
          date: '2026-02-15',
          createdAt: '2026-02-15T10:00:00.000Z',
        })),
      ],
    };
    const settledText = formatWhatsAppSummary(settled);
    expect(settledText).toContain('All Settled!');
  });

  it('exports and imports group & workspace JSON while rejecting tampered share sums', () => {
    const sample = createSampleTripGroup();
    const groupJson = exportGroupJson(sample);
    const importedGroup = importJsonPayload(groupJson);
    expect(importedGroup).toEqual({ ok: true, kind: 'group', group: sample });

    const workspace = {
      version: 1 as const,
      activeGroupId: sample.id,
      groups: [sample],
      theme: 'light' as const,
    };
    const workspaceJson = exportWorkspaceJson(workspace);
    const importedWorkspace = importJsonPayload(workspaceJson);
    expect(importedWorkspace).toEqual({ ok: true, kind: 'workspace', state: workspace });

    // Reject tampered share sum
    const tampered = structuredClone(sample);
    tampered.expenses[0].shares[0].amountMinor -= 1;
    const rejected = importJsonPayload(exportGroupJson(tampered));
    expect(rejected.ok).toBe(false);

    // Reject bad JSON / version / unknown member
    expect(importJsonPayload('not json').ok).toBe(false);
    expect(importJsonPayload(JSON.stringify({ version: 2, kind: 'group', group: sample })).ok).toBe(
      false,
    );

    const badMember = structuredClone(sample);
    badMember.expenses[0].paidById = 'non-existent';
    expect(importJsonPayload(exportGroupJson(badMember)).ok).toBe(false);
  });

  it('exports RFC-4180 escaped CSV containing both expenses and settlements', () => {
    const sample = createSampleTripGroup();
    sample.expenses[0].title = 'Villa, "Beachfront"\nSuite';
    const csv = exportGroupCsv(sample);

    const lines = csv.split('\r\n');
    expect(lines[0]).toBe(
      'Type,Date,Title/Note,Category/Method,Paid By / From,Split / To,Amount,Currency,Shares',
    );
    expect(csv).toContain('"Villa, ""Beachfront""\nSuite — Includes early check-in & pool access"');
    expect(csv).toContain('Expense,');
    expect(csv).toContain('Settlement,2026-02-14,Partial villa advance via UPI,upi,Meera,Aarav,2000.00,INR,');
  });
});
