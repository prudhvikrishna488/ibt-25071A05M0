import type { CurrencyCode } from '../types/splitflow';

export function toMinorUnits(_majorInput: string | number): number | null {
  throw new Error('Not implemented: toMinorUnits');
}

export function fromMinorUnits(minor: number): number {
  return minor / 100;
}

export function formatMoney(
  _minor: number,
  _currency: CurrencyCode,
  _options?: { compact?: boolean; showSign?: boolean },
): string {
  throw new Error('Not implemented: formatMoney');
}

export function formatMajorInput(minor: number): string {
  return (minor / 100).toFixed(2);
}

export function parsePercentageBps(_input: string | number): number | null {
  throw new Error('Not implemented: parsePercentageBps');
}

export function formatBps(bps: number): string {
  return `${(bps / 100).toFixed(2)}%`;
}
