import { render, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ServiceWorkerRegistrar } from '@web/components/service-worker-registrar';

function setServiceWorker(value: unknown) {
  Object.defineProperty(navigator, 'serviceWorker', {
    configurable: true,
    value,
  });
}

afterEach(() => {
  Reflect.deleteProperty(navigator, 'serviceWorker');
  vi.unstubAllGlobals();
});

describe('ServiceWorkerRegistrar', () => {
  it('registra /sw.js en producción', async () => {
    const register = vi.fn().mockResolvedValue({});
    setServiceWorker({ register, getRegistrations: vi.fn() });

    render(<ServiceWorkerRegistrar enabled />);

    await waitFor(() =>
      expect(register).toHaveBeenCalledWith('/sw.js', { scope: '/' }),
    );
  });

  it('desregistra y limpia solo las cachés de akari en desarrollo', async () => {
    const first = vi.fn().mockResolvedValue(true);
    const second = vi.fn().mockResolvedValue(true);
    const deleteCache = vi.fn().mockResolvedValue(true);
    const register = vi.fn();

    setServiceWorker({
      register,
      getRegistrations: vi
        .fn()
        .mockResolvedValue([{ unregister: first }, { unregister: second }]),
    });
    vi.stubGlobal('caches', {
      keys: vi.fn().mockResolvedValue(['akari-v1', 'otra-cache']),
      delete: deleteCache,
    });

    render(<ServiceWorkerRegistrar enabled={false} />);

    await waitFor(() => {
      expect(first).toHaveBeenCalled();
      expect(second).toHaveBeenCalled();
      expect(deleteCache).toHaveBeenCalledWith('akari-v1');
    });
    expect(deleteCache).not.toHaveBeenCalledWith('otra-cache');
    expect(register).not.toHaveBeenCalled();
  });

  it('no falla si el navegador no soporta service workers', () => {
    setServiceWorker(undefined);
    expect(() => render(<ServiceWorkerRegistrar enabled />)).not.toThrow();
  });
});
