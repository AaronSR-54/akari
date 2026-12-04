import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const uiSrcDir = path.join(repo, 'packages/ui/src');
const catalogPath = path.join(repo, 'docs/desarrollo/ui-design-system.md');

/**
 * Nombres exportados que son componentes (PascalCase alfanumérico).
 * Excluye constantes SCREAMING_SNAKE_CASE (p. ej. TOP_EXPENSE_ROW_HEIGHT) y hooks/utilidades en minúscula.
 */
function exportedComponentNames(): string[] {
  const files = readdirSync(uiSrcDir).filter(
    (file) => /\.(ts|tsx)$/.test(file) && !file.includes('.test.') && !file.includes('.spec.')
  );
  const names = new Set<string>();
  for (const file of files) {
    const source = readFileSync(path.join(uiSrcDir, file), 'utf8');
    const pattern = /export\s+(?:async\s+)?(?:function|const)\s+([A-Z][A-Za-z0-9]*)(?![A-Za-z0-9_])/g;
    for (const match of source.matchAll(pattern)) {
      const name = match[1];
      if (name) names.add(name);
    }
  }
  return [...names].sort();
}

function documentedNames(): string {
  return readFileSync(catalogPath, 'utf8');
}

describe('catálogo de UI', () => {
  it('existe la referencia AI-readable', () => {
    expect(documentedNames().length).toBeGreaterThan(0);
  });

  it('todo componente exportado de packages/ui aparece documentado', () => {
    const catalog = documentedNames();
    const missing = exportedComponentNames().filter(
      (name) => !new RegExp(`\\b${name}\\b`).test(catalog)
    );

    expect(
      missing,
      `Componentes sin entrada en docs/desarrollo/ui-design-system.md: ${missing.join(', ')}`
    ).toEqual([]);
  });
});
