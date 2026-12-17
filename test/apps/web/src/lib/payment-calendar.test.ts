import { describe, expect, it } from 'vitest';
import {
  compactCalendarAmount,
  paymentCalendarInitialDate,
  paymentCalendarPage,
  paymentCalendarUpcoming,
  paymentDayBadges,
  type PaymentCalendarEntry,
} from '@web/lib/payment-calendar';

const plain = (value: string) => value.replace(/\s+/g, ' ');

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

  it('compacta varios importes del mismo día y conserva el exacto', () => {
    const badges = paymentDayBadges([
      entry({ id: 'eur', date: '2026-12-05', amountMinor: 123456, currency: 'EUR' }),
      entry({ id: 'usd', date: '2026-12-05', amountMinor: 500000, currency: 'USD' }),
    ]);
    const badge = badges['2026-12-05'];

    expect(plain(badge?.label ?? '')).toBe('1,2k € · 5k US$');
    expect(plain(badge?.ariaLabel ?? '')).toBe('1.234,56 € · 5.000,00 US$');
    expect(plain(badge?.details?.[0]?.value ?? '')).toBe('1.234,56 €');
    expect(paymentDayBadges(
      [
        entry({ id: 'eur', date: '2026-12-05', amountMinor: 123456, currency: 'EUR' }),
        entry({ id: 'usd', date: '2026-12-05', amountMinor: 500000, currency: 'USD' }),
      ],
      { hideCurrency: true },
    )['2026-12-05']?.label).toBe('1,2k · 5k');
  });
});

describe('importe compacto del calendario', () => {
  it('mantiene la abreviatura actual por debajo de mil unidades', () => {
    expect(plain(compactCalendarAmount(4500, 'EUR'))).toBe('45 €');
    expect(plain(compactCalendarAmount(7490, 'EUR'))).toBe('74,90 €');
    expect(compactCalendarAmount(7490, 'EUR', { hideCurrency: true })).toBe('74,90');
    expect(plain(compactCalendarAmount(500, 'USD'))).toBe('5,00 US$');
  });

  it('redondea y abrevia importes de cuatro, cinco y seis cifras', () => {
    expect(plain(compactCalendarAmount(100000, 'EUR'))).toBe('1k €');
    expect(plain(compactCalendarAmount(123456, 'EUR'))).toBe('1,2k €');
    expect(plain(compactCalendarAmount(125000, 'EUR'))).toBe('1,3k €');
    expect(plain(compactCalendarAmount(199900, 'EUR'))).toBe('2k €');
    expect(plain(compactCalendarAmount(1234500, 'EUR'))).toBe('12k €');
    expect(plain(compactCalendarAmount(12345600, 'EUR'))).toBe('123k €');
    expect(plain(compactCalendarAmount(99960000, 'EUR'))).toBe('1M €');
  });

  it('abrevia millones y respeta el acarreo', () => {
    expect(plain(compactCalendarAmount(123456700, 'EUR'))).toBe('1,2M €');
    expect(plain(compactCalendarAmount(1234567800, 'EUR'))).toBe('12M €');
    expect(plain(compactCalendarAmount(99950000000, 'EUR'))).toBe('1B €');
  });

  it('omite la divisa cuando el calendario es compacto', () => {
    expect(compactCalendarAmount(123456, 'EUR', { hideCurrency: true })).toBe('1,2k');
    expect(compactCalendarAmount(123456700, 'EUR', { hideCurrency: true })).toBe('1,2M');
  });

  it('respeta divisas sin decimales, de dos y de tres decimales', () => {
    expect(plain(compactCalendarAmount(12345, 'JPY'))).toBe('12k JPY');
    expect(plain(compactCalendarAmount(123456, 'USD'))).toBe('1,2k US$');
    expect(plain(compactCalendarAmount(1500000, 'KWD'))).toBe('1,5k KWD');
  });
});
