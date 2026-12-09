'use client';

import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';

const PANEL_GAP = 4;
const PANEL_VIEWPORT_MARGIN = 8;
const EXPANDED_PANEL_MIN_WIDTH = 320;

export const FLOATING_PANEL_DEFAULT_MAX_HEIGHT = 280;
export const FLOATING_PANEL_DEFAULT_MIN_HEIGHT = 96;

export type FloatingPanelPosition = {
  left: number;
  width: number;
  top?: number;
  bottom?: number;
  maxHeight: number;
};

type FloatingPanelOptions = {
  open: boolean;
  anchorRef: RefObject<HTMLElement | null>;
  panelRef: RefObject<HTMLElement | null>;
  minWidth?: number;
  maxHeight?: number;
  minHeight?: number;
  /** Altura que necesita el contenido para mostrarse entero; si se omite, se mide. */
  preferredHeight?: number;
  /** Ocupa el ancho máximo disponible en lugar del ancho del disparador. */
  expandWidth?: boolean;
  /** Adapta el ancho al contenido, con `minWidth` como suelo y `maxWidth` como techo. */
  fitContent?: boolean;
  /** Tope de ancho para `expandWidth` y `fitContent`. */
  maxWidth?: number;
  /** Margen entre el panel y el borde del viewport. */
  viewportMargin?: number;
  onDismiss?: () => void;
};

const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

/**
 * Coloca un panel flotante junto a su disparador, lo voltea hacia arriba cuando
 * no cabe debajo, lo ajusta al viewport y lo cierra al pulsar fuera.
 *
 * La posición se calcula al abrir y se mantiene anclada al documento: al hacer
 * scroll, el panel se desplaza con la página en lugar de quedarse fijo en el
 * viewport. La altura máxima siempre queda dentro del viewport, con un margen
 * de 8 px por lado, para que el panel nunca se recorte contra la pantalla: si
 * no cabe entero, el contenido hace scroll dentro del panel.
 */
export function useFloatingPanel({
  open,
  anchorRef,
  panelRef,
  minWidth,
  maxHeight = FLOATING_PANEL_DEFAULT_MAX_HEIGHT,
  minHeight = FLOATING_PANEL_DEFAULT_MIN_HEIGHT,
  preferredHeight,
  expandWidth = false,
  fitContent = false,
  maxWidth,
  viewportMargin = PANEL_VIEWPORT_MARGIN,
  onDismiss,
}: FloatingPanelOptions): FloatingPanelPosition | null {
  const [position, setPosition] = useState<FloatingPanelPosition | null>(null);
  const basePositionRef = useRef<FloatingPanelPosition | null>(null);
  const baseAnchorRef = useRef<{ left: number; top: number } | null>(null);

  useIsomorphicLayoutEffect(() => {
    if (!open) {
      basePositionRef.current = null;
      baseAnchorRef.current = null;
      setPosition(null);
      return;
    }
    const commit = (next: FloatingPanelPosition) => {
      basePositionRef.current = next;
      const anchorRect = anchorRef.current?.getBoundingClientRect();
      baseAnchorRef.current = anchorRect ? { left: anchorRect.left, top: anchorRect.top } : null;
      setPosition(next);
    };
    const update = () => {
      const anchor = anchorRef.current;
      if (!anchor || typeof window === 'undefined') return;
      const rect = anchor.getBoundingClientRect();
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;
      const maxViewportHeight = Math.max(1, viewportHeight - viewportMargin * 2);
      const maxViewportWidth = Math.max(1, viewportWidth - viewportMargin * 2);
      const anchorWidth = Math.max(rect.width, minWidth ?? rect.width);
      // Los menús anchos o ajustados al contenido se alinean dentro del diálogo
      // que contiene al disparador, para no sobresalir del modal.
      const contained = expandWidth || fitContent;
      const dialog = contained ? anchor.closest('[role="dialog"]') : null;
      const dialogRect = dialog?.getBoundingClientRect() ?? null;
      const boundsLeft = Math.max(
        viewportMargin,
        (dialogRect?.left ?? 0) + (dialogRect ? viewportMargin : 0),
      );
      const boundsRight = Math.min(
        viewportWidth - viewportMargin,
        (dialogRect?.right ?? viewportWidth) - (dialogRect ? viewportMargin : 0),
      );
      const boundsWidth = Math.max(1, boundsRight - boundsLeft);
      const contentWidth = fitContent ? (panelRef.current?.scrollWidth ?? 0) : 0;
      const naturalWidth = contentWidth > 0 ? contentWidth : anchorWidth;
      const width = expandWidth
        ? Math.min(
            Math.max(
              anchorWidth,
              Math.min(
                maxWidth ?? boundsWidth,
                Math.max(boundsRight - rect.left, EXPANDED_PANEL_MIN_WIDTH),
              ),
            ),
            boundsWidth,
          )
        : fitContent
          ? Math.min(Math.max(naturalWidth, minWidth ?? 0), maxWidth ?? boundsWidth, boundsWidth)
          : Math.min(anchorWidth, maxViewportWidth);
      const left = contained
        ? clamp(rect.left, boundsLeft, Math.max(boundsLeft, boundsRight - width))
        : clamp(
            rect.left,
            viewportMargin,
            Math.max(viewportMargin, viewportWidth - width - viewportMargin),
          );
      const spaceBelow = viewportHeight - rect.bottom - PANEL_GAP - viewportMargin;
      const spaceAbove = rect.top - PANEL_GAP - viewportMargin;
      const contentHeight = preferredHeight ?? panelRef.current?.scrollHeight ?? minHeight;
      const desiredHeight = Math.min(maxHeight, Math.max(minHeight, contentHeight));
      const fitsBelow = spaceBelow >= desiredHeight;
      const fitsAbove = spaceAbove >= desiredHeight;
      const placeAbove = !fitsBelow && fitsAbove;
      if (fitsBelow || fitsAbove) {
        const sideSpace = Math.max(0, placeAbove ? spaceAbove : spaceBelow);
        const availableHeight = Math.max(1, Math.min(maxHeight, sideSpace, maxViewportHeight));
        commit(
          placeAbove
            ? {
                left,
                width,
                bottom: Math.max(viewportMargin, viewportHeight - rect.top + PANEL_GAP),
                maxHeight: availableHeight,
              }
            : {
                left,
                width,
                top: Math.max(viewportMargin, rect.bottom + PANEL_GAP),
                maxHeight: availableHeight,
              },
        );
        return;
      }
      // No cabe entero ni arriba ni abajo: se abre hacia el lado con más espacio
      // y se desplaza dentro de él, sin despegarse del disparador.
      const fallbackAbove = spaceAbove > spaceBelow;
      const sideSpace = Math.max(0, fallbackAbove ? spaceAbove : spaceBelow);
      const availableHeight = Math.max(1, Math.min(maxHeight, sideSpace, maxViewportHeight));
      commit(
        fallbackAbove
          ? {
              left,
              width,
              bottom: Math.max(viewportMargin, viewportHeight - rect.top + PANEL_GAP),
              maxHeight: availableHeight,
            }
          : {
              left,
              width,
              top: Math.max(viewportMargin, rect.bottom + PANEL_GAP),
              maxHeight: availableHeight,
            },
      );
    };

    const handleScroll = (event: Event) => {
      const target = event.target;
      if (target instanceof Node && panelRef.current?.contains(target)) return;
      const base = basePositionRef.current;
      const origin = baseAnchorRef.current;
      const anchor = anchorRef.current;
      if (!base || !origin || !anchor) return;
      const rect = anchor.getBoundingClientRect();
      const deltaX = rect.left - origin.left;
      const deltaY = rect.top - origin.top;
      if (deltaX === 0 && deltaY === 0) return;
      setPosition({
        ...base,
        left: base.left + deltaX,
        top: base.top === undefined ? undefined : base.top + deltaY,
        bottom: base.bottom === undefined ? undefined : base.bottom - deltaY,
      });
    };

    update();
    window.addEventListener('resize', update);
    window.addEventListener('scroll', handleScroll, true);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', handleScroll, true);
    };
  }, [
    open,
    anchorRef,
    panelRef,
    minWidth,
    maxHeight,
    minHeight,
    preferredHeight,
    expandWidth,
    fitContent,
    maxWidth,
    viewportMargin,
  ]);

  const dismissRef = useRef(onDismiss);
  dismissRef.current = onDismiss;

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (anchorRef.current?.contains(target) || panelRef.current?.contains(target)) return;
      dismissRef.current?.();
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [open, anchorRef, panelRef]);

  return position;
}
