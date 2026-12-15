import { describe, expect, it } from 'vitest';
import type { Account } from '@akari/domain';
import {
  accountSelectIds,
  resolveAccountSelectLabel,
  resolveAccountSelectMobileTitle,
  shouldUseAnchoredPanel,
} from '@web/lib/account-select';

const accounts = [
  { id: 'acc-1', name: 'Cuenta diaria' },
  { id: 'acc-2', name: 'Ahorro' },
] as Account[];

describe('account select helpers', () => {
  it('deriva los identificadores a partir del id generado', () => {
    expect(accountSelectIds('abc')).toEqual({
      triggerId: 'account-select-abc',
      listboxId: 'account-select-abc-listbox',
    });
  });

  it('resuelve la etiqueta seleccionada o el texto vacío', () => {
    expect(resolveAccountSelectLabel(accounts, 'acc-2', 'Todas')).toBe('Ahorro');
    expect(resolveAccountSelectLabel(accounts, '', 'Todas')).toBe('Todas');
    expect(resolveAccountSelectLabel(accounts, 'missing', 'Todas')).toBe('Todas');
  });

  it('usa un título específico para la hoja de un encabezado', () => {
    expect(
      resolveAccountSelectMobileTitle({ variant: 'heading', ariaLabel: 'Cuentas' }),
    ).toBe('Cambiar de cuenta');
    expect(
      resolveAccountSelectMobileTitle({
        variant: 'pill',
        ariaLabel: 'Cuentas',
        mobileTitle: 'Elegir cuenta',
      }),
    ).toBe('Elegir cuenta');
    expect(resolveAccountSelectMobileTitle({ variant: 'pill', ariaLabel: 'Cuentas' })).toBe(
      'Cuentas',
    );
  });

  it('abre el panel anclado en escritorio o cuando el primitivo lo indica', () => {
    expect(shouldUseAnchoredPanel({ desktop: true, anchored: false })).toBe(true);
    expect(shouldUseAnchoredPanel({ desktop: false, anchored: true })).toBe(true);
    expect(shouldUseAnchoredPanel({ desktop: false, anchored: false })).toBe(false);
  });
});
