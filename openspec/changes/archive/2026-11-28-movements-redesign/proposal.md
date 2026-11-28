# Proposal

## Why

El panel `/movimientos` duplicaba su listado en una tabla de escritorio y una lista móvil, y su único resumen era un recuento de filas sin contexto de saldo. Tras revisar una primera versión del rediseño, la agrupación por día se considera correcta, pero se pidieron cambios de enfoque: quitar la fecha repetida en las filas, sustituir el resumen de totales filtrados por un saldo útil, mover el filtro de periodo a la barra de filtros, quitar los encabezados y la ordenación de la tabla. También se pide que el distintivo del banco acompañe al concepto del movimiento, que se retire el nombre de la cuenta de la fila y que la categoría se muestre en cápsulas. En una última iteración se pide dividir la pantalla en dos columnas en escritorio: un panel izquierdo con el saldo y los filtros, y el listado a la derecha, y más adelante quitar la paginación para usar el scroll global de la página manteniendo el panel lateral fijo.

## What Changes

- **Listado unificado y agrupado por día**: un único componente de `packages/ui` para escritorio y móvil, con cabeceras «Hoy», «Ayer» o fecha localizada; las filas no repiten la fecha.
- **Sin columna de fecha en las filas**: no hay columna de fecha; el concepto arranca tras el distintivo del banco, con su propio margen, y la etiqueta del día lleva su padding interior.
- **Sin encabezados ni ordenación**: se elimina la fila de encabezados de la tabla y los controles de ordenación (cabeceras pulsables y cápsula «Orden» en móvil); el listado se muestra siempre por fecha descendente, apoyado en las cabeceras de día.
- **Dos columnas en escritorio**: el saldo y la barra de filtros pasan a un panel izquierdo que crece por escalones con el viewport y el listado agrupado a una columna derecha ancha; en móvil y tablet todo sigue apilado en una sola columna. El saldo se hace más grande (40 px y 52 px en `xl`); «Añadir movimiento» se integra en la tarjeta y «Exportar CSV» pasa a ser una acción secundaria bajo el listado.
- **Tarjeta de saldo dinámico**: sustituye al resumen de totales filtrados. Muestra el saldo agregado de las cuentas activas que aportan al total o, si hay filtro de cuenta, el saldo de esa cuenta. Integra «Añadir movimiento»; «Exportar CSV» se sitúa bajo el listado.
- **Barra de filtros reordenada**: el filtro de periodo pasa a la barra de filtros, junto a búsqueda, tipo, categoría y cuenta; se retira el recuento junto al buscador y el buscador ocupa todo el ancho del panel. Los selectores se organizan en una rejilla de dos columnas con anchos iguales para evitar huecos irregulares y sus flechas se alinean al borde derecho. No se muestra recuento de movimientos.
- **Identidad visual de cada fila**: se retira el nombre de la cuenta de la fila y su columna; el logo del banco se coloca junto al concepto del movimiento y la categoría se muestra en cápsulas con texto, en tabla y en móvil.
- **Limpieza**: se retira el resumen de totales por divisa y su función pura, ya que la tarjeta de saldo usa los cálculos existentes de `packages/domain`.
- **Pruebas**: se actualizan tests unitarios y E2E acoplados al markup anterior y se añade cobertura de saldo dinámico, cápsulas, logo junto a la cuenta y exportación bajo el listado.

Fuera de alcance: cambiar los modales de alta, edición y detalle, la exportación CSV, la persistencia de filtros en URL, las mutaciones y sus validaciones, o añadir edición en línea y columna de acciones.

## Capabilities

### New Capabilities

_(Ninguna. El rediseño no introduce una capacidad de sistema nueva.)_

### Modified Capabilities

- `producto/finanzas-personales`: el listado pasa a ser un componente único y agrupado por día, sin encabezados ni ordenación, con periodo en la barra de filtros y sin recuento; el resumen pasa a ser un saldo dinámico por cuenta con la acción principal integrada y la exportación secundaria bajo el listado, y en escritorio saldo y filtros se separan del listado en dos columnas y permanecen fijos con el scroll global de la página.

## Impact

- **Código**: `apps/web/src/components/pages/movements.tsx`, `packages/ui/src/data-display.tsx`, `packages/ui/src/fields.tsx` y `packages/domain/src/movements-view.ts` con sus pruebas.
- **E2E**: `e2e/accounts-movements.spec.ts`, `e2e/movement-detail.spec.ts`, `e2e/shell.spec.ts` y `e2e/a11y.spec.ts` pueden necesitar ajustes de selectores y aserciones; se añaden casos de saldo, layout y exportación.
- **Dependencias**: solo paquetes internos (`@akari/domain`, `@akari/ui`, `@akari/tokens`); sin cambios en Dexie, Supabase ni `SCHEMA_VERSION`.
- **Riesgo**: el rediseño cambia el markup consultado por tests E2E; se mitigará actualizando esos tests en el mismo change y ejecutando la suite completa en los tres viewports.
