import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useInstallPrompt } from '@web/hooks/screens/use-install-prompt';

const originalUserAgent = navigator.userAgent;
const originalPlatform = navigator.platform;

function setUserAgent(value: string) {
  Object.defineProperty(navigator, 'userAgent', { configurable: true, value });
}

function setPlatform(value: string) {
  Object.defineProperty(navigator, 'platform', { configurable: true, value });
}

function setStandaloneMatch(matches: boolean) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn().mockImplementation((query: string) => ({
      matches,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  );
}

function createPromptEvent(outcome: 'accepted' | 'dismissed') {
  const event = new Event('beforeinstallprompt') as Event & {
    prompt: () => Promise<void>;
    userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  };
  event.prompt = vi.fn().mockResolvedValue(undefined);
  event.userChoice = Promise.resolve({ outcome, platform: 'web' });
  return event;
}

beforeEach(() => {
  setUserAgent(
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36',
  );
  setPlatform('Linux x86_64');
  setStandaloneMatch(false);
});

afterEach(() => {
  setUserAgent(originalUserAgent);
  setPlatform(originalPlatform);
  vi.unstubAllGlobals();
  Reflect.deleteProperty(window, 'Capacitor');
});

describe('useInstallPrompt', () => {
  it('pasa de prompt disponible a instalada al aceptar', async () => {
    const { result } = renderHook(() => useInstallPrompt());
    const event = createPromptEvent('accepted');

    act(() => {
      window.dispatchEvent(event);
    });

    await waitFor(() => expect(result.current.state).toBe('prompt'));

    let outcome: string | undefined;
    await act(async () => {
      outcome = await result.current.promptInstall();
    });

    expect(event.prompt).toHaveBeenCalledTimes(1);
    expect(outcome).toBe('accepted');
    await waitFor(() => expect(result.current.state).toBe('installed'));
    expect(result.current.canPrompt).toBe(false);
  });

  it('vuelve a un estado sin prompt si se rechaza', async () => {
    const { result } = renderHook(() => useInstallPrompt());
    const event = createPromptEvent('dismissed');

    act(() => {
      window.dispatchEvent(event);
    });
    await waitFor(() => expect(result.current.state).toBe('prompt'));

    let outcome: string | undefined;
    await act(async () => {
      outcome = await result.current.promptInstall();
    });

    expect(outcome).toBe('dismissed');
    await waitFor(() => expect(result.current.state).toBe('unsupported'));
  });

  it('detecta iOS sin prompt', async () => {
    setUserAgent(
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
    );
    const { result } = renderHook(() => useInstallPrompt());

    await waitFor(() => expect(result.current.state).toBe('ios'));
    expect(result.current.platform).toBe('ios');
    expect(result.current.canPrompt).toBe(false);
  });

  it('detecta la app ya instalada en modo standalone', async () => {
    setStandaloneMatch(true);
    const { result } = renderHook(() => useInstallPrompt());

    await waitFor(() => expect(result.current.state).toBe('installed'));
    expect(result.current.isStandalone).toBe(true);
  });

  it('detecta el contenedor nativo de Capacitor', async () => {
    Object.defineProperty(window, 'Capacitor', {
      configurable: true,
      value: { isNativePlatform: () => true },
    });
    const { result } = renderHook(() => useInstallPrompt());

    await waitFor(() => expect(result.current.state).toBe('native'));
    expect(result.current.isNative).toBe(true);
  });

  it('expone un estado sin instalación directa en escritorio', async () => {
    const { result } = renderHook(() => useInstallPrompt());

    await waitFor(() => expect(result.current.state).toBe('unsupported'));
    await expect(result.current.promptInstall()).resolves.toBe('unavailable');
  });

  it('marca instalada cuando el navegador emite appinstalled', async () => {
    const { result } = renderHook(() => useInstallPrompt());

    act(() => {
      window.dispatchEvent(new Event('appinstalled'));
    });

    await waitFor(() => expect(result.current.state).toBe('installed'));
    expect(result.current.canPrompt).toBe(false);
  });
});
