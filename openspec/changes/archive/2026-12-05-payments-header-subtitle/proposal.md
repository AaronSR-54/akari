# Proposal

## Why

La cabecera de Pagos es la única de las pantallas principales que añade un subtítulo descriptivo («Tus suscripciones, facturas y compras a plazos en un solo calendario.»). El resto de destinos (Resumen, Movimientos, Grupos) muestran solo el título, así que Pagos rompe la consistencia del shell y añade ruido en una cabecera pensada para ser compacta.

## What Changes

- La ruta `/pagos` deja de definir subtítulo en `PageHeaderResponsive`: la cabecera muestra únicamente el `h1` «Pagos», igual que el resto de destinos principales, y el `h1` queda centrado verticalmente tanto en la variante sidebar como en la variante header.
- El contexto de la pantalla sigue disponible en el cuerpo (hero del compromiso mensual, filtro y calendario); no se elimina ninguna información funcional.
- Sin cambios en navegación, rutas, datos ni comportamiento de los pagos.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `producto/shell-web`: la cabecera de `/pagos` muestra solo el título, sin subtítulo.

## Impact

- `apps/web/src/components/pages/payments.tsx`: se retira la prop `description` de `PageHeaderResponsive`.
- Sin cambios en `packages/ui`, `packages/domain` ni `packages/data`; no requiere migraciones ni tokens nuevos.
- E2E de shell/cabecera si alguna prueba asume el subtítulo de Pagos.
