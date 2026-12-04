import { describe, expect, it } from 'vitest';
import {
  formatMinor,
  type Account,
  type InstallmentPlan,
} from '@akari/domain';
import {
  amountInput,
  calculateInstallmentInterest,
  endDateFromInstallmentCount,
  fillInstallmentPlanFromAmount,
  fillInstallmentPlanFromEndDate,
  fillInstallmentPlanFromTotal,
  formatInstallmentPlanSummary,
  initialInstallmentPlanValues,
  installmentCountFromEndDate,
  installmentInterestMessage,
  installmentPlanCustomSummaryParts,
  resolveInstallmentPlanForm,
  selectInstallmentPlanAccount,
  validateInstallmentPlanForm,
  type InstallmentPlanFormValues,
} from '@web/lib/installment-plan-form';

const TODAY = '2026-11-29';

const account: Account = {
  id: 'acc-1',
  name: 'Cuenta',
  type: 'personal',
  currency: 'EUR',
  initialBalanceMinor: 0,
  includeInTotal: true,
  createdAt: '2026-01-01',
  updatedAt: '2026-01-01',
};

const plan: InstallmentPlan = {
  id: 'plan-1',
  accountId: 'acc-1',
  concept: 'Compra',
  totalMinor: 120000,
  currency: 'EUR',
  installments: 12,
  paidInstallments: 0,
  firstDueDate: '2026-01-10',
  frequency: 'monthly',
  createdAt: '2026-01-01',
};

const customPlan: InstallmentPlan = {
  ...plan,
  downPaymentMinor: 10000,
  finalPaymentMinor: 20000,
  principalMinor: 100000,
};

function baseValues(overrides: Partial<InstallmentPlanFormValues> = {}): InstallmentPlanFormValues {
  return {
    ...initialInstallmentPlanValues({ accounts: [account], today: TODAY }),
    concept: 'Compra',
    total: '1200,00',
    installments: '12',
    firstDueDate: '2026-01-10',
    ...overrides,
  };
}

describe('valores iniciales', () => {
  it('crea un plan vacío con la primera cuenta y la fecha de hoy', () => {
    const values = initialInstallmentPlanValues({ accounts: [account], today: TODAY });

    expect(values).toMatchObject({
      accountId: 'acc-1',
      concept: '',
      total: '',
      installments: '',
      installmentAmount: '',
      endDate: '',
      paidInstallments: '0',
      firstDueDate: TODAY,
      frequency: 'monthly',
      split: 'equal',
      downPayment: '',
      finalPayment: '',
      principal: '',
    });
  });

  it('respeta la cuenta fija cuando se crea desde una cuenta', () => {
    const other = { ...account, id: 'acc-2', name: 'Otra' };
    const values = initialInstallmentPlanValues({
      accounts: [other],
      account,
      today: TODAY,
    });

    expect(values.accountId).toBe('acc-1');
  });

  it('rellena un plan existente incluida la entrada, el pago final y el capital', () => {
    const values = initialInstallmentPlanValues({
      accounts: [account],
      plan: customPlan,
      today: TODAY,
    });

    expect(values).toMatchObject({
      accountId: 'acc-1',
      concept: 'Compra',
      total: '1200,00',
      installments: '12',
      installmentAmount: '90,00',
      endDate: '2026-12-10',
      firstDueDate: '2026-01-10',
      split: 'custom',
      downPayment: '100,00',
      finalPayment: '200,00',
      principal: '1000,00',
    });
  });
});

describe('selectInstallmentPlanAccount', () => {
  it('prioriza la cuenta fija al crear y busca por id si no la hay', () => {
    expect(
      selectInstallmentPlanAccount({
        accounts: [account],
        account,
        accountId: 'otra',
      }),
    ).toBe(account);

    expect(
      selectInstallmentPlanAccount({ accounts: [account], accountId: 'acc-1' }),
    ).toBe(account);
  });

  it('al editar resuelve la cuenta del plan por id', () => {
    const other = { ...account, id: 'acc-2' };
    expect(
      selectInstallmentPlanAccount({
        accounts: [other, account],
        account: other,
        plan,
        accountId: 'acc-1',
      }),
    ).toBe(account);
  });
});

describe('resolveInstallmentPlanForm', () => {
  it('resuelve total y número de cuotas', () => {
    const resolved = resolveInstallmentPlanForm(baseValues(), 'EUR');

    expect(resolved).toMatchObject({
      totalMinor: 120000,
      installments: 12,
      installmentAmountMinor: 10000,
      endDate: '2026-12-10',
    });
  });

  it('deriva las cuotas desde total e importe', () => {
    const resolved = resolveInstallmentPlanForm(
      baseValues({ installments: '', installmentAmount: '100,00' }),
      'EUR',
    );

    expect(resolved.installments).toBe(12);
  });

  it('falla cuando no hay datos suficientes', () => {
    expect(() =>
      resolveInstallmentPlanForm(baseValues({ installments: '', total: '' }), 'EUR'),
    ).toThrow();
  });
});

describe('relleno automático', () => {
  it('rellena desde la fecha de fin', () => {
    const values = baseValues({
      total: '',
      installments: '',
      installmentAmount: '100,00',
      endDate: '',
    });
    expect(fillInstallmentPlanFromEndDate(values, '2026-12-10', 'EUR')).toMatchObject({
      installments: '12',
      endDate: '2026-12-10',
      total: '1200,00',
    });
  });

  it('no pisa el total ni el importe que ya existen', () => {
    const values = baseValues({ endDate: '', installmentAmount: '100,00' });
    expect(fillInstallmentPlanFromEndDate(values, '2026-12-10', 'EUR')).toEqual({
      installments: '12',
      endDate: '2026-12-10',
    });
  });

  it('rellena desde el importe de la cuota manteniendo el número de cuotas', () => {
    const values = baseValues({ total: '', installmentAmount: '', endDate: '' });
    expect(fillInstallmentPlanFromAmount(values, '100,00', 'EUR')).toMatchObject({
      total: '1200,00',
      endDate: '2026-12-10',
      installments: '12',
    });
  });

  it('puede calcular el total sin sincronizar el número de cuotas', () => {
    const values = baseValues({
      total: '',
      installments: '6',
      installmentAmount: '200,00',
      endDate: '',
    });
    const patch = fillInstallmentPlanFromAmount(values, '200,00', 'EUR', { syncCount: false });

    expect(patch.total).toBe('1200,00');
    expect(patch.installments).toBeUndefined();
  });

  it('rellena desde el importe total', () => {
    const values = baseValues({
      total: '',
      installments: '',
      installmentAmount: '100,00',
      endDate: '',
    });
    expect(fillInstallmentPlanFromTotal(values, '1200,00', 'EUR')).toMatchObject({
      installments: '12',
      installmentAmount: '100,00',
      endDate: '2026-12-10',
    });
  });

  it('calcula la fecha de fin desde el número de cuotas y al revés', () => {
    const values = baseValues({ endDate: '' });

    expect(endDateFromInstallmentCount(values, '12')).toEqual({ endDate: '2026-12-10' });
    expect(endDateFromInstallmentCount(values, '1')).toEqual({});
    expect(installmentCountFromEndDate(values, '2026-12-10')).toEqual({ installments: '12' });
    expect(installmentCountFromEndDate(values, '2025-12-10')).toEqual({});
  });

  it('devuelve un parche vacío cuando faltan datos', () => {
    const empty = initialInstallmentPlanValues({ accounts: [account], today: TODAY });

    expect(fillInstallmentPlanFromEndDate(empty, '2026-12-10', 'EUR')).toEqual({});
    expect(fillInstallmentPlanFromAmount(empty, '', 'EUR')).toEqual({});
    expect(fillInstallmentPlanFromTotal(empty, '', 'EUR')).toEqual({});
  });
});

describe('validación', () => {
  it('acepta un formulario válido y devuelve el plan resuelto', () => {
    const result = validateInstallmentPlanForm({
      values: baseValues(),
      accounts: [account],
      currency: 'EUR',
    });

    expect(result.errors).toEqual({});
    expect(result.resolved).toMatchObject({ totalMinor: 120000, installments: 12 });
  });

  it('exige cuenta y concepto', () => {
    const result = validateInstallmentPlanForm({
      values: baseValues({ accountId: '', concept: '  ' }),
      accounts: [account],
      currency: 'EUR',
    });

    expect(result.errors.accountId).toBeTruthy();
    expect(result.errors.concept).toBeTruthy();
    expect(result.resolved).toBeNull();
  });

  it('valida importes y número de cuotas', () => {
    const invalid = validateInstallmentPlanForm({
      values: baseValues({ total: 'abc', installments: '1', installmentAmount: '0' }),
      accounts: [account],
      currency: 'EUR',
    });

    expect(invalid.errors.totalMinor).toBeTruthy();
    expect(invalid.errors.installments).toBeTruthy();
    expect(invalid.errors.installmentAmountMinor).toBeTruthy();
  });

  it('no permite menos cuotas que las ya pagadas al editar', () => {
    const result = validateInstallmentPlanForm({
      values: baseValues({ installments: '2' }),
      accounts: [account],
      plan: { ...plan, paidInstallments: 3 },
      currency: 'EUR',
    });

    expect(result.errors.installments).toBeTruthy();
  });

  it('valida el orden de fechas y las cuotas personalizadas', () => {
    const result = validateInstallmentPlanForm({
      values: baseValues({
        endDate: '2025-12-10',
        split: 'custom',
        downPayment: '0',
        finalPayment: '0',
      }),
      accounts: [account],
      currency: 'EUR',
    });

    expect(result.errors.endDate).toBeTruthy();
    expect(result.errors.downPaymentMinor).toBeTruthy();
    expect(result.errors.finalPaymentMinor).toBeTruthy();
  });

  it('valida el capital y que no supere el total', () => {
    const invalid = validateInstallmentPlanForm({
      values: baseValues({ principal: '0' }),
      accounts: [account],
      currency: 'EUR',
    });
    expect(invalid.errors.principalMinor).toBeTruthy();

    const exceeds = validateInstallmentPlanForm({
      values: baseValues({ principal: '1300,00' }),
      accounts: [account],
      currency: 'EUR',
    });
    expect(exceeds.errors.principalMinor).toBe('El capital no puede superar el importe total');
  });

  it('valida las cuotas ya pagadas', () => {
    const result = validateInstallmentPlanForm({
      values: baseValues({ paidInstallments: '1,5' }),
      accounts: [account],
      currency: 'EUR',
    });

    expect(result.errors.paidInstallments).toBeTruthy();
  });
});

describe('intereses', () => {
  const summary = resolveInstallmentPlanForm(baseValues(), 'EUR');

  it('calcula la diferencia sobre el capital', () => {
    const result = calculateInstallmentInterest({
      summary,
      principal: '1000,00',
      currency: 'EUR',
    });

    expect(result.interest).toEqual({ minor: 20000, percent: 20 });
    expect(result.principalExceedsTotal).toBe(false);
    expect(result.interestSummary).toContain('intereses');
    expect(result.interestSummary).toContain('20 %');
  });

  it('avisa cuando el capital supera el total', () => {
    const result = calculateInstallmentInterest({
      summary,
      principal: '1300,00',
      currency: 'EUR',
    });

    expect(result.interest).toBeNull();
    expect(result.principalExceedsTotal).toBe(true);
    expect(result.missingToCoverCapital).toBe(10000);
    expect(result.interestSummary).toBe('');
  });

  it('no calcula intereses sin capital', () => {
    const result = calculateInstallmentInterest({
      summary,
      principal: '',
      currency: 'EUR',
    });

    expect(result.interest).toBeNull();
    expect(result.interestSummary).toBe('');
  });

  it('describe los tres estados del aviso', () => {
    const exceeds = installmentInterestMessage({
      principalExceedsTotal: true,
      missingToCoverCapital: 10000,
      interest: null,
      currency: 'EUR',
    });
    expect(exceeds).toContain(formatMinor(10000, 'EUR'));

    expect(
      installmentInterestMessage({
        principalExceedsTotal: false,
        missingToCoverCapital: null,
        interest: { minor: 20000, percent: 20 },
        currency: 'EUR',
      }),
    ).toBe('Sobre el capital financiado.');

    expect(
      installmentInterestMessage({
        principalExceedsTotal: false,
        missingToCoverCapital: null,
        interest: null,
        currency: 'EUR',
      }),
    ).toBe('Indica el capital para calcularlos.');
  });
});

describe('resumen', () => {
  it('describe entrada, cuota habitual y pago final', () => {
    const summary = resolveInstallmentPlanForm(
      baseValues({ split: 'custom', downPayment: '100,00', finalPayment: '200,00' }),
      'EUR',
    );
    const parts = installmentPlanCustomSummaryParts(summary, 'custom', 'EUR');

    expect(parts).toEqual([
      `Entrada ${formatMinor(10000, 'EUR')}`,
      `cuota habitual ${formatMinor(9000, 'EUR')}`,
      `pago final ${formatMinor(20000, 'EUR')}`,
    ]);
    expect(installmentPlanCustomSummaryParts(summary, 'equal', 'EUR')).toEqual([]);
  });

  it('compone el texto con el número de cuotas, la última fecha y el total', () => {
    const summary = resolveInstallmentPlanForm(baseValues(), 'EUR');
    const text = formatInstallmentPlanSummary({
      summary,
      customParts: [],
      interestSummary: '',
      currency: 'EUR',
    });

    expect(text).toContain('12 cuotas de ≈');
    expect(text).toContain('10 de diciembre de 2026');
    expect(text).toContain(`total ${formatMinor(120000, 'EUR')}`);
  });

  it('formatea el importe de entrada como en el formulario', () => {
    expect(amountInput(120000, 'EUR')).toBe('1200,00');
  });
});
