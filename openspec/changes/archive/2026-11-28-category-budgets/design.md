# Design

## Context

Ver `proposal.md` para la motivación y `specs/producto/limites-gasto/spec.md` para el comportamiento. El proyecto es local-first: IndexedDB es la fuente de verdad, `useLiveQuery` refresca las vistas y la sincronización con Supabase es opcional y por tabla. Categorías y divisas ya existen en los movimientos; no hay una entidad de categoría ni conversión de divisas en el dashboard.

## Goals / Non-Goals

**Goals:**

- Calcular el gasto del periodo en el dominio, con una función pura y testeable, sin almacenar agregados.
- Reutilizar el panel completo o compacto en cualquier pantalla sin duplicar cálculo ni UI.
- Mantener la coherencia de capas: dominio puro, `ui` presentacional, `apps/web` compone datos y mutaciones.

**Non-Goals:**

- Límites por cuenta, por miembro o por grupo de categorías.
- Alertas o notificaciones push al acercarse al límite.
- Conversión de divisas o un límite global multi-divisa.
- Categorías gestionables por la persona usuaria.
- Desglose histórico, comparación entre meses o previsión del reparto.

## Decisions

### Entidad `CategoryBudget` sin agregados persistidos

```ts
type BudgetPeriod = 'monthly' | 'weekly' | 'yearly';

type CategoryBudget = {
  id: string;
  category: string;
  amountMinor: number;
  currency: string;
  period: BudgetPeriod;
  createdAt: string;
  updatedAt: string;
};
```

El gasto y el margen se calculan al leer desde los movimientos. Guardar un acumulado obligaría a invalidarlo en cada alta, edición o borrado de movimiento y en cada importación o sincronización; el coste de recalcular en local es despreciable.

Unicidad por `(category, currency)`: un límite por categoría y divisa, independientemente del periodo. Cambiar el periodo es editar el límite, no crear otro.

**Alternativas descartadas:** límite por cuenta (el dashboard agrega todas las cuentas y multiplicaría la UI); límites con varias categorías (el reparto y el estado por categoría dejarían de ser claros).

### Cálculo puro en `packages/domain`

- `budgetPeriodRange(period, today)` devuelve el inicio del periodo natural (lunes para semanal, día 1 para mensual, 1 de enero para anual) y el propio día de hoy como fin.
- `categoryBudgetStatus(budget, movements, today)` suma los movimientos `type === 'expense'` de la misma categoría y divisa con fecha en el rango, y devuelve `spentMinor`, `remainingMinor`, `percent` y `state` (`ok`, `risk`, `over`). Los umbrales son 80 % y 100 %; `percent` no se recorta para poder mostrar el exceso.
- `budgetSummary(statuses)` agrega por periodo y divisa: total límite, total gastado, margen y estado del conjunto.
- Los ingresos y los movimientos futuros quedan fuera por el filtro de tipo y de fecha.

### Panel contenedor en `apps/web`, piezas en `packages/ui`

`packages/ui` recibe datos ya calculados y dibuja:

- `BudgetStrip`: barra de uso con `role="img"` y etiqueta que resume el conjunto. Reparte el ancho en tramos iguales, uno por categoría con límite. Cada tramo se tiñe con el color del catálogo (o el tono de su estado como respaldo) y contiene dos capas: lo gastado, en el color pleno, y lo que falta hasta el límite, en un tono suave del mismo color mezclado con la superficie. El relleno usa el porcentaje gastado de su propio límite, de modo que los tramos no se comparan por importe sino por avance; uno excedido se muestra lleno y superpone en rojo, sobre el extremo derecho, la proporción que excede el límite.
- `BudgetRow`: categoría, gastado de límite, margen y estado en texto.
- `BudgetMeter`: cifra grande de margen y franja, reutilizable por la variante compacta.

`apps/web/components/category-budgets-panel.tsx` es el contenedor reutilizable: usa un hook `useCategoryBudgets()` sobre `useLiveQuery` (límites, movimientos y cuentas), mantiene el estado de periodo y divisa seleccionados, y monta el modal. Acepta `variant: 'full' | 'compact'` y `currency?`. El dashboard lo inserta en variante completa en la sección de categorías bajo Cuentas, junto al desglose circular; cualquier otra pantalla puede montar la compacta sin props adicionales.

**Alternativas descartadas:** calcular en el componente de dashboard (no reutilizable); añadir los límites a `Overview` (acopla el panel al dashboard y duplica la consulta si otra pantalla lo usa).

### Modal único para alta y edición

`CategoryBudgetDialog` reutiliza `Modal`, `SelectField`, `AmountField` y `SegmentedControl` (periodo). La divisa solo se muestra si hay más de una divisa activa. El modo edición añade «Eliminar» con confirmación en dos pasos dentro del modal. Los casos de uso `createCategoryBudget`, `updateCategoryBudget` y `deleteCategoryBudget` validan importe, categoría y duplicado, y usan los mensajes de error existentes.

### Persistencia y sincronización

- Dexie: tabla `categoryBudgets` con índice `id, category, currency, period`; `SCHEMA_VERSION` sube a 5 con una migración que solo crea la tabla y conserva los datos.
- Puerto `CategoryBudgetsRepository` y adaptador Dexie, envuelto por `createTrackedRepositories`.
- Sincronización: se añade la tabla a `SYNC_TABLES`, a las funciones de mapeo (`category_budgets`) y a una migración SQL nueva con tabla, RLS y triggers, siguiendo el patrón de `installments`.
- Copia: se añade a `TABLE_NAMES` y al tipo de `AkariBackup`; la restauración ya recorre las tablas declaradas.

### Presentación y estados

- El panel completo se ordena por porcentaje gastado descendente y muestra como máximo cuatro filas; si hay más, un botón expande el resto en el sitio.
- Sin límites, el panel completo muestra un estado vacío con la acción de alta; la variante compacta no se renderiza.
- Las pestañas de periodo y el selector de divisa solo aparecen cuando hay más de uno; el periodo inicial es el del límite más reciente y, si no hay, mensual.
- El estado nunca se comunica solo por color: cada fila lleva su etiqueta textual y la franja su etiqueta accesible.
- Las filas replican el patrón de «Próximas cuotas»: se separan por aire (un `gap` corto, sin divisores), comparten la banda redondeada de hover y el anillo de foco estándar. El alta y la edición se abren desde la propia fila.

### Desglose circular del gasto

- `categoryTotals(movements, currency, today)` es una función pura nueva que filtra gastos del mes en curso hasta hoy, agrupa por categoría, ordena de mayor a menor y agrupa la cola en «Otros» a partir de la sexta categoría. Reutiliza el mismo criterio de fecha y tipo que el cálculo de límites.
- `CategoryDonut` vive en `packages/ui`, recibe los segmentos ya calculados y dibuja un anillo SVG con `stroke-dasharray` sobre un círculo, sin dependencias nuevas. Los segmentos usan una escala cálida (ámbar de acento, ámbar oscuro, piedra, gris cálido y ámbar suave) y se tocan entre sí; cada corte entre dos segmentos es un borde del mismo color de la categoría aclarado hacia el papel, de modo que nunca aparece una línea oscura. El centro muestra el total y «Este mes».
- Cada arco es enfocable y responde al puntero y al teclado: al pasar el ratón o recibir foco, el centro sustituye el total por una caja con la categoría, cuántos movimientos la componen y la media por movimiento, y el resto de arcos se atenúa. El detalle no repite nombre, importe ni porcentaje de la leyenda. Escape cierra el detalle.
- La leyenda es una lista real (`ul`/`li`) con nombre, importe y porcentaje redondeado, de modo que es la alternativa textual del gráfico; el anillo lleva una etiqueta de grupo que resume el total.
- El componente no calcula ni convierte: recibe `currency` y los segmentos, así que puede reutilizarse fuera del dashboard.
- El catálogo de categorías vive en su propia tabla `categories` (Dexie v6 + `categories` en Supabase), con `name` y `color`; se sincroniza como los límites y entra en la copia de seguridad. La instalación arranca con diez categorías de fábrica y el restablecimiento las repone.
- Los colores son tokens `chart/1..7` con variante clara y oscura (ámbar, terracota, oliva, cielo, ciruela, rosa y arena); el catálogo guarda la clave y la UI resuelve la variable. El anillo pinta cada segmento con el color de su categoría y su borde con una mezcla aclarada del mismo color; si una categoría antigua no está en el catálogo, usa la escala cálida de respaldo.
- La configuración de categorías vive en un modal maestro-detalle abierto desde «Configurar» en la cabecera del desglose: a la izquierda una lista compacta con el punto de color y el nombre de cada categoría; a la derecha un único editor con el color grande, el uso, una sola paleta de siete tonos y un solo icono de borrado en la esquina del bloque. El modal no lleva pie con «Cerrar»: se cierra con la aspa de la cabecera o Escape. Así no se repiten paletas ni botones de eliminar por fila. El alta es una acción «Nueva categoría» que reutiliza el mismo editor con nombre y color. La baja pide confirmación y exige reasignar movimientos y límites si la categoría está en uso; nunca deja datos huérfanos ni permite quedarse sin categorías.
- Los selectores de movimientos, el filtro de movimientos y el alta de límites leen el catálogo, de modo que una categoría nueva está disponible al instante; la lista fija anterior queda solo como respaldo. El punto de color de cada categoría se reutiliza en las filas y la tabla de movimientos, el detalle, el buscador, las filas de límites y las opciones de los selectores (`CategoryDot`), de forma que el color identifica la categoría en toda la app; en los límites el punto pasa a ser el de la categoría y el estado se mantiene en el texto.
- El dashboard compone bajo Cuentas una fila de dos columnas: a la izquierda el desglose y, debajo, el panel de límites; a la derecha «Próximas cuotas». En móvil se apilan desglose, límites y cuotas. Si no hay gastos, el desglose se queda con un mensaje vacío y la acción «Configurar»; si no hay planes, la columna izquierda ocupa el ancho.

**Alternativas descartadas:** pastel con etiquetas dentro de las porciones (ilegible en móvil); barras horizontales para el reparto (se confundiría con la franja de límites); gráfico con librería externa (el anillo SVG cabe en `ui` sin dependencias).

## Risks / Trade-offs

- **Coste de recalcular con muchos movimientos** → el cálculo es lineal y local; si crece, se puede filtrar por índice de fecha en la consulta del hook sin cambiar el dominio.
- **Panel vacío en el dashboard** → se mantiene visible con una invitación breve para que la función sea descubrible; el estado vacío no ocupa más que una fila.
- **Divisas y periodos mezclados** → los selectores evitan sumar importes incompatibles; el dominio nunca convierte.
- **Nueva tabla en sincronización** → la migración SQL es aditiva y la restauración conserva datos previos; se prueba el mapeo de ida y vuelta.
- **Duplicado percibido con «Próximas cuotas»** → la franja única y la cifra grande de margen separan el panel de las barras de progreso por plan.

## Migration Plan

1. Publicar la migración SQL aditiva; los dispositivos sin la tabla siguen funcionando en local.
2. Desplegar la app con `SCHEMA_VERSION` 6; Dexie crea `categories` y la siembra con el catálogo de fábrica sin tocar datos existentes.
3. Rollback: la app anterior ignora la tabla nueva; la migración remota puede quedarse porque no altera tablas existentes.
