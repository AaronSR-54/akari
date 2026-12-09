import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  mergeRecentNotificationIds,
  useClearNotifications,
} from '@web/hooks/data/notifications';

const state = vi.hoisted(() => ({
  settings: {
    seenNotificationIds: [] as string[],
    dismissedNotificationIds: [] as string[],
  },
  get: vi.fn(),
  update: vi.fn(),
}));

vi.mock('@web/components/providers', () => ({
  useData: () => ({
    ready: true,
    repositories: { settings: { get: state.get, update: state.update } },
  }),
}));

beforeEach(() => {
  state.settings = { seenNotificationIds: [], dismissedNotificationIds: [] };
  state.get = vi.fn(async () => state.settings);
  state.update = vi.fn(async (patch: Record<string, string[]>) => {
    Object.assign(state.settings, patch);
    return state.settings;
  });
});

describe('mergeRecentNotificationIds', () => {
  it('une sin duplicados y conserva los más recientes', () => {
    expect(mergeRecentNotificationIds(undefined, ['a', 'b'], 10)).toEqual(['a', 'b']);
    expect(mergeRecentNotificationIds(['a', 'b'], ['b', 'c'], 10)).toEqual(['a', 'b', 'c']);
    expect(mergeRecentNotificationIds(['a', 'b', 'c'], ['d'], 3)).toEqual(['b', 'c', 'd']);
  });
});

describe('useClearNotifications', () => {
  it('descarta los avisos y los marca como vistos', async () => {
    state.settings = { seenNotificationIds: ['old'], dismissedNotificationIds: ['old'] };
    const { result } = renderHook(() => useClearNotifications());

    await act(async () => {
      await result.current(['payment:1', 'payment:2']);
    });

    expect(state.update).toHaveBeenCalledWith({
      dismissedNotificationIds: ['old', 'payment:1', 'payment:2'],
      seenNotificationIds: ['old', 'payment:1', 'payment:2'],
    });
  });

  it('no escribe nada sin identificadores', async () => {
    const { result } = renderHook(() => useClearNotifications());

    await act(async () => {
      await result.current([]);
    });

    expect(state.update).not.toHaveBeenCalled();
  });

  it('recorta los descartados a los 200 más recientes', async () => {
    const existing = Array.from({ length: 200 }, (_, index) => `old-${index}`);
    state.settings = { seenNotificationIds: [], dismissedNotificationIds: existing };
    const { result } = renderHook(() => useClearNotifications());

    await act(async () => {
      await result.current(['new-1']);
    });

    const patch = state.update.mock.calls[0]?.[0] as { dismissedNotificationIds: string[] };
    expect(patch.dismissedNotificationIds).toHaveLength(200);
    expect(patch.dismissedNotificationIds[0]).toBe('old-1');
    expect(patch.dismissedNotificationIds.at(-1)).toBe('new-1');
  });
});
