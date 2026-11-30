import { DEMO_PROFILE_NAME } from '@akari/domain';

export const defaultProfile = {
  displayName: 'Marta',
  initials: 'MR',
  subtitle: 'Cuenta local',
} as const;

export function initialsFromName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return '?';
  if (trimmed === DEMO_PROFILE_NAME) return defaultProfile.initials;
  const parts = trimmed.split(/\s+/);
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0]}${parts.at(-1)![0]}`.toUpperCase();
}

/**
 * «Marta» es el nombre de la demo, no el de una cuenta real. Fuera de la demo
 * se ignora ese valor y se cae al correo de la cuenta para no reutilizar el
 * perfil de ejemplo.
 */
export function resolveProfileName({
  displayName,
  demoLoaded = false,
  email,
}: {
  displayName?: string | null;
  demoLoaded?: boolean;
  email?: string | null;
}): string {
  const stored = displayName?.trim() ?? '';
  if (stored && (stored !== DEMO_PROFILE_NAME || demoLoaded)) return stored;
  return email?.split('@')[0]?.trim() ?? '';
}
