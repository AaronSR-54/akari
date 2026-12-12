import { act, render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getLaunchUrl: vi.fn(),
  addListener: vi.fn(),
  remove: vi.fn(),
  completeNativeSignIn: vi.fn(),
  enabled: true,
}));

vi.mock('@capacitor/app', () => ({
  App: {
    getLaunchUrl: mocks.getLaunchUrl,
    addListener: mocks.addListener,
  },
}));

vi.mock('@capacitor/core', () => ({
  Capacitor: { isNativePlatform: () => true },
}));

vi.mock('@web/components/cloud-provider', () => ({
  useCloud: () => ({
    enabled: mocks.enabled,
    completeNativeSignIn: mocks.completeNativeSignIn,
  }),
}));

import { NativeAuthDeepLink } from '@web/components/native-auth-deep-link';

function setNative(value: boolean) {
  if (value) {
    Object.defineProperty(window, 'Capacitor', {
      configurable: true,
      value: { isNativePlatform: () => true },
    });
    return;
  }
  Reflect.deleteProperty(window, 'Capacitor');
}

beforeEach(() => {
  mocks.getLaunchUrl.mockReset().mockResolvedValue(null);
  mocks.addListener.mockReset().mockResolvedValue({ remove: mocks.remove });
  mocks.completeNativeSignIn.mockReset().mockResolvedValue(undefined);
  mocks.remove.mockReset();
  mocks.enabled = true;
});

afterEach(() => {
  setNative(false);
  vi.restoreAllMocks();
});

describe('NativeAuthDeepLink', () => {
  it('no engancha nada en web normal', () => {
    render(<NativeAuthDeepLink />);

    expect(mocks.getLaunchUrl).not.toHaveBeenCalled();
    expect(mocks.addListener).not.toHaveBeenCalled();
  });

  it('canjea el enlace con el que arranca la app', async () => {
    setNative(true);
    mocks.getLaunchUrl.mockResolvedValue({
      url: 'com.akarifinance.app://auth-callback?code=abc123',
    });

    render(<NativeAuthDeepLink />);

    await waitFor(() =>
      expect(mocks.completeNativeSignIn).toHaveBeenCalledWith(
        'com.akarifinance.app://auth-callback?code=abc123',
      ),
    );
  });

  it('canjea el enlace recibido con la app abierta', async () => {
    setNative(true);
    render(<NativeAuthDeepLink />);

    await waitFor(() =>
      expect(mocks.addListener).toHaveBeenCalledWith('appUrlOpen', expect.any(Function)),
    );
    const handler = mocks.addListener.mock.calls[0]![1] as (event: { url: string }) => void;

    act(() => handler({ url: 'com.akarifinance.app://auth-callback?code=caliente' }));

    expect(mocks.completeNativeSignIn).toHaveBeenCalledWith(
      'com.akarifinance.app://auth-callback?code=caliente',
    );
  });

  it('retira el listener al desmontar', async () => {
    setNative(true);
    const { unmount } = render(<NativeAuthDeepLink />);

    await waitFor(() => expect(mocks.addListener).toHaveBeenCalled());
    unmount();

    expect(mocks.remove).toHaveBeenCalledTimes(1);
  });

  it('no hace nada si la nube está desactivada', () => {
    setNative(true);
    mocks.enabled = false;

    render(<NativeAuthDeepLink />);

    expect(mocks.getLaunchUrl).not.toHaveBeenCalled();
  });
});
