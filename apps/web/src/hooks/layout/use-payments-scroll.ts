'use client';

import { useEffect, useState, type RefObject } from 'react';

const TOP_BAR_HEIGHT = 56;
/** Línea de referencia si la cabecera compacta aún no está montada. */
const COMPACT_LINE = 140;
/** Lectura bajo la cabecera: la fila activa y el salto usan el mismo margen. */
export const PAYMENTS_READING_GAP = 8;

/**
 * Cabecera compacta de pagos al hacer scroll en móvil. Se activa cuando el
 * calendario grande sale por arriba y expone la fecha del primer pago visible
 * por debajo de la cabecera para que el carril semanal remaque ese día.
 */
export function usePaymentsScroll({
  isMobile,
  calendarRef,
}: {
  isMobile: boolean;
  calendarRef: RefObject<HTMLDivElement | null>;
}) {
  const [compactCalendar, setCompactCalendar] = useState(false);
  const [visibleDate, setVisibleDate] = useState<string | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (!isMobile) {
      delete root.dataset.compactPayments;
      setCompactCalendar(false);
      setVisibleDate(null);
      return;
    }
    let frame = 0;
    const update = () => {
      frame = 0;
      const calendar = calendarRef.current;
      const shouldCompact = Boolean(
        calendar && calendar.getBoundingClientRect().bottom <= TOP_BAR_HEIGHT,
      );
      setCompactCalendar(shouldCompact);
      if (shouldCompact) {
        root.dataset.compactPayments = 'true';
      } else {
        delete root.dataset.compactPayments;
      }
      if (!shouldCompact) {
        setVisibleDate(null);
        return;
      }
      const rows = Array.from(
        document.querySelectorAll<HTMLElement>(
          '[data-payment-month] [data-payment-date]',
        ),
      ).filter((element) => element.getBoundingClientRect().width > 0);
      const compactHeader = document.querySelector<HTMLElement>('[data-payments-compact]');
      const compactLine = compactHeader
        ? compactHeader.getBoundingClientRect().bottom + PAYMENTS_READING_GAP
        : COMPACT_LINE;
      const active =
        rows.find((element) => element.getBoundingClientRect().bottom > compactLine) ??
        rows[rows.length - 1];
      setVisibleDate(active?.dataset.paymentDate ?? null);
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    const scroller = document.querySelector<HTMLElement>('[data-shell-scroll]');
    const target: EventTarget = scroller ?? window;
    update();
    target.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);

    // La cabecera compacta entra con una animación de transform que desplaza
    // su borde inferior; la fila activa debe seguir ese borde mientras dura.
    let settleFrame = 0;
    const settle = () => {
      settleFrame = 0;
      update();
      const compactHeader = document.querySelector<HTMLElement>('[data-payments-compact]');
      const animating =
        typeof compactHeader?.getAnimations === 'function' &&
        compactHeader
          .getAnimations()
          .some((animation) => animation.playState === 'running');
      if (animating) settleFrame = window.requestAnimationFrame(settle);
    };
    settle();

    const resizeObserver =
      typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(onScroll);
    if (calendarRef.current) resizeObserver?.observe(calendarRef.current);
    const compactHeader = document.querySelector<HTMLElement>('[data-payments-compact]');
    if (compactHeader) resizeObserver?.observe(compactHeader);

    return () => {
      target.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      resizeObserver?.disconnect();
      if (frame) window.cancelAnimationFrame(frame);
      if (settleFrame) window.cancelAnimationFrame(settleFrame);
      delete root.dataset.compactPayments;
    };
  }, [isMobile, calendarRef, compactCalendar]);

  return { compactCalendar, visibleDate };
}
