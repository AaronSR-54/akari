import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AkariDB } from '@akari/data';

const mocks = vi.hoisted(() => ({
  pending: vi.fn(),
  hasData: vi.fn(),
  owner: vi.fn(),
  last: vi.fn(),
}));

vi.mock('@akari/data', () => ({
  countPendingChanges: mocks.pending,
  hasLocalData: mocks.hasData,
  getSyncOwner: mocks.owner,
  getLastSyncedAt: mocks.last,
}));

import { useCloudCounters } from '@web/hooks/cloud/use-cloud-counters';

const db = { name: 'db' } as unknown as AkariDB;

beforeEach(() => {
  for (const fn of Object.values(mocks)) fn.mockReset();
  mocks.pending.mockResolvedValue(3);
  mocks.hasData.mockResolvedValue(true);
  mocks.owner.mockResolvedValue(null);
  mocks.last.mockResolvedValue('2026-12-01T10:00:00.000Z');
});

describe('useCloudCounters', () => {
  it('carga pendientes, datos locales y última sincronización', async () => {
    const { result } = renderHook(() => useCloudCounters({ db, ready: true }));

    await waitFor(() => expect(result.current.pendingChanges).toBe(3));
    expect(result.current.localData).toBe(true);
    expect(result.current.unlinkedLocalData).toBe(true);
    expect(result.current.lastSyncedAt).toBe('2026-12-01T10:00:00.000Z');
    expect(result.current.pendingRef.current).toBe(3);
  });

  it('marca los datos como vinculados cuando hay dueño', async () => {
    mocks.owner.mockResolvedValue('user-1');
    const { result } = renderHook(() => useCloudCounters({ db, ready: true }));

    await waitFor(() => expect(result.current.localData).toBe(true));
    expect(result.current.unlinkedLocalData).toBe(false);
  });

  it('no consulta nada hasta estar lista la base', async () => {
    const { result } = renderHook(() => useCloudCounters({ db, ready: false }));
    await act(async () => undefined);

    expect(result.current.pendingChanges).toBe(0);
    expect(mocks.pending).not.toHaveBeenCalled();
  });

  it('refresca a mano y actualiza la referencia de pendientes', async () => {
    const { result } = renderHook(() => useCloudCounters({ db, ready: true }));
    await waitFor(() => expect(result.current.pendingChanges).toBe(3));

    mocks.pending.mockResolvedValue(7);
    mocks.hasData.mockResolvedValue(false);
    await act(() => result.current.refreshCounters());

    expect(result.current.pendingChanges).toBe(7);
    expect(result.current.pendingRef.current).toBe(7);
    expect(result.current.localData).toBe(false);
    expect(result.current.unlinkedLocalData).toBe(false);
  });
});
