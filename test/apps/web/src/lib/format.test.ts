import { describe, expect, it } from 'vitest';
import { formatBytes, formatCompactDate, storageUsagePercent } from '@web/lib/format';

describe('formatCompactDate', () => {
  it('muestra el día, el mes corto y el año', () => {
    expect(formatCompactDate('2026-12-07')).toBe('7 dic 2026');
  });
});

describe('formatBytes', () => {
  it('muestra el tamaño legible y el guion sin dato', () => {
    expect(formatBytes(null)).toBe('—');
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(1023)).toBe('1023 B');
    expect(formatBytes(1536)).toBe('1.5 KB');
    expect(formatBytes(5 * 1024 * 1024)).toBe('5.0 MB');
  });

  it('calcula el porcentaje de cuota usado', () => {
    expect(storageUsagePercent(null, 100)).toBe(0);
    expect(storageUsagePercent(50, null)).toBe(0);
    expect(storageUsagePercent(50, 200)).toBe(25);
    expect(storageUsagePercent(300, 200)).toBe(100);
  });
});
