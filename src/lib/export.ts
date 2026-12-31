import { CATEGORY_MAP } from './constants';
import { formatMajorInput, formatMoney } from './money';
import { computeGroupLedgerSummary } from './simplify';
import { validateSplitFlowState, validateSplitGroup } from './storage';
import type { GroupLedgerSummary, SplitFlowState, SplitGroup } from '../types/splitflow';

export type ImportJsonResult =
  | { ok: true; kind: 'group'; group: SplitGroup }
  | { ok: true; kind: 'workspace'; state: SplitFlowState }
  | { ok: false; error: string };

/**
 * Formats a concise WhatsApp/plain-text summary of a group's total spend,
 * member net balances, and simplified transfers (or settled status).
 */
export function formatWhatsAppSummary(group: SplitGroup, summary?: GroupLedgerSummary): string {
  const ledger = summary ?? computeGroupLedgerSummary(group);
  const lines: string[] = [
    `*${group.name}* (${group.currency})`,
    `Total Spend: ${formatMoney(ledger.totalSpendMinor, group.currency)}`,
    '',
    'Net Balances:',
  ];

  for (const balance of ledger.balances) {
    lines.push(
      `• ${balance.memberName}: ${formatMoney(balance.netMinor, group.currency, { showSign: true })}`,
    );
  }

  lines.push('');

  if (ledger.isAllSettled) {
    lines.push('Status: All Settled!');
  } else if (ledger.transfers.length > 0) {
    lines.push('Who Pays Whom:');
    for (const transfer of ledger.transfers) {
      lines.push(
        `• ${transfer.fromName} -> ${transfer.toName}: ${formatMoney(transfer.amountMinor, group.currency)}`,
      );
    }
  } else {
    lines.push('No expenses or pending transfers yet.');
  }

  return lines.join('\n');
}

export function exportGroupJson(group: SplitGroup): string {
  return JSON.stringify(
    {
      version: 1,
      kind: 'group',
      group,
    },
    null,
    2,
  );
}

export function exportWorkspaceJson(state: SplitFlowState): string {
  return JSON.stringify(state, null, 2);
}

/**
 * Parses and strictly validates an imported JSON string representing either a
 * single `SplitGroup` or a full `SplitFlowState` workspace.
 */
export function importJsonPayload(jsonText: string): ImportJsonResult {
  if (typeof jsonText !== 'string' || jsonText.trim().length === 0) {
    return { ok: false, error: 'JSON payload is empty.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return { ok: false, error: 'Invalid JSON syntax.' };
  }

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return { ok: false, error: 'JSON root must be an object.' };
  }

  const record = parsed as Record<string, unknown>;

  if ('kind' in record) {
    if (record.version !== 1) {
      return { ok: false, error: 'Unsupported export version.' };
    }
    if (record.kind === 'group') {
      const checked = validateSplitGroup(record.group);
      return checked.ok
        ? { ok: true, kind: 'group', group: checked.group }
        : { ok: false, error: checked.error };
    }
    if (record.kind === 'workspace') {
      const checked = validateSplitFlowState(record.state);
      return checked.ok
        ? { ok: true, kind: 'workspace', state: checked.state }
        : { ok: false, error: checked.error };
    }
    return { ok: false, error: 'Unknown export payload kind.' };
  }

  if ('groups' in record) {
    const checked = validateSplitFlowState(record);
    return checked.ok
      ? { ok: true, kind: 'workspace', state: checked.state }
      : { ok: false, error: checked.error };
  }

  const checkedGroup = validateSplitGroup(record);
  if (checkedGroup.ok) {
    return { ok: true, kind: 'group', group: checkedGroup.group };
  }

  return { ok: false, error: checkedGroup.error };
}

function escapeCsvCell(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

/**
 * Exports all expenses and settlements of a group as an RFC-4180 compliant CSV string.
 */
export function exportGroupCsv(group: SplitGroup): string {
  const memberNames = new Map(group.members.map((m) => [m.id, m.name]));
  const rows: string[][] = [
    [
      'Type',
      'Date',
      'Title/Note',
      'Category/Method',
      'Paid By / From',
      'Split / To',
      'Amount',
      'Currency',
      'Shares',
    ],
  ];

  for (const expense of group.expenses) {
    const payerName = memberNames.get(expense.paidById) ?? expense.paidById;
    const categoryLabel = CATEGORY_MAP[expense.category]?.label ?? expense.category;
    const titleWithNotes = expense.notes ? `${expense.title} — ${expense.notes}` : expense.title;
    const sharesText = expense.shares
      .map((s) => `${memberNames.get(s.memberId) ?? s.memberId}: ${formatMajorInput(s.amountMinor)}`)
      .join('; ');

    rows.push([
      'Expense',
      expense.date,
      titleWithNotes,
      categoryLabel,
      payerName,
      expense.splitMode,
      formatMajorInput(expense.amountMinor),
      group.currency,
      sharesText,
    ]);
  }

  for (const settlement of group.settlements) {
    const fromName = memberNames.get(settlement.fromMemberId) ?? settlement.fromMemberId;
    const toName = memberNames.get(settlement.toMemberId) ?? settlement.toMemberId;

    rows.push([
      'Settlement',
      settlement.date,
      settlement.note ?? 'Settle Up',
      settlement.method,
      fromName,
      toName,
      formatMajorInput(settlement.amountMinor),
      group.currency,
      '',
    ]);
  }

  return rows.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
}
