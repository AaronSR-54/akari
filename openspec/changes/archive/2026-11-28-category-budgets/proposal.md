# Proposal

## Why

El resumen ya muestra cuánto se gasta y en qué categoría, pero no permite fijar un techo y saber cuánto margen queda. Sin ese contraste, la persona usuaria descubre que se ha pasado cuando ya es tarde y no tiene una señal reutilizable fuera del dashboard.

## What Changes

- Nuevo modelo de límites de gasto por categoría, con importe en la divisa de la cuenta y periodo configurable (mensual por defecto, semanal o anual).
- Modal para crear y editar un límite: categoría, importe, periodo y divisa; con validación y borrado desde el propio modal.
- Panel reutilizable «Límites de gasto» con variante completa y compacta: cifra grande de margen restante, franja segmentada por categoría y filas de las categorías en riesgo.
- El dashboard sitúa el panel bajo Cuentas, junto a un desglose por categorías, sin tocar el hero, y abre el alta desde su cabecera.
- Gráfico circular reutilizable con el reparto del gasto real del mes por categoría, independiente de los límites: total en el centro, cinco categorías principales y «Otros», con leyenda de importes y porcentajes.
- Cálculo del gasto del periodo actual a partir de los movimientos de tipo gasto, agrupado por categoría y divisa, sin conversiones.
- Persistencia local (Dexie) y sincronización opcional con Supabase para la nueva entidad.

## Capabilities

### New Capabilities

- `producto/limites-gasto`: define el alta y edición de límites por categoría con periodo configurable, el cálculo del gasto y el margen del periodo, y las dos variantes del panel de límites que consumen dashboard y otras pantallas.
- `producto/desglose-categorias`: define el reparto del gasto real del mes por categoría, el gráfico circular con sus totales y su lectura accesible en el dashboard.

### Modified Capabilities

Ninguna.

## Impact

- `packages/domain`: entidad `CategoryBudget`, puerto, casos de uso, cálculo de estado/margen y agregados para el panel; pruebas unitarias.
- `packages/data`: tabla `categoryBudgets`, migración de `SCHEMA_VERSION`, seed opcional, copia/restauración, repositorios y tablas de sincronización.
- `packages/ui`: piezas presentacionales de la franja y las filas de límite, y el gráfico circular de categorías.
- `apps/web`: modal de alta/edición, hooks headless, panel de límites y desglose circular en dashboard y acceso desde la cabecera.
- `supabase/migrations`: tabla remota, políticas y triggers para sincronizar límites.
- `openspec/specs/producto/limites-gasto` y `openspec/specs/producto/desglose-categorias`: nuevas especificaciones de comportamiento.
- E2E del alta de un límite y de su reflejo en el panel.
