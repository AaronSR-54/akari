import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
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

const state = vi.hoisted(() => {
  const accounts: Account[] = [];
  const movements: Movement[] = [];
  const recurrences: Recurrence[] = [];
  const settings: Settings = {
    id: 'app',
    theme: 'system',
    shellMode: 'sidebar',
    onboardingCompleted: true,
    demoLoaded: false,
    primaryCurrency: 'EUR',
  };
  const categories: Category[] = [
    { id: 'cat-food', name: 'Alimentación', color: 'amber', createdAt: '', updatedAt: '' },
    { id: 'cat-other', name: 'Otros', color: 'sand', createdAt: '', updatedAt: '' },
  ];
  return {
    accounts,
    movements,
    recurrences,
    settings,
    categories,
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
        update: async (patch: Partial<Settings>) => Object.assign(settings, patch),
      },
    },
  };
});

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock('@web/components/providers', () => ({
  useData: () => ({ repositories: state.repositories }),
}));

vi.mock('@web/components/hooks', () => ({
  useAccounts: () => state.accounts,
  useSettings: () => state.settings,
  useCategories: () => state.categories,
  useCategoryColors: () => ({ Alimentación: 'amber', Otros: 'sand' }),
  useMovements: (accountId?: string) =>
    state.movements.filter((movement) => !accountId || movement.accountId === accountId),
  useRecurrences: (accountId?: string) =>
    state.recurrences.filter((recurrence) => !accountId || recurrence.accountId === accountId),
}));

import { ToastProvider } from '@akari/ui';
import { ImportCsvDialog } from '@web/components/import-csv-dialog';

function csvFile(text: string, name = 'extracto.csv'): File {
  return new File([new TextEncoder().encode(text)], name, { type: 'text/csv' });
}

function xlsxFile(): File {
  return new File([new Uint8Array([1])], 'santander.xlsx', {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}

function xlsFile(): File {
  return new File([new Uint8Array([1])], 'santander.xls', {
    type: 'application/vnd.ms-excel',
  });
}

describe('ImportCsvDialog', () => {
  beforeEach(() => {
    state.accounts.length = 0;
    state.accounts.push({
      id: 'acc-1',
      name: 'Cuenta',
      type: 'personal',
      currency: 'EUR',
      initialBalanceMinor: 100000,
      includeInTotal: true,
      createdAt: '',
      updatedAt: '',
    });
    state.movements.length = 0;
    state.recurrences.length = 0;
    state.settings.csvImportLinks = [];
  });

  it('selecciona un archivo, muestra la vista previa y confirma la importación', async () => {
    const onClose = vi.fn();
    render(
      <ToastProvider>
        <ImportCsvDialog open defaultAccountId="acc-1" onClose={onClose} />
      </ToastProvider>,
    );

    const input = screen.getByLabelText('Archivo de movimientos');
    await userEvent.upload(
      input,
      csvFile(
        'Fecha;Concepto;Importe;Disponible\n01/02/2026;Compra;12,50;100,00\n02/02/2026;Nómina;2.000,00;2.100,00',
      ),
    );

    await waitFor(() => expect(screen.getByText('2 listos')).toBeInTheDocument());
    expect(screen.getByText('Compra')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Confirmar' })).toBeEnabled();

    await userEvent.click(screen.getByRole('button', { name: 'Confirmar' }));

    await waitFor(() => expect(screen.getByText('Importación completada')).toBeInTheDocument());
    expect(screen.getByText('Importados')).toBeInTheDocument();
    expect(state.movements).toHaveLength(2);
  });

  it('muestra la vista previa como el listado de movimientos dentro de una caja hundida con scroll', async () => {
    render(
      <ToastProvider>
        <ImportCsvDialog open defaultAccountId="acc-1" onClose={vi.fn()} />
      </ToastProvider>,
    );

    await userEvent.upload(
      screen.getByLabelText('Archivo de movimientos'),
      csvFile('Fecha;Concepto;Importe;Disponible\n01/02/2026;Compra;12,50;100,00'),
    );

    await waitFor(() => expect(screen.getByText('1 listo')).toBeInTheDocument());

    expect(screen.getByText('Los movimientos se guardarán en esta cuenta')).toBeInTheDocument();

    const box = document.querySelector('[data-preview-scroll]');
    expect(box).not.toBeNull();
    expect(box).toHaveClass('bg-surface-sunken');
    expect(box).toHaveClass('overflow-y-auto');
    expect(box).toHaveClass('flex-1');
    expect(box).toHaveClass('min-h-0');
    expect(box?.firstElementChild).toHaveClass('px-3');
    expect(box?.firstElementChild).toHaveClass('pb-3');
    expect(box?.querySelector('[data-bank]')).toBeNull();
    const table = screen.getByRole('table');
    expect(box).toContainElement(table);
    expect(box?.querySelector('[data-day-group]')).toHaveAttribute('data-date', '2026-02-01');
    expect(screen.getByText('Compra')).toBeInTheDocument();
    expect(screen.getByText('Otros')).toBeInTheDocument();
  });

  it('permite cambiar la categoría de cada fila antes de importar', async () => {
    render(
      <ToastProvider>
        <ImportCsvDialog open defaultAccountId="acc-1" onClose={vi.fn()} />
      </ToastProvider>,
    );

    await userEvent.upload(
      screen.getByLabelText('Archivo de movimientos'),
      csvFile('Fecha;Concepto;Importe;Disponible\n01/02/2026;Compra;12,50;100,00'),
    );

    await waitFor(() => expect(screen.getByText('1 listo')).toBeInTheDocument());

    await userEvent.click(screen.getByRole('combobox', { name: 'Categoría de Compra' }));
    const panel = screen.getByRole('listbox', { name: 'Categoría de Compra' });
    expect(
      within(panel)
        .getByRole('option', { name: 'Alimentación' })
        .querySelector('[style*="--color-chart-1"]'),
    ).not.toBeNull();

    await userEvent.click(within(panel).getByRole('option', { name: 'Alimentación' }));

    const trigger = screen.getByRole('combobox', { name: 'Categoría de Compra' });
    expect(trigger).toHaveAttribute('data-value', 'Alimentación');
    expect(trigger.querySelector('[style*="--color-chart-1"]')).not.toBeNull();

    await userEvent.click(screen.getByRole('button', { name: 'Confirmar' }));

    await waitFor(() => expect(state.movements).toHaveLength(1));
    expect(state.movements[0]?.category).toBe('Alimentación');
  });

  it('permite revisar e incluir un duplicado exacto antes de importar', async () => {
    state.movements.push({
      id: 'mov-duplicate',
      accountId: 'acc-1',
      type: 'expense',
      amountMinor: 1250,
      currency: 'EUR',
      date: '2026-02-01',
      concept: 'Compra',
      category: 'Otros',
      createdAt: '',
    });
    render(
      <ToastProvider>
        <ImportCsvDialog open defaultAccountId="acc-1" onClose={vi.fn()} />
      </ToastProvider>,
    );

    await userEvent.upload(
      screen.getByLabelText('Archivo de movimientos'),
      csvFile('Fecha;Concepto;Importe;Disponible\n01/02/2026;Compra;12,50;100,00'),
    );

    await waitFor(() => expect(screen.getByText('Duplicado exacto')).toBeInTheDocument());
    expect(screen.getByText('0 listos')).toBeInTheDocument();
    expect(screen.getByText(/No hay movimientos nuevos/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Confirmar' })).toBeDisabled();

    await userEvent.click(screen.getByRole('button', { name: 'Importar igualmente' }));

    expect(screen.getByText('1 listo')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar' }));

    await waitFor(() => expect(screen.getByText('Importación completada')).toBeInTheDocument());
    expect(state.movements).toHaveLength(2);
  });

  it('asocia una fila a un gasto existente y la omite', async () => {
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
    render(
      <ToastProvider>
        <ImportCsvDialog open defaultAccountId="acc-1" onClose={vi.fn()} />
      </ToastProvider>,
    );

    await userEvent.upload(
      screen.getByLabelText('Archivo de movimientos'),
      csvFile('Fecha;Concepto;Importe;Disponible\n01/02/2026;Supermercado enero;12,50;100,00'),
    );

    await waitFor(() => expect(screen.getByText('1 listo')).toBeInTheDocument());

    await userEvent.click(screen.getByRole('button', { name: 'Asociar a gasto o recurrencia' }));
    await userEvent.click(screen.getByRole('button', { name: /Compra supermercado/ }));

    await waitFor(() => expect(screen.getByText('0 listos')).toBeInTheDocument());
    expect(screen.getByText('Asociado a un gasto')).toBeInTheDocument();
    expect(state.settings.csvImportLinks).toHaveLength(1);
    expect(state.settings.csvImportLinks?.[0]?.movementId).toBe('mov-existing');

    await userEvent.click(screen.getByRole('button', { name: 'Quitar vínculo' }));
    await waitFor(() => expect(screen.getByText('1 listo')).toBeInTheDocument());
  });

  it('abre el selector dentro del mismo modal sin apilar otro diálogo', async () => {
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
    render(
      <ToastProvider>
        <ImportCsvDialog open defaultAccountId="acc-1" onClose={vi.fn()} />
      </ToastProvider>,
    );

    await userEvent.upload(
      screen.getByLabelText('Archivo de movimientos'),
      csvFile('Fecha;Concepto;Importe;Disponible\n01/02/2026;Supermercado enero;12,50;100,00'),
    );
    await waitFor(() => expect(screen.getByText('1 listo')).toBeInTheDocument());

    await userEvent.click(screen.getByRole('button', { name: 'Asociar a gasto o recurrencia' }));

    expect(screen.getByText('Asociar fila del extracto')).toBeInTheDocument();
    expect(screen.getAllByText('Supermercado enero').length).toBeGreaterThan(0);
    expect(
      screen.queryByRole('dialog', { name: 'Asociar a un gasto o recurrencia' }),
    ).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Cerrar selector' }));

    expect(screen.queryByText('Asociar fila del extracto')).not.toBeInTheDocument();
    expect(screen.getByText('Supermercado enero')).toBeInTheDocument();
  });

  it('permite cambiar la recurrencia sugerida desde el selector', async () => {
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
    render(
      <ToastProvider>
        <ImportCsvDialog open defaultAccountId="acc-1" onClose={vi.fn()} />
      </ToastProvider>,
    );

    await userEvent.upload(
      screen.getByLabelText('Archivo de movimientos'),
      csvFile(
        'Fecha;Concepto;Importe;Disponible\n01/02/2026;Recibo Simyo, Concepto: Simyo;3,50;100,00',
      ),
    );
    await waitFor(() => expect(screen.getByText('1 listo')).toBeInTheDocument());

    await userEvent.click(screen.getByRole('button', { name: /Cambiar asociación/ }));
    expect(screen.getByText('Asociar fila del extracto')).toBeInTheDocument();
    expect(screen.getByText('Recurrencias')).toBeInTheDocument();

    const selector = screen.getByRole('group', {
      name: 'Asociar a un movimiento o recurrencia',
    });
    await userEvent.click(within(selector).getByRole('button', { name: /Simyo/ }));

    await waitFor(() => expect(screen.getByText(/se importará vinculada/)).toBeInTheDocument());
    expect(screen.getByText('1 listo')).toBeInTheDocument();
  });

  it('asocia una fila a una recurrencia y la importa vinculada', async () => {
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
    render(
      <ToastProvider>
        <ImportCsvDialog open defaultAccountId="acc-1" onClose={vi.fn()} />
      </ToastProvider>,
    );

    await userEvent.upload(
      screen.getByLabelText('Archivo de movimientos'),
      csvFile(
        'Fecha;Concepto;Importe;Disponible\n01/02/2026;Recibo Simyo, Concepto: Simyo;3,50;100,00',
      ),
    );

    await waitFor(() => expect(screen.getByText('1 listo')).toBeInTheDocument());

    expect(screen.getByText('Parece «Simyo»')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Vincular con Simyo' }));

    await waitFor(() => expect(screen.getByText(/se importará vinculada/)).toBeInTheDocument());
    expect(screen.getByText('1 listo')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Confirmar' }));

    await waitFor(() => expect(state.movements).toHaveLength(1));
    expect(state.movements[0]?.recurrenceId).toBe('rec-simyo');
  });

  it('permite quitar el vínculo con una recurrencia', async () => {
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
    render(
      <ToastProvider>
        <ImportCsvDialog open defaultAccountId="acc-1" onClose={vi.fn()} />
      </ToastProvider>,
    );

    await userEvent.upload(
      screen.getByLabelText('Archivo de movimientos'),
      csvFile(
        'Fecha;Concepto;Importe;Disponible\n01/02/2026;Recibo Simyo, Concepto: Simyo;3,50;100,00',
      ),
    );
    await waitFor(() => expect(screen.getByText('1 listo')).toBeInTheDocument());

    await userEvent.click(screen.getByRole('button', { name: 'Vincular con Simyo' }));
    await waitFor(() => expect(screen.getByText(/se importará vinculada/)).toBeInTheDocument());

    await userEvent.click(screen.getByRole('button', { name: 'Quitar vínculo' }));

    await waitFor(() =>
      expect(screen.queryByText(/se importará vinculada/)).not.toBeInTheDocument(),
    );
    expect(state.settings.csvImportLinks).toHaveLength(0);
  });

  it('reconoce en una nueva importación la fila asociada', async () => {
    state.movements.push({
      id: 'mov-existing',
      accountId: 'acc-1',
      type: 'expense',
      amountMinor: 1250,
      currency: 'EUR',
      date: '2026-01-28',
      concept: 'Supermercado enero',
      category: 'Alimentación',
      createdAt: '',
    });
    state.settings.csvImportLinks = [
      {
        id: 'link-1',
        accountId: 'acc-1',
        movementId: 'mov-existing',
        concept: 'Supermercado enero',
        conceptKey: 'supermercado enero',
        amountMinor: 1250,
        type: 'expense',
        currency: 'EUR',
        createdAt: '',
      },
    ];
    render(
      <ToastProvider>
        <ImportCsvDialog open defaultAccountId="acc-1" onClose={vi.fn()} />
      </ToastProvider>,
    );

    await userEvent.upload(
      screen.getByLabelText('Archivo de movimientos'),
      csvFile('Fecha;Concepto;Importe;Disponible\n01/02/2026;Supermercado enero;12,50;100,00'),
    );

    await waitFor(() => expect(screen.getByText('Asociado a un gasto')).toBeInTheDocument());
    expect(screen.getByText('0 listos')).toBeInTheDocument();
  });

  it('permite mapear columnas a mano y generar la vista previa', async () => {
    render(
      <ToastProvider>
        <ImportCsvDialog open defaultAccountId="acc-1" onClose={vi.fn()} />
      </ToastProvider>,
    );

    await userEvent.upload(
      screen.getByLabelText('Archivo de movimientos'),
      csvFile('Día;Detalle;Cantidad\n01/02/2026;Compra;12,50'),
    );

    await waitFor(() => expect(screen.getByText('Configura el formato')).toBeInTheDocument());

    const mappingForm = document.querySelector('[data-mapping-form]');
    expect(mappingForm).not.toBeNull();
    expect(mappingForm).toHaveClass('bg-surface-sunken');
    expect(mappingForm).toHaveClass('gap-3');
    expect(mappingForm).toHaveClass('overflow-y-auto');
    expect(mappingForm).toHaveClass('flex-1');
    const formatTitle = screen.getByText('Configura el formato');
    expect(formatTitle.tagName).toBe('P');
    expect(formatTitle.parentElement).not.toHaveClass('border');

    const pick = async (label: RegExp, option: string) => {
      await userEvent.click(screen.getByRole('combobox', { name: label }));
      await userEvent.click(screen.getByRole('option', { name: option }));
    };

    await pick(/^Fecha/, '1. Día');
    await pick(/^Concepto/, '2. Detalle');
    await pick(/^Importe/, '3. Cantidad');

    await userEvent.click(screen.getByRole('button', { name: 'Ver vista previa' }));

    await waitFor(() => expect(screen.getByText('1 listo')).toBeInTheDocument());
    expect(screen.getByText('Compra')).toBeInTheDocument();
  });

  it('importa un .xlsx y oculta el separador en el mapeo', async () => {
    readSheetMock.mockResolvedValueOnce([
      ['Extracto de cuenta'],
      ['Fecha', 'Concepto', 'Importe', 'Saldo'],
      [new Date('2026-02-01T00:00:00.000Z'), 'Compra supermercado', -12.5, 100],
    ]);
    render(
      <ToastProvider>
        <ImportCsvDialog open defaultAccountId="acc-1" onClose={vi.fn()} />
      </ToastProvider>,
    );

    await userEvent.upload(screen.getByLabelText('Archivo de movimientos'), xlsxFile());

    await waitFor(() => expect(screen.getByText('1 listo')).toBeInTheDocument());
    expect(screen.getByText('Compra supermercado')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Ajustar mapeo' }));

    await waitFor(() => expect(screen.getByText('Formato de Santander')).toBeInTheDocument());
    expect(screen.queryByRole('combobox', { name: 'Separador' })).not.toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Formato de fecha' })).toBeInTheDocument();
  });

  it('importa un .xls y oculta el separador en el mapeo', async () => {
    xlsxReadMock.mockReturnValueOnce({
      SheetNames: ['Extracto'],
      Sheets: { Extracto: {} },
    });
    sheetToJsonMock.mockReturnValueOnce([
      ['Extracto de cuenta'],
      ['Fecha', 'Concepto', 'Importe', 'Saldo'],
      [new Date(2026, 1, 1), 'Compra supermercado', -12.5, 100],
    ]);
    render(
      <ToastProvider>
        <ImportCsvDialog open defaultAccountId="acc-1" onClose={vi.fn()} />
      </ToastProvider>,
    );

    await userEvent.upload(screen.getByLabelText('Archivo de movimientos'), xlsFile());

    await waitFor(() => expect(screen.getByText('1 listo')).toBeInTheDocument());
    expect(screen.getByText('Compra supermercado')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Ajustar mapeo' }));

    await waitFor(() => expect(screen.getByText('Formato de Santander')).toBeInTheDocument());
    expect(screen.queryByRole('combobox', { name: 'Separador' })).not.toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Formato de fecha' })).toBeInTheDocument();
  });
});
