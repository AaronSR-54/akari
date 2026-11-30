'use client';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { addMonths, format } from 'date-fns';
import { describe, expect, it, vi } from 'vitest';
import type { Account, InstallmentPlan } from '@akari/domain';

const { put, getPlan, getAccount } = vi.hoisted(() => ({
  put: vi.fn().mockResolvedValue(undefined),
  getPlan: vi.fn(),
  getAccount: vi.fn(),
}));

vi.mock('../providers', () => ({
  useData: () => ({
    repositories: {
      installments: { put, get: getPlan },
      accounts: { get: getAccount },
    },
  }),
}));
vi.mock('@akari/ui', async () => {
  const actual = await vi.importActual<typeof import('@akari/ui')>('@akari/ui');
  return { ...actual, useToast: () => ({ toast: vi.fn() }) };
});

import { InstallmentPlanForm } from './installment-plan-form';
import { appTodayKey } from '../../lib/clock';
import { parseDateOnly } from '../../lib/format';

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

const summary = () => document.querySelector('[data-installment-summary]')?.textContent ?? '';

const plan: InstallmentPlan = {
  id: 'plan-1',
  accountId: personal.id,
  concept: 'Portátil',
  totalMinor: 120000,
  currency: 'EUR',
  installments: 12,
  paidInstallments: 3,
  firstDueDate: '2026-11-15',
  frequency: 'monthly',
  createdAt: '2026-11-01T00:00:00.000Z',
};

async function chooseMode(user: ReturnType<typeof userEvent.setup>, label: string) {
  await user.click(screen.getByRole('combobox', { name: /Qué datos recuerdas/ }));
  await user.click(screen.getByRole('option', { name: label }));
}

async function pickNextMonth(user: ReturnType<typeof userEvent.setup>, field: string) {
  const target = addMonths(parseDateOnly(appTodayKey()), 1);
  const targetKey = format(target, 'yyyy-MM-dd');
  const now = new Date();
  const delta =
    (target.getFullYear() - now.getFullYear()) * 12 + (target.getMonth() - now.getMonth());
  const label = Array.from(document.querySelectorAll('label')).find((element) =>
    element.textContent?.startsWith(field),
  );
  const button = label?.htmlFor ? document.getElementById(label.htmlFor) : null;
  if (!button) throw new Error(`No se encontró el campo ${field}`);
  await user.click(button);
  for (let index = 0; index < Math.abs(delta); index += 1) {
    await user.click(
      screen.getByRole('button', { name: delta > 0 ? 'Mes siguiente' : 'Mes anterior' }),
    );
  }
  const day = document.querySelector<HTMLButtonElement>(`[data-day="${targetKey}"]`);
  if (!day) throw new Error(`No se encontró el día ${targetKey}`);
  await user.click(day);
}

describe('InstallmentPlanForm', () => {
  it('pide la cuenta y calcula el resumen con total y cuotas', async () => {
    const user = userEvent.setup();
    render(<InstallmentPlanForm accounts={[personal, joint]} />);

    expect(screen.getByRole('combobox', { name: /Cuenta/ })).not.toBeNull();

    await user.type(screen.getByRole('textbox', { name: /Concepto/ }), 'Portátil');
    await user.type(screen.getByRole('textbox', { name: /Importe total/ }), '300');
    await user.clear(screen.getByRole('textbox', { name: /Número de cuotas/ }));
    await user.type(screen.getByRole('textbox', { name: /Número de cuotas/ }), '3');

    expect(summary()).toContain('3 cuotas de');
    expect(summary()).toContain('total');
  });

  it('deriva el plan desde la cuota y el número de cuotas', async () => {
    const user = userEvent.setup();
    render(<InstallmentPlanForm accounts={[personal]} />);

    await chooseMode(user, 'Importe de cada cuota y número de cuotas');
    await user.type(screen.getByRole('textbox', { name: /Importe de cada cuota/ }), '100');
    await user.clear(screen.getByRole('textbox', { name: /Número de cuotas/ }));
    await user.type(screen.getByRole('textbox', { name: /Número de cuotas/ }), '3');

    expect(summary()).toContain('3 cuotas de');
  });

  it('deriva el plan desde el total y la fecha de fin', async () => {
    const user = userEvent.setup();
    render(<InstallmentPlanForm accounts={[personal]} />);

    await chooseMode(user, 'Importe total y fecha de fin');
    await user.type(screen.getByRole('textbox', { name: /Importe total/ }), '300');
    await pickNextMonth(user, 'Fecha de la última cuota');

    expect(summary()).toContain('2 cuotas de');
    expect(summary()).toContain('total');
  });

  it('deriva el plan desde la cuota y la fecha de fin', async () => {
    const user = userEvent.setup();
    render(<InstallmentPlanForm accounts={[personal]} />);

    await chooseMode(user, 'Importe de cada cuota y fecha de fin');
    await user.type(screen.getByRole('textbox', { name: /Importe de cada cuota/ }), '100');
    await pickNextMonth(user, 'Fecha de la última cuota');

    expect(summary()).toContain('2 cuotas de');
  });

  it('edita un plan existente y conserva su progreso', async () => {
    const user = userEvent.setup();
    put.mockClear();
    getPlan.mockResolvedValue(plan);
    getAccount.mockResolvedValue(personal);
    render(<InstallmentPlanForm accounts={[personal]} plan={plan} />);

    const concept = screen.getByRole('textbox', { name: /Concepto/ });
    await user.clear(concept);
    await user.type(concept, 'Portátil nuevo');
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(put).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'plan-1',
        concept: 'Portátil nuevo',
        installments: 12,
        paidInstallments: 3,
      }),
    );
  });

  it('muestra los errores al guardar sin datos', async () => {
    const user = userEvent.setup();
    render(<InstallmentPlanForm accounts={[personal]} />);

    await user.click(screen.getByRole('button', { name: 'Crear plan' }));

    expect(await screen.findByText('El concepto es obligatorio')).not.toBeNull();
    expect(screen.getByText('El importe total debe ser mayor que cero')).not.toBeNull();
  });
});
