'use client';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Account, Recurrence } from '@akari/domain';

const settingsState = vi.hoisted(() => ({ autoRegisterPayments: true }));

vi.mock('@web/components/providers', () => ({
  useData: () => ({ repositories: {} }),
}));
vi.mock('@web/components/hooks', () => ({
  useSettings: () => ({ autoRegisterPayments: settingsState.autoRegisterPayments }),
}));
vi.mock('@akari/ui', async () => {
  const actual = await vi.importActual<typeof import('@akari/ui')>('@akari/ui');
  return { ...actual, useToast: () => ({ toast: vi.fn() }) };
});

import { RecurrenceForm } from '@web/components/forms/recurrence-form';

const base = {
  currency: 'EUR',
  initialBalanceMinor: 1000,
  includeInTotal: true,
  createdAt: '2026-11-01T00:00:00.000Z',
  updatedAt: '2026-11-01T00:00:00.000Z',
};

const personal: Account = {
  ...base,
  id: 'acc-personal',
  name: 'Cuenta personal',
  type: 'personal',
};

const joint: Account = {
  ...base,
  id: 'acc-joint',
  name: 'Cuenta conjunta',
  type: 'joint',
};

const recurrence: Recurrence = {
  id: 'rec-1',
  accountId: 'acc-personal',
  type: 'expense',
  amountMinor: 1299,
  currency: 'EUR',
  concept: 'Vídeo',
  category: 'Suscripciones',
  frequency: 'monthly',
  nextDate: '2026-12-20',
  createdAt: '2026-11-01T00:00:00.000Z',
};

describe('RecurrenceForm', () => {
  beforeEach(() => {
    settingsState.autoRegisterPayments = true;
  });

  it('pide la cuenta cuando se crea desde el panel', () => {
    render(<RecurrenceForm accounts={[personal, joint]} />);
    expect(screen.getByRole('combobox', { name: /Cuenta/ })).not.toBeNull();
    expect(screen.getByRole('button', { name: 'Crear recurrencia' })).not.toBeNull();
  });

  it('oculta el selector y precarga los datos al editar', () => {
    render(
      <RecurrenceForm
        accounts={[personal, joint]}
        account={personal}
        recurrence={recurrence}
        showActions={false}
      />,
    );
    expect(screen.queryByRole('combobox', { name: /Cuenta/ })).toBeNull();
    expect(screen.getByRole('textbox', { name: /Concepto/ })).toHaveValue('Vídeo');
    expect(screen.getByRole('textbox', { name: /Importe/ })).toHaveValue('12,99');
  });

  it('muestra los errores al guardar sin datos', async () => {
    const user = userEvent.setup();
    render(<RecurrenceForm accounts={[personal, joint]} />);

    await user.click(screen.getByRole('button', { name: 'Crear recurrencia' }));

    expect(await screen.findByText('El concepto es obligatorio')).not.toBeNull();
    expect(screen.getByText('El importe debe ser mayor que cero')).not.toBeNull();
  });

  it('explica el registro automático o manual según el ajuste', () => {
    const { rerender } = render(<RecurrenceForm accounts={[personal, joint]} />);
    expect(screen.getByText(/se registrará automáticamente/)).not.toBeNull();

    settingsState.autoRegisterPayments = false;
    rerender(<RecurrenceForm accounts={[personal, joint]} />);
    expect(screen.getByText(/desde el aviso/)).not.toBeNull();
  });
});
