import { act, render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  addListener: vi.fn(),
  exitApp: vi.fn(),
  remove: vi.fn(),
}));

vi.mock('@capacitor/app', () => ({
  App: {
    addListener: mocks.addListener,
    exitApp: mocks.exitApp,
  },
}));

vi.mock('@capacitor/core', () => ({
  Capacitor: { isNativePlatform: () => true },
}));

import { NativeBackHandler } from '@web/components/native-back-handler';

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
  mocks.addListener.mockReset().mockResolvedValue({ remove: mocks.remove });
  mocks.exitApp.mockReset().mockResolvedValue(undefined);
  mocks.remove.mockReset();
});

afterEach(() => {
  setNative(false);
  vi.restoreAllMocks();
});

describe('NativeBackHandler', () => {
  it('no engancha nada en web normal', () => {
    render(<NativeBackHandler />);

    expect(mocks.addListener).not.toHaveBeenCalled();
  });

  it('retrocede en el historial cuando canGoBack es true', async () => {
    setNative(true);
    const back = vi.spyOn(window.history, 'back').mockImplementation(() => undefined);
    render(<NativeBackHandler />);

    await waitFor(() =>
      expect(mocks.addListener).toHaveBeenCalledWith('backButton', expect.any(Function)),
    );
    const handler = mocks.addListener.mock.calls[0]![1] as (event: { canGoBack: boolean }) => void;

    act(() => handler({ canGoBack: true }));

    expect(back).toHaveBeenCalledTimes(1);
    expect(mocks.exitApp).not.toHaveBeenCalled();
  });

  it('sale de la app en la raíz', async () => {
    setNative(true);
    render(<NativeBackHandler />);

    await waitFor(() =>
      expect(mocks.addListener).toHaveBeenCalledWith('backButton', expect.any(Function)),
    );
    const handler = mocks.addListener.mock.calls[0]![1] as (event: { canGoBack: boolean }) => void;

    act(() => handler({ canGoBack: false }));

    expect(mocks.exitApp).toHaveBeenCalledTimes(1);
  });

  it('retira el listener al desmontar', async () => {
    setNative(true);
    const { unmount } = render(<NativeBackHandler />);

    await waitFor(() => expect(mocks.addListener).toHaveBeenCalled());
    unmount();

    expect(mocks.remove).toHaveBeenCalledTimes(1);
  });
});
