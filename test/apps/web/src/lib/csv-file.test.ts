import { describe, expect, it } from 'vitest';
import { CsvFileError, MAX_CSV_BYTES, readCsvFile } from '@web/lib/csv-file';

function fileFrom(bytes: number[], name = 'extracto.csv'): File {
  return new File([new Uint8Array(bytes)], name, { type: 'text/csv' });
}

describe('readCsvFile', () => {
  it('lee UTF-8 y conserva los acentos', async () => {
    const bytes = Array.from(new TextEncoder().encode('Fecha;Concepto\n01/02/2026;Cafetería'));
    const text = await readCsvFile(fileFrom(bytes));
    expect(text).toContain('Cafetería');
  });

  it('cae a Windows-1252 cuando el archivo no es UTF-8', async () => {
    const bytes = [
      ...Array.from(new TextEncoder().encode('Fecha;Concepto\n01/02/2026;Caf')),
      0xe9,
    ];
    const text = await readCsvFile(fileFrom(bytes));
    expect(text).toContain('Café');
  });

  it('elimina el BOM inicial', async () => {
    const bytes = Array.from(new TextEncoder().encode('\uFEFFFecha;Concepto\n01/02/2026;Compra'));
    const text = await readCsvFile(fileFrom(bytes));
    expect(text.startsWith('Fecha')).toBe(true);
  });

  it('rechaza archivos vacíos', async () => {
    await expect(readCsvFile(fileFrom([]))).rejects.toBeInstanceOf(CsvFileError);
  });

  it('rechaza archivos sin filas de datos', async () => {
    const bytes = Array.from(new TextEncoder().encode('Fecha;Concepto\n'));
    await expect(readCsvFile(fileFrom(bytes))).rejects.toThrow(/no contiene movimientos/);
  });

  it('rechaza archivos por encima del límite de tamaño', async () => {
    const file = fileFrom(Array.from(new TextEncoder().encode('Fecha;Concepto\n01/02/2026;Compra')));
    Object.defineProperty(file, 'size', { value: MAX_CSV_BYTES + 1 });
    await expect(readCsvFile(file)).rejects.toThrow(/5 MB/);
  });

  it('rechaza archivos por encima del límite de filas', async () => {
    const lines = ['Fecha;Concepto;Importe'];
    for (let index = 0; index < 5001; index += 1) {
      lines.push(`01/02/2026;Compra ${index};12,50`);
    }
    const bytes = Array.from(new TextEncoder().encode(lines.join('\n')));
    await expect(readCsvFile(fileFrom(bytes))).rejects.toThrow(/5.000 movimientos/);
  });
});
