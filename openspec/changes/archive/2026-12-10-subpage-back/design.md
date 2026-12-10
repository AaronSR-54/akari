# Design

## Context

El shell (`apps/web/src/components/shell/app-shell.tsx`) monta la barra superior móvil (`MobileTopBar`) y la cabecera fija de escritorio (`DesktopHeader`). La barra móvil ya reserva el extremo izquierdo para el logo, que se desvanece al hacer scroll; la cabecera de escritorio coloca el título y el subtítulo a la izquierda y el buscador y los avisos a la derecha. Las rutas de detalle se abren desde avisos, el buscador y enlaces directos, y hoy no tienen una vuelta propia. Ver `proposal.md` para la motivación.

## Goals / Non-Goals

**Goals:**

- Volver a la sección padre con una acción visible y coherente en todas las subpáginas.
- No añadir altura ni desplazar el título más que el propio botón.
- Mantener la vuelta disponible al hacer scroll en móvil.
- Funcionar con enlaces directos y recargas, sin depender del historial.
- Reutilizar el lenguaje del design system: chevron, 44 px, estados planos.

**Non-Goals:**

- No se añade una barra de pan rallado ni una fila nueva.
- No se toca la variante `header` del shell, que sigue siendo interna y no se elige desde Ajustes.
- No se cambia la vuelta de los estados vacíos (`StatePage`), que ya ofrecen su acción primaria.
- No se añade historial de navegación ni lógica de `router.back()`.

## Decisions

### Enlace a la ruta padre conocida, no al historial

`backTargetFor(pathname)` devuelve `{ href, ariaLabel }` para cada subpágina. Un enlace directo a `/movimientos/mov-1` o una recarga vuelven a `/movimientos`; si se usara `router.back()`, el navegador podría salir de la app o volver a una pantalla externa. También permite abrir la vuelta en otra pestaña y conserva el comportamiento de un enlace. La edición de una cuenta vuelve a la cuenta, no al resumen, porque es su contexto inmediato.

*Alternativa descartada:* `router.back()` con caída al padre. Añade una rama condicional y no mejora el caso normal; el enlace determinista es más simple y accesible.

### Móvil: el hueco de la marca

La barra móvil ya tiene un espacio a la izquierda para el logo y una altura de 56 px. En subpáginas, `MobileTopBar` renderiza `BackLink` en ese hueco en lugar del logo. Así no hay fila nueva, el título no se desplaza y la acción queda dentro de la zona segura. El logo vuelve en las páginas principales; la vuelta no se desvanece al hacer scroll, a diferencia del logo, porque es una acción y no una marca.

### Escritorio: delante del título de la cabecera

`DesktopHeader` recibe la misma vuelta y la dibuja dentro de la fila del título, antes del `h1` y del `titleAction`. El subtítulo queda alineado con el título, no con el botón. Se mantiene un único `h1` visible y no se duplica el encabezado en el contenido.

### Lenguaje visual plano

`BackLink` usa `h-11 w-11` (44 px, `size/touch-min`), radio `full`, chevron de 24, `text-secondary` en reposo, hover `surface-sunken`, foco con `focus/ring` y desplazamiento óptico de 10 px (`-ml-2.5`) para alinear el glifo con el borde del contenido. No usa el ámbar de acción ni una burbuja: volver es navegación, no la acción principal, y una burbuja aislada rompería la simetría de la barra hasta que el cluster derecho se abomba con el scroll.

### Alcance de las rutas

Solo las subpáginas con un padre claro muestran vuelta. Las páginas principales y `/pagos/planificacion` no la muestran: en el primer caso la navegación principal ya está visible; en el segundo, el selector «Programados | Planificación» conserva el contexto. Los estados vacíos de detalle ya tienen «Volver a …» como acción primaria y se mantienen.

## Risks / Trade-offs

- **El logo desaparece en subpáginas móviles** → es el coste de no añadir altura. Las páginas principales lo conservan y la navegación inferior mantiene el acceso al resumen.
- **Cambio de la estructura del título en escritorio** → el `h1` se desplaza 44 px + hueco; los títulos largos truncan antes. El subtítulo se mantiene alineado con el título.
- **Rutas nuevas** → hay que añadirlas a `backTargetFor`. Una ruta sin padre devuelve `null` y no muestra vuelta, que es el fallo seguro.
- **Variante `header`** → no se cubre porque no se elige desde Ajustes y no forma parte del flujo actual; si vuelve a exponerse, la vuelta se añadirá a `HeaderNav`.
- **Enlaces directos a una cuenta eliminada** → la vuelta apunta al resumen y el estado vacío conserva su acción; no hay bucles.

## Migration Plan

- Cambio solo de presentación y navegación; no hay migración de datos ni de esquema.
- Al desplegar, las subpáginas muestran la vuelta; los enlaces existentes no cambian.
- Rollback: volver a la versión anterior; no queda ningún estado persistido.

## Open Questions

Ninguna que cambie el alcance.
