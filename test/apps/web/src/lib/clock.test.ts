import { afterEach, describe, expect, it, vi } from 'vitest';
import { appNow, appTodayKey } from '@web/lib/clock';

afterEach(() => {
  vi.useRealTimers();
  delete process.env.NEXT_PUBLIC_AKARI_NOW;
});

describe('appNow', () => {
  it('usa la fecha real del dispositivo por defecto', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2030-01-02T03:04:05'));

    expect(appNow().toISOString()).toBe(new Date('2030-01-02T03:04:05').toISOString());
    expect(appTodayKey()).toBe('2030-01-02');
  });

  it('respeta NEXT_PUBLIC_AKARI_NOW', () => {
    process.env.NEXT_PUBLIC_AKARI_NOW = '2026-11-29T12:00:00';

    expect(appNow().toISOString()).toBe(new Date('2026-11-29T12:00:00').toISOString());
    expect(appTodayKey()).toBe('2026-11-29');
  });

  it('ignora NEXT_PUBLIC_AKARI_NOW si no es una fecha válida', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2030-01-02T03:04:05'));
    process.env.NEXT_PUBLIC_AKARI_NOW = 'no-es-una-fecha';

    expect(appTodayKey()).toBe('2030-01-02');
  });
});
