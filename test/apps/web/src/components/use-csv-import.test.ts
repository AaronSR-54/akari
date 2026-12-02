import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Account, Category, Movement, Recurrence, Settings } from '@akari/domain';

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

const account: Account = {
  id: 'acc-1',
  name: 'Cuenta',
  type: 'personal',
  currency: 'EUR',
  initialBalanceMinor: 100000,
  includeInTotal: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const baseSettings: Settings = {
  id: 'app',
  theme: 'system',
  shellMode: 'sidebar',
  onboardingCompleted: true,
  demoLoaded: false,
  primaryCurrency: 'EUR',
  csvImportProfiles: [],
};

const state = vi.hoisted(() => {
  const accounts: Account[] = [];
  const movements: Movement[] = [];
  const recurrences: Recurrence[] = [];
  let settings: Settings = {
    id: 'app',
    theme: 'system',
    shellMode: 'sidebar',
    onboardingCompleted: true,
    demoLoaded: false,
    primaryCurrency: 'EUR',
    csvImportProfiles: [],
  };
  const categories: Category[] = [
    { id: 'cat-food', name: 'Alimentación', color: 'amber', createdAt: '', updatedAt: '' },
    { id: 'cat-other', name: 'Otros', color: 'sand', createdAt: '', updatedAt: '' },
  ];
  return {
    accounts,
    movements,
    recurrences,
    categories,
    getSettings: () => settings,
    setSettings: (next: Settings) => {
      settings = next;
    },
    repositories: {
      accounts: {
        get: async (id: string) => accounts.find((item) => item.id === id),
      },
      movements: {
        get: async (id: string) => movements.find((item) => item.id === id),
        listByAccount: async (id: string) => movements.filter((item) => item.accountId === id),
        put: async (movement: Movement) => {
          movements.push(movement);
        },
      },
      recurrences: {
        list: async () => recurrences,
        get: async (id: string) => recurrences.find((item) => item.id === id),
        put: async (recurrence: Recurrence) => {
          const index = recurrences.findIndex((item) => item.id === recurrence.id);
          if (index === -1) recurrences.push(recurrence);
          else recurrences[index] = recurrence;
        },
        delete: async (id: string) => {
          const index = recurrences.findIndex((item) => item.id === id);
          if (index !== -1) recurrences.splice(index, 1);
        },
      },
      settings: {
        get: async () => settings,
        update: async (patch: Partial<Settings>) => {
          settings = { ...settings, ...patch, id: 'app' };
          return settings;
        },
      },
    },
  };
});

vi.mock('@web/components/providers', () => ({
  useData: () => ({ repositories: state.repositories }),
}));

vi.mock('@web/components/hooks', () => ({
  useAccounts: () => state.accounts,
  useSettings: () => state.getSettings(),
  useCategories: () => state.categories,
  useMovements: (accountId?: string) =>
    state.movements.filter((movement) => !accountId || movement.accountId === accountId),
  useRecurrences: (accountId?: string) =>
    state.recurrences.filter((recurrence) => !accountId || recurrence.accountId === accountId),
}));

import { useCsvImportFlow } from '@web/components/use-csv-import';

function csvFile(text: string): File {
  return new File([new TextEncoder().encode(text)], 'extracto.csv', { type: 'text/csv' });
}

const bbvaCsv = [
  'Fecha;Concepto;Importe;Disponible',
  '01/02/2026;Compra;12,50;100,00',
  '02/02/2026;Nómina;2.000,00;2.100,00',
].join('\n');

describe('useCsvImportFlow', () => {
  beforeEach(() => {
    state.accounts.length = 0;
    state.accounts.push({ ...account });
    state.movements.length = 0;
    state.recurrences.length = 0;
    state.setSettings({ ...baseSettings, csvImportProfiles: [] });
  });

  it('carga un CSV reconocido y calcula la vista previa', async () => {
    const { result } = renderHook(() => useCsvImportFlow());
    await act(async () => {
      await result.current.loadFile(csvFile(bbvaCsv));
    });

    expect(result.current.step).toBe('preview');
    expect(result.current.fileName).toBe('extracto.csv');
    expect(result.current.fileKind).toBe('csv');
    expect(result.current.preset?.preset.bankId).toBe('bbva');
    expect(result.current.preview).toHaveLength(2);
    expect(result.current.preview[0]).toMatchObject({
      date: '2026-02-01',
      concept: 'Compra',
      amountMinor: 1250,
    });
    expect(result.current.counts).toEqual({ ready: 2, duplicates: 0, possible: 0, invalid: 0 });
  });

  it('carga un Excel, detecta Santander y lo marca como xlsx', async () => {
    readSheetMock.mockResolvedValueOnce([
      ['Extracto de cuenta'],
      ['Fecha', 'Concepto', 'Importe', 'Saldo'],
      [new Date('2026-02-01T00:00:00.000Z'), 'Compra', -12.5, 100],
    ]);
    const { result } = renderHook(() => useCsvImportFlow());
    await act(async () => {
      await result.current.loadFile(
        new File([new Uint8Array([1])], 'santander.xlsx', {
          type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        }),
      );
    });

    expect(result.current.step).toBe('preview');
    expect(result.current.fileKind).toBe('xlsx');
    expect(result.current.preset?.preset.bankId).toBe('santander');
    expect(result.current.preview).toHaveLength(1);
    expect(result.current.preview[0]).toMatchObject({
      date: '2026-02-01',
      concept: 'Compra',
      amountMinor: 1250,
      type: 'expense',
    });
  });

  it('carga un .xls, detecta Santander y lo marca como xls', async () => {
    xlsxReadMock.mockReturnValueOnce({
      SheetNames: ['Extracto'],
      Sheets: { Extracto: {} },
    });
    sheetToJsonMock.mockReturnValueOnce([
      ['Extracto de cuenta'],
      ['Fecha', 'Concepto', 'Importe', 'Saldo'],
      [new Date(2026, 1, 1), 'Compra', -12.5, 100],
    ]);
    const { result } = renderHook(() => useCsvImportFlow());
    await act(async () => {
      await result.current.loadFile(
        new File([new Uint8Array([1])], 'santander.xls', {
          type: 'application/vnd.ms-excel',
        }),
      );
    });

    expect(result.current.step).toBe('preview');
    expect(result.current.fileKind).toBe('xls');
    expect(result.current.preset?.preset.bankId).toBe('santander');
    expect(result.current.preview[0]).toMatchObject({
      date: '2026-02-01',
      concept: 'Compra',
      amountMinor: 1250,
      type: 'expense',
    });
  });

  it('cuenta los duplicados que ya existen en la cuenta', async () => {
    state.movements.push({
      id: 'mov-1',
      accountId: 'acc-1',
      type: 'expense',
      amountMinor: 1250,
      currency: 'EUR',
      date: '2026-02-01',
      concept: 'compra',
      category: 'Otros',
      createdAt: '',
    });
    const { result } = renderHook(() => useCsvImportFlow('acc-1'));
    await act(async () => {
      await result.current.loadFile(csvFile(bbvaCsv));
    });

    expect(result.current.counts).toEqual({ ready: 1, duplicates: 1, possible: 0, invalid: 0 });
  });

  it('marca posibles duplicados de una recurrencia y permite incluirlos', async () => {
    state.movements.push({
      id: 'mov-netflix',
      accountId: 'acc-1',
      type: 'expense',
      amountMinor: 1299,
      currency: 'EUR',
      date: '2026-01-28',
      concept: 'Netflix',
      category: 'Suscripciones',
      recurrenceId: 'rec-1',
      createdAt: '',
    });
    state.recurrences.push({
      id: 'rec-1',
      accountId: 'acc-1',
      type: 'expense',
      amountMinor: 1299,
      currency: 'EUR',
      concept: 'Netflix',
      category: 'Suscripciones',
      frequency: 'monthly',
      nextDate: '2026-02-01',
      createdAt: '',
    });
    const { result } = renderHook(() => useCsvImportFlow('acc-1'));
    await act(async () => {
      await result.current.loadFile(
        csvFile('Fecha;Concepto;Importe;Disponible\n01/02/2026;NETFLIX.COM 1234;12,99;100,00'),
      );
    });

    expect(result.current.preview[0]?.duplicate).toMatchObject({
      kind: 'possible',
      recurrenceId: 'rec-1',
    });
    expect(result.current.counts).toEqual({
      ready: 0,
      duplicates: 0,
      possible: 1,
      invalid: 0,
    });

    act(() => result.current.setRowDuplicateIncluded(2, true));
    expect(result.current.counts).toEqual({
      ready: 1,
      duplicates: 0,
      possible: 0,
      invalid: 0,
    });

    await act(async () => {
      await result.current.confirm();
    });
    expect(result.current.summary).toEqual({ imported: 1, skipped: 0, rejected: 0 });
    expect(state.movements).toHaveLength(2);
  });

  it('abre el mapeo manual cuando no reconoce las cabeceras', async () => {
    const { result } = renderHook(() => useCsvImportFlow());
    await act(async () => {
      await result.current.loadFile(csvFile('Día;Detalle;Cantidad\n01/02/2026;Compra;12,50'));
    });

    expect(result.current.step).toBe('format');
    expect(result.current.mapping).toBeNull();

    act(() => result.current.showPreview());
    expect(result.current.error).toMatch(/fecha, concepto e importe/);
  });

  it('asocia una fila a un movimiento existente y la omite', async () => {
    state.movements.push({
      id: 'mov-existing',
      accountId: 'acc-1',
      type: 'expense',
      amountMinor: 1250,
      currency: 'EUR',
      date: '2026-01-28',
      concept: 'Compra supermercado',
      category: 'Alimentación',
      createdAt: '',
    });
    const { result } = renderHook(() => useCsvImportFlow('acc-1'));
    await act(async () => {
      await result.current.loadFile(
        csvFile('Fecha;Concepto;Importe;Disponible\n01/02/2026;Supermercado enero;12,50;100,00'),
      );
    });

    expect(result.current.counts.ready).toBe(1);

    await act(async () => {
      await result.current.associateRow(2, 'mov-existing');
    });

    expect(result.current.preview[0]?.duplicate).toMatchObject({
      kind: 'linked',
      movementId: 'mov-existing',
    });
    expect(result.current.counts).toEqual({
      ready: 0,
      duplicates: 1,
      possible: 0,
      invalid: 0,
    });
    expect(state.getSettings().csvImportLinks).toHaveLength(1);

    const linkId = result.current.preview[0]?.duplicate?.linkId;
    await act(async () => {
      await result.current.removeLink(2, linkId);
    });
    expect(result.current.counts.ready).toBe(1);
  });

  it('asocia una fila a una recurrencia y la importa como pago', async () => {
    state.recurrences.push({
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
    });
    const { result } = renderHook(() => useCsvImportFlow('acc-1'));
    await act(async () => {
      await result.current.loadFile(
        csvFile(
          'Fecha;Concepto;Importe;Disponible\n01/02/2026;Recibo Simyo, Concepto: Simyo;3,50;100,00',
        ),
      );
    });

    expect(result.current.counts.ready).toBe(1);

    await act(async () => {
      await result.current.associateRowToRecurrence(2, 'rec-simyo');
    });

    expect(result.current.preview[0]?.recurrenceAssociation?.recurrence.id).toBe('rec-simyo');
    expect(result.current.counts.ready).toBe(1);

    await act(async () => {
      await result.current.confirm();
    });

    expect(result.current.summary).toEqual({ imported: 1, skipped: 0, rejected: 0 });
    expect(state.movements[0]?.recurrenceId).toBe('rec-simyo');
    expect(state.recurrences[0]?.nextDate).toBe('2026-03-01');
  });

  it('confirma la importación y expone el resumen', async () => {
    const { result } = renderHook(() => useCsvImportFlow());
    await act(async () => {
      await result.current.loadFile(csvFile(bbvaCsv));
    });
    act(() => result.current.setAccountId('acc-1'));

    let summary = null;
    await act(async () => {
      summary = await result.current.confirm();
    });

    expect(summary).toEqual({ imported: 2, skipped: 0, rejected: 0 });
    expect(result.current.step).toBe('result');
    expect(state.movements).toHaveLength(2);
  });
});
