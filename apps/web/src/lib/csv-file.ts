import { parseCsv } from '@akari/domain';

export const MAX_CSV_BYTES = 5 * 1024 * 1024;
export const MAX_CSV_ROWS = 5000;

export class CsvFileError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CsvFileError';
  }
}

/**
 * Lee un CSV en el navegador. Intenta UTF-8 y, si el archivo no es válido,
 * cae a Windows-1252, habitual en las exportaciones bancarias españolas.
 */
export async function readCsvFile(file: File): Promise<string> {
  if (file.size === 0) throw new CsvFileError('El archivo está vacío');
  if (file.size > MAX_CSV_BYTES) {
    throw new CsvFileError('El archivo supera el límite de 5 MB');
  }

  const buffer = await file.arrayBuffer();
  let text: string;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(buffer);
  } catch {
    text = new TextDecoder('windows-1252').decode(buffer);
  }
  text = text.replace(/^\uFEFF/, '');

  const table = parseCsv(text);
  if (table.header.length === 0 || table.rows.length === 0) {
    throw new CsvFileError('El archivo no contiene movimientos');
  }
  if (table.rows.length > MAX_CSV_ROWS) {
    throw new CsvFileError('El archivo supera el límite de 5.000 movimientos');
  }

  return text;
}
