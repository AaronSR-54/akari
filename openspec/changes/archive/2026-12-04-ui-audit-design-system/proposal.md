# Proposal

## Why

La interfaz de akari ha crecido pantalla a pantalla y componente a componente sin una jerarquía documentada ni un registro de las decisiones de diseño y funcionalidad que la sostienen. Tokens, componentes de `packages/ui` y piezas específicas de `apps/web` se superponen sin una frontera clara, y no existe un documento único que un agente de IA o una persona nueva pueda leer para saber cómo construir la siguiente pantalla sin duplicar estilos, variantes ni patrones. Esto hace que cada cambio visual sea una negociación ad hoc y aumenta el riesgo de inconsistencias y regresiones.

## What Changes

- Se audita la UI completa: tokens (`packages/tokens`), componentes presentacionales (`packages/ui`) y composición de pantallas (`apps/web`), incluyendo estados, overlays, formularios, datos, navegación y feedback.
- Se define una jerarquía explícita de componentes en cuatro niveles: primitivos, componentes compuestos, patrones de pantalla y plantillas de página, con reglas de composición y prohibiciones de duplicación.
- Se documentan las decisiones de diseño y funcionalidad vigentes (temas, tipografía, espaciado, movimiento, iconografía, overlays, scroll, importes, estados vacíos, accesibilidad) con su justificación y la implementación que las sostiene.
- Se crea un archivo de referencia legible por agentes de IA (`docs/desarrollo/ui-design-system.md`) que consolida tokens, catálogo de componentes, jerarquía, decisiones y reglas de uso, y se establece que toda nueva UI debe consultarlo y mantenerlo actualizado.
- Se añaden requisitos a las specs de design system y componentes para que la jerarquía, las decisiones y la referencia AI-readable sean parte del contrato, no solo convención.
- Se identifican y registran las desviaciones actuales respecto al diseño histórico en `docs/desarrollo/desviaciones.md` sin bloquear la implementación.

## Capabilities

### New Capabilities

- (none) — el trabajo se ancla a capabilities existentes para evitar duplicados.

### Modified Capabilities

- `diseno/design-system`: se añaden requisitos sobre jerarquía de componentes, registro de decisiones de diseño/funcionalidad y mantenimiento de una referencia legible por agentes de IA.
- `producto/componentes`: se añaden requisitos sobre niveles de componentes (primitivos, compuestos, patrones, plantillas), reglas de composición y prohibición de componentes ad hoc equivalentes.

## Impact

- Código afectado: `packages/tokens`, `packages/ui`, `apps/web/src/components` (auditoría y, en fases posteriores, refactor para alinearse con la jerarquía).
- Documentación: nuevo `docs/desarrollo/ui-design-system.md`; actualización de `docs/desarrollo/mapa-diseno-codigo.md` y `docs/desarrollo/desviaciones.md`.
- Specs: deltas en `openspec/specs/diseno/design-system` y `openspec/specs/producto/componentes`.
- Sin cambios de API, datos ni migraciones; no afecta a `packages/domain` ni `packages/data`.
- Riesgo: bajo en esta fase (planificación y documentación); la implementación de refactor se hará por cambios acotados posteriores.
