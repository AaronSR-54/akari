'use client';

import { useLayoutEffect, type RefObject } from 'react';
import {
  computeChartHeight,
  computeHeroTop,
  computeRightMask,
  computeRightPad,
} from '../../lib/account-detail-layout';

export type AccountDetailLayoutRefs = {
  leftRef: RefObject<HTMLDivElement | null>;
  chartRef: RefObject<HTMLDivElement | null>;
  heroRef: RefObject<HTMLDivElement | null>;
  balanceRef: RefObject<HTMLDivElement | null>;
  detailsRef: RefObject<HTMLElement | null>;
  rowRef: RefObject<HTMLDivElement | null>;
  rightRef: RefObject<HTMLDivElement | null>;
  rightPadRef: RefObject<HTMLDivElement | null>;
  enabled: boolean;
};

/**
 * Sticky del detalle de cuenta: el saldo y la izquierda se fijan, la gráfica se
 * ajusta y la derecha termina con una máscara y un relleno.
 */
export function useAccountDetailLayout({
  leftRef,
  chartRef,
  heroRef,
  balanceRef,
  detailsRef,
  rowRef,
  rightRef,
  rightPadRef,
  enabled,
}: AccountDetailLayoutRefs) {
  useLayoutEffect(() => {
    if (!enabled) return;
    const left = leftRef.current;
    const chart = chartRef.current;
    const hero = heroRef.current;
    const balance = balanceRef.current;
    const details = detailsRef.current;
    const row = rowRef.current;
    const right = rightRef.current;
    const scroll = row?.closest<HTMLElement>('[data-shell-scroll]');
    if (!left || !chart || !hero || !balance || !details || !row || !scroll) return;

    const isDesktop = () => window.matchMedia('(min-width: 1024px)').matches;
    let frame = 0;

    const clearMask = () => {
      if (!right) return;
      right.style.maskImage = '';
      right.style.removeProperty('-webkit-mask-image');
    };

    const updateMask = () => {
      if (!right) return;
      if (!isDesktop()) {
        clearMask();
        return;
      }
      // El límite superior lo pone la cabecera con su difuminado: la columna
      // puede subir hasta el borde de la raíz y pasa difuminada por detrás. La
      // máscara solo funde la salida inferior, donde el contenido termina contra
      // el borde del scroll.
      const mask = computeRightMask({
        scrollBottom: scroll.getBoundingClientRect().bottom,
        rightTop: right.getBoundingClientRect().top,
        height: right.offsetHeight,
      });
      if (!mask) {
        clearMask();
        return;
      }
      right.style.maskImage = mask;
      right.style.setProperty('-webkit-mask-image', mask);
    };

    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        updateMask();
      });
    };

    const update = () => {
      if (!isDesktop()) {
        hero.style.top = '';
        left.style.top = '';
        chart.style.height = '';
        if (rightPadRef.current) rightPadRef.current.style.height = '';
        updateMask();
        return;
      }
      const scrollRect = scroll.getBoundingClientRect();
      // Los topes de sticky se miden desde la caja de contenido del scroller
      // (tras su padding superior), no desde el borde de la caja.
      const padTop = Number.parseFloat(window.getComputedStyle(scroll).paddingTop) || 0;
      const contentTop = scrollRect.top + padTop;
      const rowTop = row.getBoundingClientRect().top - contentTop + scroll.scrollTop;
      hero.style.top = `${computeHeroTop(rowTop, hero.offsetHeight)}px`;
      left.style.top = `${rowTop}px`;
      const chartTop = chart.getBoundingClientRect().top - contentTop + scroll.scrollTop;
      const available = Math.max(scroll.clientHeight - padTop - chartTop - 16, 0);
      chart.style.height = `${computeChartHeight({
        available,
        balanceHeight: balance.offsetHeight,
        detailsHeight: details.offsetHeight,
      })}px`;
      // La columna derecha termina donde termina la izquierda: el último panel
      // no debe quedar por debajo. El relleno solo aparece si su contenido
      // desborda; así el final del scroll coincide con el borde de la columna
      // izquierda.
      const leftBottom = left.getBoundingClientRect().bottom - contentTop;
      const spacer = rightPadRef.current;
      if (right) {
        const currentPad = spacer ? Number.parseFloat(spacer.style.height) || 0 : 0;
        const contentHeight = right.offsetHeight - currentPad;
        const nextPad = computeRightPad({
          contentHeight,
          leftBottom,
          visibleHeight: scroll.clientHeight - padTop,
        });
        if (spacer && spacer.style.height !== `${nextPad}px`) {
          spacer.style.height = `${nextPad}px`;
        }
      }
      updateMask();
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(scroll);
    observer.observe(hero);
    observer.observe(balance);
    observer.observe(details);
    if (right) observer.observe(right);
    scroll.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      observer.disconnect();
      if (frame) cancelAnimationFrame(frame);
      scroll.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', update);
    };
  }, [
    enabled,
    leftRef,
    chartRef,
    heroRef,
    balanceRef,
    detailsRef,
    rowRef,
    rightRef,
    rightPadRef,
  ]);
}
