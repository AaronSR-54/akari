# Design

## Context

El hero móvil de `apps/web/src/components/pages/movements.tsx` pinta el título «Movimientos» y debajo una rejilla de dos columnas con `Button` secundarios de tamaño `sm`, icono y texto visible («Importar» y «Exportar»). Esa fila consume unos 40 px más el espacio entre bloques y empuja el saldo y la lista.

`packages/ui` ya exporta `IconButton` (círculo sin borde; `size="md"` = `h-10 w-10`, 40 px) y el botón «Filtros» de la misma barra usa 40 px. El design system fija un objetivo táctil mínimo de 44 px (UI-014); aquí se ajusta a 40 px para igualar «Filtros», como excepción consciente documentada. El patrón de acciones compactas en una fila de título ya se usa en la barra móvil y en el calendario de Pagos. Los E2E localizan ambos botones por `role` y nombre accesible; solo `accounts-movements.spec.ts` comprueba además su texto visible.

Ver `proposal.md` para la motivación.

## Goals / Non-Goals

**Goals:**

- Reducir el hero móvil a una sola fila: título a la izquierda y dos acciones compactas solo-icono a la derecha.
- Conservar exactamente el comportamiento de importar y exportar, y sus nombres accesibles.
- Igualar el tamaño del control «Filtros» (40 × 40 px) y conservar el foco visible.
- No tocar la composición de escritorio y tablet.

**Non-Goals:**

- Cambiar el flujo de importación CSV, la exportación o el botón flotante de alta.
- Compactar otras pantallas (accesos rápidos del resumen, Ajustes/Datos o el panel de filtros).
- Introducir un menú de desbordamiento para acciones secundarias.

## Decisions

1. **Añadir a `IconButton` una apariencia `surface` y usarla con tamaño `md` (40 × 40 px).** Con `bg-surface-default` + `border-border-subtle` se lee como un botón secundario y coincide con «Filtros» y con los botones pequeños de escritorio. Alternativas descartadas: `Button variant="secondary" size="sm"` solo-icono (mismo tamaño, pero duplica el patrón con otra primitiva) y `Button` `md` con relleno reducido (más ancho y visualmente más pesado). El tamaño baja de 44 a 40 px respecto a UI-014 para no dominar el título; se asume como excepción alineada con «Filtros».
2. **Colocar las acciones en la misma fila del título.** El hero pasa a ser un `flex` con `justify-between` y `gap`, título con `min-w-0` y grupo de acciones `shrink-0` con `gap-1`. En pantallas de 320 px el título y dos botones caben sin partir la fila.
3. **Mantener los `aria-label` actuales** («Importar movimientos» y «Exportar CSV»). Son el nombre accesible y el localizador estable de los E2E y del composer de importación; el texto visible desaparece, la etiqueta no.
4. **Actualizar el E2E en lugar de relajar la cobertura.** Las aserciones de texto visible (`toHaveText('Importar')` / `'Exportar'`) pasan a comprobar que no hay texto, que el nombre accesible sigue existiendo y que la caja mide 40 px. Así la prueba cubre el requisito nuevo sin depender de la implementación.

## Risks / Trade-offs

- **Menor descubribilidad sin texto:** los iconos de subir y bajar archivo son convencionales y el `aria-label` cubre lectores de pantalla; el coste de una fila completa no compensa mantener la etiqueta. → Mitigación: iconos conocidos y nombre accesible estable.
- **Título apretado en anchos muy pequeños:** «Movimientos» a 28 px más dos botones de 40 px. → Mitigación: `min-w-0` en el título y `shrink-0` en las acciones, con hueco de 8 px entre botones; a 320 px sigue cabiendo.
- **Objetivo táctil por debajo de 44 px:** los botones miden 40 px para igualar «Filtros». → Mitigación: son acciones secundarias, mantienen 8 px de separación, nombre accesible y foco visible; la excepción queda registrada en `desviaciones.md` y UI-045.
- **Duplicidad de localizadores:** el resumen también tiene un botón «Importar movimientos». → Mitigación: los E2E de Movimientos ya filtran por visibilidad y navegan a `/movimientos`; no se añaden nuevos selectores por posición.
