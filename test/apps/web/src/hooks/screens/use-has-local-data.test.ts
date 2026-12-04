import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const hasLocalData = vi.hoisted(() => vi.fn());
const db = vi.hoisted(() => ({ name: 'db' }));

vi.mock('@akari/data', () => ({ hasLocalData }));

vi.mock('@web/components/providers', () => ({
  useData: () => ({ db }),
}));

import { useHasLocalData } from '@web/hooks/screens/use-has-local-data';

beforeEach(() => {
  hasLocalData.mockReset();
  hasLocalData.mockResolvedValue(true);
});

describe('useHasLocalData', () => {
  it('consulta la base del proveedor', async () => {
    const { result } = renderHook(() => useHasLocalData());

    await expect(result.current()).resolves.toBe(true);
    expect(hasLocalData).toHaveBeenCalledWith(db);
  });
});
