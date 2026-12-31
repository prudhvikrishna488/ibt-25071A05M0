import { CURRENCIES } from './constants';
import type { CurrencyCode } from '../types/splitflow';

const PLAIN_INT_RE = /^\d+$/;
const GROUPED_INT_RE = /^(?:\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})+,\d{3})$/;

/**
 * Exact decimal string parser for non-negative values with up to 2 fractional digits,
 * returning integer hundredths (minor units or basis points) without float multiplication.
 */
function parseDecimalHundredths(input: string | number, allowCommas: boolean): number | null {
  if (typeof input === 'number') {
    if (!Number.isFinite(input) || input < 0) {
      return null;
    }
  } else if (typeof input !== 'string') {
    return null;
  }

  const trimmed = String(input).trim();
  if (trimmed.length === 0) {
    return null;
  }

  const parts = trimmed.split('.');
  if (parts.length > 2) {
    return null;
  }

  const [rawInt, rawFrac] = parts;
  if (rawFrac !== undefined) {
    const fracValid = rawInt.length === 0 ? /^\d{1,2}$/.test(rawFrac) : /^\d{0,2}$/.test(rawFrac);
    if (!fracValid) {
      return null;
    }
  }

  let normalizedInt = '0';
  if (rawInt.length > 0) {
    if (rawInt.includes(',')) {
      if (!allowCommas || !GROUPED_INT_RE.test(rawInt)) {
        return null;
      }
      normalizedInt = rawInt.replace(/,/g, '');
    } else if (PLAIN_INT_RE.test(rawInt)) {
      normalizedInt = rawInt;
    } else {
      return null;
    }
  } else if (rawFrac === undefined || rawFrac.length === 0) {
    return null;
  }

  const intValue = Number(normalizedInt);
  const fracValue = Number((rawFrac ?? '').padEnd(2, '0'));
  const total = intValue * 100 + fracValue;

  if (!Number.isSafeInteger(total)) {
    return null;
  }

  return total;
}

/**
 * Parses a major currency amount into integer minor units (100 per major unit)
 * using exact decimal string parsing. Rejects negative, NaN, Infinity, empty
 * strings, and >2 decimal places.
 */
export function toMinorUnits(majorInput: string | number): number | null {
  return parseDecimalHundredths(majorInput, true);
}

export function fromMinorUnits(minor: number): number {
  return minor / 100;
}

/**
 * Formats integer minor units with `Intl.NumberFormat` and currency metadata.
 */
export function formatMoney(
  minor: number,
  currency: CurrencyCode,
  options?: { compact?: boolean; showSign?: boolean },
): string {
  const meta = CURRENCIES[currency];
  const safeMinor = Number.isFinite(minor) ? minor : 0;
  const absMajor = Math.abs(safeMinor) / 100;

  const nfOptions: Intl.NumberFormatOptions = {
    style: 'currency',
    currency: meta.code,
    minimumFractionDigits: options?.compact ? 0 : 2,
    maximumFractionDigits: 2,
  };

  if (options?.compact) {
    nfOptions.notation = 'compact';
  }

  const formattedAbs = new Intl.NumberFormat(meta.locale, nfOptions).format(absMajor);

  if (safeMinor < 0) {
    return `-${formattedAbs}`;
  }
  if (options?.showSign && safeMinor > 0) {
    return `+${formattedAbs}`;
  }
  return formattedAbs;
}

export function formatMajorInput(minor: number): string {
  return (minor / 100).toFixed(2);
}

/**
 * Parses a percentage (0 to 100, up to 2 decimal places) into integer basis points
 * (0 to 10000, e.g. `33.33` -> `3333`) using exact decimal string parsing.
 */
export function parsePercentageBps(input: string | number): number | null {
  const bps = parseDecimalHundredths(input, false);
  if (bps === null || bps < 0 || bps > 10000) {
    return null;
  }
  return bps;
}

export function formatBps(bps: number): string {
  return `${(bps / 100).toFixed(2)}%`;
}
