# Design

## Context

El estado actual se describe en `docs/desarrollo/mapa-diseno-codigo.md` y en las specs `diseno/design-system`, `producto/fundaciones-ui` y `producto/componentes`. Los tokens viven en `packages/tokens/src/tokens.ts` y se generan a `packages/tokens/generated/*` (CSS, preset de Tailwind, catálogo). Los componentes presentacionales viven en `packages/ui/src/*.tsx` y se componen en `apps/web/src/components/*` y `apps/web/src/components/pages/*`. No existe una jerarquía explícita ni un documento único que consolide tokens, catálogo, decisiones y reglas para agentes de IA. Ver `proposal.md` para la motivación.

## Goals / Non-Goals

**Goals:**
- Definir una jerarquía de componentes de cuatro niveles con reglas de composición verificables.
- Consolidar las decisiones de diseño/funcionalidad vigentes con justificación e implementación asociada.
- Crear y mantener `docs/desarrollo/ui-design-system.md` como referencia única legible por agentes de IA.
- Establecer un método de auditoría repetible para futuras revisiones.

**Non-Goals:**
- No refactorizar componentes ni pantallas en este cambio; la alineación al diseño se hará en cambios acotados posteriores.
- No modificar tokens, temas ni valores visuales.
- No tocar `docs/diseno/`, `design/` ni `openspec/specs/diseno/*` (referencia histórica).
- No introducir dependencias nuevas ni herramientas de documentación automáticas.

## Decisions

### Decisión 1: Modelo de cuatro niveles

Se adopta una jerarquía de cuatro niveles, de menor a mayor abstracción:

1. **Primitivos**: piezas atómicas sin lógica de dominio: `Button`, `Input`, `Icon`, `Badge`, `Avatar`, `Spinner`, superficies (`Card`, `Panel`). No importan datos de dominio.
2. **Compuestos**: combinan primitivos para un propósito reutilizable: `SelectField`, `DateField`, `FormField`, `Modal`, `Toast`, `EmptyState`, `StatCard`.
3. **Patrones**: bloques de UI recurrentes ligados a un dominio o flujo: `AccountCard`, `MovementRow`, `CategoryBreakdown`, `BalanceMovementsWidget`, `MonthBalance`.
4. **Plantillas**: estructuras de página: `AppShell`, `StatePage`, layouts de dashboard y detalle.

Reglas: un nivel solo consume niveles iguales o inferiores; no se redibuja un primitivo dentro de un compuesto; los patrones no duplican la lógica de presentación de los compuestos. Alternativa considerada: taxonomía de atomic design (átomos/moléculas/organismos). Se descarta por su ambigüedad en la frontera molécula/organismo y porque el vocabulario de niveles aquí (primitivo/compuesto/patrón/plantilla) se alinea con el vocabulario ya usado en `mapa-diseno-codigo.md`.

### Decisión 2: Ubicación de la referencia AI-readable

El archivo será `docs/desarrollo/ui-design-system.md`, junto a `mapa-diseno-codigo.md` y `convenciones.md`, porque ahí ya viven las referencias de desarrollo y los agentes las consultan por convención. Alternativa: `packages/ui/README.md` o un archivo en la raíz. Se descarta la raíz por ruido y el README de `ui` por alcance (no cubriría tokens ni decisiones de apps/web).

### Decisión 3: Estructura del archivo de referencia

Secciones fijas, en este orden, para que un agente pueda saltar a la relevante:

1. Cómo usar este documento (lectura obligatoria antes de tocar UI).
2. Tokens: colores semánticos, espaciado, radios, tipografía, movimiento, iconografía, con la fuente (`packages/tokens`).
3. Jerarquía de componentes y reglas de composición.
4. Catálogo de componentes por nivel (nombre, propósito, props públicas, estados, cuándo usar / no usar).
5. Decisiones de diseño y funcionalidad (tabla: decisión, justificación, implementación, fecha).
6. Patrones de pantalla y plantillas.
7. Estados, accesibilidad y movimiento.
8. Anti-patrones y prohibiciones.
9. Checklist para nueva UI.
10. Mantenimiento y sincronización.

### Decisión 4: Auditoría como entregable documental

La auditoría se realiza en esta fase como análisis y se materializa en (a) la referencia AI-readable, (b) la actualización de `mapa-diseno-codigo.md` con el estado real, y (c) `docs/desarrollo/desviaciones.md` para las divergencias. No se modifica código. La implementación de correcciones se deja para cambios posteriores acotados, cada uno con su propia spec y tareas.

### Decisión 5: Formato de decisiones

Cada decisión se registra como una fila de tabla con: ID (UI-001…), decisión, justificación, implementación que la sostiene, fecha. Las decisiones obsoletas se marcan pero no se borran. Esto permite trazabilidad sin un sistema de ADRs separado. Alternativa: ADRs individuales en `docs/decisiones/`. Se descarta por sobrecarga para el tamaño actual del proyecto; se puede migrar si el número crece.

### Decisión 6: Validación

No se añade tooling nuevo. La referencia se mantiene por convención y revisión de PR, igual que `mapa-diseno-codigo.md`. Se añade un checklist en el propio archivo y una tarea de revisión en los changes de UI.

## Risks / Trade-offs

- [La referencia queda desactualizada] → Mitigación: requisito en spec + checklist en el archivo; revisión en PRs que toquen UI.
- [La auditoría sin refactor deja deuda visible] → Mitigación: se registra en desviaciones.md y se planifican cambios acotados; no bloquea.
- [Solapamiento con specs existentes] → Mitigación: se usan ADDED requirements y no se duplican los ya existentes en `fundaciones-ui` ni `componentes`.
- [El archivo crece demasiado] → Mitigación: secciones fijas y enlaces a specs; no se repite el contenido completo de cada spec, se referencia.

## Migration Plan

1. Crear `docs/desarrollo/ui-design-system.md` con la estructura de la Decisión 3.
2. Auditar `packages/tokens`, `packages/ui` y `apps/web/src/components`, clasificando cada componente en un nivel.
3. Rellenar el catálogo y el registro de decisiones a partir del código y las specs vigentes.
4. Actualizar `docs/desarrollo/mapa-diseno-codigo.md` con el estado real y `docs/desarrollo/desviaciones.md` con las divergencias.
5. Archivar el change y mantener la referencia en futuros changes de UI.

Rollback: el change es documental; revertir el commit restaura el estado anterior sin impacto en runtime.

## Open Questions

- Ninguno bloqueante. La ubicación y estructura se fijan por las decisiones anteriores.
