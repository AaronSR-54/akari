import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SyncEngine } from '@akari/data';
import { useCloudPolling } from '@web/hooks/cloud/use-cloud-polling';

function setup({
  engine = {} as SyncEngine,
  pending = 0,
}: {
  engine?: SyncEngine | null;
  pending?: number;
} = {}) {
  const engineRef = { current: engine };
  const pendingRef = { current: pending };
  const timerRef = { current: null as ReturnType<typeof setTimeout> | null };
  const runSync = vi.fn().mockResolvedValue(undefined);
  const setStatus = vi.fn();

  const hook = renderHook(() =>
    useCloudPolling({ engineRef, pendingRef, timerRef, runSync, setStatus }),
  );

  return { ...hook, engineRef, pendingRef, timerRef, runSync, setStatus };
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('useCloudPolling', () => {
  it('sincroniza al recuperar el foco y la conexión', () => {
    const { runSync } = setup();

    act(() => window.dispatchEvent(new Event('focus')));
    expect(runSync).toHaveBeenCalledTimes(1);

    act(() => window.dispatchEvent(new Event('online')));
    expect(runSync).toHaveBeenCalledTimes(2);
  });

  it('no sincroniza sin motor y marca sin conexión al perderla', () => {
    const withoutEngine = setup({ engine: null });
    act(() => window.dispatchEvent(new Event('focus')));
    expect(withoutEngine.runSync).not.toHaveBeenCalled();

    const { setStatus } = setup();
    act(() => window.dispatchEvent(new Event('offline')));
    expect(setStatus).toHaveBeenCalledWith('offline');
  });

  it('reintenta cada minuto si hay cambios pendientes', () => {
    const { runSync } = setup({ pending: 2 });

    act(() => vi.advanceTimersByTime(59_000));
    expect(runSync).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(1_000));
    expect(runSync).toHaveBeenCalledTimes(1);
  });

  it('no reintenta si no hay cambios pendientes', () => {
    const { runSync } = setup({ pending: 0 });

    act(() => vi.advanceTimersByTime(60_000));
    expect(runSync).not.toHaveBeenCalled();
  });

  it('sincroniza al volver a la pestaña visible', () => {
    const { runSync } = setup();

    act(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, value: false });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(runSync).toHaveBeenCalledTimes(1);
  });

  it('limpia el temporizador al desmontar', () => {
    const { unmount, runSync, timerRef } = setup({ pending: 1 });
    let fired = false;
    timerRef.current = setTimeout(() => {
      fired = true;
    }, 1_000);

    unmount();

    act(() => vi.advanceTimersByTime(60_000));
    expect(fired).toBe(false);
    expect(runSync).not.toHaveBeenCalled();
  });
});
