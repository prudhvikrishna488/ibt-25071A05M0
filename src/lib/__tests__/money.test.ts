import { describe, expect, it } from 'vitest';
import {
  formatBps,
  formatMajorInput,
  formatMoney,
  fromMinorUnits,
  parsePercentageBps,
  toMinorUnits,
} from '../money';

describe('money utilities', () => {
  describe('toMinorUnits', () => {
    it('parses exact decimal strings and numbers without floating-point errors', () => {
      expect(toMinorUnits('19.99')).toBe(1999);
      expect(toMinorUnits(19.99)).toBe(1999);
      expect(toMinorUnits('0.14')).toBe(14);
      expect(toMinorUnits(0.29)).toBe(29);
      expect(toMinorUnits('100.10')).toBe(10010);
      expect(toMinorUnits('100.1')).toBe(10010);
      expect(toMinorUnits('100')).toBe(10000);
      expect(toMinorUnits('100.')).toBe(10000);
      expect(toMinorUnits('.5')).toBe(50);
      expect(toMinorUnits('.05')).toBe(5);
      expect(toMinorUnits('0')).toBe(0);
      expect(toMinorUnits(0)).toBe(0);
      expect(toMinorUnits('0.00')).toBe(0);
    });

    it('trims whitespace and supports US and Indian thousands commas', () => {
      expect(toMinorUnits('  250.75  ')).toBe(25075);
      expect(toMinorUnits('1,234.56')).toBe(123456);
      expect(toMinorUnits('1,000,000.00')).toBe(100000000);
      expect(toMinorUnits('1,00,000.50')).toBe(10000050);
      expect(toMinorUnits('12,34,567')).toBe(123456700);
    });

    it('rejects negative, NaN, Infinity, empty strings, malformed commas, and >2 decimals', () => {
      expect(toMinorUnits('')).toBeNull();
      expect(toMinorUnits('   ')).toBeNull();
      expect(toMinorUnits('.')).toBeNull();
      expect(toMinorUnits('-10')).toBeNull();
      expect(toMinorUnits(-10.5)).toBeNull();
      expect(toMinorUnits(Number.NaN)).toBeNull();
      expect(toMinorUnits(Number.POSITIVE_INFINITY)).toBeNull();
      expect(toMinorUnits(Number.NEGATIVE_INFINITY)).toBeNull();
      expect(toMinorUnits('NaN')).toBeNull();
      expect(toMinorUnits('Infinity')).toBeNull();
      expect(toMinorUnits('19.999')).toBeNull();
      expect(toMinorUnits(19.999)).toBeNull();
      expect(toMinorUnits('0.001')).toBeNull();
      expect(toMinorUnits('$50.00')).toBeNull();
      expect(toMinorUnits('abc')).toBeNull();
      expect(toMinorUnits('12.34.56')).toBeNull();
      expect(toMinorUnits(',100')).toBeNull();
      expect(toMinorUnits('100,')).toBeNull();
      expect(toMinorUnits('1,,000')).toBeNull();
      expect(toMinorUnits('12.3,4')).toBeNull();
      expect(toMinorUnits('1,2,3')).toBeNull();
    });
  });

  describe('fromMinorUnits and formatMajorInput', () => {
    it('converts minor units back to major numbers and 2-decimal input strings', () => {
      expect(fromMinorUnits(1999)).toBe(19.99);
      expect(fromMinorUnits(0)).toBe(0);
      expect(formatMajorInput(1999)).toBe('19.99');
      expect(formatMajorInput(50)).toBe('0.50');
    });
  });

  describe('formatMoney', () => {
    it('formats currencies with Intl.NumberFormat and handles signs and compact notation', () => {
      expect(formatMoney(123450, 'INR')).toBe('₹1,234.50');
      expect(formatMoney(123450, 'USD')).toBe('$1,234.50');
      expect(formatMoney(123450, 'EUR')).toContain('1,234.50');
      expect(formatMoney(123450, 'GBP')).toBe('£1,234.50');

      expect(formatMoney(-5025, 'USD')).toBe('-$50.25');
      expect(formatMoney(-5025, 'INR')).toBe('-₹50.25');

      expect(formatMoney(5025, 'USD', { showSign: true })).toBe('+$50.25');
      expect(formatMoney(-5025, 'USD', { showSign: true })).toBe('-$50.25');
      expect(formatMoney(0, 'USD', { showSign: true })).toBe('$0.00');

      const compactUsd = formatMoney(123450, 'USD', { compact: true });
      expect(compactUsd).toMatch(/^\$1\.23K$/);
      const compactInr = formatMoney(12345600, 'INR', { compact: true });
      expect(compactInr).toMatch(/₹1\.23L/);
    });
  });

  describe('parsePercentageBps and formatBps', () => {
    it('parses valid percentages (0..100, <=2 decimals) into basis points', () => {
      expect(parsePercentageBps('33.33')).toBe(3333);
      expect(parsePercentageBps(33.33)).toBe(3333);
      expect(parsePercentageBps('100')).toBe(10000);
      expect(parsePercentageBps('100.00')).toBe(10000);
      expect(parsePercentageBps('0')).toBe(0);
      expect(parsePercentageBps('.5')).toBe(50);
      expect(parsePercentageBps('12.5')).toBe(1250);
      expect(formatBps(3333)).toBe('33.33%');
    });

    it('rejects out-of-range, negative, >2 decimals, and invalid percentage inputs', () => {
      expect(parsePercentageBps('100.01')).toBeNull();
      expect(parsePercentageBps(101)).toBeNull();
      expect(parsePercentageBps('-5')).toBeNull();
      expect(parsePercentageBps('33.333')).toBeNull();
      expect(parsePercentageBps('')).toBeNull();
      expect(parsePercentageBps('50%')).toBeNull();
      expect(parsePercentageBps('1,000')).toBeNull();
      expect(parsePercentageBps(Number.NaN)).toBeNull();
    });
  });
});
