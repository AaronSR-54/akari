import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const SOURCE_EXTENSIONS = new Set(['.ts', '.tsx', '.mts', '.cts', '.js', '.jsx', '.mjs', '.cjs']);
const SKIP_DIRECTORIES = new Set(['node_modules', '.next', 'generated', 'coverage', 'dist']);

/** Capas con una lista cerrada de especificadores prohibidos. */
const LAYER_RULES = [
  {
    label: 'packages/domain',
    directory: 'packages/domain/src',
    forbidden: ['react', 'react-dom', 'next', 'dexie', 'dexie-react-hooks', '@supabase/supabase-js', '@akari/*'],
  },
  {
    label: 'packages/data',
    directory: 'packages/data/src',
    forbidden: ['react', 'react-dom', 'next', '@akari/ui', '@akari/tokens'],
  },
  {
    label: 'packages/ui',
    directory: 'packages/ui/src',
    forbidden: ['@akari/data', '@akari/tokens', 'dexie', 'dexie-react-hooks', '@supabase/supabase-js', 'next'],
  },
  {
    label: 'packages/tokens',
    directory: 'packages/tokens/src',
    forbidden: ['react', 'react-dom', 'next', 'dexie', 'dexie-react-hooks', '@supabase/supabase-js', '@akari/*'],
  },
];

const PACKAGE_DIRECTORIES = LAYER_RULES.map((rule) => rule.directory);

/**
 * Excepciones congeladas: componentes web que hoy importan I/O directamente.
 * La lista es exacta y bidireccional; solo puede encoger. Al corregir una
 * entrada hay que retirarla o el test falla.
 */
const COMPONENT_IO_BASELINE = {
  'apps/web/src/components/cloud-provider.tsx': [
    '@akari/data',
    '@supabase/supabase-js',
    'dexie-react-hooks',
  ],
  'apps/web/src/components/providers.tsx': ['@akari/data'],
};

const HOOKS_DIRECTORY = 'apps/web/src/hooks';
const HOOK_SECTIONS = new Set(['cloud', 'data', 'forms', 'layout', 'screens']);

const COMPONENT_DIRECTORY = 'apps/web/src/components';
const COMPONENT_IO_RULES = [
  '@akari/data',
  'dexie',
  'dexie-react-hooks',
  '@supabase/supabase-js',
];

function toPosix(filePath) {
  return filePath.split(path.sep).join('/');
}

function relativeToRoot(filePath) {
  return toPosix(path.relative(ROOT, filePath));
}

function walk(directory) {
  if (!existsSync(directory)) return [];

  const files = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (SKIP_DIRECTORIES.has(entry.name)) continue;

    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...walk(fullPath));
    } else if (entry.isFile() && SOURCE_EXTENSIONS.has(path.extname(entry.name))) {
      files.push(fullPath);
    }
  }
  return files;
}

function stripComments(source) {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');
}

/** Extrae solo imports/export-from estáticos; los dinámicos quedan fuera. */
export function extractStaticImports(source) {
  const clean = stripComments(source);
  const pattern =
    /\b(?:import|export)\s+(?:type\s+)?(?:[^'"]*?\bfrom\s+)?['"]([^'"]+)['"]/g;
  return [...new Set([...clean.matchAll(pattern)].map((match) => match[1]))];
}

function matchesForbidden(specifier, forbidden) {
  if (forbidden.endsWith('/*')) {
    return specifier.startsWith(forbidden.slice(0, -1));
  }
  return specifier === forbidden || specifier.startsWith(`${forbidden}/`);
}

function layerViolations(rule) {
  return walk(path.join(ROOT, rule.directory)).flatMap((file) =>
    extractStaticImports(readFileSync(file, 'utf8'))
      .filter((specifier) =>
        rule.forbidden.some((forbidden) => matchesForbidden(specifier, forbidden)),
      )
      .map((specifier) => `${relativeToRoot(file)} -> ${specifier}`),
  );
}

function crossPackageViolations() {
  const violations = [];

  for (const directory of PACKAGE_DIRECTORIES) {
    for (const file of walk(path.join(ROOT, directory))) {
      for (const specifier of extractStaticImports(readFileSync(file, 'utf8'))) {
        if (specifier.startsWith('apps/') || specifier.includes('/apps/')) {
          violations.push(`${relativeToRoot(file)} -> ${specifier} (importa la app)`);
        }

        if (/^@akari\/[^/]+\/src\//.test(specifier)) {
          violations.push(`${relativeToRoot(file)} -> ${specifier} (ruta profunda)`);
        }

        if (specifier.startsWith('.')) {
          const resolved = toPosix(path.resolve(path.dirname(file), specifier));
          if (resolved.startsWith(`${toPosix(ROOT)}/apps/`)) {
            violations.push(`${relativeToRoot(file)} -> ${specifier} (ruta relativa a la app)`);
          }
        }
      }
    }
  }

  return violations;
}

function isTestFile(filePath) {
  return /\.(test|spec)\.[^/]+$/.test(filePath);
}

function observedComponentIO() {
  const observed = {};

  for (const file of walk(path.join(ROOT, COMPONENT_DIRECTORY))) {
    if (isTestFile(file)) continue;

    const matches = extractStaticImports(readFileSync(file, 'utf8')).filter((specifier) =>
      COMPONENT_IO_RULES.some((rule) => matchesForbidden(specifier, rule)),
    );

    if (matches.length > 0) {
      observed[relativeToRoot(file)] = [...new Set(matches)].sort();
    }
  }

  return observed;
}

function hookPlacementViolations() {
  const directory = path.join(ROOT, HOOKS_DIRECTORY);
  if (!existsSync(directory)) return [];

  const violations = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const relative = `${HOOKS_DIRECTORY}/${entry.name}`;
    if (entry.isFile() && entry.name !== 'index.ts') {
      violations.push(`${relative} (los hooks van en una sección)`);
    }
    if (entry.isDirectory() && !HOOK_SECTIONS.has(entry.name)) {
      violations.push(`${relative} (sección de hooks desconocida)`);
    }
  }
  return violations;
}

describe('arquitectura por capas', () => {
  for (const rule of LAYER_RULES) {
    it(`${rule.label} respeta sus límites`, () => {
      expect(layerViolations(rule)).toEqual([]);
    });
  }

  it('ningún paquete importa la app ni usa rutas profundas', () => {
    expect(crossPackageViolations()).toEqual([]);
  });
});

describe('acceso a I/O desde los componentes web', () => {
  it('coincide exactamente con la lista base congelada', () => {
    expect(observedComponentIO()).toEqual(COMPONENT_IO_BASELINE);
  });

  it('la lista base apunta a archivos existentes', () => {
    const missing = Object.keys(COMPONENT_IO_BASELINE).filter(
      (file) => !existsSync(path.join(ROOT, file)),
    );
    expect(missing).toEqual([]);
  });
});

describe('estructura de hooks', () => {
  it('solo index.ts vive en la raíz y las secciones son las conocidas', () => {
    expect(hookPlacementViolations()).toEqual([]);
  });
});

describe('escáner de imports estáticos', () => {
  it('detecta imports multilínea, de efecto secundario y export-from', () => {
    const source = `
      import {
        a,
        b,
      } from 'react';
      import 'dexie';
      export { c } from 'next/link';
    `;

    expect(extractStaticImports(source).sort()).toEqual(['dexie', 'next/link', 'react']);
  });

  it('ignora imports comentados', () => {
    const source = `
      // import x from 'react';
      /*
        import y from 'dexie';
      */
      import { z } from 'date-fns';
    `;

    expect(extractStaticImports(source)).toEqual(['date-fns']);
  });
});
