# Proposal

## Why

Hoy la carga se resuelve con esqueletos grises genéricos: no dicen nada de akari y, en el arranque, el shell llega a pintar la barra lateral y la cabecera antes de saber el modo de shell y el nombre guardados. El logo tiene dos formas muy reconocibles —el monograma compacto `ı` con su punto y la palabra expandida `akarı` con el punto al final— y el punto tiene suficiente personalidad para contar una historia corta de carga.

## What Changes

- Añadir `LoadingScreen`, un estado de carga presentacional que anima el logo compacto hasta el expandido: el punto espera en el suelo junto a la `ı`, la `ı` se inclina, cae estirándose, aplasta el punto al tocarlo y el rebote elástico la devuelve a su sitio; después la palabra «akar» crece desde la `ı` y el punto queda como punto final de la marca.
- Usarlo como pantalla de carga a pantalla completa durante el arranque, mientras se abren IndexedDB y los ajustes, con una duración mínima de unos 1300 ms para que la secuencia se complete. El shell se monta debajo y la pantalla se funde al terminar.
- Usarlo como estado de carga dentro del contenido en todos los sitios donde hoy aparece `PageSkeleton` (resumen, preguntas, grupos, detalle de grupo, movimientos, cuentas, cuotas y ajustes). En las cargas de contenido no se añade espera artificial: si el dato llega antes de 120 ms, el logo ni siquiera aparece.
- Respetar `prefers-reduced-motion`: logo expandido estático, sin caída, rebote ni crecimiento, conservando `role="status"` y el nombre accesible.
- Sustituir `page-skeleton.tsx` por `page-loader.tsx` y retirar el envoltorio de esqueletos de página. El componente `Skeleton` de `@akari/ui` se conserva para usos puntuales.
- Implementar la animación solo con CSS y keyframes en `apps/web/app/globals.css`, sin dependencias nuevas.

**Fuera de alcance:** cambiar el flujo de datos, retrasar las cargas de contenido, diseñar esqueletos específicos por pantalla, tocar `domain`, `data`, `tokens` o `ui`, abrir FigCraft y editar `docs/diseno/`, `design/` u `openspec/specs/diseno/*`.

## Capabilities

### New Capabilities

### Modified Capabilities

- `producto/shell-web`: los estados de carga pasan de esqueletos con forma de contenido a una pantalla de carga de marca; el arranque usa una variante a pantalla completa y el contenido una variante integrada, ambas con la misma secuencia del logo.

## Impact

- `apps/web/src/components/loading-screen.tsx` (nuevo): pantalla de carga y logo animado.
- `apps/web/app/globals.css`: keyframes, geometría del logo, variantes de pantalla completa y de contenido, y variante sin movimiento.
- `apps/web/src/components/shell/app-shell.tsx`: splash de arranque superpuesto, duración mínima y salida suave; el contenido se monta debajo.
- `apps/web/src/components/page-loader.tsx` (nuevo) y los diez puntos que hoy importan `PageSkeleton`.
- `apps/web/src/components/loading-screen.test.tsx` (nuevo): estructura, nombre accesible, variantes y `aria-hidden` del logo decorativo.
- `openspec/specs/producto/shell-web/spec.md` vía delta: comportamiento de la pantalla de carga.
- `docs/desarrollo/desviaciones.md` y `docs/desarrollo/mapa-diseno-codigo.md`: constancia de la sustitución de los esqueletos por la pantalla de carga y actualización del mapa de implementación.
- Sin cambios en dependencias, datos ni en las capas `domain`, `data`, `tokens` o `ui`.
