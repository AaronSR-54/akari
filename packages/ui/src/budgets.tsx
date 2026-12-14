'use client';

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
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

/** Chips visibles antes de medir el ancho real (servidor o jsdom sin layout). */
const FALLBACK_VISIBLE_CHIPS = 2;
/** Separación de reserva entre chips (`gap-1.5`) si el estilo no se puede leer. */
const FALLBACK_CHIP_GAP = 6;

const useMeasureEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

const chipBaseClass =
  'inline-flex max-w-40 min-w-0 items-center gap-1 rounded-full border px-2.5 py-1.5 text-ui-11-strong transition-[background-color,box-shadow,color,border-color] duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring';

const moreChipClass =
  'shrink-0 rounded-full border border-border-subtle bg-surface-default px-2.5 py-1.5 text-ui-11-strong text-text-secondary transition-colors duration-fast hover:bg-surface-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring';

type BudgetChipFitInput<T extends { id: string }> = {
  items: T[];
  focusedId: string;
  availableWidth: number;
  chipWidths: number[];
  moreWidth: number;
  gap: number;
};

/**
 * Elige qué chips caben en el ancho real de la fila: conserva el mayor prefijo
 * posible en su orden, incluye siempre el enfocado y reserva sitio para «+N»
 * cuando sobran categorías. Si ni el mínimo cabe con holgura, la fila encoge
 * las etiquetas con `min-w-0` para no envolver.
 */
export function fitBudgetChips<T extends { id: string }>({
  items,
  focusedId,
  availableWidth,
  chipWidths,
  moreWidth,
  gap,
}: BudgetChipFitInput<T>): { visible: T[]; hiddenCount: number } {
  if (items.length === 0) return { visible: [], hiddenCount: 0 };
  const indexesFor = (limit: number) =>
    items.reduce<number[]>((indexes, item, index) => {
      if (index < limit || item.id === focusedId) indexes.push(index);
      return indexes;
    }, []);

  for (let limit = items.length; limit >= 1; limit -= 1) {
    const indexes = indexesFor(limit);
    const hiddenCount = items.length - indexes.length;
    const width = indexes.reduce((sum, index) => sum + (chipWidths[index] ?? 0), 0);
    const gaps = gap * Math.max(0, indexes.length - 1) + (hiddenCount > 0 ? gap : 0);
    const total = width + gaps + (hiddenCount > 0 ? moreWidth : 0);
    if (total <= availableWidth + 0.5) {
      return { visible: indexes.map((index) => items[index]!), hiddenCount };
    }
  }

  const indexes = indexesFor(1);
  return {
    visible: indexes.map((index) => items[index]!),
    hiddenCount: items.length - indexes.length,
  };
}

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

const budgetStateText: Record<CategoryBudgetState, string> = {
  ok: 'text-status-positive-text',
  risk: 'text-status-warning-text',
  over: 'text-status-danger-text',
};

const budgetStateTint: Record<CategoryBudgetState, string> = {
  ok: '--color-status-positive',
  risk: '--color-status-warning',
  over: '--color-status-danger',
};

const budgetStateSoft: Record<CategoryBudgetState, string> = {
  ok: 'bg-status-positive-soft',
  risk: 'bg-status-warning-soft',
  over: 'bg-status-danger-soft',
};

const budgetStateAria: Record<CategoryBudgetState, string> = {
  ok: 'dentro del límite',
  risk: 'en riesgo',
  over: 'excedida',
};

const budgetStateCard: Record<CategoryBudgetState, string> = {
  ok: 'bg-surface-sunken',
  risk: 'bg-status-warning-soft',
  over: 'bg-status-danger-soft',
};

/**
 * Resumen global del panel de límites: etiqueta, acción y una línea con la
 * cifra grande del margen o el exceso, el límite sumado y el porcentaje usado.
 */
export function BudgetSummary({
  limitMinor,
  remainingMinor,
  percent,
  currency,
  action,
  className,
}: {
  limitMinor: number;
  remainingMinor: number;
  percent: number;
  currency: string;
  /** Acción alineada con la etiqueta, en la misma fila. */
  action?: ReactNode;
  className?: string;
}) {
  const over = remainingMinor < 0;
  return (
    <div className={cn('flex flex-col gap-0.5', className)}>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <p className={cn('text-ui-11', over ? 'text-status-danger-text' : 'text-text-secondary')}>
          {over ? 'Te has pasado' : 'Te quedan'}
        </p>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
      <p
        data-budget-summary-line
        className="flex flex-wrap items-baseline gap-x-1.5 font-tabular"
      >
        <span
          className={cn(
            'text-ui-28-bold',
            over ? 'text-status-danger-text' : 'text-text-primary',
          )}
        >
          {formatMinor(Math.abs(remainingMinor), currency)}
        </span>
        <span className="text-ui-10 text-text-secondary">
          de {formatMinor(limitMinor, currency)} ·{' '}
          <span data-budget-percent className="italic">
            {percent} %
          </span>
        </span>
      </p>
    </div>
  );
}

/**
 * Tarjeta de la categoría enfocada: su punto de color, su nombre, la acción de
 * editar y una línea con el margen o el exceso, el límite y el porcentaje
 * usado; la barra de esa categoría va justo debajo. El resto de categorías vive
 * en los chips para que el bloque no crezca con cada límite nuevo.
 */
export function BudgetFocusCard({
  category,
  color,
  spentMinor,
  limitMinor,
  remainingMinor,
  percent,
  state,
  currency,
  onEdit,
  className,
}: {
  category: string;
  /** Color del catálogo para el punto que identifica la categoría. */
  color?: string | null;
  spentMinor: number;
  limitMinor: number;
  remainingMinor: number;
  percent: number;
  state: CategoryBudgetState;
  currency: string;
  onEdit: () => void;
  className?: string;
}) {
  const exhausted = state === 'over' && remainingMinor === 0;
  const ariaState = exhausted ? 'límite agotado' : budgetStateAria[state];

  return (
    <section
      aria-label={`Detalle de ${category}, ${ariaState}`}
      aria-live="polite"
      data-budget-focus
      className={cn(
        'flex flex-col rounded-xl px-3 py-2.5',
        budgetStateCard[state],
        className,
      )}
    >
      <div className="flex items-center gap-1.5">
        <span data-budget-focus-dot className="shrink-0">
          <CategoryDot color={color} />
        </span>
        <h3 className="min-w-0 truncate text-ui-12-strong text-text-primary">{category}</h3>
        <button
          type="button"
          onClick={onEdit}
          aria-label={`Editar límite de ${category}`}
          className="ml-auto shrink-0 text-ui-10-strong text-accent-strong underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          Editar
        </button>
      </div>
      <p
        data-budget-focus-detail
        className="mt-1 flex flex-wrap items-baseline gap-x-1.5 font-tabular"
      >
        <span
          className={cn(
            'text-ui-20-bold',
            remainingMinor < 0 ? 'text-status-danger-text' : 'text-text-primary',
          )}
        >
          {formatMinor(Math.abs(remainingMinor), currency)}
        </span>
        <span className="text-ui-10 text-text-secondary">
          de {formatMinor(limitMinor, currency)} ·{' '}
          <span data-budget-percent className="italic">
            {percent} %
          </span>
        </span>
      </p>
      <div className="mt-auto pt-1.5">
        <BudgetCategoryBar
          segment={{ label: category, color, limitMinor, spentMinor, percent, state }}
          currency={currency}
        />
      </div>
    </section>
  );
}

/**
 * Barra de una sola categoría: pinta el uso de su límite con el color de la
 * categoría y reserva el rojo para el tramo que supera el 100 %. Acompaña a la
 * cifra del héroe y cambia con el chip enfocado, sin añadir filas de detalle.
 */
export function BudgetCategoryBar({
  segment,
  currency,
  className,
}: {
  segment: BudgetStripSegment;
  currency: string;
  className?: string;
}) {
  const token = categoryColorVar(segment.color);
  const ratio =
    segment.limitMinor > 0
      ? (segment.spentMinor / segment.limitMinor) * 100
      : segment.spentMinor > 0
        ? 100
        : 0;
  const fill = Math.min(100, Math.max(0, ratio));
  const excess = Math.max(0, Math.min(100, ratio - 100));
  const overBy = Math.max(1, segment.percent - 100);

  return (
    <div
      role="img"
      aria-label={`${segment.label}: ${formatMinor(segment.spentMinor, currency)} de ${formatMinor(segment.limitMinor, currency)}, ${segment.percent} %${segment.percent > 100 ? ` (superado un ${overBy} %)` : ''}`}
      data-budget-category-bar={segment.label}
      className={cn(
        'relative h-2.5 w-full overflow-hidden rounded-full',
        token ? undefined : 'bg-surface-sunken',
        className,
      )}
      style={{
        backgroundColor: token
          ? `color-mix(in srgb, var(${token}) 22%, var(--color-surface-raised))`
          : undefined,
      }}
    >
      <div
        aria-hidden="true"
        className={cn('h-full rounded-full', token ? undefined : stateFill[segment.state])}
        style={{
          width: `${fill}%`,
          backgroundColor: token ? `var(${token})` : undefined,
        }}
        data-budget-category-fill={segment.label}
      />
      {excess > 0 ? (
        <div
          aria-hidden="true"
          className="absolute inset-y-0 right-0 bg-status-danger"
          style={{ width: `${excess}%` }}
          data-budget-category-excess={segment.label}
        />
      ) : null}
    </div>
  );
}

export type BudgetChipItem = {
  id: string;
  category: string;
  /** Color del catálogo; el punto identifica la categoría. */
  color?: string | null;
  percent: number;
  state: CategoryBudgetState;
};

/**
 * Chips de categorías con límite, ordenados de peor a mejor. Cada uno lleva el
 * punto de color de su categoría y el tinte de su estado; al pulsar uno se
 * enfoca su detalle. La fila mide su ancho real y el de cada chip para mostrar
 * solo las categorías que caben, incluir siempre la enfocada y resumir el resto
 * en un chip «+N» que abre la lista completa.
 */
export function BudgetStateChips({
  items,
  focusedId,
  onFocus,
  onShowAll,
  className,
}: {
  items: BudgetChipItem[];
  focusedId: string;
  onFocus: (id: string) => void;
  onShowAll: () => void;
  className?: string;
}) {
  const rowRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const [measured, setMeasured] = useState<{
    availableWidth: number;
    chipWidths: number[];
    moreWidth: number;
    gap: number;
  } | null>(null);
  const itemSignature = items.map((item) => `${item.id}\u0000${item.category}`).join('\u0001');

  useMeasureEffect(() => {
    const row = rowRef.current;
    const measureRow = measureRef.current;
    if (!row || !measureRow) return;

    const update = () => {
      const availableWidth = row.getBoundingClientRect().width;
      const chipNodes = measureRow.querySelectorAll<HTMLElement>('[data-budget-chip-measure]');
      const chipWidths = Array.from(chipNodes, (node) => node.getBoundingClientRect().width);
      const moreNode = measureRow.querySelector<HTMLElement>('[data-budget-more-measure]');
      const moreWidth = moreNode?.getBoundingClientRect().width ?? 0;
      const parsedGap = Number.parseFloat(getComputedStyle(row).columnGap);
      const gap = Number.isFinite(parsedGap) ? parsedGap : FALLBACK_CHIP_GAP;
      const valid =
        availableWidth > 0 &&
        chipWidths.length === items.length &&
        chipWidths.every((width) => width > 0) &&
        moreWidth > 0;
      if (!valid) {
        setMeasured(null);
        return;
      }
      setMeasured((current) => {
        const same =
          current &&
          Math.abs(current.availableWidth - availableWidth) < 0.5 &&
          Math.abs(current.moreWidth - moreWidth) < 0.5 &&
          Math.abs(current.gap - gap) < 0.5 &&
          current.chipWidths.length === chipWidths.length &&
          current.chipWidths.every(
            (width, index) => Math.abs(width - (chipWidths[index] ?? 0)) < 0.5,
          );
        return same
          ? current
          : { availableWidth, chipWidths, moreWidth, gap };
      });
    };

    update();
    const observer =
      typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update);
    observer?.observe(row);
    observer?.observe(measureRow);
    window.addEventListener('resize', update);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', update);
    };
  }, [itemSignature, items.length]);

  const fitted = measured
    ? fitBudgetChips({
        items,
        focusedId,
        availableWidth: measured.availableWidth,
        chipWidths: measured.chipWidths,
        moreWidth: measured.moreWidth,
        gap: measured.gap,
      })
    : null;
  const fallbackVisible = items.filter(
    (item, index) => index < FALLBACK_VISIBLE_CHIPS || item.id === focusedId,
  );
  const visibleItems = fitted?.visible ?? fallbackVisible;
  const hiddenCount = fitted?.hiddenCount ?? items.length - fallbackVisible.length;

  return (
    <div className="relative min-w-0">
      <div
        ref={measureRef}
        aria-hidden="true"
        data-budget-chips-measure
        className="pointer-events-none invisible fixed left-0 top-0 flex w-max flex-nowrap items-center gap-1.5"
      >
        {items.map((item) => (
          <span
            key={item.id}
            data-budget-chip-measure
            className={cn(
              chipBaseClass,
              'shrink-0 border-border-subtle bg-surface-default',
              budgetStateText[item.state],
            )}
          >
            <span className="shrink-0">
              <CategoryDot color={item.color} className="h-1.5 w-1.5" />
            </span>
            <span className="min-w-0 truncate">{item.category}</span>
          </span>
        ))}
        <span
          data-budget-more-measure
          className={cn(moreChipClass, 'shrink-0')}
        >
          +{items.length}
        </span>
      </div>
      <div
        ref={rowRef}
        role="group"
        aria-label="Categorías con límite, ordenadas de peor a mejor"
        data-budget-chips
        className={cn('flex flex-nowrap gap-1.5', className)}
      >
        {visibleItems.map((item) => {
          const active = item.id === focusedId;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onFocus(item.id)}
              aria-pressed={active}
              aria-label={`${item.category}, ${budgetStateAria[item.state]}, ${item.percent} %`}
              data-budget-chip={item.category}
              className={cn(
                chipBaseClass,
                budgetStateText[item.state],
                active
                  ? cn('border-transparent', budgetStateSoft[item.state])
                  : 'border-border-subtle bg-surface-default hover:bg-surface-sunken',
              )}
              style={{
                boxShadow: active
                  ? `inset 0 0 0 1.5px var(${budgetStateTint[item.state]})`
                  : undefined,
              }}
            >
              <span data-budget-chip-dot className="shrink-0">
                <CategoryDot color={item.color} className="h-1.5 w-1.5" />
              </span>
              <span className="min-w-0 truncate">{item.category}</span>
            </button>
          );
        })}
        {hiddenCount > 0 ? (
          <button
            type="button"
            onClick={onShowAll}
            aria-label={`Ver los ${hiddenCount} límites restantes`}
            data-budget-more
            className={moreChipClass}
          >
            +{hiddenCount}
          </button>
        ) : null}
      </div>
    </div>
  );
}

/** Cifra grande de margen y franja; base del resumen global y de la variante compacta. */
export function BudgetMeter({
  limitMinor,
  remainingMinor,
  percent,
  state,
  currency,
  periodLabel,
  segments,
  action,
  className,
}: {
  limitMinor: number;
  remainingMinor: number;
  percent: number;
  state: CategoryBudgetState;
  currency: string;
  /** Periodo visible junto a la etiqueta; el panel completo lo omite. */
  periodLabel?: string;
  /** Franja de todas las categorías; solo la usa la variante compacta. */
  segments?: BudgetStripSegment[];
  /** Acción alineada con la etiqueta, dentro del mismo bloque que el medidor. */
  action?: ReactNode;
  className?: string;
}) {
  const over = remainingMinor < 0;
  const exposed = over ? Math.max(1, percent - 100) : 0;
  const label = periodLabel
    ? `${over ? 'Te has pasado' : 'Te quedan'} · ${periodLabel.toLocaleLowerCase('es')}`
    : over
      ? 'Te has pasado'
      : 'Te quedan';
  return (
    <div className={cn('flex flex-col gap-3', className)} data-budget-meter>
      <div className="flex flex-col gap-0.5">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <p className="text-ui-11 text-text-secondary">{label}</p>
          {action ? <div className="shrink-0">{action}</div> : null}
        </div>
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
      {segments && segments.length > 0 ? (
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
      ) : null}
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
  action,
  className,
}: {
  items: Array<{ category: string; amountMinor: number; percent: number; count: number }>;
  totalMinor: number;
  currency: string;
  /** Color elegido por categoría; si falta, se usa la escala cálida de respaldo. */
  colors?: Record<string, string | undefined>;
  periodLabel?: string;
  /** Acción al pie de la leyenda, dentro del mismo bloque que el reparto. */
  action?: ReactNode;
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
    <div
      className={cn(
        'flex flex-col items-center gap-5 xs:flex-row xs:gap-4 sm:gap-5',
        action ? 'xs:items-stretch' : 'sm:items-center',
        className,
      )}
      data-category-donut
    >
      <div
        role="group"
        aria-label={`${periodLabel}: ${formatMinor(totalMinor, currency)} de gasto. ${summary}`}
        className="relative h-48 w-48 shrink-0 self-center xs:h-40 xs:w-40 xxs:h-48 xxs:w-48 sm:h-48 sm:w-48"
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
            <div className="elevation-2 max-w-40 rounded-lg border border-border-subtle bg-surface-raised px-3 py-2">
              <p className="truncate text-ui-10 text-text-secondary">{activeItem.category}</p>
              <p className="font-tabular text-ui-14-bold text-text-primary">
                {formatMinor(activeItem.amountMinor, currency)}
              </p>
              <p className="text-ui-10 text-text-secondary">
                {activeItem.percent} % ·{' '}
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
      <div className="flex w-full min-w-0 flex-col">
        {action ? <div className="flex justify-end pb-2">{action}</div> : null}
        <ul
          className={cn(
            'flex w-full min-w-0 flex-col gap-1.5',
            action ? 'xs:my-auto' : undefined,
          )}
        >
          {items.map((item, index) => (
            <li
              key={item.category}
              onMouseEnter={() => setActive(index)}
              onMouseLeave={() => setActive(null)}
              className="flex min-w-0 items-center gap-2 px-0 py-0.5 text-ui-13 sm:gap-2.5 sm:px-1.5"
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
              <span className="font-tabular hidden shrink-0 text-text-secondary sm:inline">
                {item.percent} %
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
