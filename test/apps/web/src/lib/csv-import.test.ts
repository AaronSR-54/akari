import { describe, expect, it } from 'vitest';
import type { CsvMapping, CsvNormalizedRow, Recurrence } from '@akari/domain';
import {
  activeCsvMapping,
  buildCsvBasePreview,
  buildCsvPreviewRows,
  countCsvPreviewRows,
  csvColumnValue,
  csvDuplicateLabel,
  csvGroupPreviewRows,
  csvImportRows,
  csvMappingWithColumn,
  csvMappingWithOptionalColumn,
  csvOptionalColumnValue,
  csvPreviewAmountColumnWidth,
  csvPreviewAmountLabel,
  csvPreviewDayLabel,
  csvProfileId,
  csvRowCategoryOptions,
  csvVisiblePreviewRows,
  emptyCsvMapping,
  isCsvMappingComplete,
  type CsvImportPreviewRow,
} from '@web/lib/csv-import';

const mapping: CsvMapping = {
  delimiter: ';',
  columns: { date: 0, concept: 1, amount: 2, type: null, category: null, currency: null },
  dateFormat: 'YYYY-MM-DD',
  amountFormat: 'locale',
};

function row(overrides: Partial<CsvImportPreviewRow> = {}): CsvImportPreviewRow {
  return {
    line: 1,
    date: '2026-11-29',
    concept: 'Compra',
    amountMinor: 1299,
    currency: 'EUR',
    type: 'expense',
    category: 'Otros',
    error: null,
    duplicate: null,
    recurrenceAssociation: null,
    includeDuplicate: true,
    ...overrides,
  };
}

function normalized(overrides: Partial<CsvNormalizedRow> = {}): CsvNormalizedRow {
  return {
    line: 1,
    date: '2026-11-29',
    concept: 'Compra',
    amountMinor: 1299,
    currency: 'EUR',
    type: 'expense',
    category: 'Otros',
    error: null,
    ...overrides,
  };
}

const recurrence: Recurrence = {
  id: 'rec-1',
  accountId: 'acc-1',
  type: 'expense',
  amountMinor: 1299,
  currency: 'EUR',
  concept: 'Vídeo',
  category: 'Suscripciones',
  frequency: 'monthly',
  nextDate: '2026-12-01',
  createdAt: '2026-01-01T00:00:00.000Z',
};

describe('mapeo CSV', () => {
  it('solo considera completo un mapeo con fecha, concepto e importe', () => {
    expect(isCsvMappingComplete(mapping)).toBe(true);
    expect(isCsvMappingComplete(null)).toBe(false);
    expect(
      isCsvMappingComplete({
        ...mapping,
        columns: { ...mapping.columns, concept: -1 },
      }),
    ).toBe(false);
  });

  it('crea un mapeo vacío con el separador y lo devuelve como activo', () => {
    const empty = emptyCsvMapping(',');
    expect(empty.delimiter).toBe(',');
    expect(empty.columns.date).toBe(-1);
    expect(empty.columns.type).toBeNull();
    expect(activeCsvMapping(null, { delimiter: '\t', header: [], rows: [] })?.delimiter).toBe('\t');
    expect(activeCsvMapping(mapping, { delimiter: ';', header: [], rows: [] })).toBe(mapping);
    expect(activeCsvMapping(mapping, null)).toBeNull();
  });

  it('lee y actualiza columnas obligatorias y opcionales', () => {
    expect(csvColumnValue(mapping, 'date')).toBe('0');
    expect(csvColumnValue({ ...mapping, columns: { ...mapping.columns, date: -1 } }, 'date')).toBe('');
    expect(csvOptionalColumnValue(mapping, 'type')).toBe('');
    expect(
      csvOptionalColumnValue(
        { ...mapping, columns: { ...mapping.columns, type: 3 } },
        'type',
      ),
    ).toBe('3');

    const withType = csvMappingWithOptionalColumn(mapping, 'type', '3');
    expect(withType.columns.type).toBe(3);
    expect(csvMappingWithOptionalColumn(withType, 'type', '').columns.type).toBeNull();
    expect(csvMappingWithColumn(mapping, 'date', '4').columns.date).toBe(4);
    expect(csvMappingWithColumn(mapping, 'date', '').columns.date).toBe(-1);
  });

  it('genera un id estable por banco o por nombre', () => {
    expect(csvProfileId('Mi banco', 'santander')).toBe('bank:santander');
    expect(csvProfileId('Mi banco')).toBe('custom:mi-banco');
    expect(csvProfileId('  ')).toBe('custom:perfil');
  });
});

describe('vista previa CSV', () => {
  it('normaliza las filas y aplica la categoría elegida a mano', () => {
    const table = {
      delimiter: ';' as const,
      header: ['Fecha', 'Concepto', 'Importe'],
      rows: [
        { line: 1, cells: ['2026-11-29', 'Cine', '12,99'] },
        { line: 2, cells: ['2026-11-28', 'Cena', '20,00'] },
      ],
    };
    const rows = buildCsvBasePreview({
      mapping,
      table,
      currency: 'EUR',
      categories: ['Otros', 'Ocio'],
      categoryOverrides: { 1: 'Ocio' },
    });
    expect(rows).toHaveLength(2);
    expect(rows[0]?.category).toBe('Ocio');
    expect(rows[1]?.category).not.toBe('Ocio');
  });

  it('aplica vínculos manuales y el estado de duplicado omitido', () => {
    const preview = buildCsvPreviewRows({
      rows: [normalized()],
      accountId: 'acc-1',
      movements: [],
      recurrences: [recurrence],
      links: [],
      includedDuplicates: {},
      recurrenceOverrides: { 1: { recurrenceId: 'rec-1', linkId: 'link-1' } },
    });

    expect(preview[0]?.recurrenceAssociation?.recurrence.id).toBe('rec-1');
    expect(preview[0]?.recurrenceAssociation?.source).toBe('manual');
    expect(preview[0]?.recurrenceAssociation?.linkId).toBe('link-1');
    expect(preview[0]?.includeDuplicate).toBe(true);
  });

  it('cuenta listos, duplicados, posibles y errores', () => {
    const counts = countCsvPreviewRows([
      row({ line: 1 }),
      row({ line: 2, error: 'Fecha no válida' }),
      row({
        line: 3,
        duplicate: { kind: 'exact', reason: 'Ya existe' } as CsvImportPreviewRow['duplicate'],
        includeDuplicate: false,
      }),
      row({
        line: 4,
        duplicate: { kind: 'possible', reason: 'Parece repetido' } as CsvImportPreviewRow['duplicate'],
        includeDuplicate: false,
      }),
      row({
        line: 5,
        duplicate: { kind: 'exact', reason: 'Ya existe' } as CsvImportPreviewRow['duplicate'],
        includeDuplicate: true,
      }),
    ]);

    expect(counts).toEqual({ ready: 2, duplicates: 1, possible: 1, invalid: 1 });
  });

  it('prepara las filas para importMovements', () => {
    const rows = csvImportRows([
      row({ line: 1 }),
      row({
        line: 2,
        duplicate: { kind: 'possible', reason: 'Parece repetido' } as CsvImportPreviewRow['duplicate'],
        includeDuplicate: false,
      }),
    ]);

    expect(rows[0]!).toMatchObject({ recurrenceId: null, allowDuplicate: false, skip: false });
    expect(rows[1]!).toMatchObject({ recurrenceId: null, allowDuplicate: false, skip: true });
    expect('duplicate' in rows[0]!).toBe(false);
  });

  it('ordena por fecha descendente y recorta según el modo', () => {
    const rows = [
      row({ line: 1, date: '2026-11-27' }),
      row({ line: 2, date: '2026-11-29' }),
      row({ line: 3, date: null }),
      ...Array.from({ length: 25 }, (_, index) =>
        row({ line: 10 + index, date: '2026-11-20' }),
      ),
    ];

    expect(csvVisiblePreviewRows(rows).map((item) => item.line).slice(0, 3)).toEqual([2, 1, 10]);
    expect(csvVisiblePreviewRows(rows, true)).toHaveLength(20);
  });

  it('agrupa por fecha conservando el orden y etiqueta Hoy y Ayer', () => {
    const groups = csvGroupPreviewRows([
      row({ line: 1, date: '2026-11-29' }),
      row({ line: 2, date: '2026-11-29' }),
      row({ line: 3, date: '2026-11-28' }),
    ]);
    expect(groups.map(([date, items]) => [date, items.length])).toEqual([
      ['2026-11-29', 2],
      ['2026-11-28', 1],
    ]);

    const now = new Date('2026-11-29T12:00:00');
    expect(csvPreviewDayLabel('2026-11-29', now)).toBe('Hoy');
    expect(csvPreviewDayLabel('2026-11-28', now)).toBe('Ayer');
    expect(csvPreviewDayLabel('', now)).toBe('Sin fecha');
    expect(csvPreviewDayLabel('2026-11-20', now)).toMatch(/^Vie 20 nov/);
  });

  it('formatea el importe con signo y reserva su ancho', () => {
    const label = csvPreviewAmountLabel(row());
    expect(label).toContain('12,99');
    expect(csvPreviewAmountLabel(row({ amountMinor: null }))).toBe('—');
    expect(csvPreviewAmountColumnWidth([row()])).toMatch(/^calc\(\d+ch \+ 2rem\)$/);
  });

  it('añade la categoría actual a las opciones y etiqueta los duplicados', () => {
    const options = [{ value: 'Otros', label: 'Otros' }];
    expect(csvRowCategoryOptions(options, 'Otros')).toBe(options);
    expect(csvRowCategoryOptions(options, 'Ocio')).toEqual([
      { value: 'Otros', label: 'Otros' },
      { value: 'Ocio', label: 'Ocio' },
    ]);

    expect(csvDuplicateLabel(null)).toBe('Posible duplicado');
    expect(csvDuplicateLabel({ kind: 'exact', reason: 'mismo importe' })).toBe('Duplicado exacto');
    expect(csvDuplicateLabel({ kind: 'linked', reason: 'ya asociado', linkId: 'l-1' })).toBe(
      'Asociado a un gasto',
    );
  });
});
