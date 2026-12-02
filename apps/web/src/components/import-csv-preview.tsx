'use client';

import { useMemo } from 'react';
import type { Recurrence } from '@akari/domain';
import { Card, Stack, cn } from '@akari/ui';
import {
  csvGroupPreviewRows,
  csvPreviewAmountColumnWidth,
  csvPreviewDayLabel,
  csvVisiblePreviewRows,
  type CsvImportPreviewRow,
} from '../lib/csv-import';
import { ImportCsvPreviewRow } from './import-csv-preview-row';

export function ResultCount({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: 'positive' | 'neutral' | 'danger';
}) {
  const color =
    tone === 'positive'
      ? 'text-status-positive-text'
      : tone === 'danger'
        ? 'text-status-danger-text'
        : 'text-text-primary';
  return (
    <div className="rounded-xl bg-surface-sunken px-3 py-3 text-center">
      <p className={`font-tabular text-ui-20-bold ${color}`}>{value}</p>
      <p className="text-ui-10 text-text-secondary">{label}</p>
    </div>
  );
}

export function PreviewTable({
  rows,
  categoryColors,
  categoryOptions,
  onCategoryChange,
  onToggleDuplicate,
  onAssociate,
  onRemoveLink,
  onLinkSuggestion,
  suggestions,
  associationLine,
  compact = false,
  fill = false,
}: {
  rows: CsvImportPreviewRow[];
  categoryColors: Record<string, string>;
  categoryOptions: { value: string; label: string }[];
  onCategoryChange?: (line: number, category: string) => void;
  onToggleDuplicate?: (line: number, include: boolean) => void;
  onAssociate?: (row: CsvImportPreviewRow, anchor: HTMLElement) => void;
  onRemoveLink?: (line: number, linkId?: string) => void;
  onLinkSuggestion?: (line: number, recurrenceId: string) => void;
  suggestions?: Map<number, Recurrence>;
  associationLine?: number;
  compact?: boolean;
  /** Ocupa el alto restante del modal y desplaza la lista por dentro. */
  fill?: boolean;
}) {
  const visible = useMemo(() => csvVisiblePreviewRows(rows, compact), [rows, compact]);
  const groups = useMemo(() => csvGroupPreviewRows(visible), [visible]);
  const dayLabel = (date: string) => csvPreviewDayLabel(date);

  return (
    <div className={cn('flex flex-col gap-2', fill && 'min-h-0 flex-1')}>
      <Card
        variant="sunken"
        padding="none"
        className={cn(
          'overflow-y-auto overscroll-contain',
          fill ? 'min-h-0 flex-1' : 'max-h-80 sm:max-h-96',
        )}
        data-preview-scroll
      >
        <div className="px-3 pb-3">
          <Stack gap={5}>
            {groups.map(([date, groupRows]) => {
              const amountWidth = csvPreviewAmountColumnWidth(groupRows);
              return (
                <div key={date || 'sin-fecha'}>
                  <p
                    data-day-group
                    data-date={date || undefined}
                    className="pb-1 pl-1 pt-3 text-left text-ui-12-strong text-text-primary"
                  >
                    <span data-day-band>{dayLabel(date)}</span>
                  </p>
                  <Card padding="none" data-day-card className="overflow-hidden">
                    <table className="w-full table-fixed border-separate border-spacing-0 text-left">
                      <tbody>
                        {groupRows.map((row) => (
                          <ImportCsvPreviewRow
                            key={`${row.line}-${row.concept}`}
                            row={row}
                            amountWidth={amountWidth}
                            categoryColors={categoryColors}
                            categoryOptions={categoryOptions}
                            onCategoryChange={onCategoryChange}
                            onToggleDuplicate={onToggleDuplicate}
                            onAssociate={onAssociate}
                            onRemoveLink={onRemoveLink}
                            onLinkSuggestion={onLinkSuggestion}
                            suggestedRecurrence={suggestions?.get(row.line)}
                            associationOpen={associationLine === row.line}
                          />
                        ))}
                      </tbody>
                    </table>
                  </Card>
                </div>
              );
            })}
          </Stack>
        </div>
      </Card>
      {rows.length > visible.length ? (
        <p className="text-ui-10 text-text-tertiary">
          Mostrando {visible.length} de {rows.length} filas.
        </p>
      ) : null}
    </div>
  );
}
