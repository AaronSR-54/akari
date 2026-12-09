import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const loadDemoDatabase = vi.hoisted(() => vi.fn());
const db = vi.hoisted(() => ({ name: 'db' }));

vi.mock('@akari/data', () => ({ loadDemoDatabase }));

vi.mock('@web/components/providers', () => ({
  useData: () => ({ db }),
}));

import { useDemoDataLoader } from '@web/hooks/screens/use-demo-data';

beforeEach(() => {
  loadDemoDatabase.mockReset();
  loadDemoDatabase.mockResolvedValue(undefined);
});

describe('useDemoDataLoader', () => {
  it('carga los ejemplos con el reloj de la app', async () => {
    const { result } = renderHook(() => useDemoDataLoader());

    await result.current();

    expect(loadDemoDatabase).toHaveBeenCalledWith(db, expect.any(Date));
  });
});
