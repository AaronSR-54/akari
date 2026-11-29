/**
 * Prefijo reservado para las entidades que crea el seed de datos de ejemplo.
 * Los identificadores reales usan `<prefijo>_<uuid>`, así que `demo-` no
 * puede colisionar con datos de la persona.
 */
export const DEMO_ID_PREFIX = 'demo-';

export function isDemoEntityId(id: string): boolean {
  return id.startsWith(DEMO_ID_PREFIX);
}
