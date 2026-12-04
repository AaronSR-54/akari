import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useAutoLock } from '@web/hooks/use-auto-lock';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('bloqueo por inactividad', () => {
  it('bloquea al vencer el tiempo configurado', () => {
    const onLock = vi.fn();
    renderHook(() => useAutoLock({ enabled: true, minutes: 15, onLock }));

    act(() => {
      vi.advanceTimersByTime(14 * 60_000);
    });
    expect(onLock).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(60_000);
    });
    expect(onLock).toHaveBeenCalledTimes(1);
  });

  it('reinicia la cuenta atrás con la actividad', () => {
    const onLock = vi.fn();
    renderHook(() => useAutoLock({ enabled: true, minutes: 15, onLock }));

    act(() => {
      vi.advanceTimersByTime(10 * 60_000);
    });
    act(() => {
      window.dispatchEvent(new Event('pointerdown'));
    });
    act(() => {
      vi.advanceTimersByTime(10 * 60_000);
    });
    expect(onLock).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(5 * 60_000);
    });
    expect(onLock).toHaveBeenCalledTimes(1);
  });

  it('no programa nada si el espacio no está desbloqueado', () => {
    const onLock = vi.fn();
    renderHook(() => useAutoLock({ enabled: false, minutes: 15, onLock }));
    act(() => {
      vi.advanceTimersByTime(60 * 60_000);
    });
    expect(onLock).not.toHaveBeenCalled();
  });
});
