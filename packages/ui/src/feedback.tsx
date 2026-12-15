'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { cn } from './cn.js';
import { IconButton } from './buttons.js';
import { AnchoredSelectProvider } from './anchored-select.js';
import { fieldHelpModeContext } from './field-help.js';
import { IconClose } from './icons.js';
import { MOBILE_MEDIA_QUERY, useMediaQuery } from './media.js';
import { useAnimatedModalHeight } from './modal-height.js';
import { acquireScrollLock, isTopOverlay, popOverlay, pushOverlay } from './overlay-stack.js';
import { useSheetDrag } from './sheet-drag.js';

export type ModalPlacement = 'responsive' | 'center' | 'bottom';

export type ModalProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  width?: 'default' | 'wide';
  /**
   * Se conserva por compatibilidad: todas las hojas ajustan su alto al
   * contenido, con un máximo del 90 % del viewport en móvil y del 90 % del
   * alto de la ventana en escritorio.
   */
  height?: 'full' | 'content';
  className?: string;
  /**
   * `responsive` (por defecto) centra el diálogo en escritorio y lo convierte
   * en una hoja inferior en móvil. `center` y `bottom` fuerzan una sola forma.
   */
  placement?: ModalPlacement;
  /** Clases extra para el contenido que envuelve los hijos del modal. */
  bodyClassName?: string;
  /** Reduce el aire entre el cuerpo y el pie cuando el contenido ya es denso. */
  spacing?: 'default' | 'compact';
};

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])';

const overlayPlacement: Record<ModalPlacement, string> = {
  responsive: 'items-end p-0 md:items-center md:p-4',
  center: 'items-center p-4',
  bottom: 'items-end p-0',
};

const KEYBOARD_MIN_INSET = 120;

type ViewportKeyboard = { open: boolean; height: number; offsetTop: number };

/**
 * Detecta el teclado virtual comparando el viewport visual con la ventana de
 * layout. En iOS el teclado reduce `visualViewport` sin cambiar el layout, así
 * que las hojas fijas quedarían tapadas si no se ajustan a estas medidas.
 */
function useViewportKeyboard(): ViewportKeyboard {
  const [state, setState] = useState<ViewportKeyboard>({
    open: false,
    height: 0,
    offsetTop: 0,
  });

  useEffect(() => {
    const viewport = typeof window === 'undefined' ? null : window.visualViewport;
    if (!viewport) return;

    const sync = () => {
      const height = Math.round(viewport.height);
      const offsetTop = Math.max(0, Math.round(viewport.offsetTop));
      const open = window.innerHeight - height - offsetTop > KEYBOARD_MIN_INSET;
      const next = open ? { open, height, offsetTop } : { open: false, height: 0, offsetTop: 0 };
      setState((current) =>
        current.open === next.open &&
        current.height === next.height &&
        current.offsetTop === next.offsetTop
          ? current
          : next,
      );
    };

    sync();
    viewport.addEventListener('resize', sync);
    viewport.addEventListener('scroll', sync);
    return () => {
      viewport.removeEventListener('resize', sync);
      viewport.removeEventListener('scroll', sync);
    };
  }, []);

  return state;
}

export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  width = 'default',
  height = 'full',
  className,
  bodyClassName,
  spacing = 'default',
  placement = 'responsive',
}: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const footerRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const overlayId = useId();
  const compactSpacing = spacing === 'compact';
  // Desde modal-polish todas las hojas crecen hasta el 90 % y ajustan su alto
  // al contenido, así que cualquier cambio de tamaño se puede animar.
  const canAnimateHeight = true;
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const isMobile = useMediaQuery(MOBILE_MEDIA_QUERY);
  const viewportKeyboard = useViewportKeyboard();
  const keyboardOpen = open && viewportKeyboard.open;
  const sheetDraggable = placement === 'bottom' || (placement === 'responsive' && isMobile);
  const { dragging, handlers: dragHandlers } = useSheetDrag({
    enabled: open && sheetDraggable,
    panelRef,
    onDismiss: () => onCloseRef.current(),
  });

  useAnimatedModalHeight({
    open,
    enabled: canAnimateHeight,
    panelRef,
    headerRef,
    bodyRef,
    footerRef,
  });

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const panel = panelRef.current;
    const focusables = panel ? Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)) : [];
    (panel?.querySelector<HTMLElement>('[data-autofocus]') ?? focusables[0] ?? panel)?.focus();
    pushOverlay(overlayId);
    const releaseScroll = acquireScrollLock();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      if (!isTopOverlay(overlayId)) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== 'Tab' || !panel) return;
      const items = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (element) => element.offsetParent !== null,
      );
      if (items.length === 0) {
        event.preventDefault();
        panel.focus();
        return;
      }
      const first = items[0]!;
      const last = items[items.length - 1]!;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      popOverlay(overlayId);
      releaseScroll();
      previous?.focus();
    };
  }, [open, overlayId]);

  useEffect(() => {
    if (!open || !viewportKeyboard.open) return;
    const panel = panelRef.current;
    if (!panel) return;

    const reveal = () => {
      const active = document.activeElement as HTMLElement | null;
      if (!active || !panel.contains(active)) return;
      active.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    };

    const frame = typeof requestAnimationFrame === 'function' ? requestAnimationFrame(reveal) : 0;
    panel.addEventListener('focusin', reveal);
    return () => {
      if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(frame);
      panel.removeEventListener('focusin', reveal);
    };
  }, [open, viewportKeyboard.open, viewportKeyboard.height]);

  if (!open) return null;

  const bottom = placement === 'bottom';
  const sheetHeight = 'max-h-[90dvh] md:max-h-[90vh]';
  const panelShape =
    placement === 'responsive'
      ? cn(
          'max-w-none rounded-t-xl border-t border-border-subtle',
          sheetHeight,
          'md:rounded-xl md:border md:border-border-subtle',
          width === 'wide' ? 'md:max-w-2xl' : 'md:max-w-modal',
        )
      : placement === 'bottom'
        ? cn('max-w-none rounded-t-xl border-t border-border-subtle', sheetHeight)
        : cn(
            'max-h-[90vh] rounded-xl border border-border-subtle',
            width === 'wide' ? 'max-w-2xl' : 'max-w-modal',
          );

  const overlayStyle = keyboardOpen
    ? { top: viewportKeyboard.offsetTop, height: viewportKeyboard.height, bottom: 'auto' }
    : undefined;
  const panelStyle = keyboardOpen
    ? { maxHeight: Math.round(viewportKeyboard.height * 0.9) }
    : undefined;

  const content = (
    <div
      style={overlayStyle}
      className={cn(
        'fixed inset-0 z-50 flex justify-center bg-overlay-scrim/50 backdrop-blur-sm',
        overlayPlacement[placement],
      )}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <AnchoredSelectProvider>
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        data-modal-height={height}
        tabIndex={-1}
        style={panelStyle}
        className={cn(
          'flex w-full flex-col overflow-hidden bg-surface-raised elevation-3',
          canAnimateHeight &&
            'transition-[height] duration-base ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none',
          panelShape,
          className,
        )}
      >
        {placement !== 'center' ? (
          <div
            aria-hidden="true"
            data-sheet-drag={sheetDraggable ? (dragging ? 'dragging' : 'idle') : undefined}
            style={sheetDraggable ? { touchAction: 'none' } : undefined}
            className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-border-strong md:hidden"
            {...(sheetDraggable ? dragHandlers : {})}
          />
        ) : null}
        <div
          ref={headerRef}
          data-sheet-drag={sheetDraggable ? (dragging ? 'dragging' : 'idle') : undefined}
          style={sheetDraggable ? { touchAction: 'none' } : undefined}
          className="flex items-center justify-between gap-4 px-5 pb-4 pt-3 md:px-6 md:pb-4 md:pt-6"
          {...(sheetDraggable ? dragHandlers : {})}
        >
          <h2 id={titleId} className="text-ui-20-bold text-text-primary">
            {title}
          </h2>
          <IconButton
            size="lg"
            onClick={onClose}
            aria-label="Cerrar"
            icon={<IconClose size={20} strokeWidth={2.5} strokeLinecap="square" strokeLinejoin="miter" />}
            className="-mr-2 shrink-0"
          />
        </div>
        <div
          data-modal-scroll
          className="flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden overscroll-contain"
        >
          <div
            ref={bodyRef}
            data-modal-body
            style={
              bottom && !footer
                ? { paddingBottom: 'calc(1.5rem + env(safe-area-inset-bottom))' }
                : undefined
            }
            className={cn(
              'px-5 text-ui-13 text-text-secondary md:px-6',
              footer ? 'pb-0' : 'pb-6',
              bodyClassName,
            )}
          >
            <fieldHelpModeContext.Provider value="tooltip">
              {children}
            </fieldHelpModeContext.Provider>
          </div>
          {footer ? (
            <div
              ref={footerRef}
              data-modal-footer
              style={
                bottom
                  ? { paddingBottom: 'calc(1.5rem + env(safe-area-inset-bottom))' }
                  : undefined
              }
              className={cn(
                'sticky bottom-0 z-10 mt-auto flex shrink-0 flex-col justify-end gap-2 bg-surface-raised/80 px-5 backdrop-blur-md md:flex-row md:flex-wrap md:items-center md:px-6',
                compactSpacing ? 'pb-2 pt-2 md:py-2' : 'pb-6 pt-6 md:py-6',
              )}
            >
              {footer}
            </div>
          ) : null}
        </div>
      </div>
      </AnchoredSelectProvider>
    </div>
  );

  return typeof document === 'undefined' ? content : createPortal(content, document.body);
}

/** Hoja inferior; conserva el nombre histórico sobre el `Modal` unificado. */
export function BottomSheet(props: ModalProps) {
  return <Modal {...props} placement="bottom" />;
}

export type ToastTone = 'success' | 'error' | 'info' | 'neutral';

export type ToastInput = {
  title: string;
  description?: string;
  tone?: ToastTone;
  actionLabel?: string;
  onAction?: () => void;
};

type ToastItem = ToastInput & { id: string };

type ToastContextValue = { toast: (input: ToastInput) => void };

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const remove = useCallback((id: string) => {
    setItems((current) => current.filter((item) => item.id !== id));
  }, []);
  const toast = useCallback((input: ToastInput) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setItems((current) => [...current, { ...input, id }]);
  }, []);
  const value = useMemo(() => ({ toast }), [toast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        role="region"
        aria-live="polite"
        aria-label="Notificaciones"
        className="pointer-events-none fixed bottom-5 right-5 z-[60] flex w-80 max-w-[calc(100vw-40px)] flex-col gap-2"
      >
        {items.map((item) => (
          <Toast key={item.id} item={item} onClose={() => remove(item.id)} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const value = useContext(ToastContext);
  if (!value) throw new Error('useToast debe usarse dentro de ToastProvider');
  return value;
}

const toastTone: Record<ToastTone, string> = {
  success: 'border-status-positive bg-status-positive-soft text-status-positive-text',
  error: 'border-status-danger bg-status-danger-soft text-status-danger-text',
  info: 'border-status-info bg-status-info-soft text-status-info-text',
  neutral: 'border-border-strong bg-surface-raised text-text-primary',
};

function Toast({ item, onClose }: { item: ToastItem; onClose: () => void }) {
  useEffect(() => {
    const timer = window.setTimeout(onClose, 5000);
    return () => window.clearTimeout(timer);
  }, [onClose]);

  return (
    <div
      role="status"
      className={cn(
        'pointer-events-auto flex items-start gap-3 rounded-lg border px-4 py-3 text-ui-12 elevation-2',
        toastTone[item.tone ?? 'neutral'],
      )}
    >
      <div className="min-w-0 flex-1">
        <p className="text-ui-12-strong">{item.title}</p>
        {item.description ? <p className="mt-0.5 text-ui-10">{item.description}</p> : null}
      </div>
      {item.actionLabel ? (
        <button
          type="button"
          className="shrink-0 text-ui-11-strong underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          onClick={() => {
            item.onAction?.();
            onClose();
          }}
        >
          {item.actionLabel}
        </button>
      ) : null}
      <button
        type="button"
        aria-label="Cerrar notificación"
        className="shrink-0 text-ui-11 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        onClick={onClose}
      >
        ✕
      </button>
    </div>
  );
}

export type BannerTone = 'warning' | 'error' | 'success' | 'info';

const bannerTone: Record<BannerTone, string> = {
  warning: 'border-status-warning bg-status-warning-soft text-status-warning-text',
  error: 'border-status-danger bg-status-danger-soft text-status-danger-text',
  success: 'border-status-positive bg-status-positive-soft text-status-positive-text',
  info: 'border-status-info bg-status-info-soft text-status-info-text',
};

export function Banner({
  tone = 'info',
  title,
  children,
  action,
  className,
}: {
  tone?: BannerTone;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-col gap-1.5 rounded-xl border px-4 py-3.5 text-ui-12',
        bannerTone[tone],
        className,
      )}
    >
      <p className="text-ui-13-strong">{title}</p>
      {children ? <div className="text-ui-12">{children}</div> : null}
      {action ? <div className="pt-1">{action}</div> : null}
    </div>
  );
}
