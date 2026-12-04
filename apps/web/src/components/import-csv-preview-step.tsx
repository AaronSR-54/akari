'use client';

import type { Account, Recurrence } from '@akari/domain';
import { Badge, Banner } from '@akari/ui';
import type { CsvImportPreviewRow, CsvPreviewCounts } from '../lib/csv-import';
import { PreviewTable } from './import-csv-preview';
import { BankIcon } from './bank-icon';

/** Paso de vista previa: cuenta destino, recuento y tabla editable. */
export function ImportCsvPreviewStep({
  account,
  counts,
  accountId,
  preview,
  categoryColors,
  categoryOptions,
  suggestions,
  associationLine,
  onCategoryChange,
  onToggleDuplicate,
  onAssociate,
  onRemoveLink,
  onLinkSuggestion,
}: {
  account: Account | undefined;
  counts: CsvPreviewCounts;
  accountId: string;
  preview: CsvImportPreviewRow[];
  categoryColors: Record<string, string>;
  categoryOptions: Array<{ value: string; label: string }>;
  suggestions: Map<number, Recurrence>;
  associationLine: number | undefined;
  onCategoryChange: (line: number, category: string) => void;
  onToggleDuplicate: (line: number, include: boolean) => void;
  onAssociate: (row: CsvImportPreviewRow, anchor: HTMLElement) => void;
  onRemoveLink: (line: number, linkId?: string) => void;
  onLinkSuggestion: (line: number, recurrenceId: string) => void;
}) {
  return (
    <>
      {account ? (
        <div className="flex items-center gap-3 rounded-xl bg-surface-sunken px-3 py-2.5">
          <BankIcon bankId={account.bankId} size={32} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-ui-13-strong text-text-primary">{account.name}</p>
            <p className="text-ui-11 text-text-secondary">
              Los movimientos se guardarán en esta cuenta
            </p>
          </div>
        </div>
      ) : null}

      <div className="flex min-w-0 items-center gap-2">
        <div className="flex shrink-0 items-center gap-2">
          <Badge tone={counts.ready > 0 ? 'positive' : 'neutral'}>
            {counts.ready} {counts.ready === 1 ? 'listo' : 'listos'}
          </Badge>
          {counts.duplicates > 0 ? <Badge tone="neutral">{counts.duplicates} duplicados</Badge> : null}
          {counts.possible > 0 ? <Badge tone="warning">{counts.possible} posibles</Badge> : null}
          {counts.invalid > 0 ? <Badge tone="warning">{counts.invalid} con error</Badge> : null}
        </div>
        {counts.ready === 0 ? (
          <p
            role="status"
            className="min-w-0 flex-1 truncate text-ui-11 text-text-secondary"
            title="No hay movimientos nuevos: duplicados, omitidos o con errores."
          >
            No hay movimientos nuevos: duplicados, omitidos o con errores.
          </p>
        ) : null}
      </div>

      {!accountId ? (
        <Banner tone="warning" title="Elige una cuenta destino">
          Vuelve al paso anterior para indicar dónde guardar los movimientos.
        </Banner>
      ) : null}

      <PreviewTable
        fill
        rows={preview}
        categoryColors={categoryColors}
        categoryOptions={categoryOptions}
        onCategoryChange={onCategoryChange}
        onToggleDuplicate={onToggleDuplicate}
        onAssociate={onAssociate}
        onRemoveLink={onRemoveLink}
        suggestions={suggestions}
        associationLine={associationLine}
        onLinkSuggestion={onLinkSuggestion}
      />
    </>
  );
}
