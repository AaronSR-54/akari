# Design

## Context

El change `ui-audit-design-system` documentó la jerarquía, el catálogo y la referencia AI-readable, y añadió un guard que exige que todo componente exportado de `packages/ui` esté en el catálogo. La auditoría dejó una deuda de tokenización: 66 valores arbitrarios de Tailwind en 18 archivos, un `20px` inline y hex de máscara. Los tokens actuales cubren color, tema, tipografía, espaciado, radios, tamaños base, bordes, movimiento, elevación y grids (`packages/tokens/src/tokens.ts`); el preset genera la escala de 4 px y los estilos `text-*`. Ver `proposal.md` para la motivación.

## Goals / Non-Goals

**Goals:**
- Eliminar valores arbitrarios y literales no justificados en `packages/ui` y `apps/web`.
- Añadir tokens semánticos para dimensiones de layout y componente, letter-spacing y breakpoints.
- Mantener el resultado visual idéntico en la fase mecánica.
- Dejar un guard que impida introducir nuevos `-[Npx]` sin justificación.

**Non-Goals:**
- No rediseñar pantallas ni cambiar medidas ópticas por criterio estético.
- No tocar `docs/diseno/`, `design/` ni `openspec/specs/diseno/*`.
- No modificar dominio, datos, API ni migraciones.

## Decisions

### Decisión 1: Taxonomía de tokens

Se amplía `packages/tokens/src/tokens.ts` con grupos semánticos, no con más pasos crudos:

- `sizes`: `size/avatar-xs` 30, `size/control-xs` 34, `size/control-tight` 38, `size/hairline` 5, `size/row-relaxed` 54, `size/top-expense-min` 162, `size/sidebar-collapsed` 76, `size/sidebar-expanded` 240, `size/header` 72, `size/content-offset` 108, `size/content-offset-expanded` 272.
- `letterSpacing`: `tracking/overline` 0.14em, `tracking/overline-wide` 0.16em.
- `screens`: `screen/xs` 360, `screen/sm` 390 (breakpoints de `budgets`).
- `brandSizes` (nuevo): escala del logo (`text` 18/20/40/52/92, `circle` 5/10/18, `gap` 2/3/6, `box` 24/32) para no repartir números en `logo.tsx`.

Alternativa considerada: añadir pasos a `SPACING_STEPS` (23, 19, 27, 68). Se descarta porque perpetúa la escala genérica y no expresa intención; los tokens semánticos permiten cambiar «la altura del header» sin buscar números.

### Decisión 2: Estrategia de sustitución por fases

- **Fase 1 (mecánica, sin cambio visual):** sustituir los valores que ya equivalen a la escala generada (`h-[72px]` → `h-18`, `h-[52px]` → `h-13`, `h-[40px]` → `h-10`, `h-[56px]` → `h-14`, `h-[80px]` → `h-20`, `h-[22px]` → `h-5.5`, `h-[18px]` → `h-4.5`, `h-[6px]` → `h-1.5`, `h-[2px]` → `h-0.5`) y los `gap` equivalentes. No se toca tipografía todavía.
- **Fase 2 (tokens nuevos):** reemplazar las dimensiones sin token por `size/*`, `layout/*`, `tracking/*` y `screens/*`; migrar `logo.tsx` a `brandSizes`.
- **Fase 3 (tipografía, con QA visual):** revisar cada `text-[Npx]` y mapearlo a `text-ui-*`/`text-display-xl` solo cuando el `line-height` y el peso coincidan; si no, ajustar el estilo publicado o mantener la excepción documentada.
- **Fase 4 (ópticos):** revisar `mt-[23px]/[31px]/[41px]`, `translate-y-[1px]`, `rounded-[1px]` con capturas antes de tocarlos; si no hay equivalente, van a la allowlist.

Alternativa considerada: hacer todo en un solo commit. Se descarta por riesgo de regresión visual y porque mezcla cambios mecánicos con decisiones de diseño.

### Decisión 3: Guard de valores arbitrarios

Se añade `packages/tokens/src/no-arbitrary.test.ts` (o se amplía `packages/ui/src/catalog.test.ts`) que escanea `packages/ui/src` y `apps/web/src` buscando `-[Npx]`, `-[Nrem]`, `text-[Npx]`, `#hex` y `rgb(`. Falla si encuentra algo fuera de una allowlist explícita (`ALLOWLIST`) con comentario de motivo. La allowlist inicial incluye: hex de marca de Google, `#000` de máscaras, `translate-y-[1px]`/`rounded-[1px]` de ajuste óptico y los breakpoints mientras se migran.

Alternativa considerada: ESLint con regla de Tailwind. Se descarta por configurar un plugin nuevo; un test puro es más simple y visible en CI.

### Decisión 4: Política de excepciones

Solo se permiten literales cuando: (a) son de una marca externa, (b) son una técnica de render (máscara), o (c) son un ajuste óptico de 1 px documentado. Toda excepción vive en la allowlist del guard y en `docs/desarrollo/desviaciones.md` si afecta a la lectura visual.

## Risks / Trade-offs

- [Cambio visual inadvertido al sustituir tipografía] → Fase 3 separada, con captura/E2E por pantalla y comparación de `line-height`/peso.
- [Tokens semánticos que envejecen mal] → Nombres por función (`size/header`, `size/sidebar-collapsed`), no por valor.
- [Guard demasiado estricto] → Allowlist documentada y mensaje de error que indica cómo justificar una excepción.
- [Dependencia con `ui-audit-design-system`] → Este change se apoya en la referencia y el catálogo; si el otro cambia de nombre, actualizar enlaces.

## Migration Plan

1. Fase 1 mecánica + verificación.
2. Añadir tokens y migrar dimensiones (Fase 2) + verificación.
3. Tipografía con QA (Fase 3) + E2E.
4. Ópticos y allowlist (Fase 4) + guard definitivo.
5. Actualizar `docs/desarrollo/ui-design-system.md` y archivar.

Rollback: cada fase es un commit independiente; revertir la fase restaura el estado anterior.

## Open Questions

- Ninguna bloqueante; la escala del logo y los valores ópticos se validan con capturas durante la Fase 3/4.
