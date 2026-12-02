import { describe, expect, it, vi } from 'vitest';
import {
  cellToText,
  isLegacySpreadsheetFile,
  isSpreadsheetFile,
  readSpreadsheetFile,
  sheetToCsvTable,
  spreadsheetKind,
  type SpreadsheetCell,
} from '@web/lib/spreadsheet';
import { MAX_CSV_BYTES } from '@web/lib/csv-file';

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

function xlsxFile(size = 100): File {
  return new File([new Uint8Array(size)], 'extracto.xlsx', {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}

function xlsFile(size = 100): File {
  return new File([new Uint8Array(size)], 'extracto.xls', {
    type: 'application/vnd.ms-excel',
  });
}

describe('cellToText', () => {
  it('formatea las fechas de Excel con componentes UTC', () => {
    expect(cellToText(new Date('2026-02-01T00:00:00.000Z'))).toBe('01/02/2026');
  });

  it('convierte números y booleanos sin inventar separadores de miles', () => {
    expect(cellToText(-12.5)).toBe('-12.5');
    expect(cellToText(2000)).toBe('2000');
    expect(cellToText(true)).toBe('true');
  });

  it('trata nulos y cadenas con espacios', () => {
    expect(cellToText(null)).toBe('');
    expect(cellToText(undefined)).toBe('');
    expect(cellToText('  Compra  ')).toBe('Compra');
  });
});

describe('sheetToCsvTable', () => {
  it('se salta las filas de título y convierte fechas y números', () => {
    const table = sheetToCsvTable([
      ['Extracto de cuenta'],
      ['Cuenta: ES91 2100 0418 4502 0005 1332'],
      ['Fecha', 'Concepto', 'Importe', 'Tipo', 'Saldo'],
      [new Date('2026-02-01T00:00:00.000Z'), 'Compra supermercado', -12.5, 'Cargo', 100],
      [new Date('2026-02-02T00:00:00.000Z'), 'Nómina', 2000, 'Abono', 2100],
    ]);

    expect(table.delimiter).toBe(';');
    expect(table.header).toEqual(['Fecha', 'Concepto', 'Importe', 'Tipo', 'Saldo']);
    expect(table.rows).toHaveLength(2);
    expect(table.rows[0]).toEqual({
      line: 4,
      cells: ['01/02/2026', 'Compra supermercado', '-12.5', 'Cargo', '100'],
    });
    expect(table.rows[1]?.cells[1]).toBe('Nómina');
  });

  it('recorta las columnas vacías de la derecha y omite filas vacías', () => {
    const table = sheetToCsvTable([
      ['Fecha', 'Concepto', 'Importe', null, null],
      [new Date('2026-02-01T00:00:00.000Z'), 'Compra', 12.5, null, null],
      [null, null, null, null, null],
    ]);

    expect(table.header).toEqual(['Fecha', 'Concepto', 'Importe']);
    expect(table.rows).toHaveLength(1);
    expect(table.rows[0]?.cells).toEqual(['01/02/2026', 'Compra', '12.5']);
  });

  it('mantiene un mapeo manual posible cuando no reconoce la cabecera', () => {
    const table = sheetToCsvTable([
      ['Día', 'Detalle', 'Cantidad'],
      ['01/02/2026', 'Compra', 12.5],
    ]);

    expect(table.header).toEqual(['Día', 'Detalle', 'Cantidad']);
    expect(table.rows).toHaveLength(1);
  });
});

describe('detección de formato', () => {
  it('reconoce .xlsx y .xls por extensión o MIME y descarta CSV', () => {
    expect(isSpreadsheetFile(xlsxFile())).toBe(true);
    expect(isSpreadsheetFile(xlsFile())).toBe(true);
    expect(spreadsheetKind(xlsxFile())).toBe('xlsx');
    expect(spreadsheetKind(xlsFile())).toBe('xls');
    expect(
      spreadsheetKind(
        new File(['x'], 'extracto', {
          type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        }),
      ),
    ).toBe('xlsx');
    expect(
      spreadsheetKind(new File(['x'], 'extracto', { type: 'application/vnd.ms-excel' })),
    ).toBe('xls');
    expect(isLegacySpreadsheetFile(xlsFile())).toBe(true);
    expect(isSpreadsheetFile(new File(['x'], 'extracto.csv', { type: 'text/csv' }))).toBe(false);
    expect(spreadsheetKind(new File(['x'], 'extracto.csv', { type: 'text/csv' }))).toBeNull();
  });
});

describe('readSpreadsheetFile', () => {
  it('lee la primera hoja y devuelve una tabla CSV', async () => {
    readSheetMock.mockResolvedValueOnce([
      ['Extracto de cuenta'],
      ['Fecha', 'Concepto', 'Importe'],
      [new Date('2026-02-01T00:00:00.000Z'), 'Compra', 12.5],
    ]);

    const table = await readSpreadsheetFile(xlsxFile());
    expect(readSheetMock).toHaveBeenCalledTimes(1);
    expect(table.header).toEqual(['Fecha', 'Concepto', 'Importe']);
    expect(table.rows[0]?.cells).toEqual(['01/02/2026', 'Compra', '12.5']);
  });

  it('rechaza archivos vacíos, demasiado grandes o dañados', async () => {
    await expect(readSpreadsheetFile(xlsxFile(0))).rejects.toThrow(/vacío/);

    const big = xlsxFile();
    Object.defineProperty(big, 'size', { value: MAX_CSV_BYTES + 1 });
    await expect(readSpreadsheetFile(big)).rejects.toThrow(/5 MB/);

    readSheetMock.mockRejectedValueOnce(new Error('boom'));
    await expect(readSpreadsheetFile(xlsxFile())).rejects.toThrow(/no esté dañado/);
  });

  it('rechaza hojas sin movimientos o por encima del límite de filas', async () => {
    readSheetMock.mockResolvedValueOnce([['Extracto de cuenta']]);
    await expect(readSpreadsheetFile(xlsxFile())).rejects.toThrow(/no contiene movimientos/);

    const header = ['Fecha', 'Concepto', 'Importe'];
    const rows: SpreadsheetCell[][] = [header];
    for (let index = 0; index < 5001; index += 1) {
      rows.push([new Date('2026-02-01T00:00:00.000Z'), `Compra ${index}`, 12.5]);
    }
    readSheetMock.mockResolvedValueOnce(rows);
    await expect(readSpreadsheetFile(xlsxFile())).rejects.toThrow(/5.000 movimientos/);
  });

  it('lee un .xls y normaliza sus fechas locales a UTC', async () => {
    xlsxReadMock.mockReturnValueOnce({
      SheetNames: ['Extracto'],
      Sheets: { Extracto: {} },
    });
    sheetToJsonMock.mockReturnValueOnce([
      ['Extracto de cuenta'],
      ['Fecha', 'Concepto', 'Importe'],
      [new Date(2026, 1, 1), 'Compra supermercado', -12.5],
    ]);

    const table = await readSpreadsheetFile(xlsFile());
    expect(xlsxReadMock).toHaveBeenCalledTimes(1);
    expect(table.header).toEqual(['Fecha', 'Concepto', 'Importe']);
    expect(table.rows[0]?.cells).toEqual(['01/02/2026', 'Compra supermercado', '-12.5']);
  });

  it('rechaza un .xls dañado o sin hojas', async () => {
    xlsxReadMock.mockImplementationOnce(() => {
      throw new Error('boom');
    });
    await expect(readSpreadsheetFile(xlsFile())).rejects.toThrow(/no esté dañado/);

    xlsxReadMock.mockReturnValueOnce({ SheetNames: [], Sheets: {} });
    await expect(readSpreadsheetFile(xlsFile())).rejects.toThrow(/no esté dañado/);
  });
});
