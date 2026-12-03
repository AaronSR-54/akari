# Proposal

## Why

`docs/desarrollo/convenciones-componentes.md` pide promover a primitiva toda
forma que se repita al menos dos veces y prohíbe cálculo y listas de constantes
dentro de un componente. La auditoría del árbol de `apps/web` encuentra tres
copias reales que aún no se han pagado:

- El bloque de acciones de formulario (`flex flex-wrap justify-end gap-2 pt-2`
  con Cancelar y el botón de envío) se repite en cinco formularios.
- El botón de peligro se escribe a mano con `className="bg-status-danger
  text-text-inverse"` en dos diálogos, cuando `Button` ya centraliza variantes.
- La construcción y ordenación de la lista de próximos pagos vive dentro de
  `upcoming-installments.tsx`, junto con dos funciones puras y un tipo de modo
  de progreso; no se puede probar sin montar React.

Además, las opciones de cuenta de los formularios se construyen con el mismo
`accounts.map(...)` duplicado.

## What Changes

- **Primitiva `FormActions`** en `packages/ui/src/layout.tsx`: contenedor de
  acciones de formulario con padding opcional, exportado por la raíz.
- **Variante `danger` de `Button`**: reproduce exactamente las clases que hoy se
  pasan a mano (`bg-status-danger text-text-inverse`), sin añadir hover ni
  transiciones nuevas.
- **`accountOptions(accounts)`** en `apps/web/src/lib/options.ts`: función pura
  con la etiqueta `nombre · divisa` que hoy se copia en dos formularios.
- **`apps/web/src/lib/upcoming.ts`**: mover `ProgressMode`,
  `nextProgressMode`, `planProgressLabel` y la construcción/ordenación de la
  lista de próximos pagos fuera del componente, con pruebas.
- **Documentación**: corregir la ruta del guard (`test/architecture-layers.test.mjs`).

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

Ninguna. No cambia copy, rutas, estilos renderizados ni contratos ARIA;
`.openspec.yaml` declara `skip_specs: true`.

## Impact

- `packages/ui/src/layout.tsx`, `packages/ui/src/buttons.tsx`,
  `packages/ui/src/index.ts`.
- `apps/web/src/lib/options.ts`, `apps/web/src/lib/upcoming.ts`.
- `apps/web/src/components/forms/*`, `apps/web/src/components/*dialog.tsx`,
  `apps/web/src/components/upcoming-installments.tsx`.
- Pruebas nuevas en `test/packages/ui/src/` y `test/apps/web/src/lib/`.
- Sin dependencias nuevas. Fuera de alcance: rendimiento y lecturas de
  IndexedDB, que van en changes aparte.
