'use client';

import { useEffect, useState, type RefObject } from 'react';

const TOP_BAR_HEIGHT = 56;
const COMPACT_LINE = 164;

/** Saldo compacto al hacer scroll en móvil y fecha visible bajo la barra. */
export function useMovementsScroll({
  isMobile,
  balanceRef,
}: {
  isMobile: boolean;
  balanceRef: RefObject<HTMLDivElement | null>;
}) {
  const [compactBalance, setCompactBalance] = useState(false);
  const [visibleDate, setVisibleDate] = useState<string | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (!isMobile) {
      delete root.dataset.compactBalance;
      setCompactBalance(false);
      setVisibleDate(null);
      return;
    }
    let frame = 0;
    const update = () => {
      frame = 0;
      const card = balanceRef.current;
      const shouldCompact = Boolean(
        card && card.getBoundingClientRect().bottom <= TOP_BAR_HEIGHT,
      );
      setCompactBalance(shouldCompact);
      if (shouldCompact) {
        root.dataset.compactBalance = 'true';
      } else {
        delete root.dataset.compactBalance;
      }
      if (!shouldCompact) {
        setVisibleDate(null);
        return;
      }
      const groups = Array.from(
        document.querySelectorAll<HTMLElement>('[data-day-group][data-date]'),
      ).filter((element) => element.getBoundingClientRect().width > 0);
      const active =
        groups.filter((element) => element.getBoundingClientRect().top <= COMPACT_LINE).pop() ??
        groups[0];
      setVisibleDate(active?.dataset.date ?? null);
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    const scroller = document.querySelector<HTMLElement>('[data-shell-scroll]');
    const target: EventTarget = scroller ?? window;
    update();
    target.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      target.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) window.cancelAnimationFrame(frame);
      delete root.dataset.compactBalance;
    };
  }, [isMobile, balanceRef]);

  return { compactBalance, visibleDate };
}
