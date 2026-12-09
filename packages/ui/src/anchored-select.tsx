'use client';

import { createContext, useContext, type ReactNode } from 'react';

const AnchoredSelectContext = createContext(false);

/**
 * Habilita el menú flotante anclado para los selectores de su interior en
 * móvil, en lugar de la hoja inferior. Se usa en flujos que ya viven dentro de
 * un modal y no deben apilar otra capa.
 */
export function AnchoredSelectProvider({ children }: { children: ReactNode }) {
  return <AnchoredSelectContext.Provider value>{children}</AnchoredSelectContext.Provider>;
}

export function useAnchoredSelect(): boolean {
  return useContext(AnchoredSelectContext);
}
