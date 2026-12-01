import { parseCsv, type CsvTable } from '@akari/domain';
import { readCsvFile } from './csv-file';
import { readSpreadsheetFile, spreadsheetKind } from './spreadsheet';

export type MovementFileKind = 'csv' | 'xlsx' | 'xls';

export type MovementFile = {
  table: CsvTable;
  kind: MovementFileKind;
};

/**
 * Lee el extracto que elige la persona. Los `.xlsx` y `.xls` se convierten a
 * la misma `CsvTable` que usa el resto del flujo; el resto se trata como CSV.
 */
export async function readMovementFile(file: File): Promise<MovementFile> {
  const kind = spreadsheetKind(file);
  if (kind) {
    return { table: await readSpreadsheetFile(file), kind };
  }
  return { table: parseCsv(await readCsvFile(file)), kind: 'csv' };
}
