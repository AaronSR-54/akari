'use client';

import { isDemoModeAvailable, writeDemoModePreference } from '../../lib/demo-mode';

/**
 * Entra o sale del modo demo. Cambiar de base requiere recargar: el espacio de
 * datos se elige al montar los providers.
 */
export function useDemoMode() {
  const selectable = isDemoModeAvailable();

  const setEnabled = (enabled: boolean) => {
    if (!selectable) return;
    writeDemoModePreference(enabled);
    window.location.reload();
  };

  return { selectable, setEnabled };
}
