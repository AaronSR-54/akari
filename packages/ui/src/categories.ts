import type { CategoryColor } from '@akari/domain';

export type CategoryPaletteEntry = {
  value: CategoryColor;
  label: string;
  /** Variable CSS del token que pinta la categoría en claro y oscuro. */
  cssVar: string;
};

export const categoryPalette: CategoryPaletteEntry[] = [
  { value: 'amber', label: 'Ámbar', cssVar: '--color-chart-1' },
  { value: 'clay', label: 'Terracota', cssVar: '--color-chart-2' },
  { value: 'olive', label: 'Oliva', cssVar: '--color-chart-3' },
  { value: 'sky', label: 'Cielo', cssVar: '--color-chart-4' },
  { value: 'plum', label: 'Ciruela', cssVar: '--color-chart-5' },
  { value: 'rose', label: 'Rosa', cssVar: '--color-chart-6' },
  { value: 'sand', label: 'Arena', cssVar: '--color-chart-7' },
];

const paletteByColor = new Map(categoryPalette.map((entry) => [entry.value, entry]));

/** Devuelve la variable CSS del color de una categoría, si está en la paleta. */
export function categoryColorVar(color: string | null | undefined): string | undefined {
  if (!color) return undefined;
  return paletteByColor.get(color as CategoryColor)?.cssVar;
}

export function categoryColorLabel(color: string | null | undefined): string {
  if (!color) return 'Sin color';
  return paletteByColor.get(color as CategoryColor)?.label ?? 'Sin color';
}

