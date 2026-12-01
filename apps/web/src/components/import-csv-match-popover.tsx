'use client';

import { differenceInCalendarDays, format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import {
  conceptsLookAlike,
  type Account,
  type CsvPreviewRow,
  type Movement,
  type Recurrence,
} from '@akari/domain';
import {
  Amount,
  Badge,
  Banner,
  CategoryDot,
  FloatingScrim,
  SearchField,
  cn,
  useFloatingPanel,
} from '@akari/ui';

export type ImportCsvAssociationTarget =
  { kind: 'movement'; id: string } | { kind: 'recurrence'; id: string };

export type ImportCsvMatchCloseReason = 'applied' | 'dismiss' | 'escape';

const FREQUENCY_LABELS: Record<Recurrence['frequency'], string> = {
  weekly: 'semanal',
  monthly: 'mensual',
  yearly: 'anual',
};

function normalize(value: string): string {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
}

/**
 * Menú flotante anclado a la fila para elegir un movimiento o una recurrencia.
 * No sustituye la vista previa ni abre otro diálogo: se superpone a la fila y
 * se cierra al elegir, al pulsar fuera o con Escape.
 */
export function ImportCsvMatchPopover({
  open,
  row,
  anchorRef,
  account,
  movements,
  recurrences,
  categoryColors,
  onSelect,
  onClose,
}: {
  open: boolean;
  row: CsvPreviewRow | null;
  anchorRef: RefObject<HTMLElement | null>;
  account?: Account;
  movements: Movement[];
  recurrences: Recurrence[];
  categoryColors: Record<string, string>;
  onSelect: (target: ImportCsvAssociationTarget) => Promise<void>;
  onClose: (reason: ImportCsvMatchCloseReason) => void;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const position = useFloatingPanel({
    open: open && Boolean(row),
    anchorRef,
    panelRef,
    minWidth: 340,
    maxHeight: 520,
    minHeight: 180,
    onDismiss: () => onCloseRef.current('dismiss'),
  });

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setError(null);
    setBusyId(null);
  }, [open, row?.line]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      onCloseRef.current('escape');
    };
    document.addEventListener('keydown', handleKeyDown, true);
    return () => document.removeEventListener('keydown', handleKeyDown, true);
  }, [open]);

  const needle = normalize(query);

  const recurrenceCandidates = useMemo(() => {
    if (!row || !account) return [];
    if (!row.type) return [];
    return recurrences
      .filter(
        (recurrence) =>
          recurrence.accountId === account.id &&
          recurrence.type === row.type &&
          recurrence.currency.toUpperCase() === row.currency.toUpperCase(),
      )
      .filter((recurrence) => {
        if (!needle) return true;
        return normalize(`${recurrence.concept} ${recurrence.frequency}`).includes(needle);
      })
      .sort((left, right) => {
        const leftConcept = conceptsLookAlike(row.concept, left.concept) ? 1 : 0;
        const rightConcept = conceptsLookAlike(row.concept, right.concept) ? 1 : 0;
        if (leftConcept !== rightConcept) return rightConcept - leftConcept;

        const leftAmount = left.amountMinor === row.amountMinor ? 1 : 0;
        const rightAmount = right.amountMinor === row.amountMinor ? 1 : 0;
        if (leftAmount !== rightAmount) return rightAmount - leftAmount;

        return left.nextDate.localeCompare(right.nextDate);
      });
  }, [account, needle, recurrences, row]);

  const movementCandidates = useMemo(() => {
    if (!row || !account) return [];
    if (!row.type || row.amountMinor === null) return [];
    return movements
      .filter(
        (movement) =>
          movement.accountId === account.id &&
          movement.type === row.type &&
          movement.currency.toUpperCase() === row.currency.toUpperCase(),
      )
      .filter((movement) => {
        if (!needle) return true;
        return normalize(`${movement.concept} ${movement.category} ${movement.date}`).includes(
          needle,
        );
      })
      .sort((left, right) => {
        const leftConcept = conceptsLookAlike(row.concept, left.concept) ? 1 : 0;
        const rightConcept = conceptsLookAlike(row.concept, right.concept) ? 1 : 0;
        if (leftConcept !== rightConcept) return rightConcept - leftConcept;

        const leftAmount = left.amountMinor === row.amountMinor ? 1 : 0;
        const rightAmount = right.amountMinor === row.amountMinor ? 1 : 0;
        if (leftAmount !== rightAmount) return rightAmount - leftAmount;

        const leftDistance = row.date
          ? Math.abs(differenceInCalendarDays(parseISO(row.date), parseISO(left.date)))
          : Number.MAX_SAFE_INTEGER;
        const rightDistance = row.date
          ? Math.abs(differenceInCalendarDays(parseISO(row.date), parseISO(right.date)))
          : Number.MAX_SAFE_INTEGER;
        if (leftDistance !== rightDistance) return leftDistance - rightDistance;
        return right.date.localeCompare(left.date);
      })
      .slice(0, 200);
  }, [account, movements, needle, row]);

  const choose = async (target: ImportCsvAssociationTarget) => {
    setBusyId(target.id);
    setError(null);
    try {
      await onSelect(target);
      onCloseRef.current('applied');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se ha podido guardar la asociación');
      setBusyId(null);
    }
  };

  if (!open || !row) return null;

  return (
    <>
      <FloatingScrim onDismiss={() => onCloseRef.current('dismiss')} />
      <div
        ref={panelRef}
        role="group"
        aria-label="Asociar a un movimiento o recurrencia"
        style={{
          position: 'fixed',
          left: position?.left,
          width: position?.width,
          top: position?.top,
          bottom: position?.bottom,
          maxHeight: position?.maxHeight,
          visibility: position ? 'visible' : 'hidden',
        }}
        className="z-50 flex flex-col overflow-hidden rounded-xl border border-border-subtle bg-surface-raised elevation-3"
      >
        <div className="flex shrink-0 items-start justify-between gap-2 border-b border-border-subtle px-3 py-2.5">
          <div className="min-w-0">
            <p className="text-ui-10 text-text-secondary">Asociar fila del extracto</p>
            <p className="truncate text-ui-13-strong text-text-primary" title={row.concept}>
              {row.concept || 'Sin concepto'}
            </p>
            <p className="text-ui-10 text-text-secondary">
              {row.date ? format(parseISO(row.date), 'd MMM yyyy', { locale: es }) : 'Sin fecha'}
              {row.amountMinor !== null ? (
                <>
                  {' · '}
                  <Amount
                    minor={row.amountMinor}
                    currency={row.currency}
                    type={row.type ?? undefined}
                    signed={Boolean(row.type)}
                  />
                </>
              ) : null}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onCloseRef.current('escape')}
            aria-label="Cerrar selector"
            className="shrink-0 rounded-full p-1.5 text-text-secondary transition-colors duration-fast hover:bg-surface-sunken hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            ✕
          </button>
        </div>

        <div className="flex min-h-0 flex-1 flex-col gap-2.5 p-3">
          <SearchField
            placeholder="Buscar por concepto, categoría o fecha"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            showShortcut={false}
            className="shrink-0"
          />

          <p className="shrink-0 text-ui-10 text-text-tertiary">
            Un movimiento omite la fila; una recurrencia la importa vinculada.
          </p>

          {error ? (
            <Banner tone="error" title="No se ha podido asociar">
              {error}
            </Banner>
          ) : null}

          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain pr-1">
            <section className="flex flex-col gap-2">
              <h3 className="text-ui-10-strong uppercase tracking-wide text-text-tertiary">
                Recurrencias
              </h3>
              {recurrenceCandidates.length === 0 ? (
                <p className="rounded-lg bg-surface-sunken p-3 text-ui-10 text-text-secondary">
                  No hay recurrencias de este tipo en la cuenta.
                </p>
              ) : (
                recurrenceCandidates.map((recurrence) => (
                  <button
                    key={recurrence.id}
                    type="button"
                    onClick={() => void choose({ kind: 'recurrence', id: recurrence.id })}
                    disabled={busyId !== null}
                    className={cn(
                      'flex min-h-11 items-center justify-between gap-3 rounded-lg border border-border-subtle bg-surface-default p-2.5 text-left transition-colors duration-fast hover:bg-surface-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring',
                      busyId === recurrence.id && 'opacity-60',
                    )}
                  >
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="flex min-w-0 items-center gap-2">
                        <span className="truncate text-ui-13-strong text-text-primary">
                          {recurrence.concept}
                        </span>
                        {recurrence.amountMinor !== row.amountMinor ? (
                          <Badge tone="neutral">Importe distinto</Badge>
                        ) : null}
                      </span>
                      <span className="truncate text-ui-10 text-text-secondary">
                        {FREQUENCY_LABELS[recurrence.frequency]} · próxima{' '}
                        {format(parseISO(recurrence.nextDate), 'd MMM yyyy', { locale: es })}
                      </span>
                    </span>
                    <span className="flex shrink-0 flex-col items-end gap-1">
                      <Amount
                        minor={recurrence.amountMinor}
                        currency={recurrence.currency}
                        type={recurrence.type}
                        signed
                        className="text-ui-13-strong"
                      />
                      <Badge tone="info">Se importará</Badge>
                    </span>
                  </button>
                ))
              )}
            </section>

            <section className="flex flex-col gap-2">
              <h3 className="text-ui-10-strong uppercase tracking-wide text-text-tertiary">
                Movimientos existentes
              </h3>
              {movementCandidates.length === 0 ? (
                <p className="rounded-lg bg-surface-sunken p-3 text-ui-10 text-text-secondary">
                  No hay movimientos que coincidan con la búsqueda.
                </p>
              ) : (
                movementCandidates.map((movement) => (
                  <button
                    key={movement.id}
                    type="button"
                    onClick={() => void choose({ kind: 'movement', id: movement.id })}
                    disabled={busyId !== null}
                    className={cn(
                      'flex min-h-11 items-center justify-between gap-3 rounded-lg border border-border-subtle bg-surface-default p-2.5 text-left transition-colors duration-fast hover:bg-surface-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring',
                      busyId === movement.id && 'opacity-60',
                    )}
                  >
                    <span className="flex min-w-0 flex-1 items-start gap-2">
                      <span className="mt-1 shrink-0">
                        <CategoryDot color={categoryColors[movement.category]} />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-ui-13-strong text-text-primary">
                          {movement.concept}
                        </span>
                        <span className="block truncate text-ui-10 text-text-secondary">
                          {format(parseISO(movement.date), 'd MMM yyyy', { locale: es })} ·{' '}
                          {movement.category}
                          {movement.recurrenceId ? ' · Recurrencia' : ''}
                        </span>
                      </span>
                    </span>
                    <span className="flex shrink-0 flex-col items-end gap-1">
                      <Amount
                        minor={movement.amountMinor}
                        currency={movement.currency}
                        type={movement.type}
                        signed
                        className="text-ui-13-strong"
                      />
                      {movement.amountMinor === row.amountMinor ? (
                        <Badge tone="neutral">Mismo importe</Badge>
                      ) : null}
                    </span>
                  </button>
                ))
              )}
            </section>
          </div>
        </div>
      </div>
    </>
  );
}
