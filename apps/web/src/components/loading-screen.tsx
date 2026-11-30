import { cn } from '@akari/ui';

export type LoadingScreenProps = {
  /** Ocupa todo el viewport, como splash de arranque. */
  fullscreen?: boolean;
  /** Aplica el fundido de salida antes de desmontar el splash. */
  leaving?: boolean;
  /** Nombre accesible del estado de carga. */
  label?: string;
  className?: string;
};

/**
 * Pantalla de carga de marca: el punto bota en el suelo, en uno de esos
 * botes la `ı` se tumba sobre él, el contacto la devuelve a su sitio y
 * después crece la palabra hasta el logo expandido. La animación vive en `apps/web/app/globals.css`
 * para poder pararla con `prefers-reduced-motion`.
 */
export function LoadingScreen({
  fullscreen = false,
  leaving = false,
  label = 'Cargando contenido',
  className,
}: LoadingScreenProps) {
  return (
    <div
      role="status"
      aria-label={label}
      className={cn(
        'akari-loading',
        fullscreen ? 'akari-loading--fullscreen' : 'akari-loading--page',
        leaving && 'akari-loading--leaving',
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
