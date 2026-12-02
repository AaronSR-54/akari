import { describe, expect, it } from 'vitest';
import type { Recurrence } from '@akari/domain';
import type { Movement } from '@akari/domain';
import {
  buildRecurrenceSuggestions,
  csvSearchKey,
  movementMatchCandidates,
  recurrenceFrequencyLabel,
  recurrenceMatchCandidates,
  suggestCsvRecurrence,
} from '@web/lib/csv-association';

const baseRow = {
  concept: 'Recibo Simyo, Concepto: Simyo',
  type: 'expense' as const,
  currency: 'EUR',
  amountMinor: 350,
  error: null,
  duplicate: null,
  recurrenceAssociation: null,
};

function recurrence(overrides: Partial<Recurrence> = {}): Recurrence {
  return {
    id: 'rec-simyo',
    accountId: 'acc-1',
    type: 'expense',
    amountMinor: 350,
    currency: 'EUR',
    concept: 'Simyo',
    category: 'Vivienda',
    frequency: 'monthly',
    nextDate: '2026-02-01',
    createdAt: '',
    ...overrides,
  };
}

describe('suggestCsvRecurrence', () => {
  it('propone la única recurrencia compatible por concepto', () => {
    expect(suggestCsvRecurrence(baseRow, [recurrence()], 'acc-1')?.id).toBe('rec-simyo');
    expect(suggestCsvRecurrence(baseRow, [recurrence({ amountMinor: 425 })], 'acc-1')?.id).toBe(
      'rec-simyo',
    );
  });

  it('no propone nada sin coincidencias', () => {
    expect(suggestCsvRecurrence(baseRow, [recurrence({ concept: 'Netflix' })], 'acc-1')).toBeNull();
  });

  it('no propone nada cuando hay varias coincidencias', () => {
    expect(
      suggestCsvRecurrence(
        baseRow,
        [recurrence(), recurrence({ id: 'rec-simyo-2', concept: 'Simyo Concepto' })],
        'acc-1',
      ),
    ).toBeNull();
  });

  it('ignora cuentas, tipos y divisas distintas', () => {
    expect(suggestCsvRecurrence(baseRow, [recurrence({ accountId: 'acc-2' })], 'acc-1')).toBeNull();
    expect(suggestCsvRecurrence(baseRow, [recurrence({ type: 'income' })], 'acc-1')).toBeNull();
    expect(suggestCsvRecurrence(baseRow, [recurrence({ currency: 'USD' })], 'acc-1')).toBeNull();
  });

  it('no propone sobre filas duplicadas, ya asociadas o con error', () => {
    expect(
      suggestCsvRecurrence(
        { ...baseRow, duplicate: { kind: 'exact', reason: '' } },
        [recurrence()],
        'acc-1',
      ),
    ).toBeNull();
    expect(
      suggestCsvRecurrence(
        {
          ...baseRow,
          recurrenceAssociation: { recurrence: recurrence(), reason: '', source: 'link' },
        },
        [recurrence()],
        'acc-1',
      ),
    ).toBeNull();
    expect(
      suggestCsvRecurrence({ ...baseRow, error: 'Fecha inválida' }, [recurrence()], 'acc-1'),
    ).toBeNull();
  });
});

describe('buildRecurrenceSuggestions', () => {
  it('indexa por línea solo las filas con una única coincidencia', () => {
    const rows = [
      { ...baseRow, line: 1 },
      { ...baseRow, line: 2, concept: 'Otra cosa' },
    ];
    const suggestions = buildRecurrenceSuggestions(rows, [recurrence()], 'acc-1');

    expect([...suggestions.keys()]).toEqual([1]);
    expect(suggestions.get(1)?.id).toBe('rec-simyo');
  });
});

describe('candidatos del selector de asociación', () => {
  const row = {
    ...baseRow,
    date: '2026-02-03',
    concept: 'Recibo Simyo',
  };
  const account = { id: 'acc-1' };
  const movement = (overrides: Partial<Movement> = {}): Movement => ({
    id: 'mov-1',
    accountId: 'acc-1',
    type: 'expense',
    amountMinor: 350,
    currency: 'EUR',
    date: '2026-02-01',
    concept: 'Simyo',
    category: 'Vivienda',
    createdAt: '2026-02-01T00:00:00.000Z',
    ...overrides,
  });

  it('normaliza la búsqueda y las etiquetas de frecuencia', () => {
    expect(csvSearchKey('  Cine Pérez ')).toBe('cine perez');
    expect(recurrenceFrequencyLabel('weekly')).toBe('semanal');
    expect(recurrenceFrequencyLabel('monthly')).toBe('mensual');
    expect(recurrenceFrequencyLabel('yearly')).toBe('anual');
  });

  it('filtra recurrencias por cuenta, tipo, divisa y texto', () => {
    const candidates = recurrenceMatchCandidates({
      row,
      account,
      recurrences: [
        recurrence({ id: 'match', concept: 'Simyo' }),
        recurrence({ id: 'other-account', accountId: 'acc-2' }),
        recurrence({ id: 'income', type: 'income' }),
        recurrence({ id: 'other-currency', currency: 'USD' }),
      ],
      query: '',
    });
    expect(candidates.map((item) => item.id)).toEqual(['match']);

    expect(
      recurrenceMatchCandidates({
        row,
        account,
        recurrences: [recurrence({ concept: 'Simyo' })],
        query: 'mensual',
      }),
    ).toHaveLength(1);
    expect(
      recurrenceMatchCandidates({
        row,
        account,
        recurrences: [recurrence({ concept: 'Otra' })],
        query: 'semanal',
      }),
    ).toHaveLength(0);
  });

  it('ordena por parecido de concepto, importe y fecha', () => {
    const candidates = recurrenceMatchCandidates({
      row,
      account,
      recurrences: [
        recurrence({ id: 'far', concept: 'Otra', amountMinor: 999, nextDate: '2026-03-01' }),
        recurrence({ id: 'same-amount', concept: 'Otra', amountMinor: 350, nextDate: '2026-04-01' }),
        recurrence({ id: 'same-concept', concept: 'Simyo', amountMinor: 999, nextDate: '2026-05-01' }),
      ],
      query: '',
    });
    expect(candidates.map((item) => item.id)).toEqual(['same-concept', 'same-amount', 'far']);
  });

  it('filtra movimientos y prioriza el más cercano en fecha', () => {
    const candidates = movementMatchCandidates({
      row,
      account,
      movements: [
        movement({ id: 'far', date: '2026-01-01' }),
        movement({ id: 'near', date: '2026-02-02' }),
        movement({ id: 'other', accountId: 'acc-2' }),
      ],
      query: '',
    });
    expect(candidates.map((item) => item.id)).toEqual(['near', 'far']);

    expect(
      movementMatchCandidates({
        row,
        account,
        movements: [movement({ concept: 'Simyo' }), movement({ id: 'b', concept: 'Otra' })],
        query: 'simyo',
      }).map((item) => item.id),
    ).toEqual(['mov-1']);
  });

  it('respeta el límite y devuelve vacío sin fila válida', () => {
    const movements = Array.from({ length: 5 }, (_, index) =>
      movement({ id: `m-${index}`, date: `2026-02-0${index + 1}` }),
    );
    expect(movementMatchCandidates({ row, account, movements, query: '', limit: 2 })).toHaveLength(2);
    expect(movementMatchCandidates({ row: null, account, movements, query: '' })).toEqual([]);
    expect(
      movementMatchCandidates({ row: { ...row, amountMinor: null }, account, movements, query: '' }),
    ).toEqual([]);
  });
});
