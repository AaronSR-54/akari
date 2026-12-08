import { resolveProfileName } from './profile';

/** Perfil local implícito de la aplicación: no hay autenticación ni identidad remota. */
export const CURRENT_USER = { name: 'Marta', initials: 'MR' } as const;

/**
 * Nombre con el que la app identifica a la persona dentro de los grupos.
 * Usa el perfil guardado y recurre al nombre de la demo si aún no hay uno.
 */
export function currentUserName(
  settings?: { displayName?: string | null; demoLoaded?: boolean } | null,
): string {
  return (
    resolveProfileName({
      displayName: settings?.displayName,
      demoLoaded: settings?.demoLoaded,
    }) || CURRENT_USER.name
  );
}
