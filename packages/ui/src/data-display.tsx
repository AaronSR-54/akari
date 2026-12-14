'use client';

import {
  formatMinor,
  groupMovementsByDay,
  type Account,
  type AccountType,
  type Money,
  type Movement,
  type MovementType,
} from '@akari/domain';
import { Fragment, useId, useMemo, type CSSProperties, type ReactNode } from 'react';
import { CategoryDot } from './category-dot.js';
import { cn } from './cn.js';
import { dateTileParts, formatBusinessDateLong } from './dates.js';
import { IconArrows } from './icons.js';
import { Card, Stack } from './layout.js';

/** Tamaños disponibles para el distintivo de la cuenta. */
export type AccountIconSize = 16 | 20 | 24 | 28 | 32 | 36 | 48 | 56 | 64;

export function Amount({
  minor,
  currency,
  type,
  signed = false,
  className,
}: {
  minor: number;
  currency: string;
  type?: MovementType;
  signed?: boolean;
  className?: string;
}) {
  const value = type === 'expense' ? -Math.abs(minor) : minor;
  return (
    <span
      className={cn('font-tabular', type === 'income' && 'text-status-positive-text', className)}
      data-amount
    >
      {formatMinor(value, currency, { signed: signed || type === 'income' })}
    </span>
  );
}

export type BadgeTone = 'positive' | 'negative' | 'warning' | 'neutral' | 'info';

const badgeTone: Record<BadgeTone, string> = {
  positive: 'bg-status-positive-soft text-status-positive-text',
  negative: 'bg-status-danger-soft text-status-danger-text',
  warning: 'bg-status-warning-soft text-status-warning-text',
  neutral: 'bg-surface-sunken text-text-secondary',
  info: 'bg-status-info-soft text-status-info-text',
};

export function Badge({
  tone = 'neutral',
  children,
  className,
}: {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex h-6 items-center rounded-full px-2.5 text-ui-11-strong',
        badgeTone[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function StatCard({
  label,
  value,
  foot,
  tone = 'default',
  size = 'lg',
  className,
  style,
}: {
  label: string;
  value: ReactNode;
  foot?: ReactNode;
  tone?: 'default' | 'positive' | 'negative';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  style?: CSSProperties;
}) {
  const valueSize = {
    sm: 'text-ui-24-bold',
    md: 'text-ui-26-bold',
    lg: 'text-ui-28-bold',
  }[size];
  const footTone = {
    default: 'text-text-secondary',
    positive: 'text-status-positive-text',
    negative: 'text-status-danger-text',
  }[tone];
  return (
    <div
      style={style}
      className={cn(
        'flex h-full flex-col gap-1 rounded-xl border border-border-subtle bg-surface-default p-5',
        className,
      )}
    >
      <p className="text-ui-11 text-text-secondary">{label}</p>
      <p className={cn('font-tabular text-text-primary', valueSize)}>{value}</p>
      {foot ? <p className={cn('text-ui-10', footTone)}>{foot}</p> : null}
    </div>
  );
}

const accountTypeLabel: Record<AccountType, string> = {
  personal: 'Personal',
  joint: 'Conjunta',
  deposit: 'Depósito',
};

export function AccountCard({
  name,
  type,
  currency,
  balanceMinor,
  badge,
  meta,
  footerLabel = 'Saldo disponible',
  className,
}: {
  name: string;
  type: AccountType;
  currency: string;
  balanceMinor: number;
  badge?: ReactNode;
  meta?: string;
  footerLabel?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex h-full flex-col gap-2.5 rounded-xl border border-border-subtle bg-surface-default p-5',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="min-w-0 truncate text-ui-13-strong text-text-primary">{name}</p>
        {badge}
      </div>
      <Amount minor={balanceMinor} currency={currency} className="text-ui-32-bold" />
      <p className="text-ui-11 text-text-secondary">{footerLabel}</p>
      <div className="mt-auto flex items-center justify-between gap-2 text-ui-10 text-text-secondary">
        <span className="truncate">{meta ?? 'Actualizada hace un momento'}</span>
        <span className="shrink-0">{accountTypeLabel[type]}</span>
      </div>
    </div>
  );
}

export function MovementRow({
  concept,
  category,
  categoryColor,
  dateLabel,
  amountMinor,
  currency,
  type,
  accountName,
  compact = false,
  dense = false,
  icon,
  iconTone = 'type',
  onClick,
  action,
  meta,
}: {
  concept: string;
  category: string;
  /** Color del catálogo para el punto junto a la categoría; sin color no se muestra el punto. */
  categoryColor?: string | null;
  dateLabel: string;
  amountMinor: number;
  currency: string;
  type: MovementType;
  accountName?: string;
  compact?: boolean;
  /** Sin relleno horizontal ni vertical, para listas densas dentro de un widget. */
  dense?: boolean;
  /** Distintivo opcional (por ejemplo, el banco de la cuenta origen). `null` lo oculta. */
  icon?: ReactNode | null;
  /** `plain` deja solo el distintivo, sin el color que indica gasto o ingreso. */
  iconTone?: 'type' | 'plain';
  onClick?: () => void;
  action?: ReactNode;
  /** Sustituye la línea de metadatos por defecto cuando la pantalla la compone. */
  meta?: ReactNode;
}) {
  const content = (
    <>
      {icon === null ? null : (
        <span
          aria-hidden="true"
          className={cn(
            'inline-flex shrink-0 items-center justify-center rounded-full',
            compact ? 'h-7 w-7' : 'h-9 w-9',
            iconTone === 'type' &&
              (type === 'income'
                ? 'bg-status-positive-soft text-status-positive-text'
                : 'bg-surface-sunken text-text-secondary'),
          )}
        >
          {icon === undefined ? <IconArrows size={compact ? 16 : 20} /> : icon}
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-ui-13-strong text-text-primary">{concept}</span>
        {meta !== undefined ? (
          <span className="block truncate text-ui-11 text-text-secondary">{meta}</span>
        ) : (
          <span className="block truncate text-ui-11 text-text-secondary">
            {dateLabel} ·{' '}
            <span className="inline-flex items-center gap-1.5 align-middle">
              {categoryColor ? <CategoryDot color={categoryColor} /> : null}
              {category}
            </span>
            {accountName ? ` · ${accountName}` : ''}
          </span>
        )}
      </span>
      <span className="flex shrink-0 items-center gap-3">
        <Amount
          minor={amountMinor}
          currency={currency}
          type={type}
          signed
          className={cn(
            'whitespace-nowrap text-right',
            compact ? 'text-ui-13' : 'text-ui-14-strong',
          )}
        />
        {action}
      </span>
    </>
  );

  const classes = cn(
    'flex items-center gap-3 rounded-lg text-left',
    dense ? 'mx-3 px-2 py-2' : 'w-full px-2 py-2',
    dense ? 'min-h-12' : compact ? 'min-h-13' : 'min-h-14',
    onClick && 'transition-colors duration-fast hover:bg-surface-sunken',
  );

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={classes}>
        {content}
      </button>
    );
  }
  return <div className={classes}>{content}</div>;
}

/**
 * Texto del importe tal y como lo dibuja `Amount`, para reservar a la columna
 * solo el ancho que necesita el importe más largo del día.
 */
function movementAmountLabel(movement: Movement): string {
  const value =
    movement.type === 'expense' ? -Math.abs(movement.amountMinor) : movement.amountMinor;
  return formatMinor(value, movement.currency, { signed: true });
}

function amountColumnWidth(movements: Movement[]): string {
  const longest = movements.reduce(
    (max, movement) => Math.max(max, movementAmountLabel(movement).length),
    0,
  );
  return `calc(${longest + 2}ch + 2rem)`;
}

/**
 * Listado de movimientos compartido por escritorio y móvil. Construye una sola
 * vez las secciones por día y las dibuja como tabla semántica o como tarjetas.
 * No ofrece edición en línea ni columna de acciones: la fila completa abre el
 * detalle a través de `onSelect`.
 */
export function MovementList({
  movements,
  accounts,
  onSelect,
  accountFilterActive = false,
  formatDate,
  formatDayLabel,
  renderAccountIcon,
  categoryColors,
  layout = 'both',
}: {
  movements: Movement[];
  accounts: Account[];
  onSelect: (id: string) => void;
  accountFilterActive?: boolean;
  /** Etiqueta corta de la fecha, usada como reserva si no hay `formatDayLabel`. */
  formatDate?: (date: string) => string;
  /** Etiqueta de la cabecera de día; por defecto usa `formatDate`. */
  formatDayLabel?: (date: string) => string;
  /** Distintivo de la cuenta; `null` lo oculta (por ejemplo, al filtrar por cuenta). */
  renderAccountIcon?: (account: Account | undefined, size?: AccountIconSize) => ReactNode;
  /** Colores del catálogo por nombre de categoría, para el punto de cada fila. */
  categoryColors?: Record<string, string>;
  /** Permite usar el mismo componente con conjuntos distintos por viewport. */
  layout?: 'both' | 'desktop' | 'mobile';
}) {
  const groups = useMemo(() => groupMovementsByDay(movements), [movements]);
  const accountById = useMemo(
    () => new Map(accounts.map((account) => [account.id, account])),
    [accounts],
  );
  const dayLabel = (date: string) =>
    (formatDayLabel ?? formatDate ?? ((value: string) => value))(date);
  const iconFor = (accountId: string, size?: AccountIconSize) =>
    renderAccountIcon ? renderAccountIcon(accountById.get(accountId), size) : undefined;

  const renderGroups = () => (
    <Stack gap={5}>
      {groups.map((group) => {
        const columnWidth = amountColumnWidth(group.movements);
        return (
          <div key={group.date}>
            <p
              data-day-group
              data-date={group.date}
              className="pb-1 pl-4 pt-3 text-left text-ui-12-strong text-text-primary"
            >
              <span data-day-band>{dayLabel(group.date)}</span>
            </p>
            <Card padding="none" data-day-card className="overflow-hidden">
              <table className="w-full table-fixed border-separate border-spacing-0 text-left">
                <tbody>
                  {group.movements.map((movement) => (
                    <tr
                      key={movement.id}
                      onClick={(event) => {
                        if ((event.target as Element).closest('button, a')) return;
                        onSelect(movement.id);
                      }}
                      className="group cursor-pointer transition-colors hover:bg-surface-sunken"
                    >
                      <td className="max-w-0 p-4 align-middle">
                        <div className="flex h-10 items-center gap-2 text-ui-14-strong text-text-primary">
                          {!accountFilterActive ? iconFor(movement.accountId, 32) : null}
                          <button
                            type="button"
                            onClick={() => onSelect(movement.id)}
                            className="min-w-0 flex-1 text-left"
                          >
                            <span data-concept className="block truncate" title={movement.concept}>
                              {movement.concept}
                            </span>
                            <span className="block truncate text-ui-11 font-normal text-text-secondary">
                              {categoryColors?.[movement.category] ? (
                                <span className="inline-flex items-center gap-1.5 align-middle text-text-secondary">
                                  <CategoryDot color={categoryColors[movement.category]} />
                                  {movement.category}
                                </span>
                              ) : (
                                movement.category
                              )}
                            </span>
                          </button>
                        </div>
                      </td>
                      <td
                        className="whitespace-nowrap p-4 align-middle"
                        style={{ width: columnWidth }}
                      >
                        <div className="flex h-10 items-center justify-end text-right">
                          <Amount
                            minor={movement.amountMinor}
                            currency={movement.currency}
                            type={movement.type}
                            signed
                            className="text-ui-14-strong"
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          </div>
        );
      })}
    </Stack>
  );

  return (
    <>
      {layout !== 'mobile' ? (
        <div data-movements-list className="hidden md:block">
          {renderGroups()}
        </div>
      ) : null}

      {layout !== 'desktop' ? (
        <div data-movements-list className="md:hidden">
          {renderGroups()}
        </div>
      ) : null}
    </>
  );
}

/**
 * Tarjeta de saldo del listado. Muestra el saldo agregado o el de la cuenta
 * filtrada, agrupado por divisa, e integra las acciones del panel.
 */
export function BalanceCard({
  label,
  balances,
  actions = null,
  icon,
  filters,
  dateLabel,
  labelControl,
  renderAmount,
  bare = false,
}: {
  label: string;
  balances: Money[];
  actions?: ReactNode;
  /** Distintivo opcional en la esquina superior derecha, por ejemplo el banco filtrado. */
  icon?: ReactNode;
  /** Controles de filtro que se integran en la tarjeta en móvil. */
  filters?: ReactNode;
  /** Fecha que acompaña a la etiqueta del saldo. */
  dateLabel?: string;
  /** Sustituye la etiqueta, por ejemplo por un selector de cuenta. */
  labelControl?: ReactNode;
  /** Permite animar cada importe con un renderer propio de la app. */
  renderAmount?: (balance: Money) => ReactNode;
  /** Muestra el saldo como texto suelto, sin borde ni fondo de tarjeta. */
  bare?: boolean;
}) {
  return (
    <Card
      padding="md"
      data-balance
      className={cn('relative', bare && '!border-0 !bg-transparent !p-0 !rounded-none')}
    >
      {icon ? (
        <div data-balance-icon className={cn('absolute right-5 top-2.5', bare && 'right-0 top-3')}>
          {icon}
        </div>
      ) : null}
      <div className={cn('flex flex-col gap-4', bare && '!gap-3')}>
        <div className={cn('min-w-0', bare && 'flex flex-col-reverse items-start gap-1.5')}>
          {labelControl ? (
            <div>{labelControl}</div>
          ) : (
            <p
              className={cn(
                'text-ui-11 text-text-secondary',
                bare && 'text-ui-13-semibold-tall text-text-primary',
              )}
            >
              <span className={cn(bare && 'font-bold')}>{label}</span>
              {dateLabel ? (
                <span className={cn(bare && 'font-normal italic')}> · {dateLabel}</span>
              ) : null}
            </p>
          )}
          {balances.length === 0 ? (
            <p className="text-ui-40-bold-tall text-text-tertiary xl:text-ui-52-bold-tall">—</p>
          ) : (
            <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
              {balances.map((balance) =>
                renderAmount ? (
                  <Fragment key={balance.currency}>{renderAmount(balance)}</Fragment>
                ) : (
                  <Amount
                    key={balance.currency}
                    minor={balance.minor}
                    currency={balance.currency}
                    className="text-ui-40-bold-tall xl:text-ui-52-bold-tall"
                  />
                ),
              )}
            </div>
          )}
        </div>
        {actions ? (
          <div className="flex flex-col gap-2 sm:flex-row lg:flex-col">{actions}</div>
        ) : null}
        {filters ? <div className={cn(bare && 'md:hidden')}>{filters}</div> : null}
      </div>
    </Card>
  );
}

export function BalanceSummary({
  totals,
  label = 'Saldo total',
  footer,
  variant = 'normal',
  className,
}: {
  totals: Array<{ minor: number; currency: string }>;
  label?: string;
  footer?: ReactNode;
  variant?: 'normal' | 'alert';
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-col gap-2 rounded-xl border border-border-subtle bg-surface-default p-5',
        className,
      )}
    >
      <p className="text-ui-11 text-text-secondary">{label}</p>
      {totals.length === 0 ? (
        <p className="text-ui-24-bold text-text-tertiary">—</p>
      ) : (
        <div className="flex flex-col gap-1">
          {totals.map((total) => (
            <Amount
              key={total.currency}
              minor={total.minor}
              currency={total.currency}
              className={cn(
                'text-ui-28-bold',
                variant === 'alert' ? 'text-status-danger-text' : 'text-text-primary',
              )}
            />
          ))}
        </div>
      )}
      {footer ? (
        <div
          className={cn(
            'text-ui-10',
            variant === 'alert' ? 'text-status-danger-text' : 'text-text-secondary',
          )}
        >
          {footer}
        </div>
      ) : null}
    </div>
  );
}

export type ProgressStatus = 'on-track' | 'overdue' | 'completed' | 'finished';

const progressTone: Record<ProgressStatus, string> = {
  'on-track': 'bg-accent-default',
  overdue: 'bg-status-danger',
  completed: 'bg-status-positive',
  finished: 'bg-border-strong',
};

export function ProgressInstallments({
  paid,
  total,
  label = 'Plazos',
  status,
  percent,
  remainingLabel,
  value,
  foot,
  showStatus = false,
}: {
  paid: number;
  total: number;
  label?: string;
  status: ProgressStatus;
  percent: number;
  remainingLabel?: string;
  /** Sustituye el texto «paid de total»; permite un control propio. */
  value?: ReactNode;
  /** Sustituye el pie; `null` lo oculta. */
  foot?: ReactNode | null;
  showStatus?: boolean;
}) {
  const tone = progressTone[status];
  const statusLabel =
    status === 'overdue'
      ? 'Atrasado'
      : status === 'completed'
        ? 'Completado'
        : status === 'finished'
          ? 'Finalizado'
          : 'Al día';
  const defaultFoot =
    remainingLabel ??
    (status === 'completed'
      ? 'Completado'
      : status === 'finished'
        ? 'Finalizado'
        : `Quedan ${Math.max(0, total - paid)} cuotas`);
  const footContent = foot === undefined ? defaultFoot : foot;
  const showFootRow = footContent !== null || showStatus;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <p className="text-ui-12-strong text-text-primary">{label}</p>
        <div className="text-ui-12-strong text-text-secondary">
          {value ?? `${paid} de ${total}`}
        </div>
      </div>
      <div
        className="h-2 overflow-hidden rounded-full bg-border-strong"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={paid}
        aria-label={`${label}: ${paid} de ${total}`}
      >
        <div
          className={cn('h-full rounded-full', tone)}
          style={{ width: `${Math.min(100, percent)}%` }}
        />
      </div>
      {showFootRow ? (
        <div className="flex items-center justify-between gap-2">
          {footContent === null ? <span /> : <p className="text-ui-11 text-text-secondary">{footContent}</p>}
          {showStatus ? (
            <Badge
              tone={
                status === 'overdue'
                  ? 'negative'
                  : status === 'completed'
                    ? 'positive'
                    : 'neutral'
              }
            >
              {statusLabel}
            </Badge>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/**
 * Progreso compacto de una sola fila: barra corta y etiqueta. Pensado para
 * resúmenes donde el detalle apilado de `ProgressInstallments` no cabe.
 */
export function ProgressInline({
  paid,
  total,
  percent,
  status,
  label = 'Plazos',
  value,
  variant = 'bar',
  className,
}: {
  paid: number;
  total: number;
  percent: number;
  status: ProgressStatus;
  label?: string;
  /** Contenido de la etiqueta; por defecto «paid de total». */
  value?: ReactNode;
  /** `pill` iguala la cápsula de las recurrentes con la barra corta dentro. */
  variant?: 'bar' | 'pill';
  className?: string;
}) {
  const progress = Math.min(100, Math.max(0, percent));
  return (
    <span
      className={cn(
        'inline-flex h-6 shrink-0 items-center',
        variant === 'pill'
          ? 'gap-1.5 rounded-full bg-surface-sunken px-2 transition-colors duration-fast group-hover:bg-surface-raised'
          : 'gap-2',
        className,
      )}
    >
      <span
        className="h-1 w-10 shrink-0 overflow-hidden rounded-full bg-border-strong"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={paid}
        aria-label={`${label}: ${paid} de ${total}`}
      >
        <span
          className={cn('block h-full rounded-full', progressTone[status])}
          style={{ width: `${progress}%` }}
        />
      </span>
      <span className="whitespace-nowrap text-ui-10-strong text-text-secondary">
        {value ?? `${paid} de ${total}`}
      </span>
    </span>
  );
}

/**
 * Ficha de fecha de una fila de agenda: día y mes corto, centrados, sobre una
 * superficie hundida que pasa a elevada cuando la fila está en hover.
 */
export function DateTile({ date, className }: { date: string; className?: string }) {
  const { day, month } = dateTileParts(date);
  return (
    <time
      dateTime={date}
      aria-label={formatBusinessDateLong(date)}
      className={cn(
        'flex h-11 w-11 shrink-0 flex-col items-center justify-center gap-0.5 rounded-lg bg-surface-sunken transition-colors duration-fast group-hover:bg-surface-raised',
        className,
      )}
    >
      <span className="text-ui-17-strong leading-none text-text-primary">{day}</span>
      <span className="text-ui-8-strong uppercase leading-none tracking-overline text-text-tertiary">
        {month}
      </span>
    </time>
  );
}

export function ChartBars({
  values,
  labels,
  ariaLabel,
  title,
  total,
  compact = false,
  formatValue,
}: {
  values: number[];
  labels: string[];
  ariaLabel: string;
  title?: string;
  total?: string;
  compact?: boolean;
  formatValue?: (value: number) => string;
}) {
  const max = Math.max(...values, 1);
  return (
    <div className="flex flex-col gap-2.5" role="img" aria-label={ariaLabel}>
      {title || total ? (
        <div className="flex items-center justify-between gap-3">
          {title ? <p className="text-ui-12-strong text-text-primary">{title}</p> : null}
          {total ? <p className="text-ui-12-strong text-text-secondary">{total}</p> : null}
        </div>
      ) : null}
      <div className={cn('flex items-end gap-2.5', compact ? 'h-12' : 'h-24')}>
        {values.map((value, index) => (
          <div
            key={`${labels[index]}-${index}`}
            className="flex h-full flex-1 items-end justify-center"
          >
            <div
              className={cn(
                'w-5 rounded-t-sm',
                index === values.length - 1 ? 'bg-accent-default' : 'bg-text-primary',
              )}
              style={{ height: `${Math.max(4, (value / max) * 100)}%` }}
              title={formatValue?.(value)}
            />
          </div>
        ))}
      </div>
      <div className="flex gap-2.5">
        {labels.map((label, index) => (
          <span
            key={`${label}-${index}`}
            className="flex-1 text-center text-ui-9 text-text-secondary"
          >
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Microserie de gasto con línea y área, en estilo cotización bursátil. */
export function ChartArea({
  values,
  labels,
  ariaLabel,
  description,
  height = 'lg',
  showLabels = true,
  tooltip,
}: {
  values: number[];
  labels: string[];
  ariaLabel: string;
  description?: string;
  height?: 'md' | 'lg';
  showLabels?: boolean;
  tooltip?: { label: string; value: string; detail?: string };
}) {
  const id = useId().replace(/:/g, '');
  const gradientId = `chart-area-${id}`;
  const descriptionId = `chart-area-desc-${id}`;
  const rawMax = values.length ? Math.max(...values) : 0;
  const rawMin = values.length ? Math.min(...values) : 0;
  const flat = rawMax === rawMin;
  const span = rawMax - rawMin || 1;
  const points = values.map((value, index) => ({
    x: values.length === 1 ? 100 : (index / (values.length - 1)) * 100,
    y: flat ? 18 : 34 - ((value - rawMin) / span) * 28,
  }));
  const line = points.map(({ x, y }, index) => `${index === 0 ? 'M' : 'L'} ${x} ${y}`).join(' ');
  const first = points[0];
  const last = points[points.length - 1];
  const area = first && last ? `${line} L ${last.x} 38 L ${first.x} 38 Z` : '';
  const lastTop = last ? (last.y / 40) * 100 : 0;
  const tooltipAbove = lastTop > 55;
  return (
    <div
      className="flex flex-col gap-2"
      role="img"
      aria-label={ariaLabel}
      aria-describedby={description ? descriptionId : undefined}
    >
      <div className={cn('relative w-full', height === 'lg' ? 'h-40' : 'h-32')}>
        <div className="absolute inset-y-0 left-2 right-2">
          <svg
            viewBox="0 0 100 40"
            preserveAspectRatio="none"
            className="h-full w-full"
            aria-hidden="true"
            focusable="false"
          >
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--color-accent-default)" stopOpacity="0.24" />
                <stop offset="100%" stopColor="var(--color-accent-default)" stopOpacity="0.01" />
              </linearGradient>
            </defs>
            {area ? <path d={area} fill={`url(#${gradientId})`} stroke="none" /> : null}
            {line ? (
              <path
                d={line}
                fill="none"
                stroke="var(--color-text-primary)"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
            ) : null}
          </svg>
          {last ? (
            <>
              <span
                aria-hidden="true"
                data-chart-point="halo"
                className="pointer-events-none absolute block h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent-default/20"
                style={{ left: `${last.x}%`, top: `${lastTop}%` }}
              />
              <span
                aria-hidden="true"
                data-chart-point="core"
                className="pointer-events-none absolute block h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent-strong ring-2 ring-surface-default"
                style={{ left: `${last.x}%`, top: `${lastTop}%` }}
              />
            </>
          ) : null}
        </div>
        {tooltip && last ? (
          <div
            className="pointer-events-none absolute right-2 z-10 max-w-[calc(100%_-_1rem)] rounded-lg bg-surface-inverse px-2.5 py-1.5 shadow-elevation-2"
            style={
              tooltipAbove
                ? { bottom: `calc(${100 - lastTop}% + 12px)` }
                : { top: `calc(${lastTop}% + 12px)` }
            }
          >
            <span
              aria-hidden="true"
              className={cn(
                'absolute -right-1 h-2 w-2 rotate-45 rounded-[1px] bg-surface-inverse',
                tooltipAbove ? '-bottom-1' : '-top-1',
              )}
            />
            <p className="text-ui-9 uppercase tracking-wide text-text-inverse">{tooltip.label}</p>
            <p className="whitespace-nowrap text-ui-12-strong text-text-inverse">{tooltip.value}</p>
            {tooltip.detail ? (
              <p className="whitespace-nowrap text-ui-9 text-text-inverse">{tooltip.detail}</p>
            ) : null}
          </div>
        ) : null}
      </div>
      {showLabels ? (
        <div
          className={cn('flex text-ui-9 text-text-secondary', values.length === 1 && 'justify-end')}
        >
          {labels.map((label, index) => (
            <span
              key={`${label}-${index}`}
              className="flex-1 text-center first:text-left last:text-right"
            >
              {label}
            </span>
          ))}
        </div>
      ) : null}
      {description ? (
        <p id={descriptionId} className="sr-only">
          {description}
        </p>
      ) : null}
    </div>
  );
}

export function ChartSparkline({ values, ariaLabel }: { values: number[]; ariaLabel: string }) {
  const max = Math.max(...values, 1);
  return (
    <div className="flex h-8 items-end gap-1" role="img" aria-label={ariaLabel}>
      {values.map((value, index) => (
        <span
          key={index}
          className={cn(
            'w-1 rounded-full',
            index === values.length - 1 ? 'bg-accent-default' : 'bg-text-tertiary',
          )}
          style={{ height: `${Math.max(12, (value / max) * 100)}%` }}
        />
      ))}
    </div>
  );
}
