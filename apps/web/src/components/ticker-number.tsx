'use client';

import { useEffect, useRef, useState } from 'react';
import { cn } from '@akari/ui';

/**
 * Importe que se desliza en vertical cuando cambia de valor: hacia arriba si crece
 * y hacia abajo si decrece. Respeta `prefers-reduced-motion`.
 */
export function TickerNumber({
  value,
  format,
  className,
}: {
  value: number;
  format: (value: number) => string;
  className?: string;
}) {
  const current = useRef(value);
  const [outgoing, setOutgoing] = useState<number | null>(null);
  const [direction, setDirection] = useState<'up' | 'down'>('up');
  const [sequence, setSequence] = useState(0);

  useEffect(() => {
    if (value === current.current) return;
    const nextDirection = value > current.current ? 'up' : 'down';
    const previous = current.current;
    current.current = value;
    setDirection(nextDirection);
    if (
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setOutgoing(null);
      return;
    }
    setOutgoing(previous);
    setSequence((currentSequence) => currentSequence + 1);
    const timer = window.setTimeout(() => setOutgoing(null), 340);
    return () => window.clearTimeout(timer);
  }, [value]);

  return (
    <span className={cn('relative inline-grid overflow-hidden align-bottom', className)}>
      {outgoing !== null ? (
        <span
          key={`out-${sequence}`}
          aria-hidden="true"
          className={cn(
            'col-start-1 row-start-1',
            direction === 'up' ? 'ticker-out-up' : 'ticker-out-down',
          )}
        >
          {format(outgoing)}
        </span>
      ) : null}
      <span
        key={`in-${sequence}`}
        className={cn(
          'col-start-1 row-start-1',
          sequence > 0 && (direction === 'up' ? 'ticker-in-up' : 'ticker-in-down'),
        )}
      >
        {format(value)}
      </span>
    </span>
  );
}
