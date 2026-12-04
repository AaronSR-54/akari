'use client';

import { useId } from 'react';
import { cn } from './cn.js';

export type SegmentedOption<T extends string> = {
  value: T;
  label: string;
  /** Texto de ayuda que se muestra en un tooltip al pasar el ratón. */
  description?: string;
};

export function SlidingTabs<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  className,
  compact = false,
  disabled = false,
}: {
  options: Array<SegmentedOption<T>>;
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  className?: string;
  /** Reduce el texto y el relleno en móvil; el carril y la píldora no cambian. */
  compact?: boolean;
  disabled?: boolean;
}) {
  const count = Math.max(1, options.length);
  const baseId = useId();
  const index = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  );
  const pillWidth = `calc(${100 / count}% - ${(0.5 + (count - 1) * 0.25) / count}rem)`;

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn('relative grid gap-1 rounded-xl bg-surface-sunken p-1', className)}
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
      {options.map((option) => {
        const active = option.value === value;
        const tooltipId = `${baseId}-${option.value}-tooltip`;
        return (
          <div key={option.value} className="group relative z-10">
            <button
              type="button"
              role="tab"
              aria-selected={active}
              aria-describedby={option.description ? tooltipId : undefined}
              disabled={disabled}
              onClick={() => onChange(option.value)}
              className={cn(
                'relative w-full rounded-lg py-2 text-center leading-tight transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface-canvas disabled:cursor-not-allowed disabled:opacity-60',
                compact
                  ? 'px-1.5 text-ui-10-strong sm:px-3 sm:text-ui-11-strong'
                  : 'px-3 text-ui-11-strong',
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

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  size = 'md',
  variant = 'chip',
  className,
  scrollable = false,
  fill = false,
  disabled = false,
}: {
  options: Array<SegmentedOption<T>>;
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'chip' | 'plain';
  className?: string;
  scrollable?: boolean;
  fill?: boolean;
  disabled?: boolean;
}) {
  const sizeClass = {
    sm: 'h-8 px-3 text-ui-10-strong',
    md: 'h-control-xs px-3.5 text-ui-11-strong',
    lg: 'h-control-tight px-4 text-ui-11-strong',
  }[size];

  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={cn(
        'flex items-center gap-2.5',
        scrollable ? 'no-scrollbar overflow-x-auto' : 'flex-wrap',
        className,
      )}
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            disabled={disabled}
            onClick={() => onChange(option.value)}
            className={cn(
              'inline-flex items-center justify-center rounded-full transition-colors duration-fast',
              fill ? 'flex-1' : 'shrink-0',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface-canvas',
              'disabled:cursor-not-allowed disabled:opacity-60',
              sizeClass,
              active
                ? 'bg-text-primary text-text-inverse'
                : variant === 'chip'
                  ? 'border border-border-subtle bg-surface-default text-text-primary hover:bg-surface-sunken'
                  : 'bg-surface-canvas text-text-primary hover:bg-surface-sunken',
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export function TabSwitch<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  className,
  disabled = false,
}: {
  options: Array<SegmentedOption<T>>;
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  className?: string;
  disabled?: boolean;
}) {
  const count = Math.max(options.length, 1);
  const activeIndex = Math.max(0, options.findIndex((option) => option.value === value));
  const gap = 4;
  const padding = 8;
  const pillWidth = `calc(${100 / count}% - ${(padding + gap * (count - 1)) / count}px)`;
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn('relative grid gap-1 rounded-xl bg-surface-sunken p-1', className)}
      style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}
    >
      <span
        aria-hidden="true"
        style={{
          width: pillWidth,
          transform: `translateX(calc(${activeIndex} * (100% + ${gap}px)))`,
          transition: 'transform 420ms cubic-bezier(0.34, 1.56, 0.64, 1)',
        }}
        className="pointer-events-none absolute inset-y-1 left-1 rounded-lg bg-surface-default shadow-sm motion-reduce:transition-none"
      />
      {options.map((option, index) => {
        const active = index === activeIndex;
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={active}
            disabled={disabled}
            onClick={() => onChange(option.value)}
            className={cn(
              'relative z-10 rounded-lg px-3 py-2 text-ui-11-strong transition-colors',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring',
              'disabled:cursor-not-allowed disabled:opacity-60',
              active ? 'text-text-primary' : 'text-text-secondary hover:text-text-primary',
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
