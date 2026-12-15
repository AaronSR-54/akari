import { addDays, format, parseISO, startOfWeek } from 'date-fns';
import { es } from 'date-fns/locale';
import { toBusinessKey, type CalendarDayBadge } from '@akari/ui';

export const WEEKDAY_LABELS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

export type PaymentsWeekDay = {
  key: string;
  weekdayLabel: string;
  dayNumber: number;
  active: boolean;
  isToday: boolean;
  hasBadge: boolean;
  label: string;
};

export type PaymentsWeekView = {
  weekStartKey: string;
  activeIndex: number;
  days: PaymentsWeekDay[];
};

export function buildPaymentsWeekView({
  date,
  todayKey,
  badges,
}: {
  date: string;
  todayKey: string;
  badges: Record<string, CalendarDayBadge>;
}): PaymentsWeekView {
  const weekStart = startOfWeek(parseISO(date), { weekStartsOn: 1 });
  const weekStartKey = toBusinessKey(weekStart);
  const days = Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));
  const activeIndex = Math.max(
    0,
    days.findIndex((day) => toBusinessKey(day) === date),
  );

  return {
    weekStartKey,
    activeIndex,
    days: days.map((day, index) => {
      const key = toBusinessKey(day);
      const active = key === date;
      const isToday = key === todayKey;
      const badge = badges[key];
      return {
        key,
        weekdayLabel: WEEKDAY_LABELS[index] ?? '',
        dayNumber: day.getDate(),
        active,
        isToday,
        hasBadge: Boolean(badge),
        label: `${format(day, "EEEE d 'de' MMMM", { locale: es })}${
          active ? ', día visible' : ''
        }${isToday ? ', hoy' : ''}${badge ? `, ${badge.ariaLabel ?? badge.label}` : ''}`,
      };
    }),
  };
}
