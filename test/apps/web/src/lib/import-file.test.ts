import { describe, expect, it, vi } from 'vitest';
import { readMovementFile } from '@web/lib/import-file';

const readSheetMock = vi.hoisted(() => vi.fn());
const xlsxReadMock = vi.hoisted(() => vi.fn());
const sheetToJsonMock = vi.hoisted(() => vi.fn());

vi.mock('read-excel-file/browser', () => ({
  readSheet: readSheetMock,
}));

vi.mock('@e965/xlsx', () => ({
  read: xlsxReadMock,
  utils: { sheet_to_json: sheetToJsonMock },
}));

function csvFile(text: string): File {
  return new File([new TextEncoder().encode(text)], 'extracto.csv', { type: 'text/csv' });
}

describe('readMovementFile', () => {
  it('parsea un CSV y devuelve su tabla', async () => {
    const result = await readMovementFile(
      csvFile('Fecha;Concepto;Importe\n01/02/2026;Compra;12,50'),
    );
    expect(result.kind).toBe('csv');
    expect(result.table.header).toEqual(['Fecha', 'Concepto', 'Importe']);
    expect(result.table.rows[0]?.cells).toEqual(['01/02/2026', 'Compra', '12,50']);
  });

  it('lee un .xlsx con la misma forma de tabla', async () => {
    readSheetMock.mockResolvedValueOnce([
      ['Extracto'],
      ['Fecha', 'Concepto', 'Importe'],
      [new Date('2026-02-01T00:00:00.000Z'), 'Compra', 12.5],
    ]);
    const result = await readMovementFile(
      new File([new Uint8Array([1])], 'extracto.xlsx', {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      }),
    );
    expect(result.kind).toBe('xlsx');
    expect(result.table.rows[0]?.cells).toEqual(['01/02/2026', 'Compra', '12.5']);
  });

  it('lee un .xls con la misma forma de tabla', async () => {
    xlsxReadMock.mockReturnValueOnce({
      SheetNames: ['Extracto'],
      Sheets: { Extracto: {} },
    });
    sheetToJsonMock.mockReturnValueOnce([
      ['Extracto'],
      ['Fecha', 'Concepto', 'Importe'],
      [new Date(2026, 1, 1), 'Compra', 12.5],
    ]);
    const result = await readMovementFile(
      new File([new Uint8Array([1])], 'extracto.xls', { type: 'application/vnd.ms-excel' }),
    );
    expect(result.kind).toBe('xls');
    expect(result.table.rows[0]?.cells).toEqual(['01/02/2026', 'Compra', '12.5']);
  });
});
