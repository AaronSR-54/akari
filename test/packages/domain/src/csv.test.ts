import { describe, expect, it } from 'vitest';
import {
  detectDelimiter,
  findHeaderRowIndex,
  inferCsvMapping,
  normalizeCsvRows,
  parseCsv,
  type CsvMapping,
  type CsvNormalizedRow,
} from '@domain/csv.js';

function firstRow(...args: Parameters<typeof normalizeCsvRows>): CsvNormalizedRow {
  return normalizeCsvRows(...args)[0]!;
}

const categories = ['Alimentación', 'Vivienda', 'Transporte', 'Otros'];
const fullCategories = [
  'Alimentación',
  'Vivienda',
  'Transporte',
  'Ocio',
  'Compras',
  'Suscripciones',
  'Salud',
  'Ingresos',
  'Plazos',
  'Otros',
];

describe('parseCsv', () => {
  it('detecta el punto y coma y respeta las comillas con separadores dentro', () => {
    const table = parseCsv('Fecha;Concepto;Importe\n01/02/2026;"Compra; grande";-12,50');
    expect(table.delimiter).toBe(';');
    expect(table.header).toEqual(['Fecha', 'Concepto', 'Importe']);
    expect(table.rows).toHaveLength(1);
    expect(table.rows[0]!.cells).toEqual(['01/02/2026', 'Compra; grande', '-12,50']);
  });

  it('respeta los saltos de línea dentro de un campo entrecomillado', () => {
    const table = parseCsv('Fecha,Concepto,Importe\n01/02/2026,"Compra\nonline",-12.50');
    expect(table.delimiter).toBe(',');
    expect(table.rows[0]!.cells[1]).toBe('Compra\nonline');
  });

  it('detecta el tabulador', () => {
    const table = parseCsv('Fecha\tConcepto\tImporte\n01/02/2026\tCompra\t-12,50');
    expect(table.delimiter).toBe('\t');
    expect(table.header).toEqual(['Fecha', 'Concepto', 'Importe']);
  });

  it('deshace las comillas dobles escapadas', () => {
    const table = parseCsv('Fecha;Concepto;Importe\n01/02/2026;"Compra ""especial""";-12,50');
    expect(table.rows[0]!.cells[1]).toBe('Compra "especial"');
  });

  it('ignora el BOM y las líneas vacías', () => {
    const table = parseCsv('\uFEFFFecha;Concepto;Importe\n\n01/02/2026;Compra;-12,50\n\n');
    expect(table.header).toEqual(['Fecha', 'Concepto', 'Importe']);
    expect(table.rows).toHaveLength(1);
    expect(table.rows[0]!.line).toBe(3);
  });

  it('devuelve una tabla vacía para un archivo sin filas', () => {
    const table = parseCsv('');
    expect(table.header).toEqual([]);
    expect(table.rows).toEqual([]);
  });

  it('separa correctamente campos vacíos entre separadores', () => {
    const table = parseCsv('a;b;c\n1;;3');
    expect(table.rows[0]!.cells).toEqual(['1', '', '3']);
  });
});

describe('detectDelimiter', () => {
  it('prefiere el punto y coma cuando la coma es decimal', () => {
    expect(detectDelimiter('Fecha;Concepto;Importe\n01/02/2026;Compra;12,50')).toBe(';');
  });
});

describe('findHeaderRowIndex', () => {
  it('se salta las filas de título de un extracto Excel', () => {
    const rows = [
      ['Extracto de cuenta'],
      ['Cuenta: ES91 2100 0418 4502 0005 1332'],
      ['Fecha', 'Concepto', 'Importe', 'Tipo', 'Saldo'],
      ['01/02/2026', 'Compra', '-12,50', 'Cargo', '100,00'],
    ];
    expect(findHeaderRowIndex(rows)).toBe(2);
  });

  it('usa la primera fila cuando ya es la cabecera', () => {
    const rows = [
      ['Fecha', 'Concepto', 'Importe'],
      ['01/02/2026', 'Compra', '12,50'],
    ];
    expect(findHeaderRowIndex(rows)).toBe(0);
  });

  it('elige la fila más ancha cuando no reconoce ninguna cabecera', () => {
    const rows = [['Extracto'], ['Día', 'Detalle', 'Cantidad'], ['01/02/2026', 'Compra', '12,50']];
    expect(findHeaderRowIndex(rows)).toBe(1);
  });

  it('devuelve 0 para una matriz vacía', () => {
    expect(findHeaderRowIndex([])).toBe(0);
  });
});

describe('inferCsvMapping', () => {
  it('reconoce un preset por su columna característica', () => {
    const inference = inferCsvMapping(['Fecha', 'Concepto', 'Importe', 'Disponible']);
    expect(inference.best?.preset.bankId).toBe('bbva');
    expect(inference.best?.mapping.columns.amount).toBe(2);
  });

  it('no elige un banco cuando dos presets empatan', () => {
    const inference = inferCsvMapping(['Fecha', 'Concepto', 'Importe', 'Disponible', 'Saldo']);
    expect(inference.best).toBeNull();
    expect(inference.matches.length).toBeGreaterThan(1);
  });

  it('propone un mapeo manual con cabeceras genéricas conocidas pero sin preset', () => {
    const inference = inferCsvMapping(['Fecha', 'Detalle', 'Cantidad']);
    expect(inference.best).toBeNull();
    expect(inference.manual?.columns).toEqual({
      date: 0,
      concept: 1,
      amount: 2,
      type: null,
      category: null,
      currency: null,
    });
  });

  it('no propone mapeo cuando falta una columna obligatoria', () => {
    const inference = inferCsvMapping(['Fecha', 'Importe']);
    expect(inference.manual).toBeNull();
  });
});

const baseMapping: CsvMapping = {
  delimiter: ';',
  columns: { date: 0, concept: 1, amount: 2, type: null, category: null, currency: null },
  dateFormat: 'DD/MM/YYYY',
  amountFormat: 'locale',
};

describe('normalizeCsvRows', () => {
  it('convierte fechas e importes locales a unidad menor', () => {
    const row = firstRow(baseMapping, [{ line: 2, cells: ['01/02/2026', 'Compra', '1.234,56'] }], {
      currency: 'EUR',
      categories,
    });
    expect(row).toMatchObject({
      date: '2026-02-01',
      concept: 'Compra',
      amountMinor: 123456,
      type: 'expense',
      category: 'Otros',
      error: null,
    });
  });

  it('rechaza fechas imposibles', () => {
    const row = firstRow(baseMapping, [{ line: 2, cells: ['31/02/2026', 'Compra', '12,50'] }], {
      currency: 'EUR',
      categories,
    });
    expect(row.error).toBe('La fecha no es válida');
  });

  it('interpreta el punto como separador de miles en formato español', () => {
    const row = firstRow(baseMapping, [{ line: 2, cells: ['01/02/2026', 'Compra', '1.234'] }], {
      currency: 'EUR',
      categories,
    });
    expect(row.amountMinor).toBe(123400);
  });

  it('interpreta importes con formato inglés cuando el mapeo lo indica', () => {
    const row = firstRow(
      { ...baseMapping, dateFormat: 'YYYY-MM-DD', amountFormat: 'plain' },
      [{ line: 2, cells: ['2026-02-01', 'Compra', '1,234.56'] }],
      { currency: 'EUR', categories },
    );
    expect(row.amountMinor).toBe(123456);
  });

  it('trata los negativos entre paréntesis como gasto', () => {
    const row = firstRow(baseMapping, [{ line: 2, cells: ['01/02/2026', 'Compra', '(12,50)'] }], {
      currency: 'EUR',
      categories,
    });
    expect(row.amountMinor).toBe(1250);
    expect(row.type).toBe('expense');
  });

  it('usa el sufijo H como ingreso', () => {
    const row = firstRow(
      baseMapping,
      [{ line: 2, cells: ['01/02/2026', 'Nómina', '2.000,00 H'] }],
      { currency: 'EUR', categories },
    );
    expect(row.type).toBe('income');
    expect(row.amountMinor).toBe(200000);
  });

  it('deduce ingreso en un importe positivo sin columna de tipo si el concepto lo indica', () => {
    const salary = firstRow(
      baseMapping,
      [{ line: 2, cells: ['01/02/2026', 'Nómina febrero', '2.000,00'] }],
      { currency: 'EUR', categories: fullCategories },
    );
    const purchase = firstRow(
      baseMapping,
      [{ line: 2, cells: ['01/02/2026', 'Compra supermercado', '12,50'] }],
      { currency: 'EUR', categories: fullCategories },
    );

    expect(salary).toMatchObject({
      type: 'income',
      amountMinor: 200000,
      category: 'Ingresos',
    });
    expect(purchase.type).toBe('expense');
  });

  it('trata el signo + como ingreso y el signo - como gasto', () => {
    const income = firstRow(
      baseMapping,
      [{ line: 2, cells: ['01/02/2026', 'Abono cuenta', '+2.000,00'] }],
      { currency: 'EUR', categories: fullCategories },
    );
    const expense = firstRow(
      baseMapping,
      [{ line: 2, cells: ['01/02/2026', 'Compra', '-12,50'] }],
      { currency: 'EUR', categories: fullCategories },
    );

    expect(income.type).toBe('income');
    expect(expense.type).toBe('expense');
  });

  it('usa el signo del extracto: un positivo sin signo es ingreso cuando hay negativos', () => {
    const rows = normalizeCsvRows(
      baseMapping,
      [
        { line: 2, cells: ['01/02/2026', 'Compra supermercado', '-12,50'] },
        { line: 3, cells: ['03/02/2026', 'Transferencia De Capgemini Espana Sl, .', '1.423,82'] },
        { line: 4, cells: ['04/02/2026', 'Retrocesion De Aplicacion', '212,00'] },
      ],
      { currency: 'EUR', categories: fullCategories },
    );

    expect(rows.map((row) => row.type)).toEqual(['expense', 'income', 'income']);
    expect(rows[1]!.category).toBe('Ingresos');
    expect(rows[2]!.category).toBe('Ingresos');
  });

  it('mantiene el concepto como gasto cuando todo el archivo es positivo', () => {
    const rows = normalizeCsvRows(
      baseMapping,
      [
        { line: 2, cells: ['01/02/2026', 'Compra supermercado', '12,50'] },
        { line: 3, cells: ['03/02/2026', 'Nómina febrero', '2.000,00'] },
      ],
      { currency: 'EUR', categories: fullCategories },
    );

    expect(rows.map((row) => row.type)).toEqual(['expense', 'income']);
  });

  it('prefiere la columna de tipo cuando existe', () => {
    const row = firstRow(
      { ...baseMapping, columns: { ...baseMapping.columns, type: 3 } },
      [{ line: 2, cells: ['01/02/2026', 'Compra', '-12,50', 'Abono'] }],
      { currency: 'EUR', categories },
    );
    expect(row.type).toBe('income');
  });

  it('resuelve la categoría contra el catálogo sin acentos ni mayúsculas', () => {
    const row = firstRow(
      { ...baseMapping, columns: { ...baseMapping.columns, category: 3 } },
      [{ line: 2, cells: ['01/02/2026', 'Compra', '12,50', 'ALIMENTACION'] }],
      { currency: 'EUR', categories },
    );
    expect(row.category).toBe('Alimentación');
  });

  it('usa Otros cuando la categoría no existe', () => {
    const row = firstRow(
      { ...baseMapping, columns: { ...baseMapping.columns, category: 3 } },
      [{ line: 2, cells: ['01/02/2026', 'Compra', '12,50', 'Restauración'] }],
      { currency: 'EUR', categories },
    );
    expect(row.category).toBe('Otros');
  });

  it.each([
    ['Compra Mercadona', 'Alimentación'],
    ['Carrefour', 'Alimentación'],
    ['NETFLIX.COM 1234', 'Suscripciones'],
    ['Amazon Prime', 'Suscripciones'],
    ['Farmacia del centro', 'Salud'],
    ['Gasolina Repsol', 'Transporte'],
    ['Uber', 'Transporte'],
    ['Metro Madrid', 'Transporte'],
    ['Recibo Iberdrola', 'Vivienda'],
    ['Repsol Luz', 'Vivienda'],
    ['Restaurante La Plaza', 'Ocio'],
    ['Cinesa Parquesur', 'Ocio'],
    ['Yelmo Cines', 'Ocio'],
    ["McDonald's", 'Ocio'],
    ['Booking.com', 'Ocio'],
    ['Steam', 'Ocio'],
    ['Google Play', 'Ocio'],
    ['YouTube Premium', 'Suscripciones'],
    ['Compra Amazon', 'Compras'],
    ['El Corte Inglés', 'Compras'],
    ['Mercado Libre', 'Compras'],
    ['Decathlon', 'Compras'],
    ['Vinted', 'Compras'],
    ['Klarna', 'Plazos'],
    ['Uber Eats', 'Alimentación'],
    ['Recibo Simyo, Concepto: Simyo', 'Vivienda'],
    ['Compra Mcdonalds 72400146, Aldaya, Tarjeta 5489010339251645 , Comision 0,00', 'Ocio'],
    ['Compra Internet En Linea Directa A, Goloso,de El Es, Tarj. :*251645', 'Transporte'],
    ['Recibo Paypal Europe S.a.r.l. Et Cie S.c.a', 'Compras'],
    ['Transferencia De Capgemini Espana Sl, .', 'Ingresos'],
    ['Bizum De Laura Saez Lorenzo Concepto Sin Concepto', 'Ingresos'],
    ['Retrocesion De Aplicacion', 'Ingresos'],
    [
      'Bizum A Favor De Christian Martos Abel Concepto: Aaron Sanz Roca Comidanavidad',
      'Alimentación',
    ],
    ['Devolucion Compra Internet En Www Cinesa Es, Barcelona Es, Tarj. :*251645', 'Ocio'],
  ])('infiere la categoría de «%s» cuando el archivo no trae categoría', (concept, expected) => {
    const row = firstRow(baseMapping, [{ line: 2, cells: ['01/02/2026', concept, '12,50'] }], {
      currency: 'EUR',
      categories: fullCategories,
    });
    expect(row.category).toBe(expected);
  });

  it('infiere la categoría aunque la columna exista pero la celda esté vacía', () => {
    const row = firstRow(
      { ...baseMapping, columns: { ...baseMapping.columns, category: 3 } },
      [{ line: 2, cells: ['01/02/2026', 'Compra Lidl', '12,50', ''] }],
      { currency: 'EUR', categories: fullCategories },
    );
    expect(row.category).toBe('Alimentación');
  });

  it('mantiene la categoría explícita aunque el concepto sugiera otra', () => {
    const row = firstRow(
      { ...baseMapping, columns: { ...baseMapping.columns, category: 3 } },
      [{ line: 2, cells: ['01/02/2026', 'Compra Mercadona', '12,50', 'Transporte'] }],
      { currency: 'EUR', categories: fullCategories },
    );
    expect(row.category).toBe('Transporte');
  });

  it('usa Ingresos para un ingreso sin categoría cuando no hay palabra clave', () => {
    const row = firstRow(
      baseMapping,
      [{ line: 2, cells: ['01/02/2026', 'Abono cuenta', '2.000,00 H'] }],
      { currency: 'EUR', categories: fullCategories },
    );
    expect(row.type).toBe('income');
    expect(row.category).toBe('Ingresos');
  });

  it('no inventa categorías que no existan en el catálogo', () => {
    const row = firstRow(
      baseMapping,
      [{ line: 2, cells: ['01/02/2026', 'Compra Mercadona', '12,50'] }],
      { currency: 'EUR', categories: ['Otros'] },
    );
    expect(row.category).toBe('Otros');
  });

  it('marca el concepto vacío como error', () => {
    const row = firstRow(baseMapping, [{ line: 2, cells: ['01/02/2026', '', '12,50'] }], {
      currency: 'EUR',
      categories,
    });
    expect(row.error).toBe('Falta el concepto');
  });
});
