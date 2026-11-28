'use client';

import { useState } from 'react';
import { formatMinor, type CategoryBudgetState } from '@akari/domain';
import { categoryColorVar } from './categories.js';
import { CategoryDot } from './category-dot.js';
import { cn } from './cn.js';

const stateLabel: Record<CategoryBudgetState, string> = {
  ok: 'Dentro del límite',
  risk: 'En riesgo',
  over: 'Excedido',
};

const stateDot: Record<CategoryBudgetState, string> = {
  ok: 'bg-status-positive',
  risk: 'bg-status-warning',
  over: 'bg-status-danger',
};

const stateText: Record<CategoryBudgetState, string> = {
  ok: 'text-text-secondary',
  risk: 'text-status-warning-text',
  over: 'text-status-danger-text',
};

const stateFill: Record<CategoryBudgetState, string> = {
  ok: 'bg-accent-default',
  risk: 'bg-status-warning',
  over: 'bg-status-danger',
};

export type BudgetStripSegment = {
  label: string;
  limitMinor: number;
  spentMinor: number;
  percent: number;
  state: CategoryBudgetState;
  /** Color de la categoría; si falta, el segmento usa el tono de su estado. */
  color?: string | null;
};

/**
 * Barra de uso del presupuesto: cada categoría ocupa un tramo del mismo ancho,
 * teñido con su color, y se rellena según el porcentaje gastado de su límite.
 * Un tramo excedido se muestra lleno. Al pasar el ratón o enfocar un tramo se
 * muestra su detalle.
 */
export function BudgetStrip({
  segments,
  ariaLabel,
  currency,
  className,
}: {
  segments: BudgetStripSegment[];
  ariaLabel: string;
  currency: string;
  className?: string;
}) {
  const [active, setActive] = useState<number | null>(null);
  const hasBudget = segments.some((segment) => segment.limitMinor > 0);
  if (!hasBudget) return null;
  return (
    <div role="group" aria-label={ariaLabel} className={cn('flex w-full gap-1', className)}>
      {segments.map((segment, index) => {
        const token = categoryColorVar(segment.color);
        const ratio =
          segment.limitMinor > 0
            ? (segment.spentMinor / segment.limitMinor) * 100
            : segment.spentMinor > 0
              ? 100
              : 0;
        const fill = Math.min(100, ratio);
        const excess = Math.max(0, Math.min(100, ratio - 100));
        const overBy = Math.max(1, segment.percent - 100);
        const last = index === segments.length - 1;
        return (
          <div
            key={segment.label}
            className="relative"
            style={{ flex: '1 1 0%' }}
            tabIndex={0}
            role="img"
            aria-label={`${segment.label}: ${formatMinor(segment.spentMinor, currency)} de ${formatMinor(segment.limitMinor, currency)}, ${segment.percent} %${segment.percent > 100 ? ` (superado un ${overBy} %)` : ''}`}
            onMouseEnter={() => setActive(index)}
            onMouseLeave={() => setActive((current) => (current === index ? null : current))}
            onFocus={() => setActive(index)}
            onBlur={() => setActive((current) => (current === index ? null : current))}
            data-budget-segment={segment.label}
            data-state={segment.state}
          >
            <div
              className={cn(
                'relative h-2.5 overflow-hidden rounded-full',
                token ? undefined : 'bg-surface-sunken',
              )}
              style={{
                backgroundColor: token
                  ? `color-mix(in srgb, var(${token}) 22%, var(--color-surface-raised))`
                  : undefined,
              }}
              data-budget-track={segment.label}
            >
              <div
                className={cn('h-full rounded-full', token ? undefined : stateFill[segment.state])}
                style={{
                  width: `${fill}%`,
                  backgroundColor: token ? `var(${token})` : undefined,
                }}
                data-budget-fill={segment.label}
              />
              {excess > 0 ? (
                <div
                  aria-hidden="true"
                  className="absolute inset-y-0 right-0 bg-status-danger"
                  style={{ width: `${excess}%` }}
                  data-budget-excess={segment.label}
                />
              ) : null}
            </div>
            {active === index ? (
              <div
                aria-hidden="true"
                className={cn(
                  'elevation-2 pointer-events-none absolute top-full z-10 mt-2 w-max whitespace-nowrap rounded-lg border border-border-subtle bg-surface-raised px-2.5 py-1 text-left',
                  index === 0
                    ? 'left-0'
                    : last
                      ? 'right-0'
                      : 'left-1/2 -translate-x-1/2',
                )}
              >
                <p className="text-ui-10 text-text-secondary">
                  <span className="text-ui-11-strong text-text-primary">{segment.label}</span>
                  {' · '}
                  <span className="font-tabular">
                    {formatMinor(segment.spentMinor, currency)} de{' '}
                    {formatMinor(segment.limitMinor, currency)}
                  </span>
                  {' · '}
                  {segment.percent > 100
                    ? `superado un ${overBy} %`
                    : `${segment.percent} % del límite`}
                </p>
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

/** Fila de un límite: gasto, margen y estado textuales. */
export function BudgetRow({
  category,
  categoryColor,
  spentMinor,
  limitMinor,
  remainingMinor,
  percent,
  state,
  currency,
  onClick,
  className,
}: {
  category: string;
  /** Color del catálogo; si falta, el punto usa el color del estado. */
  categoryColor?: string | null;
  spentMinor: number;
  limitMinor: number;
  remainingMinor: number;
  percent: number;
  state: CategoryBudgetState;
  currency: string;
  onClick?: () => void;
  className?: string;
}) {
  const exposed = Math.max(1, percent - 100);
  const content = (
    <>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="flex min-w-0 items-center gap-2">
          {categoryColor ? (
            <CategoryDot color={categoryColor} className="h-2.5 w-2.5" />
          ) : (
            <span
              aria-hidden="true"
              className={cn('h-1.5 w-1.5 shrink-0 rounded-full', stateDot[state])}
            />
          )}
          <span className="truncate text-ui-12-strong text-text-primary">{category}</span>
        </span>
        <span className="pl-5 text-ui-10 text-text-secondary">
          <span className={stateText[state]}>{stateLabel[state]}</span>
          <span className="sm:hidden">
            {' '}
            · <span className="font-tabular">{formatMinor(spentMinor, currency)}</span> de{' '}
            <span className="font-tabular">{formatMinor(limitMinor, currency)}</span>
          </span>
        </span>
      </span>
      <span className="hidden text-right text-ui-11 text-text-secondary sm:block">
        <span className="font-tabular text-text-primary">{formatMinor(spentMinor, currency)}</span>{' '}
        de <span className="font-tabular">{formatMinor(limitMinor, currency)}</span>
      </span>
      <span className="flex shrink-0 flex-col items-end gap-0.5">
        <span
          className={cn(
            'font-tabular text-ui-12-strong',
            state === 'over' ? 'text-status-danger-text' : 'text-text-primary',
          )}
        >
          {remainingMinor < 0
            ? `−${formatMinor(Math.abs(remainingMinor), currency)}`
            : formatMinor(remainingMinor, currency)}
        </span>
        <span className="text-ui-10 text-text-secondary">
          {remainingMinor < 0 ? `superado un ${exposed} %` : `queda un ${percent} %`}
        </span>
      </span>
    </>
  );

  const classes = cn(
    '-mx-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-lg px-3 py-3 text-left sm:grid-cols-[minmax(0,1fr)_170px_130px]',
    onClick &&
      'cursor-pointer transition-colors duration-fast hover:bg-surface-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring',
    className,
  );

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={classes} aria-label={`Editar límite de ${category}`}>
        {content}
      </button>
    );
  }
  return <div className={classes}>{content}</div>;
}

/** Cifra grande de margen y franja; base de la variante compacta. */
export function BudgetMeter({
  limitMinor,
  remainingMinor,
  percent,
  state,
  currency,
  periodLabel,
  segments,
  className,
}: {
  limitMinor: number;
  remainingMinor: number;
  percent: number;
  state: CategoryBudgetState;
  currency: string;
  periodLabel: string;
  segments: BudgetStripSegment[];
  className?: string;
}) {
  const over = remainingMinor < 0;
  const exposed = over ? Math.max(1, percent - 100) : 0;
  return (
    <div className={cn('flex flex-col gap-3', className)}>
      <div className="flex flex-col gap-0.5">
        <p className="text-ui-11 text-text-secondary">
          {over ? `Te has pasado · ${periodLabel.toLocaleLowerCase('es')}` : `Te quedan · ${periodLabel.toLocaleLowerCase('es')}`}
        </p>
        <p
          className={cn(
            'font-tabular text-ui-28-bold',
            over ? 'text-status-danger-text' : 'text-text-primary',
          )}
        >
          {formatMinor(Math.abs(remainingMinor), currency)}
        </p>
        <p className="text-ui-10 text-text-secondary">
          de <span className="font-tabular">{formatMinor(limitMinor, currency)}</span> ·{' '}
          {over ? (
            <>has superado tu límite un {exposed} %</>
          ) : (
            <>
              {percent} % usado · {stateLabel[state]}
            </>
          )}
        </p>
      </div>
      <BudgetStrip
        segments={segments}
        currency={currency}
        ariaLabel={
          over
            ? `Has superado tu límite un ${exposed} %. ${segments
                .map((segment) => `${segment.label}: ${segment.percent} %`)
                .join(', ')}`
            : `Presupuesto usado al ${percent} %. ${segments
                .map((segment) => `${segment.label}: ${segment.percent} %`)
                .join(', ')}`
        }
      />
    </div>
  );
}

const donutTones = [
  '--color-accent-default',
  '--color-accent-strong',
  '--color-border-strong',
  '--color-text-disabled',
  '--color-accent-soft',
  '--color-border-subtle',
] as const;

const toneVar = (index: number) => donutTones[index % donutTones.length]!;

/** Anillo del reparto del gasto por categoría, con detalle al pasar el ratón. */
export function CategoryDonut({
  items,
  totalMinor,
  currency,
  colors,
  periodLabel = 'Este mes',
  className,
}: {
  items: Array<{ category: string; amountMinor: number; percent: number; count: number }>;
  totalMinor: number;
  currency: string;
  /** Color elegido por categoría; si falta, se usa la escala cálida de respaldo. */
  colors?: Record<string, string | undefined>;
  periodLabel?: string;
  className?: string;
}) {
  const [active, setActive] = useState<number | null>(null);
  if (totalMinor <= 0 || items.length === 0) return null;
  const toneFor = (category: string, index: number) =>
    categoryColorVar(colors?.[category]) ?? toneVar(index);

  const radius = 48;
  const stroke = 11;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;
  const arcs = items.map((item, index) => {
    const length = (item.amountMinor / totalMinor) * circumference;
    const arc = { ...item, length, offset, tone: toneFor(item.category, index) };
    offset += length;
    return arc;
  });
  const summary = items
    .map((item) => `${item.category}: ${formatMinor(item.amountMinor, currency)}, ${item.percent} %`)
    .join('. ');
  const activeItem = active === null ? null : items[active];
  const activeAverage = activeItem
    ? Math.round(activeItem.amountMinor / Math.max(1, activeItem.count))
    : 0;

  return (
    <div className={cn('flex flex-col items-center gap-5 sm:flex-row sm:items-center', className)}>
      <div
        role="group"
        aria-label={`${periodLabel}: ${formatMinor(totalMinor, currency)} de gasto. ${summary}`}
        className="relative h-44 w-44 shrink-0 self-center sm:h-48 sm:w-48"
      >
        <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
          {arcs.map((arc, index) => (
            <circle
              key={arc.category}
              cx="60"
              cy="60"
              r={radius}
              fill="none"
              strokeWidth={active === index ? 13 : stroke}
              strokeDasharray={`${arc.length} ${circumference}`}
              strokeDashoffset={-arc.offset}
              style={{ stroke: `var(${arc.tone})` }}
              tabIndex={0}
              role="img"
              aria-label={`${arc.category}: ${formatMinor(arc.amountMinor, currency)}, ${arc.percent} %`}
              onMouseEnter={() => setActive(index)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(index)}
              onBlur={() => setActive(null)}
              onKeyDown={(event) => {
                if (event.key === 'Escape') setActive(null);
              }}
              className={cn(
                'cursor-pointer outline-none transition-opacity duration-fast',
                active !== null && active !== index ? 'opacity-40' : 'opacity-100',
              )}
              data-category-arc={arc.category}
            />
          ))}
        </svg>
        <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center text-center">
          {activeItem ? (
            <div className="elevation-2 max-w-36 rounded-lg border border-border-subtle bg-surface-raised px-3 py-2">
              <p className="truncate text-ui-10 text-text-secondary">{activeItem.category}</p>
              <p className="text-ui-13-strong text-text-primary">
                {activeItem.count === 1 ? '1 movimiento' : `${activeItem.count} movimientos`}
              </p>
              <p className="font-tabular text-ui-10 text-text-secondary">
                media {formatMinor(activeAverage, currency)}
              </p>
            </div>
          ) : (
            <>
              <span className="text-ui-10 text-text-secondary">{periodLabel}</span>
              <span className="font-tabular text-ui-20-bold text-text-primary">
                {formatMinor(totalMinor, currency)}
              </span>
            </>
          )}
        </div>
      </div>
      <ul className="flex w-full min-w-0 flex-col gap-1.5">
        {items.map((item, index) => (
          <li
            key={item.category}
            onMouseEnter={() => setActive(index)}
            onMouseLeave={() => setActive(null)}
            className="flex min-w-0 items-center gap-2 px-1.5 py-0.5 text-ui-11"
          >
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: `var(${toneFor(item.category, index)})` }}
            />
            <span
              className={cn(
                'min-w-0 flex-1 truncate transition-colors duration-fast',
                active === index ? 'text-accent-strong' : 'text-text-primary',
              )}
            >
              {item.category}
            </span>
            <span className="font-tabular shrink-0 text-text-secondary">{item.percent} %</span>
            <span className="font-tabular shrink-0 text-text-primary">
              {formatMinor(item.amountMinor, currency)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
