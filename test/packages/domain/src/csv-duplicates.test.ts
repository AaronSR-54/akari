import { describe, expect, it } from 'vitest';
import { conceptsLookAlike, markCsvDuplicates } from '@domain/csv-duplicates.js';
import type { CsvNormalizedRow } from '@domain/csv.js';
import type { CsvImportLink, Movement, Recurrence } from '@domain/types.js';

function row(overrides: Partial<CsvNormalizedRow> = {}): CsvNormalizedRow {
  return {
    line: 2,
    date: '2026-02-01',
    concept: 'Compra',
    amountMinor: 1250,
    currency: 'EUR',
    type: 'expense',
    category: 'Otros',
    error: null,
    ...overrides,
  };
}

function movement(overrides: Partial<Movement> = {}): Movement {
  return {
    id: 'mov-1',
    accountId: 'acc-1',
    type: 'expense',
    amountMinor: 1250,
    currency: 'EUR',
    date: '2026-02-01',
    concept: 'compra',
    category: 'Otros',
    createdAt: '',
    ...overrides,
  };
}

function recurrence(overrides: Partial<Recurrence> = {}): Recurrence {
  return {
    id: 'rec-1',
    accountId: 'acc-1',
    type: 'expense',
    amountMinor: 1299,
    currency: 'EUR',
    concept: 'Netflix',
    category: 'Suscripciones',
    frequency: 'monthly',
    nextDate: '2026-12-01',
    createdAt: '',
    ...overrides,
  };
}

function link(overrides: Partial<CsvImportLink> = {}): CsvImportLink {
  return {
    id: 'link-1',
    accountId: 'acc-1',
    movementId: 'mov-1',
    concept: 'Supermercado enero',
    conceptKey: 'supermercado enero',
    amountMinor: 1250,
    type: 'expense',
    currency: 'EUR',
    createdAt: '',
    ...overrides,
  };
}

describe('markCsvDuplicates', () => {
  it('marca un duplicado exacto contra un movimiento existente', () => {
    const [result] = markCsvDuplicates([row()], {
      accountId: 'acc-1',
      movements: [movement()],
      recurrences: [],
    });

    expect(result?.duplicate).toMatchObject({ kind: 'exact', movementId: 'mov-1' });
  });

  it('marca la segunda fila idéntica del mismo archivo', () => {
    const results = markCsvDuplicates([row(), row({ line: 3 })], {
      accountId: 'acc-1',
      movements: [],
      recurrences: [],
    });

    expect(results[0]?.duplicate).toBeNull();
    expect(results[1]?.duplicate).toMatchObject({ kind: 'exact' });
  });

  it('detecta una suscripción con fecha desplazada y concepto del banco', () => {
    const [result] = markCsvDuplicates(
      [
        row({
          date: '2026-12-03',
          concept: 'NETFLIX.COM 1234',
          amountMinor: 1299,
          category: 'Suscripciones',
        }),
      ],
      {
        accountId: 'acc-1',
        movements: [
          movement({
            id: 'mov-netflix',
            date: '2026-11-29',
            concept: 'Netflix',
            amountMinor: 1299,
            category: 'Suscripciones',
            recurrenceId: 'rec-1',
          }),
        ],
        recurrences: [recurrence()],
      },
    );

    expect(result?.duplicate).toMatchObject({
      kind: 'possible',
      movementId: 'mov-netflix',
      recurrenceId: 'rec-1',
    });
    expect(result?.duplicate?.reason).toContain('recurrencia');
  });

  it('usa la ventana mensual de una suscripción sin recurrencia', () => {
    const [result] = markCsvDuplicates(
      [row({ date: '2026-11-25', concept: 'SPOTIFY P123', amountMinor: 999 })],
      {
        accountId: 'acc-1',
        movements: [
          movement({
            id: 'mov-spotify',
            date: '2026-11-20',
            concept: 'Spotify',
            amountMinor: 999,
            category: 'Suscripciones',
          }),
        ],
        recurrences: [],
      },
    );

    expect(result?.duplicate?.kind).toBe('possible');
  });

  it('no marca coincidencias fuera de la ventana o con otro importe', () => {
    const far = markCsvDuplicates([row({ date: '2026-02-10', concept: 'Supermercado' })], {
      accountId: 'acc-1',
      movements: [movement({ concept: 'Supermercado' })],
      recurrences: [],
    });
    const differentAmount = markCsvDuplicates(
      [row({ amountMinor: 1300, concept: 'Supermercado' })],
      {
        accountId: 'acc-1',
        movements: [movement({ concept: 'Supermercado' })],
        recurrences: [],
      },
    );

    expect(far[0]?.duplicate).toBeNull();
    expect(differentAmount[0]?.duplicate).toBeNull();
  });

  it('ignora filas inválidas y movimientos de otra cuenta', () => {
    const results = markCsvDuplicates([row({ error: 'La fecha no es válida' })], {
      accountId: 'acc-1',
      movements: [movement({ accountId: 'acc-2' })],
      recurrences: [],
    });
    const otherAccount = markCsvDuplicates([row({ concept: 'Supermercado' })], {
      accountId: 'acc-1',
      movements: [movement({ accountId: 'acc-2', concept: 'Supermercado' })],
      recurrences: [],
    });

    expect(results[0]?.duplicate).toBeNull();
    expect(otherAccount[0]?.duplicate).toBeNull();
  });

  it('marca una fila asociada a un movimiento existente', () => {
    const [result] = markCsvDuplicates([row({ concept: 'Supermercado enero' })], {
      accountId: 'acc-1',
      movements: [movement({ concept: 'Compra supermercado' })],
      recurrences: [],
      links: [link()],
    });

    expect(result?.duplicate).toMatchObject({
      kind: 'linked',
      movementId: 'mov-1',
      linkId: 'link-1',
    });
  });

  it('asocia una fila a una recurrencia sin omitirla aunque cambie el importe', () => {
    const [result] = markCsvDuplicates(
      [row({ concept: 'Recibo Simyo, Concepto: Simyo', amountMinor: 400, category: 'Vivienda' })],
      {
        accountId: 'acc-1',
        movements: [],
        recurrences: [
          recurrence({
            id: 'rec-simyo',
            concept: 'Simyo',
            amountMinor: 350,
            category: 'Vivienda',
          }),
        ],
        links: [
          link({
            id: 'link-rec',
            movementId: undefined,
            recurrenceId: 'rec-simyo',
            concept: 'Recibo Simyo, Concepto: Simyo',
            conceptKey: 'simyo',
            amountMinor: 350,
          }),
        ],
      },
    );

    expect(result?.duplicate).toBeNull();
    expect(result?.recurrenceAssociation).toMatchObject({
      linkId: 'link-rec',
      source: 'link',
      recurrence: { id: 'rec-simyo', concept: 'Simyo' },
    });
  });

  it('ignora un vínculo si el movimiento ya no existe o cambia el importe', () => {
    const missing = markCsvDuplicates([row({ concept: 'Supermercado enero' })], {
      accountId: 'acc-1',
      movements: [],
      recurrences: [],
      links: [link()],
    });
    const otherAmount = markCsvDuplicates(
      [row({ concept: 'Supermercado enero', amountMinor: 1300 })],
      {
        accountId: 'acc-1',
        movements: [movement()],
        recurrences: [],
        links: [link()],
      },
    );

    expect(missing[0]?.duplicate).toBeNull();
    expect(otherAmount[0]?.duplicate).toBeNull();
  });

  it('detecta una nómina vinculada a una recurrencia aunque cambie el concepto', () => {
    const [result] = markCsvDuplicates(
      [
        row({
          date: '2026-02-02',
          concept: 'Transferencia De Capgemini Espana Sl',
          amountMinor: 142382,
          type: 'income',
          category: 'Ingresos',
        }),
      ],
      {
        accountId: 'acc-1',
        movements: [
          movement({
            id: 'mov-salary',
            date: '2026-01-26',
            concept: 'Nómina',
            amountMinor: 142382,
            type: 'income',
            category: 'Ingresos',
            recurrenceId: 'rec-1',
          }),
        ],
        recurrences: [
          recurrence({
            type: 'income',
            concept: 'Nómina',
            amountMinor: 142382,
            category: 'Ingresos',
          }),
        ],
      },
    );

    expect(result?.duplicate).toMatchObject({ kind: 'possible', recurrenceId: 'rec-1' });
  });
});

describe('conceptsLookAlike', () => {
  it('reconoce el concepto del banco con ruido y números', () => {
    expect(conceptsLookAlike('NETFLIX.COM 1234', 'Netflix')).toBe(true);
    expect(conceptsLookAlike('Pago Spotify', 'Spotify')).toBe(true);
  });

  it('no confunde conceptos sin palabras en común', () => {
    expect(conceptsLookAlike('Compra supermercado', 'Mercadona')).toBe(false);
  });
});
