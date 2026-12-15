'use client';

import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { useMediaQuery } from './media.js';

/** Igual que `duration-base`; se usa al volver a la posición de reposo. */
export const SHEET_DRAG_SETTLE_MS = 180;

/** Proporción de la altura del panel a partir de la cual se cierra al soltar. */
export const SHEET_DRAG_DISTANCE_RATIO = 0.25;

/** Velocidad descendente (px/ms) que cierra aunque el recorrido sea corto. */
export const SHEET_DRAG_VELOCITY = 0.5;

const SETTLE_CURVE = 'cubic-bezier(0.23, 1, 0.32, 1)';
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';
const NO_DRAG_FROM = 'button, a, input, select, textarea, label, [role="button"], [contenteditable="true"]';

type DragState = {
  pointerId: number;
  startY: number;
  sample: { y: number; time: number };
  velocity: number;
  offset: number;
};

type SheetDragOptions = {
  enabled: boolean;
  panelRef: { current: HTMLElement | null };
  onDismiss: () => void;
};

/**
 * Arrastre vertical para cerrar una hoja anclada al borde inferior.
 *
 * Sigue al puntero mutando el `transform` del panel directamente (sin
 * re-render por cada `pointermove`) y decide al soltar entre cerrar y volver.
 * El gesto no arranca desde controles de la cabecera para no robarles el clic.
 */
export function useSheetDrag({ enabled, panelRef, onDismiss }: SheetDragOptions) {
  const [dragging, setDragging] = useState(false);
  const onDismissRef = useRef(onDismiss);
  onDismissRef.current = onDismiss;
  const stateRef = useRef<DragState | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reduceMotion = useMediaQuery(REDUCED_MOTION_QUERY);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const applyPanel = useCallback(
    (offset: number, transition: string) => {
      const panel = panelRef.current;
      if (!panel) return;
      panel.style.transition = transition;
      panel.style.transform = offset > 0 ? `translateY(${offset}px)` : '';
    },
    [panelRef],
  );

  useEffect(() => {
    if (enabled) return;
    clearTimer();
    stateRef.current = null;
    applyPanel(0, '');
    setDragging(false);
  }, [enabled, clearTimer, applyPanel]);

  useEffect(() => () => clearTimer(), [clearTimer]);

  const finish = useCallback(
    (offset: number, velocity: number) => {
      const panel = panelRef.current;
      const height = panel?.getBoundingClientRect().height || 0;
      const dismiss = offset > height * SHEET_DRAG_DISTANCE_RATIO || velocity > SHEET_DRAG_VELOCITY;

      if (dismiss) {
        setDragging(false);
        if (reduceMotion) {
          applyPanel(0, '');
          onDismissRef.current();
          return;
        }
        applyPanel(height || offset, `transform ${SHEET_DRAG_SETTLE_MS}ms ${SETTLE_CURVE}`);
        timerRef.current = setTimeout(() => {
          timerRef.current = null;
          applyPanel(0, '');
          onDismissRef.current();
        }, SHEET_DRAG_SETTLE_MS);
        return;
      }

      if (reduceMotion) {
        applyPanel(0, '');
        setDragging(false);
        return;
      }
      applyPanel(0, `transform ${SHEET_DRAG_SETTLE_MS}ms ${SETTLE_CURVE}`);
      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        applyPanel(0, '');
        setDragging(false);
      }, SHEET_DRAG_SETTLE_MS);
    },
    [applyPanel, panelRef, reduceMotion],
  );

  const onPointerDown = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      if (!enabled) return;
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      if ((event.target as Element | null)?.closest(NO_DRAG_FROM)) return;
      event.preventDefault();
      clearTimer();
      event.currentTarget.setPointerCapture?.(event.pointerId);
      stateRef.current = {
        pointerId: event.pointerId,
        startY: event.clientY,
        sample: { y: event.clientY, time: event.timeStamp },
        velocity: 0,
        offset: 0,
      };
      setDragging(true);
    },
    [clearTimer, enabled],
  );

  const onPointerMove = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      const state = stateRef.current;
      if (!state || state.pointerId !== event.pointerId) return;
      const offset = Math.max(0, event.clientY - state.startY);
      const elapsed = event.timeStamp - state.sample.time;
      if (elapsed >= 4) {
        state.velocity = (event.clientY - state.sample.y) / elapsed;
        state.sample = { y: event.clientY, time: event.timeStamp };
      }
      state.offset = offset;
      applyPanel(offset, 'none');
    },
    [applyPanel],
  );

  const onPointerUp = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      const state = stateRef.current;
      if (!state || state.pointerId !== event.pointerId) return;
      stateRef.current = null;
      if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
        event.currentTarget.releasePointerCapture?.(event.pointerId);
      }
      const offset = Math.max(state.offset, Math.max(0, event.clientY - state.startY));
      finish(offset, Math.max(0, state.velocity));
    },
    [finish],
  );

  const onPointerCancel = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      const state = stateRef.current;
      if (!state || state.pointerId !== event.pointerId) return;
      stateRef.current = null;
      finish(0, 0);
    },
    [finish],
  );

  return {
    dragging,
    handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel },
  };
}
