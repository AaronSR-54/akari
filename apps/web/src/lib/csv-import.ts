import { format, parseISO, subDays } from 'date-fns';
import { es } from 'date-fns/locale';
import {
  formatMinor,
  markCsvDuplicates,
  normalizeCsvRows,
  type BankId,
  type CsvDateFormat,
  type CsvImportLink,
  type CsvMapping,
  type CsvNormalizedRow,
  type CsvPreviewRow,
  type CsvRecurrenceAssociation,
  type CsvTable,
  type Movement,
  type Recurrence,
} from '@akari/domain';
import { appNow } from './clock';

export const CSV_DATE_FORMAT_OPTIONS: Array<{ value: CsvDateFormat; label: string }> = [
  { value: 'DD/MM/YYYY', label: 'DD/MM/AAAA' },
  { value: 'DD-MM-YYYY', label: 'DD-MM-AAAA' },
  { value: 'DD.MM.YYYY', label: 'DD.MM.AAAA' },
  { value: 'YYYY-MM-DD', label: 'AAAA-MM-DD' },
  { value: 'YYYY/MM/DD', label: 'AAAA/MM/DD' },
];

export const CSV_AMOUNT_FORMAT_OPTIONS = [
  { value: 'locale', label: '1.234,56 (español)' },
  { value: 'plain', label: '1,234.56 (inglés)' },
];

export const CSV_DELIMITER_OPTIONS = [
  { value: ';', label: 'Punto y coma (;)' },
  { value: ',', label: 'Coma (,)' },
  { value: '\t', label: 'Tabulador' },
];

export type CsvImportPreviewRow = CsvPreviewRow & {
  /** Falso cuando la persona mantiene omitida una fila duplicada. */
  includeDuplicate: boolean;
};

export type CsvPreviewCounts = {
  ready: number;
  duplicates: number;
  possible: number;
  invalid: number;
};

export type CsvRecurrenceOverride = {
  recurrenceId: string;
  linkId?: string;
} | null;

/** Un mapeo es utilizable cuando apunta a fecha, concepto e importe. */
export function isCsvMappingComplete(mapping: CsvMapping | null): mapping is CsvMapping {
  return Boolean(
    mapping &&
    mapping.columns.date >= 0 &&
    mapping.columns.concept >= 0 &&
    mapping.columns.amount >= 0,
  );
}

export function emptyCsvMapping(delimiter: CsvMapping['delimiter']): CsvMapping {
  return {
    delimiter,
    columns: { date: -1, concept: -1, amount: -1, type: null, category: null, currency: null },
    dateFormat: 'DD/MM/YYYY',
    amountFormat: 'locale',
  };
}

/** Mapeo activo del paso de formato: el elegido o uno vacío con el separador. */
export function activeCsvMapping(
  mapping: CsvMapping | null,
  table: CsvTable | null,
): CsvMapping | null {
  if (!table) return null;
  return mapping ?? emptyCsvMapping(table.delimiter);
}

export function csvColumnValue(
  mapping: CsvMapping | null,
  key: 'date' | 'concept' | 'amount',
): string {
  const value = mapping?.columns[key] ?? -1;
  return value >= 0 ? String(value) : '';
}

export function csvOptionalColumnValue(
  mapping: CsvMapping | null,
  key: 'type' | 'category' | 'currency',
): string {
  const value = mapping?.columns[key];
  return value === null || value === undefined ? '' : String(value);
}

export function csvMappingWithColumn(
  mapping: CsvMapping,
  key: 'date' | 'concept' | 'amount',
  value: string,
): CsvMapping {
  return {
    ...mapping,
    columns: { ...mapping.columns, [key]: value === '' ? -1 : Number(value) },
  };
}

export function csvMappingWithOptionalColumn(
  mapping: CsvMapping,
  key: 'type' | 'category' | 'currency',
  value: string,
): CsvMapping {
  return {
    ...mapping,
    columns: { ...mapping.columns, [key]: value === '' ? null : Number(value) },
  };
}

/** Filas normalizadas con las categorías elegidas a mano. */
export function buildCsvBasePreview({
  mapping,
  table,
  currency,
  categories,
  categoryOverrides,
}: {
  mapping: CsvMapping;
  table: CsvTable;
  currency: string;
  categories: string[];
  categoryOverrides: Record<number, string>;
}): CsvNormalizedRow[] {
  const rows = normalizeCsvRows(mapping, table.rows, { currency, categories });
  if (Object.keys(categoryOverrides).length === 0) return rows;
  return rows.map((row) => {
    const category = categoryOverrides[row.line];
    return category ? { ...row, category } : row;
  });
}

/**
 * Cruza las filas con movimientos y recurrencias, aplica los vínculos manuales
 * y decide si cada duplicado se incluye.
 */
export function buildCsvPreviewRows({
  rows,
  accountId,
  movements,
  recurrences,
  links,
  includedDuplicates,
  recurrenceOverrides,
}: {
  rows: CsvNormalizedRow[];
  accountId: string;
  movements: Movement[];
  recurrences: Recurrence[];
  links: CsvImportLink[];
  includedDuplicates: Record<number, boolean>;
  recurrenceOverrides: Record<number, CsvRecurrenceOverride>;
}): CsvImportPreviewRow[] {
  const marked = markCsvDuplicates(rows, { accountId, movements, recurrences, links });
  return marked.map((row) => {
    const override = recurrenceOverrides[row.line];
    let recurrenceAssociation: CsvRecurrenceAssociation | null = row.recurrenceAssociation;
    if (override !== undefined) {
      const recurrence = override
        ? recurrences.find((item) => item.id === override.recurrenceId)
        : undefined;
      recurrenceAssociation = recurrence
        ? {
            recurrence,
            linkId: override?.linkId,
            source: 'manual',
            reason: `Se importará en «${recurrence.concept}».`,
          }
        : null;
    }
    return {
      ...row,
      recurrenceAssociation,
      includeDuplicate: row.duplicate ? Boolean(includedDuplicates[row.line]) : true,
    };
  });
}

/** Conteo de la cabecera: listos, duplicados omitidos, posibles y errores. */
export function countCsvPreviewRows(rows: CsvImportPreviewRow[]): CsvPreviewCounts {
  let ready = 0;
  let duplicates = 0;
  let possible = 0;
  let invalid = 0;
  for (const row of rows) {
    if (row.error || !row.date || row.type === null || row.amountMinor === null) {
      invalid += 1;
      continue;
    }
    if (row.duplicate && !row.includeDuplicate) {
      if (row.duplicate.kind === 'possible') possible += 1;
      else duplicates += 1;
      continue;
    }
    ready += 1;
  }
  return { ready, duplicates, possible, invalid };
}

/** Filas que consume `importMovements`, sin los campos de la vista previa. */
export function csvImportRows(rows: CsvImportPreviewRow[]) {
  return rows.map(({ duplicate, includeDuplicate, recurrenceAssociation, ...row }) => ({
    ...row,
    recurrenceId: recurrenceAssociation?.recurrence.id ?? null,
    allowDuplicate: Boolean(duplicate) && includeDuplicate,
    skip: Boolean(duplicate) && !includeDuplicate,
  }));
}

/** Identificador estable de un mapeo guardado. */
export function csvProfileId(label: string, bankId?: BankId): string {
  const slug = label
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return bankId ? `bank:${bankId}` : `custom:${slug || 'perfil'}`;
}

/** Importe de una fila de la vista previa, con signo cuando el tipo lo permite. */
export function csvPreviewAmountLabel(row: CsvImportPreviewRow): string {
  if (row.amountMinor === null) return '—';
  const value = row.type === 'expense' ? -Math.abs(row.amountMinor) : row.amountMinor;
  return formatMinor(value, row.currency, { signed: Boolean(row.type) });
}

/**
 * Reserva a la columna del importe solo el ancho del importe más largo del día,
 * para que el concepto pueda truncarse sin desbordar la fila.
 */
export function csvPreviewAmountColumnWidth(rows: CsvImportPreviewRow[]): string {
  const longest = rows.reduce((max, row) => Math.max(max, csvPreviewAmountLabel(row).length), 0);
  return `calc(${longest + 2}ch + 2rem)`;
}

/** Filas visibles de la vista previa: fecha descendente y tope por modo. */
export function csvVisiblePreviewRows(
  rows: CsvImportPreviewRow[],
  compact = false,
): CsvImportPreviewRow[] {
  const limit = compact ? 20 : 500;
  return [...rows]
    .sort((a, b) => {
      if (a.date === b.date) return 0;
      if (!a.date) return 1;
      if (!b.date) return -1;
      return b.date.localeCompare(a.date);
    })
    .slice(0, limit);
}

/** Agrupa las filas visibles por fecha conservando el orden. */
export function csvGroupPreviewRows(
  rows: CsvImportPreviewRow[],
): Array<[string, CsvImportPreviewRow[]]> {
  const byDate = new Map<string, CsvImportPreviewRow[]>();
  for (const row of rows) {
    const key = row.date ?? '';
    const group = byDate.get(key);
    if (group) group.push(row);
    else byDate.set(key, [row]);
  }
  return [...byDate.entries()];
}

/** Etiqueta del grupo de día: Hoy, Ayer o la fecha corta. */
export function csvPreviewDayLabel(date: string, now = appNow()): string {
  if (!date) return 'Sin fecha';
  const todayKey = format(now, 'yyyy-MM-dd');
  if (date === todayKey) return 'Hoy';
  if (date === format(subDays(now, 1), 'yyyy-MM-dd')) return 'Ayer';
  const label = format(parseISO(date), 'EEE d MMM', { locale: es });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

/** Opciones de categoría de una fila, añadiendo la actual si no está en el catálogo. */
export function csvRowCategoryOptions(
  options: Array<{ value: string; label: string }>,
  currentCategory: string,
): Array<{ value: string; label: string }> {
  return options.some((option) => option.value === currentCategory)
    ? options
    : [...options, { value: currentCategory, label: currentCategory }];
}

/** Etiqueta del estado de duplicado de una fila. */
export function csvDuplicateLabel(duplicate: CsvImportPreviewRow['duplicate']): string {
  if (duplicate?.kind === 'linked') return 'Asociado a un gasto';
  if (duplicate?.kind === 'exact') return 'Duplicado exacto';
  return 'Posible duplicado';
}
