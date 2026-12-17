# Design

## Context

`apps/web/src/components/shell/search-dialog.tsx` muestra tres secciones —cuentas, movimientos y grupos— con enlaces `next/link`. Los de cuenta apuntan a `/cuentas/<id>` y los de grupo a `/grupos/<id>`, pero los de movimiento apuntan a `/movimientos`, la lista completa. La ruta `/movimientos/[id]` ya existe y `MovementDetailScreen` carga el movimiento por identificador; el listado ya navega ahí al seleccionar una fila.

## Goals / Non-Goals

**Goals:**

- Que el resultado de movimiento del buscador global abra `/movimientos/<id>` y cierre el diálogo al pulsarlo.
- Mantener el resto del diálogo (cuentas, grupos, sin resultados) sin cambios.

**Non-Goals:**

- Cambiar el filtrado o la búsqueda dentro de la pantalla de movimientos.
- Añadir un parámetro de búsqueda por URL a `/movimientos`.
- Tocar el detalle de movimiento o sus acciones.

## Decisions

- **Enlazar al detalle existente en vez de pasar un filtro por URL.** El destino `/movimientos/<id>` ya está soportado y es el mismo que usa la lista al seleccionar una fila; además coincide con el patrón de cuentas y grupos del propio diálogo. Un `?buscar=<concepto>` obligaría a sincronizar el estado del buscador de la pantalla con la URL y a decidir qué hacer cuando el concepto coincide con varios movimientos.
- **Construir el `href` con `encodeURIComponent(movement.id)`.** Evita que identificadores con caracteres especiales rompan la ruta; el resto de identificadores del diálogo no lo necesitan hoy, pero el cambio es inocuo.

## Risks / Trade-offs

- [El detalle depende de que el movimiento siga existiendo al navegar] → Es el mismo riesgo que ya asume la lista de movimientos al pulsar una fila; el detalle ya maneja el caso de movimiento no encontrado.
- [El diálogo se cierra antes de completar la navegación y el foco vuelve al control de origen] → Comportamiento ya existente con los enlaces de cuenta y grupo; no se altera.
