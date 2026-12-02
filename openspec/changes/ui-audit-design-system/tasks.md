# Tasks

## 1. Auditoría de la UI

- [x] 1.1 Inventario de tokens en `packages/tokens/src/tokens.ts` y generado (`packages/tokens/generated/*`): listar colores semánticos, espaciado, radios, tipografía, movimiento e iconografía, y verificar que no hay valores literales en `packages/ui` ni `apps/web` (grep de hex/px sueltos).
- [x] 1.2 Inventario de componentes de `packages/ui/src/*.tsx` y de `apps/web/src/components/*`, asignando a cada uno un nivel (primitivo, compuesto, patrón, plantilla) y registrando en `docs/desarrollo/ui-design-system.md` §3.
- [x] 1.3 Auditar estados, overlays, formularios, importes, scroll y accesibilidad frente a `producto/componentes` y `producto/fundaciones-ui`, anotando divergencias.
- [x] 1.4 Revisar pantallas de `apps/web/src/components/pages/*` y shell (`app-shell`, `sidebar`) para confirmar que se componen por niveles y no reimplementan primitivos.

## 2. Referencia legible por agentes de IA

- [x] 2.1 Crear `docs/desarrollo/ui-design-system.md` con las diez secciones fijas definidas en `design.md` (Decisión 3) y verificar que el archivo existe y es legible.
- [x] 2.2 Rellenar la sección de tokens con la fuente y los valores vigentes, enlazando a `packages/tokens/src/tokens.ts` y al CSS generado.
- [x] 2.3 Rellenar el catálogo de componentes por nivel (nombre, propósito, props públicas, estados, cuándo usar / no usar) a partir del inventario de 1.2.
- [x] 2.4 Rellenar el registro de decisiones (ID, decisión, justificación, implementación, fecha) y marcar las obsoletas.

## 3. Documentación de soporte

- [x] 3.1 Actualizar `docs/desarrollo/mapa-diseno-codigo.md` con el estado real de la UI auditada y las nuevas referencias.
- [x] 3.2 Registrar en `docs/desarrollo/desviaciones.md` las divergencias encontradas en 1.3, sin bloquear la implementación.
- [x] 3.3 Añadir un checklist de nueva UI en `docs/desarrollo/ui-design-system.md` (sección 9) y verificar que es accionable.

## 4. Verificación

- [x] 4.1 Ejecutar `openspec validate ui-audit-design-system` y corregir los hallazgos hasta que pase.
- [x] 4.2 Ejecutar `npm run typecheck`, `npm run lint`, `npm test` y `npm run build` y confirmar que siguen en verde (este change no modifica código, pero valida que la documentación no rompe nada).
- [x] 4.3 Revisar que ningún archivo de `docs/diseno/`, `design/` ni `openspec/specs/diseno/*` fue modificado por este change.

## 5. Enforcement del catálogo

- [x] 5.1 Añadir a `AGENTS.md` la regla obligatoria de leer `docs/desarrollo/ui-design-system.md`, usar solo tokens y mantener el catálogo al día; verificar que la sección aparece en el archivo.
- [x] 5.2 Añadir `packages/ui/src/catalog.test.ts`, que falla si un componente exportado de `packages/ui` no aparece en el catálogo; verificar con `npx vitest run packages/ui/src/catalog.test.ts`.
- [x] 5.3 Completar el catálogo con los iconos exportados y `ThemeProvider` para que la prueba pase.
- [x] 5.4 Ejecutar `npm run typecheck`, `npm run lint`, `npm test` y `npm run build` y confirmar que siguen en verde.

## Workflow follow-up

- Archivar el change tras la revisión y abrir la PR con `node scripts/kan-sync.mjs pr-body ui-audit-design-system`.
- Tras el merge confirmado, ejecutar `node scripts/kan-sync.mjs cleanup ui-audit-design-system`.
