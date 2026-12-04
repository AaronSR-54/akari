import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  VaultNewPasscodeScreen,
  VaultRecoveryKeyScreen,
  VaultSetupScreen,
  VaultUnlockScreen,
} from '@web/components/vault-screens';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('pantallas de la bóveda', () => {
  it('no deja crear una contraseña corta ni con confirmación distinta', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();
    render(<VaultSetupScreen plaintextRows={0} busy={false} error={null} onSubmit={onSubmit} />);

    await user.type(screen.getByLabelText(/^Contraseña/), 'corta');
    await user.type(screen.getByLabelText(/Repite/), 'corta');
    await user.click(screen.getByRole('button', { name: 'Crear contraseña' }));
    expect(screen.getByText(/al menos 8/)).toBeTruthy();
    expect(onSubmit).not.toHaveBeenCalled();

    await user.clear(screen.getByLabelText(/^Contraseña/));
    await user.type(screen.getByLabelText(/^Contraseña/), 'contraseña-larga');
    await user.type(screen.getByLabelText(/Repite/), 'otra-contraseña');
    await user.click(screen.getByRole('button', { name: 'Crear contraseña' }));
    expect(screen.getByText(/no coinciden/)).toBeTruthy();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('muestra los registros que se van a migrar', () => {
    render(<VaultSetupScreen plaintextRows={12} busy={false} error={null} onSubmit={vi.fn()} />);
    expect(screen.getByText(/12 registros/)).toBeTruthy();
  });

  it('no deja continuar sin confirmar que se guardó la clave', async () => {
    const onConfirm = vi.fn();
    const user = userEvent.setup();
    render(
      <VaultRecoveryKeyScreen
        recoveryKey="ABCDEFGH0123456789ABCDEFGH012345"
        onConfirm={onConfirm}
      />,
    );

    const button = screen.getByRole('button', { name: 'Continuar' }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    await user.click(screen.getByRole('checkbox'));
    expect(button.disabled).toBe(false);
    await user.click(button);
    expect(onConfirm).toHaveBeenCalled();
  });

  it('permite desbloquear con la clave de recuperación', async () => {
    const onUnlock = vi.fn().mockResolvedValue(undefined);
    const onRecovery = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();
    render(
      <VaultUnlockScreen
        busy={false}
        error="No se ha podido desbloquear el espacio local"
        onUnlock={onUnlock}
        onRecovery={onRecovery}
      />,
    );

    expect(screen.getByRole('alert').textContent).toMatch(/No se ha podido/);
    await user.click(screen.getByRole('button', { name: 'Usar clave de recuperación' }));
    await user.type(screen.getByLabelText(/Clave de recuperación/), 'ABCD-EFGH');
    await user.click(screen.getByRole('button', { name: 'Desbloquear' }));
    expect(onRecovery).toHaveBeenCalledWith('ABCD-EFGH');
  });

  it('pide una contraseña nueva tras la recuperación', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();
    render(<VaultNewPasscodeScreen busy={false} error={null} onSubmit={onSubmit} />);
    await user.type(screen.getByLabelText(/^Contraseña nueva/), 'contraseña-nueva');
    await user.type(screen.getByLabelText(/Repite/), 'contraseña-nueva');
    await user.click(screen.getByRole('button', { name: 'Guardar contraseña' }));
    expect(onSubmit).toHaveBeenCalledWith('contraseña-nueva');
  });
});
