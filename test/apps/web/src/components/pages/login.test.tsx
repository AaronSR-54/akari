import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  enabled: false,
  user: null as { id: string; email: string } | null,
  onboardingCompleted: true,
  localData: false,
  replace: vi.fn(),
  push: vi.fn(),
  update: vi.fn(),
  startTemporarySession: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: state.replace, push: state.push }),
}));

vi.mock('@web/components/providers', () => ({
  useData: () => ({
    db: {},
    repositories: { settings: { update: state.update } },
  }),
}));

vi.mock('@web/hooks', () => ({
  useSettings: () => ({ onboardingCompleted: state.onboardingCompleted }),
}));

vi.mock('@web/hooks/screens/use-has-local-data', () => ({
  useHasLocalData: () => async () => state.localData,
}));

vi.mock('@web/components/cloud-provider', () => ({
  useCloud: () => ({
    enabled: state.enabled,
    user: state.user,
    startTemporarySession: state.startTemporarySession,
  }),
}));

vi.mock('@web/components/account-panel', () => ({
  CloudAuthForm: ({ onConnected }: { onConnected?: () => void }) => (
    <button type="button" onClick={onConnected}>
      Conectar
    </button>
  ),
}));

import { LoginScreen } from '@web/components/pages/login';

beforeEach(() => {
  state.enabled = false;
  state.user = null;
  state.onboardingCompleted = true;
  state.localData = false;
  for (const fn of [state.replace, state.push, state.update, state.startTemporarySession]) {
    fn.mockReset();
  }
  state.update.mockResolvedValue(undefined);
  localStorage.clear();
});

describe('LoginScreen', () => {
  it('sin nube avisa y permite continuar hasta el onboarding', async () => {
    state.onboardingCompleted = false;
    const user = userEvent.setup();
    render(<LoginScreen />);

    expect(screen.getByText('La nube no está configurada')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Continuar sin registrarte' }));

    await waitFor(() => expect(state.push).toHaveBeenCalledWith('/onboarding'));
    expect(state.startTemporarySession).toHaveBeenCalled();
    expect(state.update).not.toHaveBeenCalled();
  });

  it('con datos locales entra directo al resumen y completa el onboarding', async () => {
    state.localData = true;
    state.onboardingCompleted = false;
    const user = userEvent.setup();
    render(<LoginScreen />);

    await user.click(screen.getByRole('button', { name: 'Continuar sin registrarte' }));

    await waitFor(() => expect(state.push).toHaveBeenCalledWith('/'));
    expect(state.update).toHaveBeenCalledWith({ onboardingCompleted: true });
  });

  it('al haber sesión va al resumen y bloquea el scroll mientras está abierta', async () => {
    state.user = { id: 'u1', email: 'ana@example.com' };
    const { unmount } = render(<LoginScreen />);

    await waitFor(() => expect(state.replace).toHaveBeenCalledWith('/'));
    expect(document.body.style.overflow).toBe('hidden');
    expect(state.update).not.toHaveBeenCalled();

    unmount();
    expect(document.body.style.overflow).toBe('');
  });

  it('mantiene el onboarding cuando el acceso viene de un alta', async () => {
    state.user = { id: 'u1', email: 'ana@example.com' };
    state.onboardingCompleted = false;
    localStorage.setItem('akari:onboarding-after-signup', '1');

    render(<LoginScreen />);

    await waitFor(() => expect(state.replace).toHaveBeenCalledWith('/onboarding'));
  });

  it('tras volver del OAuth con sesión no pide credenciales y elige asistente o resumen', async () => {
    state.user = { id: 'u1', email: 'ana@example.com' };
    state.onboardingCompleted = false;
    localStorage.setItem('akari:onboarding-after-signup', '1');
    const first = render(<LoginScreen />);

    await waitFor(() => expect(state.replace).toHaveBeenCalledWith('/onboarding'));
    first.unmount();

    state.replace.mockClear();
    state.onboardingCompleted = true;
    localStorage.removeItem('akari:onboarding-after-signup');
    render(<LoginScreen />);

    await waitFor(() => expect(state.replace).toHaveBeenCalledWith('/'));
    expect(state.push).not.toHaveBeenCalled();
  });

  it('con nube muestra el formulario y conecta con la cuenta', async () => {
    state.enabled = true;
    const user = userEvent.setup();
    render(<LoginScreen />);

    expect(screen.queryByText('La nube no está configurada')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Conectar' }));

    await waitFor(() => expect(state.replace).toHaveBeenCalledWith('/'));
  });
});
