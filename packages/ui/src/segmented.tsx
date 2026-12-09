'use client';

import { useId, useRef, type KeyboardEvent } from 'react';
import { cn } from './cn.js';

export type SegmentedOption<T extends string> = {
  value: T;
  label: string;
  /** Texto de ayuda que se muestra en un tooltip al pasar el ratón. */
  description?: string;
};

/**
 * Selector segmentado único de la app: filtros de vista, periodo y tipo.
 * La píldora activa se desliza y el carril lleva borde propio para distinguirse
 * del lienzo también en tema oscuro.
 */
export function SlidingTabs<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  className,
  size = 'md',
  disabled = false,
}: {
  options: Array<SegmentedOption<T>>;
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  className?: string;
  /** Reduce texto y relleno; el carril y la píldora no cambian. */
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
}) {
  const count = Math.max(1, options.length);
  const baseId = useId();
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const index = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  );
  const pillWidth = `calc(${100 / count}% - ${(0.5 + (count - 1) * 0.25) / count}rem)`;
  const sizeClass = {
    sm: 'px-2 py-1.5 text-ui-10-strong sm:px-3 sm:text-ui-11-strong',
    md: 'px-3 py-2 text-ui-11-strong',
    lg: 'px-4 py-2.5 text-ui-11-strong',
  }[size];

  const goTo = (next: number) => {
    const option = options[next];
    if (!option) return;
    if (option.value !== value) onChange(option.value);
    buttonRefs.current[next]?.focus();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (options.length === 0) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault();
      goTo((index + 1) % options.length);
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault();
      goTo((index - 1 + options.length) % options.length);
    } else if (event.key === 'Home') {
      event.preventDefault();
      goTo(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      goTo(options.length - 1);
    }
  };

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      aria-orientation="horizontal"
      onKeyDown={onKeyDown}
      className={cn(
        'relative grid gap-1 rounded-xl border border-border-subtle bg-surface-sunken p-1',
        className,
      )}
      style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}
    >
      <span
        aria-hidden="true"
        style={{
          width: pillWidth,
          transform: `translateX(calc(${index * 100}% + ${index * 0.25}rem))`,
          transition: 'transform 420ms cubic-bezier(0.34, 1.56, 0.64, 1)',
        }}
        className="pointer-events-none absolute inset-y-1 left-1 rounded-lg bg-surface-default shadow-sm motion-reduce:transition-none"
      />
      {options.map((option, optionIndex) => {
        const active = option.value === value;
        const tooltipId = `${baseId}-${option.value}-tooltip`;
        return (
          <div key={option.value} className="group relative z-10">
            <button
              ref={(node) => {
                buttonRefs.current[optionIndex] = node;
              }}
              type="button"
              role="tab"
              aria-selected={active}
              aria-describedby={option.description ? tooltipId : undefined}
              tabIndex={active ? 0 : -1}
              disabled={disabled}
              onClick={() => onChange(option.value)}
              className={cn(
                'relative w-full rounded-lg text-center leading-tight transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface-canvas disabled:cursor-not-allowed disabled:opacity-60',
                sizeClass,
                active ? 'text-text-primary' : 'text-text-secondary hover:text-text-primary',
              )}
            >
              {option.label}
            </button>
            {option.description ? (
              <span
                id={tooltipId}
                role="tooltip"
                className="pointer-events-none absolute left-1/2 top-full z-30 mt-1 w-max max-w-56 -translate-x-1/2 rounded-lg bg-surface-default px-2.5 py-2 text-left text-ui-10 text-text-secondary opacity-0 shadow-sm ring-1 ring-border-subtle transition-opacity delay-300 duration-fast group-hover:opacity-100 group-focus-within:opacity-100 motion-reduce:transition-none"
              >
                {option.description}
              </span>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
