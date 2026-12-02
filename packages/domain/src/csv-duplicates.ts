import { differenceInCalendarDays, parseISO } from 'date-fns';
import { cleanBankConcept } from './category-inference.js';
import { movementDuplicateKey, type CsvNormalizedRow } from './csv.js';
import type { CsvImportLink, Frequency, Movement, Recurrence } from './types.js';

export type CsvDuplicateKind = 'exact' | 'possible' | 'linked';

export type CsvDuplicateInfo = {
  kind: CsvDuplicateKind;
  /** Motivo legible que se muestra en la vista previa. */
  reason: string;
  /** Movimiento existente con el que se ha encontrado la coincidencia. */
  movementId?: string;
  /** Recurrencia del movimiento existente, si la tiene. */
  recurrenceId?: string;
  /** Vínculo guardado que ha marcado la fila como asociada. */
  linkId?: string;
};

export type CsvPreviewRow = CsvNormalizedRow & {
  duplicate: CsvDuplicateInfo | null;
  /** Recurrencia a la que se importará la fila, si hay un vínculo guardado. */
  recurrenceAssociation: CsvRecurrenceAssociation | null;
};

export type CsvRecurrenceAssociation = {
  recurrence: Recurrence;
  /** Vínculo guardado que ha producido la asociación. */
  linkId?: string;
  reason: string;
  source: 'link' | 'manual';
};

export type CsvDuplicateContext = {
  accountId: string;
  movements: Movement[];
  recurrences: Recurrence[];
  /** Vínculos recordados de importaciones anteriores para esta cuenta. */
  links?: CsvImportLink[];
};

/** Margen de días según la frecuencia de la suscripción o recurrencia. */
const RECURRENCE_WINDOW_DAYS: Record<Frequency, number> = {
  weekly: 2,
  monthly: 7,
  yearly: 15,
};

/** Margen para movimientos sueltos: evita falsos positivos por compras repetidas. */
const GENERIC_WINDOW_DAYS = 2;

/** Las suscripciones manuales sin recurrencia también toleran el desfase del banco. */
const SUBSCRIPTION_WINDOW_DAYS = 7;

/**
 * Palabras que los extractos añaden o quitan según el banco. Se descartan para
 * comparar el concepto por su parte significativa («NETFLIX.COM 1234» → «netflix»).
 */
const NOISE_TOKENS = new Set([
  'abono',
  'and',
  'bizum',
  'cargo',
  'com',
  'compra',
  'domiciliacion',
  'es',
  'gmbh',
  'inc',
  'limitada',
  'ltd',
  'mastercard',
  'pago',
  'paypal',
  'recibo',
  'sa',
  'sarl',
  'sl',
  'sociedad',
  'suscripcion',
  'subscription',
  'tarjeta',
  'the',
  'transferencia',
  'visa',
]);

function isUsableRow(row: CsvNormalizedRow): boolean {
  return Boolean(row.date && row.type && row.amountMinor !== null && !row.error);
}

function exactKey(
  row: Pick<CsvNormalizedRow, 'date' | 'type' | 'amountMinor' | 'concept'>,
): string | null {
  if (!row.date || !row.type || row.amountMinor === null) return null;
  return movementDuplicateKey({
    date: row.date,
    type: row.type,
    amountMinor: row.amountMinor,
    concept: row.concept,
  });
}

function conceptWords(value: string): string[] {
  const normalized = value
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
  if (!normalized) return [];
  return normalized
    .split(/\s+/)
    .filter((token) => token.length >= 2 && !/^\d+$/.test(token) && !NOISE_TOKENS.has(token));
}

/** Compara conceptos por sus palabras significativas, no por el texto literal del banco. */
export function conceptsLookAlike(left: string, right: string): boolean {
  const leftWords = conceptWords(left);
  const rightWords = conceptWords(right);
  if (leftWords.length === 0 || rightWords.length === 0) return false;

  const leftText = ` ${leftWords.join(' ')} `;
  const rightText = ` ${rightWords.join(' ')} `;
  if (leftText === rightText || leftText.includes(rightText) || rightText.includes(leftText)) {
    return true;
  }

  const leftSet = new Set(leftWords);
  const rightSet = new Set(rightWords);
  let common = 0;
  for (const word of leftSet) {
    if (rightSet.has(word)) common += 1;
  }
  return common / Math.min(leftSet.size, rightSet.size) >= 0.6;
}

function windowFor(movement: Movement, recurrenceById: Map<string, Recurrence>): number {
  const recurrence = movement.recurrenceId ? recurrenceById.get(movement.recurrenceId) : undefined;
  if (recurrence) return RECURRENCE_WINDOW_DAYS[recurrence.frequency];
  if (movement.category === 'Suscripciones') return SUBSCRIPTION_WINDOW_DAYS;
  return GENERIC_WINDOW_DAYS;
}

function possibleMatch(
  row: CsvNormalizedRow,
  existing: Movement[],
  recurrenceById: Map<string, Recurrence>,
): CsvDuplicateInfo | null {
  if (!row.date || !row.type || row.amountMinor === null) return null;

  let best: { distance: number; info: CsvDuplicateInfo } | null = null;
  for (const movement of existing) {
    if (movement.type !== row.type) continue;
    if (movement.amountMinor !== row.amountMinor) continue;
    if (movement.currency.toUpperCase() !== row.currency.toUpperCase()) continue;
    const recurrence = movement.recurrenceId
      ? recurrenceById.get(movement.recurrenceId)
      : undefined;
    const conceptMatch =
      conceptsLookAlike(row.concept, movement.concept) ||
      (recurrence ? conceptsLookAlike(row.concept, recurrence.concept) : false);
    const categoryMatch = Boolean(recurrence) && movement.category === row.category;
    if (!conceptMatch && !categoryMatch) continue;

    const distance = Math.abs(
      differenceInCalendarDays(parseISO(row.date), parseISO(movement.date)),
    );
    if (distance > windowFor(movement, recurrenceById)) continue;

    const info: CsvDuplicateInfo = {
      kind: 'possible',
      reason: recurrence
        ? conceptMatch
          ? `Coincide con «${movement.concept}» del ${movement.date}, de una recurrencia.`
          : `Coincide en importe y categoría con «${movement.concept}» del ${movement.date}, de una recurrencia.`
        : movement.category === 'Suscripciones'
          ? `Coincide con «${movement.concept}» del ${movement.date}, en Suscripciones.`
          : `Coincide con «${movement.concept}» del ${movement.date}.`,
      movementId: movement.id,
      recurrenceId: movement.recurrenceId,
    };
    if (!best || distance < best.distance) best = { distance, info };
  }

  return best?.info ?? null;
}

/**
 * Comprueba los vínculos guardados contra movimientos existentes: misma
 * cuenta, tipo, divisa e importe, y concepto equivalente. No depende de la
 * fecha, porque el vínculo es una regla que se mantiene entre importaciones.
 */
function movementLinkMatch(
  row: CsvNormalizedRow,
  links: CsvImportLink[],
  existingById: Map<string, Movement>,
): CsvDuplicateInfo | null {
  if (!row.type || row.amountMinor === null) return null;

  for (const link of links) {
    if (!link.movementId) continue;
    if (link.type !== row.type) continue;
    if (link.currency.toUpperCase() !== row.currency.toUpperCase()) continue;
    if (link.amountMinor !== row.amountMinor) continue;
    const movement = existingById.get(link.movementId);
    if (!movement) continue;
    const sameKey = cleanBankConcept(row.concept) === link.conceptKey;
    if (!sameKey && !conceptsLookAlike(row.concept, link.concept)) continue;

    return {
      kind: 'linked',
      reason: `Asociado a «${movement.concept}» del ${movement.date}.`,
      movementId: movement.id,
      linkId: link.id,
    };
  }

  return null;
}

/**
 * Busca un vínculo con una recurrencia. No exige el mismo importe: una
 * suscripción o una nómina puede cambiar de precio y seguir siendo la misma.
 */
function recurrenceLinkMatch(
  row: CsvNormalizedRow,
  links: CsvImportLink[],
  recurrenceById: Map<string, Recurrence>,
): CsvRecurrenceAssociation | null {
  if (!row.type) return null;

  let fallback: CsvRecurrenceAssociation | null = null;
  for (const link of links) {
    if (!link.recurrenceId) continue;
    if (link.type !== row.type) continue;
    if (link.currency.toUpperCase() !== row.currency.toUpperCase()) continue;
    const recurrence = recurrenceById.get(link.recurrenceId);
    if (!recurrence) continue;
    const sameKey = cleanBankConcept(row.concept) === link.conceptKey;
    if (!sameKey && !conceptsLookAlike(row.concept, link.concept)) continue;

    const association: CsvRecurrenceAssociation = {
      recurrence,
      linkId: link.id,
      source: 'link',
      reason: `Se importará en «${recurrence.concept}».`,
    };
    if (sameKey) return association;
    fallback ??= association;
  }

  return fallback;
}

/**
 * Marca cada fila como duplicado exacto, posible duplicado, vínculo guardado o
 * nueva. Primero se comprueban los vínculos con movimientos; después la clave
 * exacta y los posibles duplicados; por último, el vínculo con una recurrencia,
 * que no omite la fila: la importa asociada al pago.
 */
export function markCsvDuplicates(
  rows: CsvNormalizedRow[],
  context: CsvDuplicateContext,
): CsvPreviewRow[] {
  const existing = context.movements.filter((movement) => movement.accountId === context.accountId);
  const recurrenceById = new Map(
    context.recurrences.map((recurrence) => [recurrence.id, recurrence]),
  );
  const existingById = new Map(existing.map((movement) => [movement.id, movement]));
  const existingByKey = new Map<string, Movement>();
  for (const movement of existing) {
    const key = exactKey(movement);
    if (key && !existingByKey.has(key)) existingByKey.set(key, movement);
  }
  const links = (context.links ?? []).filter((link) => link.accountId === context.accountId);

  const seenRows = new Set<string>();
  return rows.map((row) => {
    const base: CsvPreviewRow = { ...row, duplicate: null, recurrenceAssociation: null };
    if (!isUsableRow(row)) return base;

    const movementLinked = movementLinkMatch(row, links, existingById);
    if (movementLinked) return { ...base, duplicate: movementLinked };

    const key = exactKey(row);
    if (!key) return base;

    const existingMatch = existingByKey.get(key);
    if (existingMatch) {
      return {
        ...base,
        duplicate: {
          kind: 'exact',
          reason: 'Ya existe un movimiento con la misma fecha, tipo, importe y concepto.',
          movementId: existingMatch.id,
        },
      };
    }

    if (seenRows.has(key)) {
      return {
        ...base,
        duplicate: {
          kind: 'exact',
          reason: 'Otra fila del archivo es idéntica.',
        },
      };
    }
    seenRows.add(key);

    const possible = possibleMatch(row, existing, recurrenceById);
    if (possible) return { ...base, duplicate: possible };

    return {
      ...base,
      recurrenceAssociation: recurrenceLinkMatch(row, links, recurrenceById),
    };
  });
}
