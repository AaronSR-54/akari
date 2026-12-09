'use client';

import { createContext, useContext } from 'react';

export type FieldHelpMode = 'inline' | 'tooltip';

/**
 * Decide cómo se presenta la ayuda de un campo. Fuera de una modal se mantiene
 * visible bajo el control; dentro de una modal se convierte en tooltip junto a
 * la etiqueta para reducir la densidad vertical del formulario.
 */
export const fieldHelpModeContext = createContext<FieldHelpMode>('inline');

export function useFieldHelpMode(): FieldHelpMode {
  return useContext(fieldHelpModeContext);
}
