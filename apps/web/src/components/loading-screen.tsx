'use client';

import { useEffect, type CSSProperties } from 'react';
import { cn } from '@akari/ui';
import { LOADER_CYCLE_MS, LOADER_EXIT_MS } from '../lib/loader';

export type LoadingScreenProps = {
  /** Ocupa todo el viewport, como splash de arranque. */
  fullscreen?: boolean;
  /** Sube la cortina de salida antes de desmontar el splash. */
  leaving?: boolean;
  /**
   * Loader de arranque: empieza en el wordmark compacto y reproduce el ciclo
   * completo, sin el fundido de entrada de la marca.
   */
  boot?: boolean;
  /**
   * Deja el loader congelado en el primer fotograma (compacto), que es el que
   * pinta el splash nativo mientras se abre el espacio local.
   */
  compact?: boolean;
  /**
   * Congela el ciclo en la palabra completa, para entrar en la app con el
   * logo abierto en vez de verlo compactarse otra vez.
   */
  holdExpanded?: boolean;
  /** Nombre accesible del estado de carga. */
  label?: string;
  className?: string;
};

/**
 * Pantalla de carga de marca: el punto bota en el suelo, en uno de esos
 * botes la `ı` se tumba sobre él, el contacto la devuelve a su sitio y
 * después crece la palabra hasta el logo expandido. La animación vive en `apps/web/app/globals.css`
 * para poder pararla con `prefers-reduced-motion`. Con `boot` el ciclo
 * arranca en el wordmark compacto, que es justo lo que pinta el splash
 * nativo; con `compact` se queda congelado en ese primer fotograma y con
 * `holdExpanded` se detiene cuando la palabra ya está abierta.
 */
export function LoadingScreen({
  fullscreen = false,
  leaving = false,
  boot = false,
  compact = false,
  holdExpanded = false,
  label = 'Cargando contenido',
  className,
}: LoadingScreenProps) {
  useEffect(() => {
    if (!fullscreen) return;
    const root = document.documentElement;
    root.dataset.loadingLock = 'true';
    return () => {
      delete root.dataset.loadingLock;
    };
  }, [fullscreen]);

  return (
    <div
      role="status"
      aria-label={label}
      style={
        {
          '--akari-loader-cycle': `${LOADER_CYCLE_MS}ms`,
          '--akari-loader-exit': `${LOADER_EXIT_MS}ms`,
        } as CSSProperties
      }
      className={cn(
        'akari-loading',
        fullscreen ? 'akari-loading--fullscreen' : 'akari-loading--page',
        leaving && 'akari-loading--leaving',
        boot && 'akari-loading--boot',
        compact && 'akari-loading--compact',
        holdExpanded && 'akari-loading--hold',
        className,
      )}
    >
      <div className="akari-loading__mark" aria-hidden="true">
        <div className="akari-loading__stage">
          <span className="akari-loading__word">
            <span>akar</span>
          </span>
          <span className="akari-loading__stem">ı</span>
          <span className="akari-loading__dot">
            <span className="akari-loading__ring" />
          </span>
        </div>
      </div>
    </div>
  );
}
