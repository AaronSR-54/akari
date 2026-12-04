import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { LocalChangeListener } from '@akari/data';
import { useCloudLocalChanges } from '@web/hooks/cloud/use-cloud-local-changes';

describe('useCloudLocalChanges', () => {
  it('refresca contadores y programa sincronización al cambiar en local', () => {
    let listener: LocalChangeListener | null = null;
    const unsubscribe = vi.fn();
    const subscribeLocalChanges = vi.fn((callback: LocalChangeListener) => {
      listener = callback;
      return unsubscribe;
    });
    const refreshCounters = vi.fn().mockResolvedValue(undefined);
    const scheduleSync = vi.fn();

    const { unmount } = renderHook(() =>
      useCloudLocalChanges({ subscribeLocalChanges, refreshCounters, scheduleSync }),
    );

    expect(subscribeLocalChanges).toHaveBeenCalledTimes(1);

    act(() => listener?.('movements'));

    expect(refreshCounters).toHaveBeenCalledTimes(1);
    expect(scheduleSync).toHaveBeenCalledTimes(1);

    unmount();
    expect(unsubscribe).toHaveBeenCalledTimes(1);
  });
});
