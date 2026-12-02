import { findHeaderRowIndex, type CsvRow, type CsvTable } from '@akari/domain';
import type { CellValue } from 'read-excel-file/browser';
import { CsvFileError, MAX_CSV_BYTES, MAX_CSV_ROWS } from './csv-file';

export const SPREADSHEET_MIME =
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
export const LEGACY_SPREADSHEET_MIME = 'application/vnd.ms-excel';

export type SpreadsheetCell = CellValue | null;
export type SpreadsheetKind = 'xlsx' | 'xls';

/** Distingue `.xlsx` de `.xls` por extensión o MIME. */
export function spreadsheetKind(file: File): SpreadsheetKind | null {
  const name = file.name.toLowerCase();
  if (name.endsWith('.xlsx') || file.type === SPREADSHEET_MIME) return 'xlsx';
  if (name.endsWith('.xls') || file.type === LEGACY_SPREADSHEET_MIME) return 'xls';
  return null;
}

export function isSpreadsheetFile(file: File): boolean {
  return spreadsheetKind(file) !== null;
}

export function isLegacySpreadsheetFile(file: File): boolean {
  return spreadsheetKind(file) === 'xls';
}

/**
 * Convierte una celda de Excel a texto. Las fechas de `.xlsx` llegan como
 * `Date` a medianoche UTC; las de `.xls` se normalizan en `readLegacySpreadsheetFile`
 * para que ambos caminos compartan esta conversión sin desplazar el día.
 */
export function cellToText(value: SpreadsheetCell | undefined): string {
  if (value === null || value === undefined) return '';
  if (value instanceof Date) {
    const year = value.getUTCFullYear();
    const month = String(value.getUTCMonth() + 1).padStart(2, '0');
    const day = String(value.getUTCDate()).padStart(2, '0');
    return `${day}/${month}/${year}`;
  }
  if (typeof value === 'number') {
    return Number.isFinite(value) ? String(value) : '';
  }
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  return String(value).trim();
}

/** SheetJS devuelve las fechas a medianoche local; las pasamos a medianoche UTC. */
function normalizeLegacyCell(value: SpreadsheetCell): SpreadsheetCell {
  if (value instanceof Date) {
    return new Date(Date.UTC(value.getFullYear(), value.getMonth(), value.getDate()));
  }
  return value;
}

/**
 * Convierte una matriz de celdas de Excel en la misma tabla que produce el
 * parser CSV: cabecera, filas con su número de línea y separador neutro.
 */
export function sheetToCsvTable(rows: SpreadsheetCell[][]): CsvTable {
  const textRows = rows.map((row) => (row ?? []).map((cell) => cellToText(cell)));
  const headerIndex = findHeaderRowIndex(textRows);
  const headerRow = textRows[headerIndex] ?? [];

  const dataRows: CsvRow[] = [];
  for (let index = headerIndex + 1; index < textRows.length; index += 1) {
    const cells = textRows[index] ?? [];
    if (cells.every((cell) => cell.trim() === '')) continue;
    dataRows.push({ cells, line: index + 1 });
  }

  let width = 0;
  for (const cells of [headerRow, ...dataRows.map((row) => row.cells)]) {
    for (let index = 0; index < cells.length; index += 1) {
      if ((cells[index] ?? '').trim() !== '') width = Math.max(width, index + 1);
    }
  }

  const header = headerRow.slice(0, width).map((cell) => cell.trim());
  return {
    delimiter: ';',
    header,
    rows: dataRows.map((row) => ({ cells: row.cells.slice(0, width), line: row.line })),
  };
}

function validateFileSize(file: File): void {
  if (file.size === 0) throw new CsvFileError('El archivo está vacío');
  if (file.size > MAX_CSV_BYTES) {
    throw new CsvFileError('El archivo supera el límite de 5 MB');
  }
}

function validateTable(table: CsvTable): CsvTable {
  if (table.header.length === 0 || table.rows.length === 0) {
    throw new CsvFileError('El archivo no contiene movimientos');
  }
  if (table.rows.length > MAX_CSV_ROWS) {
    throw new CsvFileError('El archivo supera el límite de 5.000 movimientos');
  }
  return table;
}

/** `.xlsx` con `read-excel-file`, que lee el libro en un Web Worker interno. */
async function readXlsxFile(file: File): Promise<CsvTable> {
  validateFileSize(file);

  let data: SpreadsheetCell[][];
  try {
    const { readSheet } = await import('read-excel-file/browser');
    data = await readSheet(file);
  } catch {
    throw new CsvFileError(
      'No se ha podido leer el archivo Excel. Comprueba que no esté dañado.',
    );
  }

  return validateTable(sheetToCsvTable(data));
}

/** `.xls` (BIFF 97-2003) con SheetJS, importado solo cuando hace falta. */
async function readLegacySpreadsheetFile(file: File): Promise<CsvTable> {
  validateFileSize(file);

  let data: SpreadsheetCell[][];
  try {
    const XLSX = await import('@e965/xlsx');
    const workbook = XLSX.read(await file.arrayBuffer(), { type: 'array', cellDates: true });
    const sheetName = workbook.SheetNames[0];
    const sheet = sheetName ? workbook.Sheets[sheetName] : undefined;
    if (!sheet) throw new Error('El libro no tiene hojas');

    const rows = XLSX.utils.sheet_to_json(sheet, {
      header: 1,
      raw: true,
      defval: null,
      blankrows: true,
    }) as unknown as SpreadsheetCell[][];
    data = rows.map((row) => row.map(normalizeLegacyCell));
  } catch {
    throw new CsvFileError(
      'No se ha podido leer el archivo Excel. Comprueba que no esté dañado.',
    );
  }

  return validateTable(sheetToCsvTable(data));
}

/** Lee la primera hoja de un `.xlsx` o `.xls` en el navegador. */
export async function readSpreadsheetFile(file: File): Promise<CsvTable> {
  const kind = spreadsheetKind(file);
  if (!kind) throw new CsvFileError('El archivo no es un Excel válido');
  return kind === 'xls' ? readLegacySpreadsheetFile(file) : readXlsxFile(file);
}
