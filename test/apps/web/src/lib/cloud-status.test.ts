import { afterEach, describe, expect, it, vi } from 'vitest';
import { cloudStatusInfo, formatLastSync } from '@web/lib/cloud-status';

afterEach(() => {
  vi.useRealTimers();
});

describe('estado de la nube', () => {
  it('resume cada estado con su tono', () => {
    expect(cloudStatusInfo('disabled')).toMatchObject({ label: 'Sin configurar', tone: 'neutral' });
    expect(cloudStatusInfo('signed-out')).toMatchObject({ label: 'Sin cuenta', tone: 'neutral' });
    expect(cloudStatusInfo('checking')).toMatchObject({ label: 'Comprobando', tone: 'info' });
    expect(cloudStatusInfo('syncing')).toMatchObject({ label: 'Sincronizando', tone: 'info' });
    expect(cloudStatusInfo('offline')).toMatchObject({ label: 'Sin conexión', tone: 'warning' });
    expect(cloudStatusInfo('error')).toMatchObject({ label: 'Con error', tone: 'negative' });
    expect(cloudStatusInfo('idle')).toMatchObject({ label: 'Al día', tone: 'positive' });
  });

  it('describe la última sincronización en español', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-02T12:00:00.000Z'));
    expect(formatLastSync('2026-12-02T11:55:00.000Z')).toBe('hace 5 minutos');
  });

  it('usa un texto de reserva con fechas inválidas', () => {
    expect(formatLastSync('no-es-una-fecha')).toBe('hace un momento');
  });
});
