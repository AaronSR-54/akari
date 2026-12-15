import { describe, expect, it } from 'vitest';
import { buildPaymentsWeekView, WEEKDAY_LABELS } from '@web/lib/payments-week-strip';

describe('payments week strip', () => {
  it('construye la semana de lunes a domingo con el día activo y hojeado', () => {
    const view = buildPaymentsWeekView({
      date: '2026-11-29',
      todayKey: '2026-11-29',
      badges: { '2026-11-30': { label: '+12', tone: 'positive' } },
    });

    expect(view.weekStartKey).toBe('2026-11-23');
    expect(view.days.map((day) => day.weekdayLabel)).toEqual(WEEKDAY_LABELS);
    expect(view.days.map((day) => day.dayNumber)).toEqual([23, 24, 25, 26, 27, 28, 29]);
    expect(view.activeIndex).toBe(6);
    expect(view.days[6]?.active).toBe(true);
    expect(view.days[6]?.isToday).toBe(true);
    expect(view.days[0]?.hasBadge).toBe(false);
  });

  it('anota los marcadores en la etiqueta accesible', () => {
    const view = buildPaymentsWeekView({
      date: '2026-11-23',
      todayKey: '2026-11-23',
      badges: { '2026-11-24': { label: '-30', tone: 'danger' } },
    });
    const day = view.days[1]!;

    expect(day.hasBadge).toBe(true);
    expect(day.label).toContain('martes 24 de noviembre');
    expect(day.label).toContain('-30');
  });
});
