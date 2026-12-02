# Proposal

## Why

El resumen ha crecido por acumulación: bloques de altura fija que no se adaptan, dos sitios que enseñan lo mismo (balance del mes y últimos movimientos compiten por la misma columna), «Próximas cuotas» vive al final cuando es información de compromiso, y una pantalla aparte de preguntas rápidas cuyas respuestas ya están o pueden estar en el propio resumen. En móvil es una pila larga; en escritorio las dos columnas del hero quedan desequilibradas.

## What Changes

- **Recomposición del orden.** En móvil: saludo, saldo, gráfico, balance/movimientos, accesos rápidos, cuentas, próximas cuotas y estadísticas. En escritorio: saludo y saldo; dos columnas con **próximas cuotas a la izquierda** y **gráfico + balance/movimientos a la derecha**; debajo, accesos rápidos, cuentas a todo el ancho y, al final, estadísticas a la izquierda y un hueco reservado a la derecha para una fase posterior.
- **Balance y últimos movimientos en un solo widget.** Una sola superficie con dos vistas en carrusel paginado («Movimientos» y «Balance»), alto según contenido y como máximo dos movimientos recientes.
- **Próximas cuotas sube al hero.** Ocupa la columna izquierda en escritorio y va después de cuentas en móvil. El número de filas se limita por la altura disponible en lugar de un máximo fijo. Sin planes, en escritorio muestra un estado vacío compacto que mantiene la altura de la columna.
- **Cuentas responsive.** En escritorio se mantiene la rejilla actual. En móvil la lista sale de su tarjeta y pasa a un carrusel horizontal a sangre, con una cuenta por vista en móvil y hasta 2, 3 o 4 según el ancho; el resto se recorre con scroll horizontal y snap.
- **Panel de estadísticas.** Sustituye al desglose por categorías y al panel de límites, y añade «Mayores gastos». Un filtro segmentado **semana / mes / año** gobierna las tres vistas, que se recorren en horizontal con scroll y snap.
- **Mayores gastos.** Vista nueva con el ranking de los gastos más altos del periodo: puesto, concepto, categoría, fecha, importe y peso sobre el gasto total. Cada fila ajusta su barra al primer gasto y el número de filas se adapta al alto disponible con un mínimo de tres, y cada fila abre su detalle. Con estado informativo cuando no hay gastos.
- **Los límites se normalizan al periodo elegido.** El filtro global convierte cada límite a la semana, el mes o el año en curso (semanal ↔ mensual ×52/12, anual = mensual ×12) y compara el gasto del periodo con el límite equivalente. Se retira el selector de periodo del panel de límites.
- **BREAKING: desaparecen las preguntas rápidas.** Se elimina la ruta `/preguntas`, su pantalla, su caso de uso y su píldora en accesos rápidos. La fila de accesos queda con dos píldoras en móvil y tres en escritorio, sin rediseñarse.
- **El gráfico del mes no se toca.** Su desfase de actualización lo cubre la tarjeta `iq7uo43i67r0`.
- **Hueco reservado.** En escritorio, la mitad inferior derecha queda libre y sin marcador, preparada para un widget futuro.

## Capabilities

### New Capabilities

- `producto/estadisticas`: panel del resumen con filtro de periodo, navegación horizontal entre sus vistas y la vista de mayores gastos del periodo.

### Modified Capabilities

- `producto/dashboard-hero`: composición y orden del hero, widget único de balance/movimientos, próximas cuotas en la columna izquierda con límite por altura, panel de cuentas en carrusel móvil y fila de accesos fuera del hero.
- `producto/desglose-categorias`: el desglose pasa a responder al periodo elegido y vive dentro del panel de estadísticas.
- `producto/limites-gasto`: el límite se normaliza al periodo global, el panel pierde su selector de periodo y se ubica dentro de estadísticas.
- `producto/accesos-rapidos`: la fila deja de incluir «Preguntas» y pasa a dos píldoras en móvil y tres en escritorio.
- `producto/finanzas-personales`: desaparece el requisito de preguntas rápidas; el alta de movimiento deja de mencionarlas.

## Impact

- `apps/web/src/components/pages/dashboard.tsx`: orden, hero, carrusel de cuentas y estadísticas.
- `apps/web/src/components/pages/questions.tsx` y su ruta `app/(app)/preguntas/page.tsx`: se eliminan.
- `apps/web/src/components/category-breakdown.tsx`, `category-budgets-panel.tsx`, `upcoming-installments.tsx` y `hooks.ts`: periodo, altura y vistas.
- `packages/domain/src/services.ts`: totales por periodo, ranking de mayores gastos por periodo y normalización del límite; pruebas nuevas.
- `apps/web/src/components/nav.ts` y `search-dialog.tsx`: retiran las referencias a `/preguntas`.
- E2E: `dashboard`, `questions-settings`, `category-budgets`, `empty-states` y `a11y`.
- `docs/desarrollo/arquitectura.md`.
- No toca el esquema de datos, la sincronización ni Supabase.
- `producto/shell-web` no se modifica para no chocar con la PR #49; su ejemplo de «Preguntas rápidas» se corregirá cuando esa PR esté mergeada.
