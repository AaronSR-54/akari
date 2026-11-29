# Tasks

## 1. Orden y unión del hero en móvil

- [x] 1.1 Intercambiar en `apps/web/src/components/pages/dashboard.tsx` las clases `order-*`: `month-summary` pasa a `order-3` y `recent` a `order-4`, con `lg:order-none` intacto; verificación: `git diff` muestra solo esas dos clases y `npm run typecheck` pasa.
- [x] 1.2 Dejar `month-summary` contiguo a la gráfica en móvil (sin `mt-5`) y dar a `recent` un `mt-5` móvil, conservando los márgenes de desktop; verificación: las aserciones de separación de 16 px en desktop siguen pasando y la nueva aserción de contigüidad en móvil pasa.
- [x] 1.3 Retirar `hero-recent-union` del panel `recent` y eliminar sus dos reglas (clara y oscura) de `apps/web/app/globals.css`; verificación: `grep -r hero-recent-union apps/web` no devuelve resultados y `npm run lint` pasa.

## 2. Altura compacta de la gráfica en móvil

- [x] 2.1 Bajar en `dashboard.tsx` el `min-h-40` del bloque `month` a `min-h-28`, manteniendo `lg:min-h-0` y el cálculo de altura inline del `ResizeObserver` solo para desktop; verificación: la geometría de desktop no cambia en E2E y el bloque móvil mide menos que antes en la medición del test.
- [x] 2.2 Bajar en `packages/ui/src/month-balance.tsx` el `min-h-32` del grupo interactivo a `min-h-24`, sin tocar el trazado ni la interacción; verificación: `npm test` pasa los tests de `month-balance` y el recorrido por puntero y teclado sigue funcionando en E2E.
- [x] 2.3 Ajustar visualmente el mínimo compacto si el detalle de los días queda apretado, sin superar el mínimo de 160 px de escritorio; verificación: revisión en el frontal con ancho móvil (gráfica 112 px, detalle legible) y la aserción E2E de altura compacta sigue pasando.

## 3. Pruebas E2E y documentación

- [x] 3.1 Actualizar en `e2e/dashboard.spec.ts` las aserciones de móvil al orden saldo → gráfica → balance → últimos movimientos → accesos, con balance contiguo a la gráfica y «Últimos movimientos» con borde superior; verificación: 33 tests del dashboard pasan en los tres viewports y las aserciones de desktop quedan sin cambios.
- [x] 3.2 Añadir una comprobación E2E en móvil de que el detalle del gráfico sigue visible por encima de la tarjeta de balance; verificación: el test pasa con foco por teclado en un día transcurrido.
- [x] 3.3 Registrar la desviación en `docs/desarrollo/desviaciones.md` (nueva entrada con diseño, implementación, motivo y consecuencia, enlazando `producto/dashboard-hero`); verificación: la entrada 27 existe y `git status --short` confirma que no se tocan `docs/diseno/`, `design/` ni `openspec/specs/diseno/`.

## 4. Verificación de integración

- [x] 4.1 Ejecutar `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` y `npm run e2e`; verificación: typecheck y lint sin errores, 334 tests unitarios, build correcto y 222 tests E2E pasan (12 omitidos por viewport), incluidas las aserciones de geometría de desktop.
- [x] 4.2 Revisar el frontal en ancho móvil y en escritorio, con tema claro y oscuro; verificación: retrospectiva visual en los cuatro casos —gráfica 112 px en móvil frente a 222 px en escritorio, balance sin borde superior con sombra y «Últimos movimientos» con borde de 1 px en ambos temas—.

## 5. Saludo móvil, etiqueta del saldo y huecos del hero

- [x] 5.1 Añadir en `DashboardScreen` un `h1` con `{greeting()}, {profileName}` visible solo por debajo de `md`, sobre el saldo y alineado a la izquierda; verificación: el saludo aparece en móvil y el de escritorio sigue siendo el único `h1` visible de la cabecera fija.
- [x] 5.2 Reordenar el bloque `data-hero="balance"`: importes primero y etiqueta «Saldo actual · fecha» debajo, con `items-start text-left` en móvil y escritorio; verificación: la etiqueta está por debajo del importe y el texto incluye la fecha larga en los tres viewports.
- [x] 5.3 Reducir a 8 px los huecos del hero en desktop (`lg:gap-x-2`, `lg:gap-2` en la columna izquierda, `lg:mt-2` en accesos rápidos) y bajar `sideGap` de 16 a 8 en el `ResizeObserver`; verificación: las columnas siguen terminando a la misma altura y la separación mínima es 8 px en E2E.
- [x] 5.4 Actualizar `e2e/helpers.ts`, `e2e/dashboard.spec.ts` y `e2e/shell.spec.ts` para el saludo móvil, la etiqueta «Saldo actual» y la alineación izquierda; verificación: 105 tests de dashboard y shell pasan en los tres viewports (los dos timeouts por carga se confirmaron aislados) sin aserciones obsoletas de «Saldo total» ni de centrado.

## 6. Padding vertical de `<main>` en desktop

- [x] 6.1 Mantener el padding superior que coloca el primer bloque del resumen a ras de la cabecera fija en desktop, añadir `lg:pb-8` solo al resumen y conservar `lg:pb-0` en el detalle de cuenta para que sus columnas cierren alineadas; verificación: a 1440 el primer bloque arranca en el borde inferior de la cabecera, el resumen acaba con 32 px de aire y el detalle mantiene su final alineado.
- [x] 6.2 Revisar que el contenido de escritorio no queda tapado por la cabecera fija tras ajustar el arranque; verificación: captura a 1440 px —saludo en la cabecera, importe y «Saldo actual» visibles justo debajo— sin solapamiento.
- [x] 6.3 Repetir `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` y `npm run e2e:worktree`, y revisar el frontal en móvil/escritorio con tema claro y oscuro; verificación: typecheck/lint/test/build sin errores, 222 E2E pasan (12 omitidos; pasada completa con 4 workers para evitar timeouts de carga) y revisión visual correcta en los cuatro casos.

## 7. Refinamiento de espaciado del saludo y del shell

- [x] 7.1 Dar al saludo móvil `h-10 items-center` (40 px), anular con `-mb-5.5` el hueco del `Stack` antes del importe cuando hay movimientos y conservar el aire antes de «Primeros pasos» en el estado sin movimientos; verificación: la medición en móvil da 40 px de alto y 0 px de hueco hasta el importe, y el saludo del estado vacío sigue con su separación.
- [x] 7.2 Mantener el envoltorio de `PageHeaderResponsive` oculto en `lg` para el modo sidebar y visible en modo header y en el estado vacío; verificación: en el resumen con datos el bloque `balance` empieza en el borde inferior de la cabecera fija a 1440 px, el título de la cabecera se sigue actualizando y las acciones del estado vacío no desaparecen.
- [x] 7.3 Retirar `lg:overflow-clip` del marco del shell y añadir `data-shell-frame`; verificación: el marco calcula `overflow: visible`, `<main>` sigue scrolleando, el documento no scrollea y no hay desbordamiento horizontal.
- [x] 7.4 Actualizar `e2e/dashboard.spec.ts`, `e2e/shell.spec.ts` y `e2e/questions-settings.spec.ts` para el saludo de 40 px sin hueco, el arranque del hero bajo la cabecera fija, el marco sin recorte y el saludo móvil del perfil; verificación: los tests de dashboard, shell y preguntas pasan en los tres viewports sin aserciones obsoletas, y se estabilizó la espera de la barra de scroll y del aviso marcado como leído.
- [x] 7.5 Repetir `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` y `npm run e2e:worktree`, y revisar el frontal en móvil y escritorio con tema claro y oscuro; verificación: typecheck/lint/334 tests/build sin errores, 222 E2E pasan (12 omitidos), el saludo mide 40 px y toca el importe, el hero arranca bajo la cabecera fija, el marco no recorta y el scroll sigue siendo interno.
- [x] 7.6 Quitar el padding inferior del marco (`lg:pb-0`) y usar `h-full` en el contenedor flex para que `<main>` llegue al borde inferior del viewport en desktop, reservando 32 px de padding inferior solo al resumen (`lg:pb-8`) y `lg:pb-0` al detalle de cuenta para no descuadrar sus columnas; verificación: `main.bottom` coincide con `window.innerHeight` a 1440×900, el resumen deja 32 px hasta el último bloque, el detalle cierra alineado y el scroll interno sigue activo.

## Workflow follow-up

- Si el change aún no tiene claim, reclamar antes de implementar la tarjeta de Kan correspondiente y trabajar en el worktree de la rama `mobile-balance-chart-order`; no editar `main`.
- Archivar el change con `openspec archive` y commitear solo el alcance del change.
- Abrir la PR con `node scripts/kan-sync.mjs pr-body mobile-balance-chart-order` como borrador y `gh pr create --base main`.
- Mover las tarjetas a `DONE` con `node scripts/kan-sync.mjs done mobile-balance-chart-order --pr <url>` y limpiar el claim tras la confirmación del merge.
