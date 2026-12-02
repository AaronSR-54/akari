# Design

## Context

Ver `proposal.md` para la motivación. Hoy `StatePage` es un bloque compacto (`mx-auto`, `max-w-state` de 420 px, `py-10`) que sirve tanto para un vacío de pantalla como para un aviso dentro de una tarjeta. Las pantallas de lista lo colocan sin un contenedor común: Movimientos lo sobrescribe con anchos y alturas de viewport escritos a mano (`lg:min-h-[calc(100vh-194px)]`), Pagos lo deja arriba de la columna derecha y Grupos/Preguntas lo centran como tarjeta. El shell ya limita el alto de `main` con `flex-1` y scroll propio, y las pantallas de dos columnas usan un grid con la columna izquierda sticky y `items-start`.

## Goals / Non-Goals

**Goals:**

- Un único contrato visual para los vacíos de pantalla, sin duplicar estilos por ruta.
- Que el panel de la derecha termine a la altura de la columna izquierda en Movimientos y Pagos sin números de viewport.
- Mantener intactos los vacíos que son parte de una tarjeta o micro-panel.

**Non-Goals:**

- No se cambian textos, iconos ni acciones de los estados vacíos existentes.
- No se toca el estado vacío de «Últimos movimientos» del Resumen.
- No se rediseñan las tarjetas que contienen estados compactos.
- No se añaden tokens nuevos de color ni tipografía.

## Decisions

### API de `StatePage`

- Se añade `layout?: 'inline' | 'panel'` con valor por defecto `inline`, de modo que ninguna llamada existente cambie sin optar explícitamente.
- `inline` mantiene el bloque actual (`mx-auto`, `max-w-state`, borde y fondo).
- `panel` añade ancho completo (`mx-0 w-full max-w-none`), contenido centrado y una altura mínima de `20rem`, equivalente al alto mínimo del calendario de referencia. El borde y el fondo del componente se conservan. En las pantallas de dos columnas el panel crece con `flex-1` hasta igualar la columna izquierda.
- Alternativa considerada: hacer que todas las llamadas sean panel por defecto. Se descarta porque los vacíos dentro de tarjetas (liquidación, gastos del grupo, últimos movimientos de una cuenta) quedarían sobredimensionados.

### Ajuste a la columna de referencia

- En Movimientos y Pagos la columna derecha pasa a `lg:flex lg:flex-col lg:self-stretch`; con ello la fila del grid mide lo que mide la columna izquierda aunque el grid tenga `items-start`, y el panel con `flex-1` la llena.
- En Movimientos se conserva el margen superior que alinea el panel con el calendario, pero se eliminan los `min-h-[calc(100vh-…)]` escritos a mano.
- Alternativa considerada: mantener alturas calculadas con `100vh`. Se descarta porque depende del header, del modo de shell y del viewport, y produce recortes como el actual.
- En pantallas de una columna (Grupos, Preguntas, Resumen sin cuentas) el panel usa solo su altura mínima y ancho completo, sin contenedores de altura artificial.

### Uso por pantalla

- `panel`: Movimientos, Pagos, Grupos, Preguntas rápidas, Resumen sin cuentas, error de almacenamiento del shell y avisos de «no existe» de cuenta, grupo, recurrencia y pago a plazos.
- `inline`: últimos movimientos del Resumen (excepción pedida) y del detalle de cuenta, liquidación y gastos del grupo, panel de avisos, resultados de búsqueda, desglose de categorías, límites y etiquetas de gráficas.

### Pruebas

- Prueba unitaria de `StatePage` que verifique que `panel` ocupa todo el ancho disponible y que `inline` conserva el ancho máximo.
- E2E nuevo de estados vacíos que mida en escritorio que el panel de Movimientos y Pagos termina a la altura de su columna izquierda, que Grupos y Preguntas usan ancho completo y que el panel de «Últimos movimientos» del Resumen sigue compacto.

## Risks / Trade-offs

- [El panel puede crecer demasiado si la columna izquierda es muy alta] → La altura se hereda de la fila del grid, no del viewport; el scroll sigue en `main` y el panel no se recorta.
- [El ancho completo en Preguntas deja un panel muy ancho bajo tarjetas ya existentes] → Es el mismo lenguaje que Movimientos y se valida con capturas antes de cerrar el change.
- [Cambiar la disposición puede alterar pruebas que asumen la tarjeta estrecha] → Los tests actuales comprueban textos y roles, no medidas; se añade cobertura específica de la nueva disposición.
- [La altura mínima fija puede no coincidir con el calendario en todos los breakpoints] → En dos columnas manda el stretch; la altura mínima solo actúa en pantallas de una columna y en móvil.

## Migration Plan

- Sin migraciones de datos ni cambios de rutas. El cambio es visual y se puede revertir restaurando `layout` a `inline` en las llamadas afectadas.
