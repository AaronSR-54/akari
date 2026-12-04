import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Settings } from '@akari/domain';

const mocks = vi.hoisted(() => ({
  settings: null as Settings | null,
  user: null as { id: string; email: string } | null,
  replace: vi.fn(),
  updateSettings: vi.fn(),
  updatePreferences: vi.fn(),
  loadDemo: vi.fn(),
  toast: vi.fn(),
  startTemporarySession: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: mocks.replace }),
}));

vi.mock('@web/components/providers', () => ({
  useData: () => ({
    repositories: { settings: { update: mocks.updateSettings } },
    ready: true,
    error: null,
  }),
}));

vi.mock('@web/hooks/data/settings', () => ({
  useSettings: () => mocks.settings,
}));

vi.mock('@web/hooks/screens/use-demo-data', () => ({
  useDemoDataLoader: () => mocks.loadDemo,
}));

vi.mock('@web/components/cloud-provider', () => ({
  useCloud: () => ({
    user: mocks.user,
    startTemporarySession: mocks.startTemporarySession,
  }),
}));

vi.mock('@akari/domain', async () => {
  const actual = await vi.importActual<typeof import('@akari/domain')>('@akari/domain');
  return { ...actual, updateProfilePreferences: mocks.updatePreferences };
});

vi.mock('@akari/ui', async () => {
  const actual = await vi.importActual<typeof import('@akari/ui')>('@akari/ui');
  return { ...actual, useToast: () => ({ toast: mocks.toast }) };
});

import { useOnboarding } from '@web/hooks/screens/use-onboarding';

const repositories = { settings: { update: mocks.updateSettings } };

function settings(overrides: Partial<Settings> = {}): Settings {
  return {
    id: 'app',
    theme: 'system',
    shellMode: 'sidebar',
    onboardingCompleted: false,
    demoLoaded: false,
    primaryCurrency: 'EUR',
    primaryIncomeDay: null,
    displayName: 'Marta',
    ...overrides,
  };
}

beforeEach(() => {
  mocks.settings = settings();
  mocks.user = null;
  for (const fn of [
    mocks.replace,
    mocks.updateSettings,
    mocks.updatePreferences,
    mocks.loadDemo,
    mocks.toast,
    mocks.startTemporarySession,
  ]) {
    fn.mockReset();
  }
  mocks.updateSettings.mockResolvedValue(undefined);
  mocks.updatePreferences.mockResolvedValue(undefined);
  mocks.loadDemo.mockResolvedValue(undefined);
  localStorage.clear();
});

describe('useOnboarding', () => {
  it('carga los valores guardados en los borradores', async () => {
    mocks.settings = settings({ displayName: 'Lucía', primaryCurrency: 'USD', primaryIncomeDay: 25 });
    const { result } = renderHook(() => useOnboarding());

    await waitFor(() => expect(result.current.nameDraft).toBe('Lucía'));
    expect(result.current.currencyDraft).toBe('USD');
    expect(result.current.incomeDayDraft).toBe('25');
    expect(result.current.step).toBe('name');
    expect(result.current.totalSteps).toBeGreaterThan(1);
  });

  it('recorre los pasos guardando cada preferencia', async () => {
    const { result } = renderHook(() => useOnboarding());
    await waitFor(() => expect(result.current.nameDraft).toBe('Marta'));

    await act(() => result.current.continueStep());
    expect(mocks.updatePreferences).toHaveBeenLastCalledWith(repositories, {
      displayName: 'Marta',
    });
    expect(result.current.step).toBe('currency');

    act(() => result.current.setCurrencyDraft('USD'));
    await act(() => result.current.continueStep());
    expect(mocks.updatePreferences).toHaveBeenLastCalledWith(repositories, {
      primaryCurrency: 'USD',
    });
    expect(result.current.step).toBe('income');

    act(() => result.current.setIncomeDayDraft('25'));
    await act(() => result.current.continueStep());
    expect(mocks.updatePreferences).toHaveBeenLastCalledWith(repositories, {
      primaryIncomeDay: 25,
    });
    expect(result.current.step).toBe('banks');

    await act(() => result.current.continueStep());
    expect(result.current.step).toBe('cloud');
  });

  it('permite saltarse el ingreso y lo guarda como nulo', async () => {
    const { result } = renderHook(() => useOnboarding());
    await waitFor(() => expect(result.current.nameDraft).toBe('Marta'));

    act(() => result.current.setStep('income'));
    await act(() => result.current.skipIncome());

    expect(mocks.updatePreferences).toHaveBeenCalledWith(repositories, {
      primaryIncomeDay: null,
    });
    expect(result.current.step).toBe('banks');
  });

  it('termina el onboarding con sesión temporal', async () => {
    localStorage.setItem('akari:onboarding-after-signup', '1');
    const { result } = renderHook(() => useOnboarding());
    await waitFor(() => expect(result.current.nameDraft).toBe('Marta'));

    await act(() => result.current.finish());

    expect(mocks.updateSettings).toHaveBeenCalledWith({ onboardingCompleted: true });
    expect(mocks.startTemporarySession).toHaveBeenCalled();
    expect(mocks.replace).toHaveBeenCalledWith('/');
    expect(localStorage.getItem('akari:onboarding-after-signup')).toBeNull();
  });

  it('informa si no puede marcar el onboarding como completado', async () => {
    mocks.updateSettings.mockRejectedValue(new Error('IndexedDB bloqueada'));
    const { result } = renderHook(() => useOnboarding());
    await waitFor(() => expect(result.current.nameDraft).toBe('Marta'));

    await act(() => result.current.finish());

    expect(mocks.replace).not.toHaveBeenCalled();
    expect(mocks.toast).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'No se ha podido terminar', tone: 'error' }),
    );
    expect(result.current.busy).toBeNull();
  });

  it('redirige al resumen si el onboarding ya estaba completado', async () => {
    mocks.settings = settings({ onboardingCompleted: true });
    renderHook(() => useOnboarding());

    await waitFor(() => expect(mocks.replace).toHaveBeenCalledWith('/'));
  });

  it('con sesión de nube completa el onboarding y va al resumen', async () => {
    mocks.user = { id: 'u1', email: 'ana@example.com' };
    const { result } = renderHook(() => useOnboarding());

    await waitFor(() => expect(mocks.replace).toHaveBeenCalledWith('/'));
    expect(mocks.updateSettings).toHaveBeenCalledWith({ onboardingCompleted: true });
    expect(result.current.hasCloudUser).toBe(true);
  });

  it('respeta el alta desde la nube y no redirige', async () => {
    mocks.user = { id: 'u1', email: 'ana@example.com' };
    localStorage.setItem('akari:onboarding-after-signup', '1');
    const { result } = renderHook(() => useOnboarding());
    await waitFor(() => expect(result.current.hasCloudUser).toBe(true));

    await act(async () => undefined);

    expect(mocks.updateSettings).not.toHaveBeenCalled();
    expect(mocks.replace).not.toHaveBeenCalled();
  });

  it('no carga ejemplos con una cuenta conectada', async () => {
    mocks.user = { id: 'u1', email: 'ana@example.com' };
    localStorage.setItem('akari:onboarding-after-signup', '1');
    const { result } = renderHook(() => useOnboarding());
    await waitFor(() => expect(result.current.hasCloudUser).toBe(true));

    await act(() => result.current.startDemo());

    expect(mocks.loadDemo).not.toHaveBeenCalled();
    expect(mocks.toast).toHaveBeenCalledWith({
      title: 'Desconecta la cuenta para cargar ejemplos',
      tone: 'info',
    });
  });

  it('carga los ejemplos, guarda el perfil y entra', async () => {
    const { result } = renderHook(() => useOnboarding());
    await waitFor(() => expect(result.current.nameDraft).toBe('Marta'));

    await act(() => result.current.startDemo());

    expect(mocks.loadDemo).toHaveBeenCalled();
    expect(mocks.updatePreferences).toHaveBeenLastCalledWith(repositories, {
      displayName: 'Marta',
      primaryCurrency: 'EUR',
      primaryIncomeDay: null,
    });
    expect(mocks.toast).toHaveBeenCalledWith({
      title: 'Datos de ejemplo cargados',
      tone: 'success',
    });
    expect(mocks.startTemporarySession).toHaveBeenCalled();
    expect(mocks.replace).toHaveBeenCalledWith('/');
  });
});
