import { useEffect, useState } from 'react';
import { useMotionValue, useReducedMotion, useSpring } from 'framer-motion';
import type { CurrencyCode } from '../types/splitflow';
import { formatMoney } from '../lib';

interface AnimatedCounterProps {
  value: number;
  currency?: CurrencyCode;
  compact?: boolean;
  showSign?: boolean;
  className?: string;
  prefix?: string;
  suffix?: string;
}

export function AnimatedCounter({
  value,
  currency,
  compact = false,
  showSign = false,
  className = '',
  prefix = '',
  suffix = '',
}: AnimatedCounterProps) {
  const shouldReduceMotion = useReducedMotion();
  const motionValue = useMotionValue(value);
  const spring = useSpring(motionValue, {
    stiffness: 150,
    damping: 24,
    mass: 0.8,
  });
  const [displayValue, setDisplayValue] = useState<number>(value);

  useEffect(() => {
    if (shouldReduceMotion) {
      motionValue.jump(value);
      setDisplayValue(value);
      return;
    }
    motionValue.set(value);
  }, [value, motionValue, shouldReduceMotion]);

  useEffect(() => {
    const unsubscribe = spring.on('change', (latest) => {
      setDisplayValue(Math.round(latest));
    });
    return unsubscribe;
  }, [spring]);

  const formatted = currency
    ? formatMoney(displayValue, currency, { compact, showSign })
    : displayValue.toLocaleString();

  return (
    <span className={`tabular-nums ${className}`}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}
