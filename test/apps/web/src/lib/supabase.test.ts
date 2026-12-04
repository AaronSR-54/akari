import { afterEach, describe, expect, it, vi } from 'vitest';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.doUnmock('@supabase/supabase-js');
  vi.resetModules();
});

describe('getSupabaseClient', () => {
  it('no carga el SDK si la nube no está configurada', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', '');
    vi.resetModules();

    const module = await import('@web/lib/supabase');

    expect(module.cloudEnabled).toBe(false);
    await expect(module.getSupabaseClient()).resolves.toBeNull();
  });

  it('carga el SDK una sola vez y reutiliza el cliente', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://example.supabase.co');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'anon-key');
    const createClient = vi.fn(() => ({ auth: {} }));
    vi.doMock('@supabase/supabase-js', () => ({ createClient }));
    vi.resetModules();

    const module = await import('@web/lib/supabase');
    expect(module.cloudEnabled).toBe(true);

    const first = await module.getSupabaseClient();
    const second = await module.getSupabaseClient();

    expect(first).not.toBeNull();
    expect(second).toBe(first);
    expect(createClient).toHaveBeenCalledTimes(1);
    expect(createClient).toHaveBeenCalledWith(
      'https://example.supabase.co',
      'anon-key',
      expect.objectContaining({ auth: expect.objectContaining({ persistSession: true }) }),
    );
  });
});
