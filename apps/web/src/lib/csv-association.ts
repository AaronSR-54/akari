import { conceptsLookAlike, type CsvPreviewRow, type Recurrence } from '@akari/domain';

type SuggestableRow = Pick<
  CsvPreviewRow,
  'concept' | 'type' | 'currency' | 'amountMinor' | 'error' | 'duplicate' | 'recurrenceAssociation'
>;

/**
 * Propone una recurrencia para una fila nueva cuando el concepto coincide con
 * un único candidato compatible. La propuesta solo ahorra el paso de abrir el
 * selector; la persona puede cambiarla o ignorarla. Con cero o varias
 * coincidencias no se propone nada para no inducir a error.
 */
export function suggestCsvRecurrence(
  row: SuggestableRow,
  recurrences: Recurrence[],
  accountId: string,
): Recurrence | null {
  if (!accountId) return null;
  if (row.error || !row.type || row.amountMinor === null) return null;
  if (row.duplicate || row.recurrenceAssociation) return null;

  const candidates = recurrences.filter(
    (recurrence) =>
      recurrence.accountId === accountId &&
      recurrence.type === row.type &&
      recurrence.currency.toUpperCase() === row.currency.toUpperCase() &&
      conceptsLookAlike(row.concept, recurrence.concept),
  );

  return candidates.length === 1 ? (candidates[0] ?? null) : null;
}

/** Propuesta de recurrencia por línea, calculada una vez para toda la vista previa. */
export function buildRecurrenceSuggestions(
  rows: Array<Pick<CsvPreviewRow, 'line' | 'concept' | 'type' | 'currency' | 'amountMinor' | 'error' | 'duplicate' | 'recurrenceAssociation'>>,
  recurrences: Recurrence[],
  accountId: string,
): Map<number, Recurrence> {
  const suggestions = new Map<number, Recurrence>();
  for (const row of rows) {
    const recurrence = suggestCsvRecurrence(row, recurrences, accountId);
    if (recurrence) suggestions.set(row.line, recurrence);
  }
  return suggestions;
}
