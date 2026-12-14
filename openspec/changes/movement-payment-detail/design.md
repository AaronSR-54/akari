# Design

## Context

Ver `proposal.md` para la motivación. El punto de partida:

- `movement-detail.tsx` usa un hero con acciones, un calendario simple en el rail y una tarjeta con dos rejillas de `DetailField`, la lista «Ese día» y la nota. `useDetailColumnsHeight` sincroniza el alto del rail con la columna principal.
- `recurrence-detail.tsx` usa `PaymentCalendar` en el rail y una tarjeta con una rejilla de `DetailField`, un `Banner` de pausa y una franja de próximo pago. Las acciones viven en la cabecera; el diálogo de edición (`RecurrenceDialog`) solo guarda campos, no finaliza.
- `installment-detail.tsx` se queda intacto; su estructura sirve de referencia, pero no se modifica.
- `SlidingTabs`, `DetailField`, `InfoRow`, `DetailColumns`, `CalendarPanel`, `useAnimatedHeight` y `useDetailColumnsHeight` ya existen. `useRecurrenceDetail` solo devuelve la recurrencia, su cuenta y sus movimientos; no trae los demás pagos del día.

Restricciones: tokens como única fuente de color/espaciado/tipografía, sin valores literales; el detalle de plazos no se toca; no hay cambios de modelo, sincronización ni migraciones.

## Goals / Non-Goals

**Goals:**

- Dar a Movimiento y Recurrente una jerarquía común: cabecera breve, ancla de resumen, identidad, selector de contenido y rail con calendario y acciones.
- Reutilizar los componentes publicados y añadir solo el patrón local mínimo para las pestañas y su altura.
- Mostrar contexto útil sin inventar datos: historial enlazado, otros pagos del día y presupuesto por categoría.
- Mantener el comportamiento actual de edición, borrado, pago, pausa y calendario.

**Non-Goals:**

- Cambiar el detalle de un pago a plazos, su modal o su calendario.
- Añadir rutas nuevas, filtros nuevos en Movimientos o cambiar el modelo de datos.
- Sincronizar el estado de la pestaña activa en la URL o entre sesiones.
- Rediseñar las listas de Movimientos o Pagos.

## Decisions

### 1. Estructura de la pantalla: hero + ancla + identidad + selector

La tarjeta principal se ordena siempre igual: ancla de resumen, fila de identidad, selector y contenido. El calendario y las acciones viven en el rail de `DetailColumns` (7/13), que ya comparten las pantallas de detalle. Alternativa descartada: mantener el rail a la derecha o mover el calendario a la tarjeta; rompe la coherencia con Plazos y con el resto de detalles.

En móvil, `DetailColumns` apila el rail primero, así que las acciones y el calendario quedan arriba y el ancla aparece después. Es el orden que ya usa la app y evita un salto de contexto.

### 2. Ancla de resumen sin componente nuevo

El ancla es una composición local sobre `accent/soft`, sin borde, con cifras tabulares:

- **Movimiento**: tres celdas `saldo antes → movimiento → saldo después`; la celda central usa `surface/default` para separarse del fondo.
- **Recurrente**: próximo pago, fecha, cuenta, estado y CTA; en pausa, el CTA desaparece y el estado pasa a «En pausa» con acción de reanudar en el rail.

No se crea un primitivo nuevo: es una composición de `Card`/`div` con tokens y `Amount`/`formatMinor`. Se documenta como patrón en `ui-design-system.md`. Alternativa descartada: reutilizar la franja hundida al pie de Plazos; el usuario pidió que el dato importante suba y sea lo primero que se lee.

### 3. Identidad en una fila de hasta cuatro bloques

Se reutiliza `DetailField` en una rejilla `grid-cols-2 md:grid-cols-4`. Movimiento muestra cuenta, fecha, tipo y categoría; Recurrente, cuenta, categoría, tipo y frecuencia. La rejilla de tres columnas deja de ser el máximo para la identidad; el resto del contenido no usa bloques hundidos. Alternativa descartada: mantener la nube de chips actual; era la parte más densa.

### 4. Selector de contenido con `SlidingTabs` y un patrón local `DetailTabs`

Se usa el único control segmentado publicado (`SlidingTabs`), con `size="sm"` cuando hay cuatro opciones. Para no repetir en dos pantallas la lógica de paneles y altura, se añade `apps/web/src/components/detail-tabs.tsx`:

- Recibe `options`, `value`, `onChange`, `ariaLabel` y el contenido de la pestaña activa.
- Renderiza `SlidingTabs` y un contenedor con `data-animated-height` + `useAnimatedHeight`, igual que el calendario de pagos.
- El panel activo lleva `role="tabpanel"` y etiqueta accesible; `SlidingTabs` ya gestiona teclado, `aria-selected` y foco.
- El estado de la pestaña vive en cada pantalla; no se persiste.

Pestañas por pantalla:

- Movimiento: Datos, Historial (solo con recurrencia o plan), Contexto, Ese día (solo con más movimientos).
- Recurrente: Datos, Historial, Ese día (solo con otros pagos), Presupuesto (siempre; vacío si no hay límite).

Alternativas descartadas: pestañas propias (duplican `SlidingTabs` y su accesibilidad) y rutas hijas (el detalle es una sola página y no necesita URL por pestaña).

### 5. Historial del movimiento y de la recurrencia

- **Movimiento**: un helper puro en `lib/movement-detail.ts` construye la lista a partir de la recurrencia enlazada o del plan enlazado. Para recurrencias usa los movimientos ya cargados; para planes usa `installmentAmounts`/`installmentDueDate` y las cuotas pagadas. Muestra los últimos pagos/cuotas y enlaza al elemento. Si no hay vínculo, la pestaña no se ofrece.
- **Recurrente**: reutiliza `registered` y `registeredTotal` de `buildRecurrenceDetailView`. Muestra el total, el recuento y los últimos pagos; «Ver todos» expande la lista en la propia pestaña, sin ruta nueva. Alternativa descartada: crear `/movimientos?recurrencia=...`; añade alcance y no es necesario para consultar el historial.

### 6. Otros pagos del día en una recurrencia

Se añade un helper puro en `lib/recurrence-detail.ts`:

- Recibe la recurrencia actual, las recurrencias y los planes de la misma cuenta, y la fecha del próximo pago.
- Para cada recurrencia, calcula si tiene una ocurrencia en esa fecha avanzando desde `nextDate` con `addFrequency`, respetando `endDate` y `paused`; para cada plan, compara las fechas de `installmentDueDate`.
- Excluye la recurrencia actual por id y deduplica por id de entrada; filtra por la misma divisa; devuelve las entradas y el total sin convertir.
- Si no hay otras entradas, la pestaña no se muestra.

`useRecurrenceDetail` se mantiene como está: la pantalla usa `useRecurrences(accountId)` y `useInstallments(accountId)`, que ya existen y comparten caché, para obtener los demás pagos de la cuenta. Alternativa descartada: ampliar el hook de detalle con más consultas y duplicar datos que otros hooks ya ofrecen.

### 7. Presupuesto de la recurrencia

Se reutiliza `useCategoryBudgets('month')` para el estado del límite y `useMovements()` para el gasto del mes anterior, con un helper puro que filtra por categoría, divisa y mes. Si no hay límite, la pestaña muestra un estado vacío con acceso a crear el límite. Si no hay datos del mes anterior, se indica explícitamente en lugar de mostrar cero. No se convierten divisas. Alternativa descartada: añadir un hook nuevo de presupuestos por categoría; los datos ya existen y el cálculo es local.

### 8. Acciones en el rail y finalización dentro de la edición

- **Movimiento**: la fila de acciones sobre el calendario conserva Editar y Eliminar. Editar abre la modal actual; Eliminar mantiene la confirmación en la página y el deshacer. El borrado del diálogo sigue existiendo, pero no se elimina el atajo.
- **Recurrente**: la fila muestra Editar y Pausar/Reanudar. `Pausar` sigue siendo una acción rápida porque es reversible y frecuente; `Finalizar` se mueve a la modal de edición.
- `RecurrenceDialog` recibe `onFinish`; el pie muestra «Finalizar recurrencia» como acción terciaria a la izquierda y «Guardar cambios» a la derecha. Al pulsarla, cierra la modal y abre la confirmación existente (`confirmDelete`) del detalle. No se duplica el modal de confirmación.
- `PaymentCalendar` recibe un slot opcional `actions` que se renderiza dentro de su tarjeta, encima de la cabecera y las pestañas. Plazos no lo usa; Recurrente pasa la fila de acciones. Movimiento compone su propia tarjeta con el mismo orden.
- Se retira el `Banner` de pausa: el ancla y el rail ya comunican el estado; el texto explicativo se resume en la pista del ancla. Alternativa descartada: mantener el banner y el ancla; duplicaba el mensaje y empujaba el contenido.

### 9. Altura, scroll y foco

- Movimiento: se añade la pestaña activa al `resetKey` de `useDetailColumnsHeight` para recalcular el alto disponible. Al cambiar de pestaña se devuelve el scroll interno de la tarjeta al inicio.
- Recurrente: `DetailTabs` anima el alto con `useAnimatedHeight`; con `prefers-reduced-motion`, la transición es cero y el contenido aparece en su sitio.
- El foco se mantiene en el selector al cambiar de pestaña; el panel activo se anuncia con su etiqueta. No se atrapa el foco porque no hay overlay.

### 10. Datos, pruebas y documentación

- No hay cambios en `packages/domain` ni en `packages/data`; los helpers nuevos son de presentación y se prueban con Vitest.
- Se actualizan `e2e/movement-detail.spec.ts` y la parte de recurrencia de `e2e/payments.spec.ts`: ancla, identidad, pestañas, historial, otros pagos, presupuesto, acciones en el rail y finalización desde Editar.
- `docs/desarrollo/ui-design-system.md`: se sustituye la decisión de bloques hundidos por la gramática ancla/identidad/filas, se documenta `DetailTabs` como patrón de `apps/web` y se anota el uso de `accent/soft` como ancla. No se crean exports nuevos en `packages/ui`, así que el catálogo no cambia de nivel.

## Risks / Trade-offs

- **Pestañas condicionales** → pueden cambiar el número de opciones entre entidades. Mitigación: orden fijo y ocultar solo las vacías; la primera pestaña siempre es Datos.
- **«Ese día» en recurrentes** → requiere cargar recurrencias y planes de la cuenta. Mitigación: helper puro con búsqueda directa por fecha, sin generar 24 meses, y prueba unitaria con varias frecuencias, fin de recurrencia y pausa.
- **Cambio de alto al cambiar de pestaña** → puede hacer saltar el rail. Mitigación: `DetailTabs` con `useAnimatedHeight`, reset de `useDetailColumnsHeight` en Movimiento y `prefers-reduced-motion`.
- **Cuatro pestañas en móvil** → etiquetas ajustadas. Mitigación: `size="sm"`, etiquetas cortas («Datos», «Historial», «Ese día», «Presupuesto») y prueba a 360 px.
- **Ancla grande en `accent/soft`** → riesgo de contraste o de competir con estados. Mitigación: sin borde, texto principal y prueba en claro/oscuro; si no funciona, el diseño alternativo es la barra de acento sobre hundido.
- **Finalizar dentro de Editar** → un paso más para una acción destructiva. Mitigación: etiqueta explícita, acción terciaria y la confirmación existente; Pausar sigue a un clic.
- **Movimiento con scroll interno y pestañas** → el contenido puede quedar desplazado. Mitigación: resetear el scroll al cambiar de pestaña y reiniciar el alto de columnas.

## Migration Plan

No hay migración de datos ni cambios de esquema. El despliegue es solo de interfaz: se puede revertir el change sin tocar IndexedDB ni Supabase. No hay feature flag ni convivencia de versiones. Las entidades existentes (movimientos, recurrentes, planes y presupuestos) se leen igual; los helpers nuevos son cálculos de presentación.

## Open Questions

Ninguna. La elección del ancla en `accent/soft` está aprobada; el acabado alternativo con barra de acento queda como riesgo visual, no como decisión pendiente.
