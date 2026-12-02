import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  ready: true,
  settings: { autoRegisterPayments: true } as
    | { autoRegisterPayments?: boolean }
    | undefined,
  cloudStatus: 'disabled',
}));

const registerDuePayments = vi.hoisted(() => vi.fn());

vi.mock('@akari/domain', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@akari/domain')>();
  return { ...actual, registerDuePayments };
});
vi.mock('@web/components/providers', () => ({
  useData: () => ({ repositories: {}, ready: state.ready }),
}));
vi.mock('@web/components/hooks', () => ({
  useSettings: () => state.settings,
}));
vi.mock('@web/components/cloud-provider', () => ({
  useCloud: () => ({ status: state.cloudStatus }),
}));

import { useAutoRegisterPayments } from '@web/components/shell/use-auto-register-payments';

describe('useAutoRegisterPayments', () => {
  beforeEach(() => {
    registerDuePayments.mockReset();
    registerDuePayments.mockResolvedValue([]);
    state.ready = true;
    state.settings = { autoRegisterPayments: true };
    state.cloudStatus = 'disabled';
  });

  it('registra los pagos al arrancar con el ajuste activo', async () => {
    renderHook(() => useAutoRegisterPayments());

    await waitFor(() => expect(registerDuePayments).toHaveBeenCalledTimes(1));
  });

  it('no registra nada con el ajuste desactivado ni antes de cargar los ajustes', async () => {
    state.settings = { autoRegisterPayments: false };
    renderHook(() => useAutoRegisterPayments());
    expect(registerDuePayments).not.toHaveBeenCalled();

    state.settings = undefined;
    renderHook(() => useAutoRegisterPayments());
    expect(registerDuePayments).not.toHaveBeenCalled();
  });

  it('vuelve a comprobar al recuperar la visibilidad de la pestaña', async () => {
    renderHook(() => useAutoRegisterPayments());
    await waitFor(() => expect(registerDuePayments).toHaveBeenCalledTimes(1));
    registerDuePayments.mockClear();

    document.dispatchEvent(new Event('visibilitychange'));

    await waitFor(() => expect(registerDuePayments).toHaveBeenCalledTimes(1));
  });

  it('vuelve a comprobar cuando la sincronización queda inactiva', async () => {
    const { rerender } = renderHook(() => useAutoRegisterPayments());
    await waitFor(() => expect(registerDuePayments).toHaveBeenCalledTimes(1));
    registerDuePayments.mockClear();

    state.cloudStatus = 'idle';
    rerender();

    await waitFor(() => expect(registerDuePayments).toHaveBeenCalledTimes(1));
  });
});
