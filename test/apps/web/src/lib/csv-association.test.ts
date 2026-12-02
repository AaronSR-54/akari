import { describe, expect, it } from 'vitest';
import type { Recurrence } from '@akari/domain';
import { buildRecurrenceSuggestions, suggestCsvRecurrence } from '@web/lib/csv-association';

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
