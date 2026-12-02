import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Settings } from '@akari/domain';

const replace = vi.hoisted(() => vi.fn());
const update = vi.hoisted(() => vi.fn());
const loadDemo = vi.hoisted(() => vi.fn());
const startTemporarySession = vi.hoisted(() => vi.fn());

const settings: Settings = vi.hoisted(() => ({
  id: 'app',
  theme: 'system',
  shellMode: 'sidebar',
  onboardingCompleted: false,
  demoLoaded: false,
  primaryCurrency: 'EUR',
  primaryIncomeDay: null,
  displayName: 'Marta',
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace }),
}));

vi.mock('@web/components/providers', () => ({
  useData: () => ({
    repositories: { settings: { update } },
    ready: true,
    error: null,
  }),
}));

vi.mock('@web/components/hooks/settings', () => ({
  useSettings: () => settings,
}));

vi.mock('@web/components/hooks/use-demo-data', () => ({
  useDemoDataLoader: () => loadDemo,
}));

vi.mock('@web/components/cloud-provider', () => ({
  useCloud: () => ({
    enabled: false,
    demoMode: false,
    status: 'disabled',
    user: null,
    lastSyncedAt: null,
    pendingChanges: 0,
    error: null,
    hasLocalData: false,
    hasUnlinkedLocalData: false,
    temporarySession: null,
    sessionReady: true,
    hasUser: false,
    startTemporarySession,
    signUp: vi.fn(),
    signIn: vi.fn(),
    signInWithGoogle: vi.fn(),
    signOut: vi.fn(),
    syncNow: vi.fn(),
  }),
}));

vi.mock('@akari/ui', async () => {
  const actual = await vi.importActual<typeof import('@akari/ui')>('@akari/ui');
  return { ...actual, useToast: () => ({ toast: vi.fn() }) };
});

class ResizeObserverStub {
  observe() {}
  disconnect() {}
}

vi.stubGlobal('ResizeObserver', ResizeObserverStub);

import { OnboardingScreen } from '@web/components/pages/onboarding';

beforeEach(() => {
  update.mockReset();
  update.mockResolvedValue(settings);
  replace.mockReset();
  loadDemo.mockReset();
  startTemporarySession.mockReset();
});

describe('onboarding', () => {
  it('parte del nombre guardado y recorre los pasos hasta terminar', async () => {
    const user = userEvent.setup();
    render(<OnboardingScreen />);

    expect(screen.getByRole('heading', { name: '¿Cómo te llamas?' })).toBeInTheDocument();
    const name = await screen.findByPlaceholderText('Tu nombre');
    expect(name).toHaveValue('Marta');

    await user.clear(name);
    await user.type(name, 'Ana');
    await user.click(screen.getByRole('button', { name: 'Continuar' }));
    await waitFor(() => expect(update).toHaveBeenCalledWith({ displayName: 'Ana' }));

    expect(
      await screen.findByRole('heading', { name: 'Tu divisa favorita' }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /USD/ }));
    await user.click(screen.getByRole('button', { name: 'Continuar' }));
    await waitFor(() => expect(update).toHaveBeenCalledWith({ primaryCurrency: 'USD' }));

    expect(await screen.findByRole('heading', { name: 'Tu ingreso mensual' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'No lo tengo' }));
    await waitFor(() => expect(update).toHaveBeenCalledWith({ primaryIncomeDay: null }));

    expect(await screen.findByRole('heading', { name: 'Tu banco' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Continuar' }));

    expect(await screen.findByRole('heading', { name: 'Guarda tus datos' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Terminar' }));

    await waitFor(() =>
      expect(update).toHaveBeenCalledWith({ onboardingCompleted: true }),
    );
    expect(startTemporarySession).toHaveBeenCalled();
    expect(replace).toHaveBeenCalledWith('/');
  });

  it('permite volver atrás y cargar los datos de ejemplo desde el primer paso', async () => {
    const user = userEvent.setup();
    render(<OnboardingScreen />);

    await user.click(screen.getByRole('button', { name: 'Continuar' }));
    expect(
      await screen.findByRole('heading', { name: 'Tu divisa favorita' }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Atrás' }));
    expect(screen.getByRole('heading', { name: '¿Cómo te llamas?' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Ver con datos de ejemplo' }));
    await waitFor(() => expect(loadDemo).toHaveBeenCalledTimes(1));
    expect(replace).toHaveBeenCalledWith('/');
  });
});
