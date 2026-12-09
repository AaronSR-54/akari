import { bankCatalog, type BankId } from './banks.js';
import { inferCategoryFromConcept, looksLikeIncomeConcept } from './category-inference.js';
import { parseAmountToMinor, type Currency } from './money.js';
import type { MovementType } from './types.js';

export type CsvDelimiter = ',' | ';' | '\t';
export type CsvDateFormat =
  'DD/MM/YYYY' | 'DD-MM-YYYY' | 'DD.MM.YYYY' | 'YYYY-MM-DD' | 'YYYY/MM/DD';
export type CsvAmountFormat = 'locale' | 'plain';
export type CsvColumnKey = 'date' | 'concept' | 'amount' | 'type' | 'category' | 'currency';

export type CsvMapping = {
  delimiter: CsvDelimiter;
  columns: {
    date: number;
    concept: number;
    amount: number;
    type: number | null;
    category: number | null;
    currency: number | null;
  };
  dateFormat: CsvDateFormat;
  amountFormat: CsvAmountFormat;
};

export type CsvPreset = {
  bankId: BankId;
  name: string;
  delimiter?: CsvDelimiter;
  dateFormat: CsvDateFormat;
  amountFormat: CsvAmountFormat;
  aliases: Record<CsvColumnKey, string[]>;
  /** Columnas que deben aparecer para considerar el preset. */
  requiresAny: string[];
};

export type CsvRow = { cells: string[]; line: number };

export type CsvTable = {
  delimiter: CsvDelimiter;
  header: string[];
  rows: CsvRow[];
};

export type CsvPresetMatch = {
  preset: CsvPreset;
  mapping: CsvMapping;
  score: number;
};

export type CsvInference = {
  /** Coincidencias ordenadas de mayor a menor puntuación. */
  matches: CsvPresetMatch[];
  /** Preset único con la mejor puntuación; `null` si hay empate o no hay coincidencias. */
  best: CsvPresetMatch | null;
  /** Asignación por nombres genéricos cuando no hay un preset único. */
  manual: CsvMapping | null;
};

export type CsvNormalizedRow = {
  line: number;
  date: string | null;
  concept: string;
  amountMinor: number | null;
  currency: string;
  type: MovementType | null;
  category: string;
  error: string | null;
};

export type CsvImportSummary = {
  imported: number;
  skipped: number;
  rejected: number;
};

const BASE_ALIASES: Record<CsvColumnKey, string[]> = {
  date: [
    'fecha',
    'fecha operacion',
    'fecha de operacion',
    'fecha valor',
    'fecha de la operacion',
    'date',
    'completed date',
    'started date',
  ],
  concept: [
    'concepto',
    'descripcion',
    'concepto descripcion',
    'detalle',
    'movimiento',
    'description',
    'note',
  ],
  amount: ['importe', 'importe eur', 'importe euros', 'cantidad', 'amount', 'value'],
  type: [
    'tipo',
    'tipo movimiento',
    'tipo de movimiento',
    'cargo abono',
    'debito credito',
    'tipo operacion',
    'type',
  ],
  category: ['categoria', 'category'],
  currency: ['divisa', 'moneda', 'currency'],
};

function aliases(overrides: Partial<Record<CsvColumnKey, string[]>> = {}) {
  return { ...BASE_ALIASES, ...overrides };
}

/**
 * Presets de cabecera conocidos. Solo se listan bancos cuyo extracto tiene una
 * firma reconocible; el resto de archivos pasan por el mapeo manual.
 */
export const csvPresets: readonly CsvPreset[] = [
  {
    bankId: 'bbva',
    name: 'BBVA',
    dateFormat: 'DD/MM/YYYY',
    amountFormat: 'locale',
    aliases: aliases(),
    requiresAny: ['disponible'],
  },
  {
    bankId: 'santander',
    name: 'Santander',
    dateFormat: 'DD/MM/YYYY',
    amountFormat: 'locale',
    aliases: aliases(),
    requiresAny: ['saldo'],
  },
  {
    bankId: 'caixabank',
    name: 'CaixaBank',
    dateFormat: 'DD/MM/YYYY',
    amountFormat: 'locale',
    aliases: aliases(),
    requiresAny: ['fecha valor'],
  },
  {
    bankId: 'revolut',
    name: 'Revolut',
    delimiter: ',',
    dateFormat: 'YYYY-MM-DD',
    amountFormat: 'plain',
    aliases: aliases({
      date: ['started date', 'completed date'],
      concept: ['description'],
      amount: ['amount'],
      currency: ['currency'],
    }),
    requiresAny: ['started date', 'completed date', 'description'],
  },
  {
    bankId: 'trade-republic',
    name: 'Trade Republic',
    delimiter: ',',
    dateFormat: 'YYYY-MM-DD',
    amountFormat: 'plain',
    aliases: aliases({
      concept: ['note', 'description'],
      amount: ['value', 'amount'],
      type: ['type'],
    }),
    requiresAny: ['note', 'value'],
  },
] as const;

const DELIMITERS: CsvDelimiter[] = [';', ',', '\t'];

/** Minúsculas, sin acentos y con la puntuación convertida en espacios. */
export function normalizeHeader(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function countOutsideQuotes(line: string, delimiter: CsvDelimiter): number {
  let count = 0;
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (char === '"') {
      if (quoted && line[index + 1] === '"') index += 1;
      else quoted = !quoted;
    } else if (!quoted && char === delimiter) {
      count += 1;
    }
  }
  return count;
}

export function detectDelimiter(text: string): CsvDelimiter {
  const firstLine = text
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .find((line) => line.trim());
  if (!firstLine) return ';';

  let best: CsvDelimiter = ';';
  let bestCount = 0;
  for (const delimiter of DELIMITERS) {
    const count = countOutsideQuotes(firstLine, delimiter);
    if (count > bestCount) {
      best = delimiter;
      bestCount = count;
    }
  }
  return best;
}

function tokenize(text: string, delimiter: CsvDelimiter): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];

    if (quoted) {
      if (char === '"') {
        if (text[index + 1] === '"') {
          field += '"';
          index += 1;
        } else {
          quoted = false;
        }
      } else {
        field += char;
      }
      continue;
    }

    if (char === '"') {
      quoted = true;
    } else if (char === delimiter) {
      row.push(field);
      field = '';
    } else if (char === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (char === '\r') {
      // Los saltos CRLF se tratan como un único salto.
      if (text[index + 1] === '\n') index += 1;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += char;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows;
}

function isEmptyRow(row: string[]): boolean {
  return row.every((cell) => cell.trim() === '');
}

/** Convierte el texto de un CSV en cabecera y filas con su número de línea. */
export function parseCsv(text: string): CsvTable {
  const clean = text.replace(/^\uFEFF/, '');
  const delimiter = detectDelimiter(clean);
  const tokenized = tokenize(clean, delimiter);
  const headerIndex = tokenized.findIndex((row) => !isEmptyRow(row));
  if (headerIndex === -1) {
    return { delimiter, header: [], rows: [] };
  }

  const headerRow = tokenized[headerIndex] ?? [];
  const header = headerRow.map((cell) => cell.trim());
  const rows: CsvRow[] = [];
  for (let index = headerIndex + 1; index < tokenized.length; index += 1) {
    const cells = tokenized[index] ?? [];
    if (isEmptyRow(cells)) continue;
    rows.push({ cells, line: index + 1 });
  }

  return { delimiter, header, rows };
}

const HEADER_SCAN_LIMIT = 30;
const CORE_HEADER_KEYS = ['date', 'concept', 'amount'] as const;

/**
 * Localiza la fila de cabecera en una matriz de celdas. Los extractos Excel
 * suelen traer títulos antes de la cabecera; se busca la primera fila con dos
 * alias de fecha/concepto/importe o tres alias de cualquier columna conocida.
 * Si no hay coincidencias, se elige la fila más ancha de las primeras.
 */
export function findHeaderRowIndex(rows: string[][]): number {
  let fallback = -1;
  let fallbackWidth = 0;

  for (let index = 0; index < Math.min(rows.length, HEADER_SCAN_LIMIT); index += 1) {
    const normalized = (rows[index] ?? []).map(normalizeHeader).filter((cell) => cell.length > 0);
    if (normalized.length === 0) continue;
    if (normalized.length > fallbackWidth) {
      fallback = index;
      fallbackWidth = normalized.length;
    }

    const unique = new Set(normalized);
    let core = 0;
    for (const key of CORE_HEADER_KEYS) {
      if (BASE_ALIASES[key].some((alias) => unique.has(normalizeHeader(alias)))) core += 1;
    }
    let total = 0;
    for (const key of Object.keys(BASE_ALIASES) as CsvColumnKey[]) {
      if (BASE_ALIASES[key].some((alias) => unique.has(normalizeHeader(alias)))) total += 1;
    }
    if (core >= 2 || total >= 3) return index;
  }

  return fallback >= 0 ? fallback : 0;
}

function findColumn(header: string[], aliasesForField: string[]): number | null {
  const normalized = header.map(normalizeHeader);
  for (const alias of aliasesForField) {
    const target = normalizeHeader(alias);
    const index = normalized.indexOf(target);
    if (index !== -1) return index;
  }
  return null;
}

function buildMapping(
  header: string[],
  delimiter: CsvDelimiter,
  preset: Pick<CsvPreset, 'aliases' | 'dateFormat' | 'amountFormat'>,
): CsvMapping | null {
  const date = findColumn(header, preset.aliases.date);
  const concept = findColumn(header, preset.aliases.concept);
  const amount = findColumn(header, preset.aliases.amount);
  if (date === null || concept === null || amount === null) return null;

  return {
    delimiter,
    columns: {
      date,
      concept,
      amount,
      type: findColumn(header, preset.aliases.type),
      category: findColumn(header, preset.aliases.category),
      currency: findColumn(header, preset.aliases.currency),
    },
    dateFormat: preset.dateFormat,
    amountFormat: preset.amountFormat,
  };
}

function matchesRequirement(header: string[], requiresAny: string[]): boolean {
  if (requiresAny.length === 0) return true;
  const normalized = new Set(header.map(normalizeHeader));
  return requiresAny.some((value) => normalized.has(normalizeHeader(value)));
}

/** Propone un preset o un mapeo inicial a partir de la cabecera. */
export function inferCsvMapping(header: string[], delimiter: CsvDelimiter = ';'): CsvInference {
  const matches: CsvPresetMatch[] = [];
  for (const preset of csvPresets) {
    if (!matchesRequirement(header, preset.requiresAny)) continue;
    const mapping = buildMapping(header, delimiter, preset);
    if (!mapping) continue;
    const optional =
      (mapping.columns.type !== null ? 1 : 0) +
      (mapping.columns.category !== null ? 1 : 0) +
      (mapping.columns.currency !== null ? 1 : 0);
    matches.push({ preset, mapping, score: 3 + optional });
  }

  matches.sort((a, b) => b.score - a.score || a.preset.name.localeCompare(b.preset.name, 'es'));
  const top = matches[0];
  const tied = matches.filter((match) => match.score === top?.score);
  const best = top && tied.length === 1 ? top : null;

  return {
    matches,
    best,
    manual: buildMapping(header, delimiter, {
      aliases: BASE_ALIASES,
      dateFormat: 'DD/MM/YYYY',
      amountFormat: 'locale',
    }),
  };
}

const INCOME_TOKENS = new Set([
  'ingreso',
  'abono',
  'entrada',
  'credito',
  'c',
  'h',
  'haber',
  'in',
  'income',
]);

const EXPENSE_TOKENS = new Set([
  'gasto',
  'cargo',
  'salida',
  'debito',
  'd',
  'debe',
  'out',
  'expense',
]);

function normalizeToken(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function parseCsvDate(value: string, format: CsvDateFormat): string | null {
  const clean = value.trim().split(/[ T]/)[0];
  if (!clean) return null;

  let year: number;
  let month: number;
  let day: number;

  if (format === 'YYYY-MM-DD' || format === 'YYYY/MM/DD') {
    const match = clean.match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/);
    if (!match) return null;
    [, year, month, day] = match.map(Number) as [number, number, number, number];
  } else {
    const match = clean.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
    if (!match) return null;
    [, day, month, year] = match.map(Number) as [number, number, number, number];
  }

  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function parseCsvAmount(
  value: string,
  currency: Currency,
  format: CsvAmountFormat,
): { amountMinor: number; sign: MovementType | null } | null {
  let clean = value.trim();
  if (!clean) return null;

  let negative = false;
  if (/^\(.*\)$/.test(clean)) {
    negative = true;
    clean = clean.slice(1, -1);
  }
  if (/^[-−]/.test(clean)) {
    negative = true;
    clean = clean.replace(/^[-−]/, '');
  }
  if (/[-−]$/.test(clean)) {
    negative = true;
    clean = clean.replace(/[-−]$/, '');
  }
  let positive = false;
  if (/^\+/.test(clean)) {
    positive = true;
    clean = clean.replace(/^\+/, '');
  }

  let sign: MovementType | null = null;
  const suffix = clean.match(/\s*([DH])$/i);
  if (suffix) {
    sign = (suffix[1] ?? '').toUpperCase() === 'H' ? 'income' : 'expense';
    clean = clean.slice(0, suffix.index);
  } else if (negative) {
    sign = 'expense';
  } else if (positive) {
    sign = 'income';
  }

  clean = clean.replace(/[^\d.,]/g, '');
  if (!clean) return null;

  const hasComma = clean.includes(',');
  const hasDot = clean.includes('.');
  if (hasComma && hasDot) {
    if (format === 'plain') {
      clean = clean.replace(/,/g, '');
    } else {
      clean = clean.replace(/\./g, '').replace(',', '.');
    }
  } else if (hasComma) {
    if (format === 'plain') clean = clean.replace(/,/g, '');
    else clean = clean.replace(',', '.');
  } else if (hasDot && format === 'locale') {
    // En formato español el punto es separador de miles salvo que cierre una
    // parte decimal corta («12.50»), habitual en exportaciones mixtas.
    const parts = clean.split('.');
    const last = parts[parts.length - 1] ?? '';
    if (parts.length > 2 || last.length === 3) clean = clean.replace(/\./g, '');
  }

  const parsed = parseAmountToMinor(clean, currency);
  if (parsed === null) return null;
  return { amountMinor: Math.abs(parsed) * (negative ? -1 : 1), sign };
}

function resolveCategory(value: string, categories: string[], fallback: string): string {
  const target = normalizeHeader(value);
  if (!target) return fallback;
  const match = categories.find((category) => normalizeHeader(category) === target);
  if (match) return match;
  return categories.find((category) => normalizeHeader(category) === 'otros') ?? fallback;
}

/**
 * Convierte las filas del CSV en movimientos normalizados. `currency` es la
 * divisa con la que se interpretan los importes cuando el archivo no la declara.
 */
export function normalizeCsvRows(
  mapping: CsvMapping,
  rows: CsvRow[],
  options: { currency: Currency; categories?: string[] },
): CsvNormalizedRow[] {
  const categories = options.categories ?? [];
  const fallbackCategory =
    categories.find((category) => normalizeHeader(category) === 'otros') ?? 'Otros';
  const column = mapping.columns;
  const valueAt = (cells: string[], index: number | null): string =>
    index === null ? '' : (cells[index] ?? '').trim();

  const parsedAmounts = rows.map(({ cells }) => {
    const declaredCurrency = valueAt(cells, column.currency).toUpperCase();
    const currency = declaredCurrency || options.currency.toUpperCase();
    return {
      currency,
      amount: parseCsvAmount(valueAt(cells, column.amount), currency, mapping.amountFormat),
    };
  });

  /**
   * Un extracto con importes negativos usa el signo como convención: los
   * positivos son ingresos. Solo cuando todas las filas son positivas se
   * recurre al concepto para distinguir un gasto de un ingreso.
   */
  const usesSignedAmounts = parsedAmounts.some(({ amount }) => Boolean(amount?.sign));

  return rows.map(({ cells, line }, index) => {
    const concept = valueAt(cells, column.concept);
    const { currency, amount } = parsedAmounts[index]!;
    const date = parseCsvDate(valueAt(cells, column.date), mapping.dateFormat);
    const typeValue = normalizeToken(valueAt(cells, column.type));
    let type: MovementType | null = null;
    if (INCOME_TOKENS.has(typeValue)) type = 'income';
    else if (EXPENSE_TOKENS.has(typeValue)) type = 'expense';
    else if (amount?.sign) type = amount.sign;
    else if (amount) {
      type = usesSignedAmounts || looksLikeIncomeConcept(concept) ? 'income' : 'expense';
    }

    const rawCategory = valueAt(cells, column.category);
    const incomeCategory =
      type === 'income'
        ? categories.find((category) => normalizeHeader(category) === 'ingresos')
        : undefined;
    const category = rawCategory
      ? resolveCategory(rawCategory, categories, fallbackCategory)
      : (inferCategoryFromConcept(concept, categories, type) ?? incomeCategory ?? fallbackCategory);

    let error: string | null = null;
    if (!concept) error = 'Falta el concepto';
    else if (!date) error = 'La fecha no es válida';
    else if (!amount) error = 'El importe no es válido';

    return {
      line,
      date,
      concept,
      amountMinor: amount ? Math.abs(amount.amountMinor) : null,
      currency,
      type,
      category,
      error,
    };
  });
}

/** Clave de duplicado compartida por la vista previa y la importación. */
export function movementDuplicateKey(entry: {
  date: string;
  type: MovementType;
  amountMinor: number;
  concept: string;
}): string {
  const concept = entry.concept.trim().replace(/\s+/g, ' ').toLowerCase();
  return [entry.date, entry.type, entry.amountMinor, concept].join('|');
}

/** Nombres del catálogo local, útil para resolver la categoría de la vista previa. */
export function csvBankName(bankId: BankId): string {
  return bankCatalog.find((bank) => bank.id === bankId)?.name ?? bankId;
}
