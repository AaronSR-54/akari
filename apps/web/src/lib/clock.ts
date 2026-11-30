import { format } from 'date-fns';

/**
 * Reloj de la aplicación: por defecto usa la fecha real del dispositivo.
 * Para demos o pruebas reproducibles se puede fijar una fecha con
 * NEXT_PUBLIC_AKARI_NOW (ISO 8601) sin tocar código.
 */
export function appNow(): Date {
  const fixed = process.env.NEXT_PUBLIC_AKARI_NOW;
  if (fixed) {
    const date = new Date(fixed);
    if (!Number.isNaN(date.getTime())) return date;
  }
  return new Date();
}

export function appTodayKey(): string {
  return format(appNow(), 'yyyy-MM-dd');
}
