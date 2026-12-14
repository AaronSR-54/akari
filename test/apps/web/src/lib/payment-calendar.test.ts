import { describe, expect, it } from 'vitest';
import {
  paymentCalendarInitialDate,
  paymentCalendarPage,
  paymentCalendarUpcoming,
  paymentDayBadges,
  type PaymentCalendarEntry,
} from '@web/lib/payment-calendar';

const entry = (overrides: Partial<PaymentCalendarEntry>): PaymentCalendarEntry => ({
  id: 'entry',
  date: '2026-12-05',
  label: 'Cuota',
  amountMinor: 1000,
  currency: 'EUR',
  status: 'pending',
  ...overrides,
});

const sorted = [
  entry({ id: 'old', date: '2026-11-20', status: 'paid' }),
  entry({ id: 'early', date: '2026-12-03' }),
  entry({ id: 'late', date: '2026-12-20' }),
  entry({ id: 'next', date: '2027-01-05' }),
];

describe('calendario de pagos', () => {
  it('elige el pago del mes más cercano a hoy', () => {
    expect(paymentCalendarInitialDate(sorted, '2026-12-02')).toBe('2026-12-03');
    expect(paymentCalendarInitialDate(sorted, '2026-12-18')).toBe('2026-12-20');
  });

  it('cae al siguiente pago o al último si el mes no tiene pagos', () => {
    expect(paymentCalendarInitialDate(sorted, '2027-02-02')).toBe('2026-12-03');
    expect(
      paymentCalendarInitialDate(
        [entry({ id: 'paid', date: '2026-11-20', status: 'paid' })],
        '2027-02-02',
      ),
    ).toBe('2026-11-20');
    expect(paymentCalendarInitialDate([], '2026-12-02')).toBe('2026-12-02');
  });

  it('lista solo lo pendiente desde hoy', () => {
    const upcoming = paymentCalendarUpcoming(sorted, '2026-12-02');
    expect(upcoming.map((item) => item.id)).toEqual(['early', 'late', 'next']);
    expect(paymentCalendarUpcoming(sorted, '2027-02-02')).toEqual([]);
  });

  it('pagina con una página segura', () => {
    const entries = Array.from({ length: 12 }, (_, index) =>
      entry({ id: `e-${index}`, date: `2026-12-${String(index + 1).padStart(2, '0')}` }),
    );
    expect(paymentCalendarPage(entries, 0, 5)).toMatchObject({
      pageCount: 3,
      safePage: 0,
      firstIndex: 0,
    });
    expect(paymentCalendarPage(entries, 2, 5).entries).toHaveLength(2);
    expect(paymentCalendarPage(entries, 99, 5)).toMatchObject({
      pageCount: 3,
      safePage: 2,
      firstIndex: 10,
    });
  });

  it('resume el importe del día con o sin divisa', () => {
    const entries = [
      entry({ id: 'a', date: '2026-12-05', amountMinor: 4500 }),
      entry({ id: 'b', date: '2026-12-05', amountMinor: 2990 }),
    ];
    expect(paymentDayBadges(entries)['2026-12-05']?.label).toContain('74,90');
    expect(
      paymentDayBadges(entries, { hideCurrency: true })['2026-12-05']?.label,
    ).toBe('74,90');
  });
});
