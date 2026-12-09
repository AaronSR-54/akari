import { differenceInCalendarDays, parseISO } from 'date-fns';
import {
  conceptsLookAlike,
  type Account,
  type CsvPreviewRow,
  type Movement,
  type Recurrence,
} from '@akari/domain';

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

/** Clave de búsqueda sin acentos, mayúsculas ni espacios sobrantes. */
export function csvSearchKey(value: string): string {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
}

export function recurrenceFrequencyLabel(frequency: Recurrence['frequency']): string {
  if (frequency === 'weekly') return 'semanal';
  if (frequency === 'yearly') return 'anual';
  return 'mensual';
}

/** Recurrencias compatibles con la fila, ordenadas por parecido y fecha. */
export function recurrenceMatchCandidates({
  row,
  account,
  recurrences,
  query,
}: {
  row: Pick<CsvPreviewRow, 'type' | 'currency' | 'concept' | 'amountMinor'> | null;
  account?: Pick<Account, 'id'>;
  recurrences: Recurrence[];
  query: string;
}): Recurrence[] {
  if (!row || !account || !row.type) return [];
  const needle = csvSearchKey(query);
  return recurrences
    .filter(
      (recurrence) =>
        recurrence.accountId === account.id &&
        recurrence.type === row.type &&
        recurrence.currency.toUpperCase() === row.currency.toUpperCase(),
    )
    .filter((recurrence) => {
      if (!needle) return true;
      return csvSearchKey(
        `${recurrence.concept} ${recurrenceFrequencyLabel(recurrence.frequency)}`,
      ).includes(needle);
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
}

/** Movimientos compatibles con la fila, ordenados por parecido y cercanía. */
export function movementMatchCandidates({
  row,
  account,
  movements,
  query,
  limit = 200,
}: {
  row: Pick<
    CsvPreviewRow,
    'type' | 'currency' | 'concept' | 'amountMinor' | 'date'
  > | null;
  account?: Pick<Account, 'id'>;
  movements: Movement[];
  query: string;
  limit?: number;
}): Movement[] {
  if (!row || !account || !row.type || row.amountMinor === null) return [];
  const needle = csvSearchKey(query);
  return movements
    .filter(
      (movement) =>
        movement.accountId === account.id &&
        movement.type === row.type &&
        movement.currency.toUpperCase() === row.currency.toUpperCase(),
    )
    .filter((movement) => {
      if (!needle) return true;
      return csvSearchKey(`${movement.concept} ${movement.category} ${movement.date}`).includes(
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
    .slice(0, limit);
}
