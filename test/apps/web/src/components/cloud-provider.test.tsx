import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { createCodec, type AkariRepositories } from '@akari/data';

const mocks = vi.hoisted(() => {
  const sync = vi.fn();
  const auth = {
    getSession: vi.fn(),
    onAuthStateChange: vi.fn(),
    signOut: vi.fn(),
    signUp: vi.fn(),
    signInWithPassword: vi.fn(),
    signInWithOAuth: vi.fn(),
    exchangeCodeForSession: vi.fn(),
  };
  const client = { auth, from: vi.fn() };
  return {
    sync,
    client,
    getSyncOwner: vi.fn(),
    setSyncOwner: vi.fn(),
    hasLocalData: vi.fn(),
    countPendingChanges: vi.fn(),
    getLastSyncedAt: vi.fn(),
    discardDemoData: vi.fn(),
    clearSyncedData: vi.fn(),
    bootstrapLocalState: vi.fn(),
    createSyncEngine: vi.fn(),
    createSupabaseGateway: vi.fn(),
    fetchProfile: vi.fn(),
    saveProfile: vi.fn(),
    getSettings: vi.fn(),
    updateSettings: vi.fn(),
    subscribe: vi.fn(),
    settings: {} as Record<string, unknown>,
    demoMode: false,
    authListener: null as null | ((event: string, session: unknown) => void),
    openBrowser: vi.fn(),
    routerReplace: vi.fn(),
  };
});

vi.mock('@capacitor/browser', () => ({
  Browser: { open: mocks.openBrowser },
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: mocks.routerReplace, push: vi.fn() }),
}));

vi.mock('@akari/data', () => ({
  createCodec: () => ({}),
  getSyncOwner: mocks.getSyncOwner,
  setSyncOwner: mocks.setSyncOwner,
  hasLocalData: mocks.hasLocalData,
  countPendingChanges: mocks.countPendingChanges,
  getLastSyncedAt: mocks.getLastSyncedAt,
  discardDemoData: mocks.discardDemoData,
  clearSyncedData: mocks.clearSyncedData,
  bootstrapLocalState: mocks.bootstrapLocalState,
  createSyncEngine: mocks.createSyncEngine,
  createSupabaseGateway: mocks.createSupabaseGateway,
}));

vi.mock('dexie-react-hooks', () => ({
  useLiveQuery: () => mocks.settings,
}));

vi.mock('@web/lib/supabase', () => ({
  cloudEnabled: true,
  getSupabaseClient: async () => mocks.client,
}));

vi.mock('@web/lib/cloud-profile', () => ({
  fetchProfile: mocks.fetchProfile,
  saveProfile: mocks.saveProfile,
}));

import { CloudProvider, useCloud } from '@web/components/cloud-provider';
import { CLOUD_OWNERSHIP_MESSAGE } from '@web/lib/cloud-session';
import { NATIVE_AUTH_REDIRECT } from '@web/lib/native-auth';

function setNative(value: boolean, browserPlugin = true) {
  if (value) {
    Object.defineProperty(window, 'Capacitor', {
      configurable: true,
      value: {
        isNativePlatform: () => true,
        isPluginAvailable: (name: string) => name === 'Browser' && browserPlugin,
      },
    });
    return;
  }
  Reflect.deleteProperty(window, 'Capacitor');
}

const db = {} as never;
const repositories = {
  settings: { get: mocks.getSettings, update: mocks.updateSettings },
} as unknown as AkariRepositories;

function wrapper({ children }: { children: ReactNode }) {
  return (
    <CloudProvider
      db={db}
      repositories={repositories}
      codec={createCodec() as never}
      ready
      demoMode={mocks.demoMode}
      subscribeLocalChanges={mocks.subscribe}
    >
      {children}
    </CloudProvider>
  );
}

function baseSettings() {
  return {
    displayName: 'Ana',
    primaryCurrency: 'EUR',
    primaryIncomeDay: null,
    demoLoaded: false,
  };
}

function sessionUser(id = 'u1', email = 'ana@example.com') {
  return { data: { session: { user: { id, email } } } };
}

beforeEach(() => {
  for (const value of Object.values(mocks)) {
    if (typeof value === 'function' && 'mockReset' in value) value.mockReset();
  }
  mocks.settings = baseSettings();
  mocks.demoMode = false;
  mocks.authListener = null;

  mocks.client.auth.getSession.mockResolvedValue({ data: { session: null } });
  mocks.client.auth.onAuthStateChange.mockImplementation((listener) => {
    mocks.authListener = listener;
    return { data: { subscription: { unsubscribe: vi.fn() } } };
  });
  mocks.client.auth.signOut.mockResolvedValue({ error: null });
  mocks.client.auth.exchangeCodeForSession.mockResolvedValue({
    data: { session: null },
    error: null,
  });
  mocks.client.auth.signUp.mockResolvedValue({ data: { session: null }, error: null });
  mocks.client.auth.signInWithPassword.mockResolvedValue({ data: { session: null }, error: null });
  mocks.client.auth.signInWithOAuth.mockResolvedValue({
    data: { provider: 'google', url: 'https://auth.example.com/authorize' },
    error: null,
  });

  mocks.getSyncOwner.mockResolvedValue(null);
  mocks.setSyncOwner.mockResolvedValue(undefined);
  mocks.hasLocalData.mockResolvedValue(false);
  mocks.countPendingChanges.mockResolvedValue(0);
  mocks.getLastSyncedAt.mockResolvedValue(null);
  mocks.discardDemoData.mockResolvedValue(undefined);
  mocks.clearSyncedData.mockResolvedValue(undefined);
  mocks.bootstrapLocalState.mockResolvedValue(0);
  mocks.createSupabaseGateway.mockReturnValue({});
  mocks.createSyncEngine.mockReturnValue({ sync: mocks.sync });
  mocks.sync.mockResolvedValue(undefined);
  mocks.fetchProfile.mockResolvedValue(null);
  mocks.saveProfile.mockResolvedValue(undefined);
  mocks.getSettings.mockImplementation(async () => mocks.settings);
  mocks.updateSettings.mockImplementation(async (patch: Record<string, unknown>) => {
    Object.assign(mocks.settings, patch);
    return mocks.settings;
  });
  mocks.subscribe.mockReturnValue(() => undefined);
});

afterEach(() => {
  setNative(false);
  vi.restoreAllMocks();
});

describe('CloudProvider', () => {
  it('adopta la sesión existente, guarda el perfil y sincroniza', async () => {
    mocks.client.auth.getSession.mockResolvedValue(sessionUser());
    mocks.getSyncOwner.mockResolvedValue('u1');

    const { result } = renderHook(() => useCloud(), { wrapper });

    await waitFor(() => expect(result.current.status).toBe('idle'));

    expect(result.current.user).toEqual({ id: 'u1', email: 'ana@example.com' });
    expect(result.current.sessionReady).toBe(true);
    expect(result.current.hasUser).toBe(true);
    expect(mocks.createSupabaseGateway).toHaveBeenCalledWith(mocks.client, 'u1');
    expect(mocks.sync).toHaveBeenCalled();
    expect(mocks.saveProfile).toHaveBeenCalledWith(mocks.client, 'u1', {
      displayName: 'Ana',
      currency: 'EUR',
      incomeDay: null,
    });
    expect(mocks.setSyncOwner).not.toHaveBeenCalled();

    mocks.sync.mockClear();
    await act(() => result.current.syncNow());
    expect(mocks.sync).toHaveBeenCalledTimes(1);
  });

  it('aplica el perfil remoto sobre el local', async () => {
    mocks.client.auth.getSession.mockResolvedValue(sessionUser());
    mocks.getSyncOwner.mockResolvedValue('u1');
    mocks.fetchProfile.mockResolvedValue({
      displayName: 'Remota',
      currency: 'USD',
      incomeDay: 15,
    });

    renderHook(() => useCloud(), { wrapper });

    await waitFor(() =>
      expect(mocks.updateSettings).toHaveBeenCalledWith({
        displayName: 'Remota',
        primaryCurrency: 'USD',
        primaryIncomeDay: 15,
      }),
    );
  });

  it('descarta los datos de ejemplo al vincular una cuenta', async () => {
    mocks.client.auth.getSession.mockResolvedValue(sessionUser());
    mocks.getSyncOwner.mockResolvedValue('u1');
    mocks.settings = { ...baseSettings(), displayName: 'Marta', demoLoaded: true };

    renderHook(() => useCloud(), { wrapper });

    await waitFor(() => expect(mocks.discardDemoData).toHaveBeenCalledWith(db, expect.anything()));
  });

  it('rechaza una cuenta distinta a la dueña del dispositivo', async () => {
    mocks.client.auth.getSession.mockResolvedValue(sessionUser());
    mocks.getSyncOwner.mockResolvedValue('otra-cuenta');

    const { result } = renderHook(() => useCloud(), { wrapper });

    await waitFor(() => expect(result.current.status).toBe('error'));

    expect(mocks.client.auth.signOut).toHaveBeenCalled();
    expect(result.current.user).toBeNull();
    expect(result.current.error).toBe(CLOUD_OWNERSHIP_MESSAGE);
    expect(mocks.sync).not.toHaveBeenCalled();
  });

  it('queda desconectado si no hay sesión', async () => {
    const { result } = renderHook(() => useCloud(), { wrapper });

    await waitFor(() => expect(result.current.status).toBe('signed-out'));
    expect(result.current.sessionReady).toBe(true);
    expect(result.current.user).toBeNull();
    expect(mocks.sync).not.toHaveBeenCalled();
  });

  it('la salida de sesión limpia la sesión temporal', async () => {
    const { result } = renderHook(() => useCloud(), { wrapper });
    await waitFor(() => expect(result.current.status).toBe('signed-out'));

    act(() => result.current.startTemporarySession());
    expect(result.current.temporarySession).not.toBeNull();
    expect(localStorage.getItem('akari:temporary-session')).not.toBeNull();

    act(() => mocks.authListener?.('SIGNED_OUT', null));

    expect(result.current.temporarySession).toBeNull();
    expect(result.current.hasUser).toBe(false);
    expect(localStorage.getItem('akari:temporary-session')).toBeNull();
    expect(result.current.status).toBe('signed-out');
  });

  it('pide elegir qué hacer con los datos locales antes de entrar', async () => {
    mocks.hasLocalData.mockResolvedValue(true);
    const { result } = renderHook(() => useCloud(), { wrapper });
    await waitFor(() => expect(result.current.status).toBe('signed-out'));

    await act(async () => {
      await expect(result.current.signIn('ana@example.com', 'password1')).rejects.toThrow(
        'datos sin sincronizar',
      );
    });

    expect(mocks.client.auth.signInWithPassword).not.toHaveBeenCalled();
  });

  it('sube los datos locales al entrar con esa intención', async () => {
    mocks.client.auth.signInWithPassword.mockResolvedValue(sessionUser());
    const { result } = renderHook(() => useCloud(), { wrapper });
    await waitFor(() => expect(result.current.status).toBe('signed-out'));

    await act(async () => {
      await result.current.signIn('ana@example.com', 'password1', { localData: 'sync' });
    });

    expect(mocks.setSyncOwner).toHaveBeenCalledWith(db, 'u1');
    expect(mocks.bootstrapLocalState).toHaveBeenCalledWith(db);
    expect(mocks.clearSyncedData).not.toHaveBeenCalled();
    await waitFor(() => expect(result.current.status).toBe('idle'));
  });

  it('valida la contraseña y el dueño al crear la cuenta', async () => {
    const { result } = renderHook(() => useCloud(), { wrapper });
    await waitFor(() => expect(result.current.status).toBe('signed-out'));

    await act(async () => {
      await expect(result.current.signUp('ana@example.com', 'corta', 'Ana')).rejects.toThrow(
        'al menos 8 caracteres',
      );
    });
    expect(mocks.client.auth.signUp).not.toHaveBeenCalled();

    mocks.getSyncOwner.mockResolvedValue('u1');
    await act(async () => {
      await expect(
        result.current.signUp('ana@example.com', 'password1', 'Ana'),
      ).rejects.toThrow(CLOUD_OWNERSHIP_MESSAGE);
    });
  });

  it('indica que hay que confirmar el correo al registrarse', async () => {
    const { result } = renderHook(() => useCloud(), { wrapper });
    await waitFor(() => expect(result.current.status).toBe('signed-out'));

    let outcome: { needsConfirmation: boolean } | undefined;
    await act(async () => {
      outcome = await result.current.signUp('ana@example.com', 'password1', 'Ana');
    });

    expect(outcome).toEqual({ needsConfirmation: true });
    expect(result.current.status).toBe('signed-out');
    expect(result.current.user).toBeNull();
  });

  it('traduce el error de Google y exige dispositivo libre al registrarse con él', async () => {
    const { result } = renderHook(() => useCloud(), { wrapper });
    await waitFor(() => expect(result.current.status).toBe('signed-out'));

    mocks.client.auth.signInWithOAuth.mockResolvedValue({
      error: { message: 'Provider is not enabled' },
    });
    await act(async () => {
      await expect(result.current.signInWithGoogle('signin')).rejects.toThrow(
        'Google no está disponible',
      );
    });

    mocks.getSyncOwner.mockResolvedValue('u1');
    await act(async () => {
      await expect(result.current.signInWithGoogle('signup')).rejects.toThrow(
        CLOUD_OWNERSHIP_MESSAGE,
      );
    });
    expect(mocks.client.auth.signInWithOAuth).toHaveBeenCalledTimes(1);
  });

  it('abre el acceso con Google en el navegador del sistema dentro de la app nativa', async () => {
    setNative(true);
    const { result } = renderHook(() => useCloud(), { wrapper });
    await waitFor(() => expect(result.current.status).toBe('signed-out'));

    await act(async () => {
      await result.current.signInWithGoogle('signin');
    });

    expect(mocks.client.auth.signInWithOAuth).toHaveBeenCalledWith({
      provider: 'google',
      options: { redirectTo: NATIVE_AUTH_REDIRECT, skipBrowserRedirect: true },
    });
    expect(mocks.openBrowser).toHaveBeenCalledWith({
      url: 'https://auth.example.com/authorize',
    });
  });

  it('pide actualizar la app si el binario no trae el complemento de navegador', async () => {
    setNative(true, false);
    const { result } = renderHook(() => useCloud(), { wrapper });
    await waitFor(() => expect(result.current.status).toBe('signed-out'));

    await act(async () => {
      await expect(result.current.signInWithGoogle('signin')).rejects.toThrow('Actualiza akari');
    });

    expect(mocks.client.auth.signInWithOAuth).not.toHaveBeenCalled();
    expect(mocks.openBrowser).not.toHaveBeenCalled();
  });

  it('mantiene el retorno web y no abre el navegador del sistema fuera de la app', async () => {
    const { result } = renderHook(() => useCloud(), { wrapper });
    await waitFor(() => expect(result.current.status).toBe('signed-out'));

    await act(async () => {
      await result.current.signInWithGoogle('signin');
    });

    expect(mocks.client.auth.signInWithOAuth).toHaveBeenCalledWith({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/entrar`,
        skipBrowserRedirect: false,
      },
    });
    expect(mocks.openBrowser).not.toHaveBeenCalled();
  });

  it('canjea el retorno nativo y conserva la intención de datos locales', async () => {
    localStorage.setItem('akari:connect-intent', 'upload');
    mocks.client.auth.exchangeCodeForSession.mockResolvedValue(sessionUser());
    const { result } = renderHook(() => useCloud(), { wrapper });
    await waitFor(() => expect(result.current.status).toBe('signed-out'));

    await act(async () => {
      await result.current.completeNativeSignIn(
        'com.akarifinance.app://auth-callback?code=abc123',
      );
    });

    expect(mocks.client.auth.exchangeCodeForSession).toHaveBeenCalledWith('abc123');
    expect(mocks.routerReplace).toHaveBeenCalledWith('/entrar');
    expect(mocks.setSyncOwner).toHaveBeenCalledWith(db, 'u1');
    expect(mocks.bootstrapLocalState).toHaveBeenCalledWith(db);
    await waitFor(() => expect(result.current.user).toEqual({ id: 'u1', email: 'ana@example.com' }));
    expect(mocks.client.auth.signInWithPassword).not.toHaveBeenCalled();
  });

  it('explica el fallo si el canje del retorno no es válido', async () => {
    mocks.client.auth.exchangeCodeForSession.mockResolvedValue({
      data: { session: null },
      error: { message: 'invalid request' },
    });
    const { result } = renderHook(() => useCloud(), { wrapper });
    await waitFor(() => expect(result.current.status).toBe('signed-out'));

    await act(async () => {
      await result.current.completeNativeSignIn(
        'com.akarifinance.app://auth-callback?code=roto',
      );
    });

    expect(result.current.user).toBeNull();
    expect(result.current.error).toBe('No se ha podido iniciar sesión. Revisa tus datos.');
    expect(mocks.routerReplace).not.toHaveBeenCalled();
  });

  it('ignora un retorno nativo sin código', async () => {
    const { result } = renderHook(() => useCloud(), { wrapper });
    await waitFor(() => expect(result.current.status).toBe('signed-out'));

    await act(async () => {
      await result.current.completeNativeSignIn('com.akarifinance.app://auth-callback');
    });

    expect(mocks.client.auth.exchangeCodeForSession).not.toHaveBeenCalled();
    expect(result.current.error).toBe('El enlace de acceso no es válido. Vuelve a intentarlo.');
  });

  it('marca el estado sin conexión y no lanza la sincronización', async () => {
    const onLine = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    mocks.client.auth.getSession.mockResolvedValue(sessionUser());
    mocks.getSyncOwner.mockResolvedValue('u1');

    const { result } = renderHook(() => useCloud(), { wrapper });

    await waitFor(() => expect(result.current.status).toBe('offline'));
    expect(mocks.sync).not.toHaveBeenCalled();
    onLine.mockRestore();
  });

  it('en modo demo arranca desactivado y sin cliente', async () => {
    mocks.demoMode = true;

    const { result } = renderHook(() => useCloud(), { wrapper });

    await waitFor(() => expect(result.current.sessionReady).toBe(true));
    expect(result.current.status).toBe('disabled');
    expect(result.current.demoMode).toBe(true);
    expect(result.current.enabled).toBe(false);
    expect(mocks.client.auth.getSession).not.toHaveBeenCalled();
  });
});
