# Proposal

## Why

En móvil, al desplazar la lista de Movimientos, la card fija de saldo y filtros hereda la máscara de desvanecido del contenedor de scroll y aparece atenuada. Además, la píldora fija de buscar/avisos/avatar se superpone a la parte superior de la card. El resultado se lee como un header roto y resta espacio útil a los filtros. La cabecera compacta de Pagos sufre los mismos dos problemas y no ofrece acceso a filtros tras el scroll.

## What Changes

- Suprimir la máscara móvil del contenedor de scroll mientras está visible la cabecera compacta de Movimientos o de Pagos, para que ninguna de las dos se atenúe.
- Reservar dentro de cada cabecera compacta el alto de la barra de estado y de la cabecera de acciones, de forma que su contenido empiece por debajo de la píldora y no quede tapado por ella.
- Mantener el resto del comportamiento de la card de Movimientos: ancho completo, fija arriba, sin esquinas superiores, con redondez inferior y con el saldo histórico del día visible.
- En Pagos, conservar el mes visible, el total y el carril semanal, y unificar la cabecera con Movimientos: importe con «Filtros» alineado a la derecha y carril semanal. Movimientos conserva su selector de cuenta y gana el carril; Pagos no muestra selector de cuenta. El buscador por concepto pasa a la hoja «Filtros» en ambas pantallas, junto al tipo Todo/Recurrentes/A plazos y «Limpiar filtros» en Pagos.
- Aplicar la búsqueda de Pagos al listado y al compromiso mensual, sin cambiar el calendario, y mostrar un estado vacío con la acción de limpiar cuando no haya coincidencias.
- Añadir cobertura E2E de que la máscara desaparece con ambas cabeceras compactas y de que su contenido no se solapa con los botones de la cabecera.
- Actualizar la documentación de UI y los escenarios de comportamiento afectados.

## Capabilities

### New Capabilities

<!-- Ninguna. El cambio ajusta el comportamiento existente de las cabeceras compactas y de las máscaras del shell móvil. -->

### Modified Capabilities

- `producto/finanzas-personales`: las cabeceras compactas de Movimientos y Pagos comparten etiqueta, importe con «Filtros» y carril semanal. Movimientos conserva el selector de cuenta y gana el carril; Pagos no muestra selector de cuenta. Ambas dejan de heredar la máscara y reservan el alto de la píldora. El buscador por concepto se mueve a la hoja de filtros en las dos pantallas.
- `producto/shell-web`: la máscara del contenedor de scroll móvil no se aplica a capas fijas como las cabeceras compactas de Movimientos y Pagos, que conservan su opacidad y reservan el alto de la cabecera.

## Impact

- Código: `apps/web/app/globals.css`, `apps/web/src/components/pages/movements.tsx`, `apps/web/src/components/pages/payments.tsx`, `apps/web/src/components/payments-week-strip.tsx` (reutilizado en Movimientos), `apps/web/src/hooks/layout/use-movements-scroll.ts`, `apps/web/src/hooks/layout/use-payments-scroll.ts`, `apps/web/src/hooks/screens/use-payments-screen.ts` y `apps/web/src/lib/payments.ts`.
- Pruebas: E2E móvil de `e2e/accounts-movements.spec.ts` y `e2e/payments.spec.ts`; pruebas unitarias de `filterPaymentEntries`.
- Documentación: `docs/desarrollo/ui-design-system.md`.
- Sin cambios en datos, rutas, Supabase ni escritorio.
