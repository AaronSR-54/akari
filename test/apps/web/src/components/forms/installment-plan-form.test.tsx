'use client';

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { addMonths, format, setDate } from 'date-fns';
import { describe, expect, it, vi } from 'vitest';
import {
  installmentCountForEndDate,
  type Account,
  type InstallmentPlan,
} from '@akari/domain';

const { put, getPlan, getAccount } = vi.hoisted(() => ({
  put: vi.fn().mockResolvedValue(undefined),
  getPlan: vi.fn(),
  getAccount: vi.fn(),
}));

vi.mock('@web/components/providers', () => ({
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

import { InstallmentPlanForm } from '@web/components/forms/installment-plan-form';
import { appTodayKey } from '@web/lib/clock';
import { parseDateOnly } from '@web/lib/format';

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

async function chooseSplit(user: ReturnType<typeof userEvent.setup>, label: string) {
  await user.click(screen.getByRole('tab', { name: label }));
}

async function pickDate(
  user: ReturnType<typeof userEvent.setup>,
  field: string,
  targetKey: string,
) {
  const target = parseDateOnly(targetKey);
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

async function pickMonth(
  user: ReturnType<typeof userEvent.setup>,
  field: string,
  months: number,
) {
  const target = addMonths(parseDateOnly(appTodayKey()), months);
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

async function pickNextMonth(user: ReturnType<typeof userEvent.setup>, field: string) {
  await pickMonth(user, field, 1);
}

function dateFieldValue(field: string): string {
  const label = Array.from(document.querySelectorAll('label')).find((element) =>
    element.textContent?.startsWith(field),
  );
  const button = label?.htmlFor ? document.getElementById(label.htmlFor) : null;
  return button?.textContent?.trim() ?? '';
}

describe('InstallmentPlanForm', () => {
  it('muestra la ayuda y todos los datos a la vez', () => {
    render(<InstallmentPlanForm accounts={[personal]} />);

    expect(screen.getByText(/Con al menos dos de los campos/)).not.toBeNull();
    const equalTab = screen.getByRole('tab', { name: 'Equitativo' });
    expect(equalTab.getAttribute('aria-describedby')).toBeTruthy();
    expect(
      screen.getByRole('tooltip', {
        name: 'Todas las cuotas tienen el mismo importe; los céntimos se reparten automáticamente.',
      }),
    ).not.toBeNull();
    expect(
      screen.getByRole('tooltip', {
        name: 'La primera cuota (entrada) y la última (pago final) pueden tener un importe distinto.',
      }),
    ).not.toBeNull();
    expect(screen.getByRole('textbox', { name: /Importe total/ })).not.toBeNull();
    expect(screen.getByRole('textbox', { name: /Importe de cada cuota/ })).not.toBeNull();
    expect(screen.getByRole('textbox', { name: /Número de cuotas/ })).not.toBeNull();
    expect(screen.queryByRole('combobox', { name: /Qué datos recuerdas/ })).toBeNull();
  });

  it('pide la cuenta y calcula el resumen con total y cuotas', async () => {
    const user = userEvent.setup();
    render(<InstallmentPlanForm accounts={[personal, joint]} />);

    expect(screen.getByRole('combobox', { name: /Cuenta/ })).not.toBeNull();

    await user.type(screen.getByRole('textbox', { name: /Concepto/ }), 'Portátil');
    await user.type(screen.getByRole('textbox', { name: /Importe total/ }), '300');
    await user.type(screen.getByRole('textbox', { name: /Número de cuotas/ }), '3');

    expect(summary()).toContain('3 cuotas de');
    expect(summary()).toContain('total');
  });

  it('deriva el plan desde la cuota y el número de cuotas', async () => {
    const user = userEvent.setup();
    render(<InstallmentPlanForm accounts={[personal]} />);

    await user.type(screen.getByRole('textbox', { name: /Importe de cada cuota/ }), '100');
    await user.type(screen.getByRole('textbox', { name: /Número de cuotas/ }), '3');

    expect(summary()).toContain('3 cuotas de');
  });

  it('rellena el total al cambiar la cuota o el número de cuotas', async () => {
    const user = userEvent.setup();
    render(<InstallmentPlanForm accounts={[personal]} />);

    const count = screen.getByRole('textbox', { name: /Número de cuotas/ });
    await user.type(count, '3');
    await user.type(screen.getByRole('textbox', { name: /Importe de cada cuota/ }), '100');

    expect(screen.getByRole('textbox', { name: /Importe total/ })).toHaveValue('300,00');

    await user.clear(count);
    await user.type(count, '4');

    expect(screen.getByRole('textbox', { name: /Importe total/ })).toHaveValue('400,00');
  });

  it('avisa cuando el capital supera el total de las cuotas', async () => {
    const user = userEvent.setup();
    render(<InstallmentPlanForm accounts={[personal]} />);

    await user.type(screen.getByRole('textbox', { name: /Concepto/ }), 'Cocina');
    await user.type(screen.getByRole('textbox', { name: /Capital financiado/ }), '60');
    await user.type(screen.getByRole('textbox', { name: /Importe de cada cuota/ }), '15');
    await user.type(screen.getByRole('textbox', { name: /Número de cuotas/ }), '3');

    expect(screen.getByRole('textbox', { name: /Importe total/ })).toHaveValue('45,00');
    expect(screen.getByText(/El capital supera el importe total en 15,00/)).not.toBeNull();

    await user.click(screen.getByRole('button', { name: 'Crear plan' }));

    expect(await screen.findByText('El capital no puede superar el importe total')).not.toBeNull();
  });

  it('rellena la cuota al cambiar el importe total', async () => {
    const user = userEvent.setup();
    render(<InstallmentPlanForm accounts={[personal]} />);

    await user.type(screen.getByRole('textbox', { name: /Importe total/ }), '300');
    await user.type(screen.getByRole('textbox', { name: /Número de cuotas/ }), '6');

    expect(screen.getByRole('textbox', { name: /Importe de cada cuota/ })).toHaveValue('50,00');

    await user.clear(screen.getByRole('textbox', { name: /Importe total/ }));
    await user.type(screen.getByRole('textbox', { name: /Importe total/ }), '600');

    expect(screen.getByRole('textbox', { name: /Importe de cada cuota/ })).toHaveValue('100,00');
  });

  it('ajusta la última fecha solo con el número de cuotas', async () => {
    const user = userEvent.setup();
    render(<InstallmentPlanForm accounts={[personal]} />);

    await user.type(screen.getByRole('textbox', { name: /Número de cuotas/ }), '4');

    const lastDate = dateFieldValue('Fecha de la última cuota');
    expect(lastDate).not.toBe('');
    expect(lastDate).not.toBe('Elegir fecha');
  });

  it('calcula el número de cuotas solo con la fecha de fin', async () => {
    const user = userEvent.setup();
    render(<InstallmentPlanForm accounts={[personal]} />);

    await pickNextMonth(user, 'Fecha de la última cuota');

    expect(screen.getByRole('textbox', { name: /Número de cuotas/ })).toHaveValue('2');
  });

  it('cuenta la fecha de fin fuera de cadencia como cuota final', async () => {
    const user = userEvent.setup();
    render(<InstallmentPlanForm accounts={[personal]} />);

    const today = appTodayKey();
    const target = format(setDate(addMonths(parseDateOnly(today), 3), 10), 'yyyy-MM-dd');
    const expected = installmentCountForEndDate(today, 'monthly', target).installments;

    await pickDate(user, 'Fecha de la última cuota', target);

    expect(screen.getByRole('textbox', { name: /Número de cuotas/ })).toHaveValue(
      String(expected),
    );
  });

  it('ajusta la última fecha al cambiar el número de cuotas', async () => {
    const user = userEvent.setup();
    render(<InstallmentPlanForm accounts={[personal]} />);

    await user.type(screen.getByRole('textbox', { name: /Importe de cada cuota/ }), '100');
    const count = screen.getByRole('textbox', { name: /Número de cuotas/ });
    await user.type(count, '3');

    const threeInstallments = dateFieldValue('Fecha de la última cuota');
    expect(threeInstallments).not.toBe('');
    expect(threeInstallments).not.toBe('Elegir fecha');

    await user.clear(count);
    await user.type(count, '4');

    expect(dateFieldValue('Fecha de la última cuota')).not.toBe(threeInstallments);
  });

  it('calcula el número de cuotas con la primera y la última fecha', async () => {
    const user = userEvent.setup();
    render(<InstallmentPlanForm accounts={[personal]} />);

    await user.type(screen.getByRole('textbox', { name: /Importe de cada cuota/ }), '100');
    await pickNextMonth(user, 'Fecha de la última cuota');
    expect(screen.getByRole('textbox', { name: /Número de cuotas/ })).toHaveValue('2');

    await pickMonth(user, 'Primera cuota', -1);

    expect(screen.getByRole('textbox', { name: /Número de cuotas/ })).toHaveValue('3');
  });

  it('deriva el plan desde el total y la fecha de fin', async () => {
    const user = userEvent.setup();
    render(<InstallmentPlanForm accounts={[personal]} />);

    await user.type(screen.getByRole('textbox', { name: /Importe total/ }), '300');
    await pickNextMonth(user, 'Fecha de la última cuota');

    expect(summary()).toContain('2 cuotas de');
    expect(summary()).toContain('total');
  });

  it('deriva el plan desde la cuota y la fecha de fin', async () => {
    const user = userEvent.setup();
    render(<InstallmentPlanForm accounts={[personal]} />);

    await user.type(screen.getByRole('textbox', { name: /Importe de cada cuota/ }), '100');
    await pickNextMonth(user, 'Fecha de la última cuota');

    expect(summary()).toContain('2 cuotas de');
    expect(screen.getByRole('textbox', { name: /Número de cuotas/ })).toHaveValue('2');
    expect(screen.getByRole('textbox', { name: /Importe total/ })).toHaveValue('200,00');
  });

  it('crea un plan con entrada y pago final desde el reparto personalizado', async () => {
    const user = userEvent.setup();
    put.mockClear();
    getAccount.mockResolvedValue(personal);
    render(<InstallmentPlanForm accounts={[personal]} />);

    await user.type(screen.getByRole('textbox', { name: /Concepto/ }), 'Cocina');
    await user.type(screen.getByRole('textbox', { name: /Importe total/ }), '1200');
    await user.clear(screen.getByRole('textbox', { name: /Número de cuotas/ }));
    await user.type(screen.getByRole('textbox', { name: /Número de cuotas/ }), '6');
    await chooseSplit(user, 'Personalizado');
    await user.type(screen.getByRole('textbox', { name: /Entrada/ }), '300');
    await user.type(screen.getByRole('textbox', { name: /Pago final/ }), '400');
    await user.type(screen.getByRole('textbox', { name: /Capital financiado/ }), '1100');

    expect(summary()).toContain('Entrada 300,00');
    expect(summary()).toContain('cuota habitual 125,00');
    expect(summary()).toContain('pago final 400,00');
    expect(summary()).toContain('intereses 100,00');
    expect(summary()).toContain('6 cuotas');

    await user.click(screen.getByRole('button', { name: 'Crear plan' }));

    await waitFor(() =>
      expect(put).toHaveBeenCalledWith(
        expect.objectContaining({
          concept: 'Cocina',
          totalMinor: 120000,
          installments: 6,
          downPaymentMinor: 30000,
          finalPaymentMinor: 40000,
          principalMinor: 110000,
        }),
      ),
    );
  });

  it('muestra la entrada y el pago final al editar un plan', async () => {
    const user = userEvent.setup();
    put.mockClear();
    getPlan.mockResolvedValue(plan);
    getAccount.mockResolvedValue(personal);
    const customPlan = { ...plan, downPaymentMinor: 30000, finalPaymentMinor: 40000 };
    render(<InstallmentPlanForm accounts={[personal]} plan={customPlan} />);

    expect(screen.getByRole('textbox', { name: /Entrada/ })).toHaveValue('300,00');
    expect(screen.getByRole('textbox', { name: /Pago final/ })).toHaveValue('400,00');

    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() =>
      expect(put).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'plan-1',
          paidInstallments: 3,
          downPaymentMinor: 30000,
          finalPaymentMinor: 40000,
        }),
      ),
    );
  });

  it('rechaza una entrada no positiva en el reparto personalizado', async () => {
    const user = userEvent.setup();
    render(<InstallmentPlanForm accounts={[personal]} />);

    await user.type(screen.getByRole('textbox', { name: /Concepto/ }), 'Cocina');
    await user.type(screen.getByRole('textbox', { name: /Importe total/ }), '1200');
    await chooseSplit(user, 'Personalizado');
    await user.type(screen.getByRole('textbox', { name: /Entrada/ }), '0');
    await user.click(screen.getByRole('button', { name: 'Crear plan' }));

    expect(await screen.findByText('La entrada debe ser mayor que cero')).not.toBeNull();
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
  });

  it('pide al menos dos datos para calcular el plan', async () => {
    const user = userEvent.setup();
    render(<InstallmentPlanForm accounts={[personal]} />);

    await user.type(screen.getByRole('textbox', { name: /Concepto/ }), 'Portátil');
    await user.click(screen.getByRole('button', { name: 'Crear plan' }));

    expect(await screen.findByText(/Indica al menos dos datos/)).not.toBeNull();
  });
});
