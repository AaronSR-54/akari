# Proposal

## Why

Tres pantallas del escritorio se comportan de forma distinta al resto: la separación entre la cabecera y el contenido cambia según la página, el subtítulo del hero de Pagos queda por encima del importe mientras el resto de heroes lo sitúan debajo, y los carruseles de los widgets del resumen secuestran la rueda vertical del trackpad, de modo que desplazarse hacia abajo sobre un widget pagina en vez de mover la página.

## What Changes

- **Separación única bajo la cabecera**: todas las pantallas usan la misma separación vertical entre la cabecera y el primer bloque que la pantalla de Resumen, en las dos variantes del shell. Ya no hay páginas con hueco añadido en escritorio.
- **Subtítulo del hero de Pagos**: «Compromiso mensual · mes» pasa a mostrarse debajo del importe, con la misma tipografía y orden que «Saldo actual · fecha» del Resumen.
- **Rueda del trackpad en carruseles**: en los carruseles de escritorio, el gesto horizontal del trackpad pagina y la rueda vertical deja de capturarse para que la página se desplace con normalidad. En los extremos se mantiene la liberación actual. El arrastre con ratón y las flechas del teclado no cambian.
- **Sin cambios de datos**: no hay entidades, migraciones, SQL ni cambios de sincronización; es una corrección de shell y presentación.

## Capabilities

### New Capabilities

<!-- Ninguna: se corrigen comportamientos existentes. -->

### Modified Capabilities

- `producto/shell-web`: la separación entre cabecera y contenido deja de depender de la página y sigue la del Resumen.
- `producto/dashboard-hero`: la navegación con rueda de los carruseles de balance/movimientos y próximos pagos usa el gesto horizontal del trackpad.
- `producto/estadisticas`: la navegación con rueda del carrusel de vistas usa el gesto horizontal del trackpad y libera la rueda vertical.

## Impact

- `apps/web`: padding superior de `<main>` en `app-shell.tsx`, orden del hero en `payments.tsx` y gesto de rueda en `use-carousel.ts` + `lib/carousel.ts`.
- `packages/ui` y `packages/domain`: sin cambios.
- Pruebas del hook y del helper de rueda, pruebas de componente de Pagos, E2E de carruseles y documentación de UI.
- Sin cambios en Supabase, Dexie, copias de seguridad ni grupos.
