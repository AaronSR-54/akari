'use client';

import type { Recurrence } from '@akari/domain';
import { Amount, CategoryDot, IconWarning, SelectInline, cn } from '@akari/ui';
import {
  csvDuplicateLabel,
  csvRowCategoryOptions,
  type CsvImportPreviewRow,
} from '../lib/csv-import';

/** Fila editable de la vista previa: concepto, categoría, vínculos e importe. */
export function ImportCsvPreviewRow({
  row,
  amountWidth,
  categoryColors,
  categoryOptions,
  onCategoryChange,
  onToggleDuplicate,
  onAssociate,
  onRemoveLink,
  onLinkSuggestion,
  suggestedRecurrence,
  associationOpen = false,
}: {
  row: CsvImportPreviewRow;
  amountWidth: string;
  categoryColors: Record<string, string>;
  categoryOptions: Array<{ value: string; label: string }>;
  onCategoryChange?: (line: number, category: string) => void;
  onToggleDuplicate?: (line: number, include: boolean) => void;
  onAssociate?: (row: CsvImportPreviewRow, anchor: HTMLElement) => void;
  onRemoveLink?: (line: number, linkId?: string) => void;
  onLinkSuggestion?: (line: number, recurrenceId: string) => void;
  suggestedRecurrence?: Recurrence;
  associationOpen?: boolean;
}) {
  const hasError = Boolean(row.error);
  const currentCategory = row.category || 'Otros';
  const options = csvRowCategoryOptions(categoryOptions, currentCategory).map((option) => ({
    ...option,
    icon: categoryColors[option.value] ? (
      <CategoryDot color={categoryColors[option.value]} />
    ) : undefined,
  }));
  const duplicate = row.duplicate;
  const linked = duplicate?.kind === 'linked';
  const duplicateText = csvDuplicateLabel(duplicate);

  return (
    <tr className={hasError ? 'bg-status-danger/5' : undefined}>
      <td className="w-full max-w-0 px-4 py-3 align-middle">
        <div className="min-w-0 text-left">
          <span
            data-concept
            className="block truncate text-ui-14-strong text-text-primary"
            title={row.concept || undefined}
          >
            {row.concept || 'Sin concepto'}
          </span>

          <div className="mt-0.5 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
            <span className="flex min-w-0 items-center gap-1.5 text-ui-11 text-text-secondary">
              {hasError ? (
                <span className="inline-flex min-w-0 items-center gap-1 text-status-danger-text">
                  <IconWarning size={16} className="shrink-0" />
                  <span className="truncate" title={row.error ?? undefined}>
                    {row.error}
                  </span>
                </span>
              ) : (
                <>
                  {onCategoryChange ? (
                    <SelectInline
                      ariaLabel={`Categoría de ${row.concept || 'movimiento'}`}
                      value={currentCategory}
                      onChange={(category) => onCategoryChange(row.line, category)}
                      options={options}
                      compactIcon
                      className="max-w-full"
                    />
                  ) : (
                    <span className="flex min-w-0 items-center gap-1.5">
                      {categoryColors[currentCategory] ? (
                        <CategoryDot color={categoryColors[currentCategory]} />
                      ) : null}
                      <span className="truncate">{currentCategory}</span>
                    </span>
                  )}
                </>
              )}
            </span>

            {!hasError ? (
              <span className="flex shrink-0 items-center gap-2 text-ui-10">
                {duplicate ? (
                  <>
                    <span
                      className={cn(
                        'inline-flex items-center gap-1 whitespace-nowrap',
                        linked
                          ? 'text-status-info-text'
                          : duplicate.kind === 'possible'
                            ? 'text-status-warning-text'
                            : 'text-text-secondary',
                      )}
                      title={duplicate.reason}
                      aria-label={`${duplicateText}: ${duplicate.reason}`}
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-current" />
                      {duplicateText}
                    </span>
                    {linked ? (
                      duplicate.linkId && onRemoveLink ? (
                        <button
                          type="button"
                          onClick={() => onRemoveLink(row.line, duplicate.linkId!)}
                          data-associate-row={row.line}
                          className="text-ui-10-strong text-text-secondary underline-offset-2 hover:text-text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                        >
                          Quitar vínculo
                        </button>
                      ) : null
                    ) : onToggleDuplicate ? (
                      <button
                        type="button"
                        onClick={() => onToggleDuplicate(row.line, !row.includeDuplicate)}
                        className="text-ui-10-strong text-accent-strong underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                      >
                        {row.includeDuplicate ? 'Omitir' : 'Importar igualmente'}
                      </button>
                    ) : null}
                  </>
                ) : row.recurrenceAssociation || suggestedRecurrence ? null : onAssociate ? (
                  <button
                    type="button"
                    onClick={(event) => onAssociate(row, event.currentTarget)}
                    aria-label="Asociar a gasto o recurrencia"
                    data-associate-line={row.line}
                    className={cn(
                      'whitespace-nowrap text-ui-10-strong text-accent-strong underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring',
                      associationOpen && 'relative z-50',
                    )}
                  >
                    Asociar
                  </button>
                ) : null}
              </span>
            ) : null}
          </div>

          {row.recurrenceAssociation ? (
            <div className="mt-1 flex min-w-0 items-center gap-2 text-ui-10 text-text-secondary">
              <span className="inline-flex shrink-0 items-center gap-1 text-status-info-text">
                <span className="h-1.5 w-1.5 rounded-full bg-current" />
                Recurrencia
              </span>
              <span className="min-w-0 flex-1 truncate" title={row.recurrenceAssociation.reason}>
                se importará vinculada a «{row.recurrenceAssociation.recurrence.concept}».
              </span>
              {onRemoveLink ? (
                <button
                  type="button"
                  onClick={() =>
                    onRemoveLink(row.line, row.recurrenceAssociation?.linkId ?? undefined)
                  }
                  data-associate-row={row.line}
                  className="shrink-0 text-ui-10-strong text-text-secondary underline-offset-2 hover:text-text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                >
                  Quitar vínculo
                </button>
              ) : null}
            </div>
          ) : null}

          {!hasError && suggestedRecurrence && !row.duplicate && !row.recurrenceAssociation ? (
            <div className="mt-1 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-ui-10">
              <span className="inline-flex min-w-0 flex-1 basis-40 items-center gap-1 text-status-info-text">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current" />
                <span
                  className="truncate"
                  title={`Coincide con la recurrencia «${suggestedRecurrence.concept}»`}
                >
                  Parece «{suggestedRecurrence.concept}»
                </span>
              </span>
              <span className="ml-auto flex shrink-0 items-center gap-2">
                {onLinkSuggestion ? (
                  <button
                    type="button"
                    onClick={() => onLinkSuggestion(row.line, suggestedRecurrence.id)}
                    aria-label={`Vincular con ${suggestedRecurrence.concept}`}
                    className="text-ui-10-strong text-accent-strong underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                  >
                    Vincular
                  </button>
                ) : null}
                {onAssociate ? (
                  <button
                    type="button"
                    onClick={(event) => onAssociate(row, event.currentTarget)}
                    aria-label={`Cambiar asociación de ${row.concept || 'movimiento'}`}
                    data-associate-line={row.line}
                    className={cn(
                      'text-ui-10-strong text-text-secondary underline-offset-2 hover:text-text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring',
                      associationOpen && 'relative z-50',
                    )}
                  >
                    Cambiar
                  </button>
                ) : null}
              </span>
            </div>
          ) : null}
        </div>
      </td>
      <td className="whitespace-nowrap px-4 py-3 align-middle" style={{ width: amountWidth }}>
        <div
          className={cn(
            'flex h-10 items-center justify-end text-right',
            row.duplicate && !row.includeDuplicate && 'opacity-50',
          )}
        >
          {row.amountMinor === null ? (
            <span className="text-ui-14-strong text-text-tertiary">—</span>
          ) : (
            <Amount
              minor={row.amountMinor}
              currency={row.currency}
              type={row.type ?? undefined}
              signed={Boolean(row.type)}
              className="text-ui-14-strong"
            />
          )}
        </div>
      </td>
    </tr>
  );
}
