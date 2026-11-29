'use client';

import { useState } from 'react';
import { cn } from '@akari/ui';

type Direction = 'up' | 'down' | 'none';

type TickerState = {
  text: string;
  directions: Direction[];
  sequence: number;
};

const DIGIT = /\d/;

/**
 * Alinea los caracteres desde la derecha para que separadores y decimales no
 * se desplacen cuando cambia el número de cifras, y decide la dirección de
 * cada dígito según si sube o baja de valor.
 */
function digitDirections(previous: string, next: string): Direction[] {
  const before = [...previous];
  const after = [...next];
  return after.map((char, index) => {
    if (!DIGIT.test(char)) return 'none';
    const previousChar = before[before.length - (after.length - index)];
    if (previousChar === char) return 'none';
    if (previousChar && DIGIT.test(previousChar)) {
      return Number(char) > Number(previousChar) ? 'up' : 'down';
    }
    return 'up';
  });
}

/**
 * Importe con ticker por dígito: cada cifra rueda en vertical de forma
 * independiente, hacia arriba si crece y hacia abajo si decrece.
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
  const text = format(value);
  const [state, setState] = useState<TickerState>(() => ({
    text,
    directions: [],
    sequence: 0,
  }));

  if (text !== state.text) {
    setState({
      text,
      directions: digitDirections(state.text, text),
      sequence: state.sequence + 1,
    });
  }

  return (
    <span className={cn('inline-flex items-baseline whitespace-nowrap', className)}>
      {[...state.text].map((char, index) => {
        const direction = state.directions[index] ?? 'none';
        if (!DIGIT.test(char)) {
          return (
            <span key={`${index}-${char}`} className="inline-block leading-none">
              {char}
            </span>
          );
        }
        return (
          <span
            key={`${index}-${char}-${direction === 'none' ? 'static' : state.sequence}`}
            className="ticker-digit"
          >
            <span
              className={cn(
                'ticker-digit-in',
                direction === 'up' && 'ticker-digit-up',
                direction === 'down' && 'ticker-digit-down',
              )}
            >
              {char}
            </span>
          </span>
        );
      })}
    </span>
  );
}
