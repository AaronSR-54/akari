# Tasks

## 1. Dominio del periodo

- [x] 1.1 Añadir `StatsPeriod` y `periodRange(period, today)` en `packages/domain/src/services.ts`, reutilizando `budgetPeriodStart` para la semana y el año. Verificar con pruebas de semana (lunes), mes (día 1) y año (1 de enero), con fecha futura excluida.
- [x] 1.2 Cambiar `categoryTotals` para recibir el rango del periodo y actualizar sus llamadas. Verificar con pruebas de agregación por semana, mes y año, y de varias divisas.
- [x] 1.3 Añadir `normalizeLimitAmount(amountMinor, from, to)` con aritmética entera y adaptar `categoryBudgetStatus` al periodo elegido. Verificar con pruebas de conversión mensual ↔ semanal ↔ anual y de margen resultante.
- [x] 1.4 Añadir `topExpenses(movements, currency, range)` con el ranking de gastos del periodo, concepto, categoría, fecha, importe y peso sobre el total. Verificar con pruebas de orden, empates, sin gastos y varias divisas.

## 2. Widget de balance y movimientos

- [x] 2.1 Crear el componente del widget único con un carrusel paginado de dos vistas, vista por defecto «Balance», alto según contenido y puntos de paginación. Verificar con prueba de componente del cambio de vista sin cambio de altura.
- [x] 2.2 Limitar la vista de movimientos a dos filas y conservar el enlace «Ver todos». Verificar con prueba de dos y tres movimientos y con el estado vacío.
- [x] 2.3 Sustituir en el dashboard la tarjeta de balance y la columna de últimos movimientos por el widget nuevo. Verificar con `npm test -- dashboard.test.tsx`.

## 3. Hero y orden de bloques

- [x] 3.1 Reordenar el hero de escritorio en dos columnas: próximas cuotas a la izquierda y gráfica arriba y por detrás + widget delante + accesos debajo en la derecha; en móvil, saludo, saldo, gráfica y widget juntos, accesos, cuentas, próximas cuotas y estadísticas. Verificar que el orden visible coincide en una prueba de render.
- [x] 3.2 Mover «Próximas cuotas» al hero, mostrar tres planes por página en escritorio y ajustar el alto del panel a esas tres filas con paginación; en móvil mostrar dos planes completos por página, alineados con el relleno de la tarjeta; sin planes, estado vacío compacto en escritorio y sin bloque en móvil. Verificar con pruebas de 2, 6 y 0 planes.
- [x] 3.3 Mantener los accesos rápidos solo en la columna derecha del hero en escritorio y después de la gráfica en móvil. Verificar con prueba de orden.
- [x] 3.4 Añadir la celda vacía reservada en la mitad inferior derecha de escritorio, sin tarjeta ni marcador. Verificar que no altera la alineación del panel de estadísticas.
- [x] 3.5 Ajustar el hero a una rejilla: próximas cuotas se alinea arriba con el alto de tres filas y la derecha estira su columna al mismo alto, con la gráfica ocupando el espacio sobrante sobre el widget y los accesos, sin altura fija. Verificar con la medición de columnas en E2E.

## 4. Cuentas en carrusel

- [x] 4.1 En móvil, quitar la tarjeta contenedora, la cabecera visible y el paginado; dejar solo las tarjetas de cuenta con estilo de tarjeta normal en un carrusel a sangre con scroll y snap, dejando asomar la siguiente. Verificar que no produce scroll horizontal de página a 320 px.
- [x] 4.2 En escritorio, agrupar las cuentas en páginas de tres (cuatro en pantallas muy anchas) con puntos de paginación, reaprovechando rueda, arrastre y teclado; en móvil y tablet mantener el carrusel 1/2 con desplazamiento y sin paginado. Verificar con pruebas de 1, 3 y 6 cuentas en móvil, tablet y escritorio.
- [x] 4.3 Mantener el encabezado «Cuentas · N cuentas en este dispositivo» en escritorio y como nombre accesible en móvil, sin mostrarlo visualmente. Verificar con la prueba de agrupación accesible.

## 5. Panel de estadísticas

- [x] 5.1 Crear el panel con el filtro segmentado semana/mes/año y el carrusel de tres vistas (categorías, límites, mayores gastos) con scroll, snap y puntos. La cabecera de la vista activa comparte fila con el filtro y rota con el carrusel; el filtro queda fijo. Verificar que el filtro se conserva al cambiar de vista.
- [x] 5.2 Conectar el desglose por categorías al periodo elegido, con la etiqueta «Esta semana / Este mes / Este año» y su estado sin gasto. Verificar con pruebas de cambio de periodo.
- [x] 5.3 Conectar el panel de límites al periodo global, normalizando importes y retirando su selector de periodo propio. Verificar que un límite mensual visto en semana y en año muestra el margen equivalente.
- [x] 5.4 Implementar la vista de mayores gastos con el ranking, importe, concepto, categoría, fecha, porcentaje y barras relativas, su estado sin gastos y la apertura del detalle. Verificar con pruebas de los tres periodos.
- [x] 5.5 Colocar el panel en la mitad inferior izquierda en escritorio y al final en móvil. Verificar con la prueba de orden.

## 6. Retirada de preguntas rápidas

- [x] 6.1 Eliminar la ruta `app/(app)/preguntas`, la pantalla `questions.tsx`, `useQuickAnswers`, `buildQuickAnswers`, su tipo y `routeTitles['/preguntas']`. Verificar que `npm run typecheck` no deja referencias.
- [x] 6.2 Quitar la píldora «Preguntas» de accesos rápidos y dejar la fila con dos píldoras en móvil y tres en escritorio. Verificar con la prueba de contenido del panel.
- [x] 6.3 Buscar en todo el repo referencias a `/preguntas` y a «Preguntas rápidas» y eliminarlas de código, pruebas y textos. Verificar que la búsqueda no devuelve resultados fuera de `openspec/changes/`.

## 7. Documentación

- [x] 7.1 Actualizar `docs/desarrollo/arquitectura.md`: orden del resumen, widget de balance/movimientos, carrusel de cuentas, panel de estadísticas, normalización de límites y desaparición de `/preguntas`. Verificar que no quedan descripciones del orden anterior.

## 8. E2E

- [x] 8.1 Actualizar `e2e/dashboard.spec.ts` al orden nuevo: hero de escritorio, widget conmutables, próximas cuotas en el hero, hueco reservado y carrusel de cuentas. Verificar con `npm run e2e:worktree`.
- [x] 8.2 Añadir E2E del panel de estadísticas: filtro semana/mes/año, cambio de vista, mayores gastos y límites normalizados. Verificar con `npm run e2e:worktree`.
- [x] 8.3 Retirar las pruebas de preguntas rápidas y comprobar que accesos rápidos muestra dos píldoras en móvil y tres en escritorio. Verificar con `npm run e2e:worktree`.
- [x] 8.4 Revisar que `a11y`, `empty-states` y `category-budgets` siguen pasando con los componentes nuevos. Verificar con `npm run e2e:worktree`.

## 9. Verificación

- [x] 9.1 Ejecutar `npm run typecheck` y `npm run lint` sin errores ni avisos nuevos.
- [x] 9.2 Ejecutar `npm test` con la suite completa; los fallos preexistentes por fecha quedan en la tarjeta `5plzzuslosii`.
- [x] 9.3 Ejecutar `npm run build` y comprobar que compila.
- [x] 9.4 Ejecutar `openspec validate dashboard-recompose --strict`.

## 10. Revisión visual (desktop y móvil)

- [x] 10.1 Convertir el widget de balance/movimientos en un carrusel paginado con puntos, alto según contenido y un máximo de dos movimientos, con las filas de movimiento sin relleno para dejarlo compacto.
- [x] 10.2 Reordenar la columna derecha del hero: gráfica arriba y por detrás, estirándose con `flex-1` al alto sobrante de la columna, widget delante y accesos debajo; en móvil, gráfica dentro del mismo grupo que el widget, por encima y unida a él.
- [x] 10.3 Hacer que próximas cuotas muestre tres cuotas por página en escritorio y ajuste su alto a esas tres filas con paginación, alineado arriba en su columna; en móvil, mostrar dos planes completos por página con paginado alineado al relleno de la tarjeta.
- [x] 10.4 Quitar en móvil la tarjeta contenedora y el encabezado de cuentas, usar el estilo de tarjeta normal y retirar el paginado del carrusel.
- [x] 10.5 Dejar solo puntos en el carrusel de estadísticas y poner la cabecera rotativa de cada vista en la misma fila que el filtro, sin cabecera fija «Estadísticas» y con el filtro intacto.
- [x] 10.6 Añadir navegación de escritorio a los tres carruseles: rueda vertical paginada con liberación en los extremos, arrastre con ratón con snap y supresión del clic, y flechas con el carrusel enfocado; cubrir con pruebas unitarias y E2E.
- [x] 10.7 Actualizar pruebas de componente, E2E, specs, diseño y documentación al comportamiento revisado.
- [x] 10.8 Paginar las cuentas en escritorio con el mismo carrusel que próximas cuotas: páginas de tres —cuatro en pantallas muy anchas—, puntos, snap y gestos, manteniendo móvil sin paginado.
- [x] 10.9 Subir la leyenda del desglose a 13 px, dejarla en nombre y porcentaje y mover el importe de cada categoría al detalle del anillo; «Configurar» pasa a abrir la leyenda dentro del mismo bloque del reparto.
- [x] 10.10 Reducir la gráfica del mes a 112 px en móvil (160 px desde tablet) y abrir el widget de balance/movimientos en «Últimos movimientos», con «Balance del mes» en la segunda vista.
- [x] 10.11 Llevar el carrusel de cuentas de móvil y tablet al borde del viewport con márgenes negativos y `scroll-padding`, manteniendo las tarjetas alineadas al relleno del contenido.
- [x] 10.12 En móvil, reducir el anillo del desglose a 160 px y colocar la leyenda a su derecha desde 360 px, con «Configurar» arriba de la columna y apilado por debajo de ese ancho.
- [x] 10.13 Llevar «1 límite · Añadir límite» dentro del bloque del medidor, alineado con su etiqueta, para que la vista de límites no gaste una fila propia.
- [x] 10.14 Quitar el aire superior duplicado de la vista de límites y dejar 16 px entre la fila del filtro y el carrusel de estadísticas en todos los anchos.
- [x] 10.15 Rediseñar la vista de límites con un resumen global (etiqueta, acción, cifra grande y porcentaje en cursiva), el card de la categoría enfocada (punto de color, nombre, editar, cifra grande, línea con el porcentaje en cursiva y barra al pie) ocupando el alto restante de la vista, y chips con el punto de cada categoría, el color de estado en el texto y el tinte solo en el activo, acotados con «+N», eliminando la franja de tramos iguales, los contadores, la píldora de estado y la expansión de filas en línea.
- [x] 10.16 Convertir «Mayor gasto» en «Mayores gastos» con un ranking de puesto, concepto, categoría, fecha, importe y porcentaje, barras medidas contra el primer gasto y un mínimo de tres filas que crece con el alto disponible; sin resumen, sin separadores y con cada fila abriendo el detalle del movimiento.
- [x] 10.17 Quitar el porcentaje de la leyenda en móvil, subir el anillo a 192 px por debajo de 360 px, 160 px entre 360 y 389 px y 192 px desde 390 px, y mover el porcentaje al detalle del segmento; desde tablet la leyenda mantiene nombre y porcentaje.
- [x] 10.18 Repartir las filas de mayores gastos en el alto disponible del widget con `justify-between`, sin cambiar su altura, para que el ranking se adapte cuando sobran filas.
- [x] 10.19 Sacar la gráfica del contexto de apilamiento `z-0` para que el detalle de un día se pinte por encima del widget de balance, y dejarlo fijo al tocar en móvil hasta tocar fuera o pulsar Escape.
- [x] 10.20 Retirar el desvanecido inferior del contenido móvil al llegar al final del scroll, manteniendo solo el superior, para que el último widget no quede atenuado.

## Workflow follow-up

- Ejecutar `npm run preview:worktree:stop` antes de archivar.
- Archivar el change, commitear solo su alcance, publicar la rama y abrir la PR contra `main`.
- Mover las tarjetas a `DONE` con `node scripts/kan-sync.mjs done dashboard-recompose --pr <url>`.
- Esperar a la confirmación de merge para ejecutar `node scripts/kan-sync.mjs cleanup dashboard-recompose`.
