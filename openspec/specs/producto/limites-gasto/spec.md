# producto/limites-gasto Specification

## Purpose

Permite fijar un techo de gasto por categoría y periodo, y muestra cuánto margen queda para que la persona usuaria anticipe el exceso antes de que ocurra, tanto en el dashboard como en cualquier otra pantalla que reutilice el panel.

## Requirements

### Requirement: Alta de un límite por categoría

La aplicación SHALL permitir crear un límite desde un modal con categoría, importe, periodo y divisa, SHALL validar que el importe sea mayor que cero y que no exista ya un límite para esa categoría y divisa, y SHALL confirmar el alta sin abandonar la pantalla de origen.

#### Scenario: Alta correcta

- **WHEN** se abre «Añadir límite» desde el panel y se elige la categoría «Ocio», un importe de 400,00 € y periodo mensual
- **THEN** el modal se cierra, el panel incorpora la categoría y aparece un aviso de que el límite se ha creado
- **AND** el foco vuelve al control que abrió el modal

#### Scenario: Importe inválido

- **WHEN** se intenta guardar un límite con importe cero o vacío
- **THEN** el campo muestra un error en texto, el modal permanece abierto y el foco va al campo de importe

#### Scenario: Categoría duplicada

- **WHEN** se intenta crear un límite para una categoría y divisa que ya tienen límite
- **THEN** se muestra un error que lo explica y no se crea un segundo límite

### Requirement: Periodo configurable del límite

Cada límite SHALL definirse con un periodo semanal, mensual o anual, mensual por defecto, que actúa como unidad de su importe. El panel de límites SHALL convertir ese importe al periodo elegido en el filtro global del panel de estadísticas y SHALL compararlo con el gasto del mismo periodo. La conversión SHALL ser proporcional: un mensual equivale a doce anuales y a 52/12 semanales.

#### Scenario: Límite mensual

- **WHEN** un límite mensual está activo y el filtro global está en «Mes»
- **THEN** el límite se muestra con su importe mensual sin conversión
- **AND** el gasto computado va del primer día del mes a hoy

#### Scenario: Cambio de periodo

- **WHEN** el filtro global pasa a «Semana»
- **THEN** el importe del límite mensual se convierte a su equivalente semanal
- **AND** el gasto computado pasa a ser el de la semana en curso

#### Scenario: Límite anual visto en el mes

- **WHEN** existe un límite anual y el filtro global está en «Mes»
- **THEN** su importe se muestra dividido entre doce
- **AND** el gasto comparado es el del mes en curso, no el del año

### Requirement: Cálculo del gasto y del margen

La aplicación SHALL calcular el gasto de un límite sumando los movimientos de tipo gasto de su categoría y divisa con fecha dentro del periodo elegido en el filtro global, hasta hoy, y SHALL obtener el margen restando ese gasto al importe del límite ya convertido a ese periodo.

#### Scenario: Gasto dentro del periodo

- **WHEN** existen gastos de la categoría dentro del periodo y de la misma divisa
- **THEN** se suman todos, incluidas las cuentas archivadas, sin convertir importes de otras divisas
- **AND** los ingresos de esa categoría no reducen el gasto computado

#### Scenario: Movimientos futuros

- **WHEN** un movimiento de la categoría tiene fecha posterior a hoy
- **THEN** no se incluye en el gasto computado

### Requirement: Estado del límite

Cada límite SHALL mostrar su estado como dentro del límite, en riesgo o excedido según el porcentaje gastado, y SHALL comunicarlo con texto y no solo con color.

#### Scenario: Umbrales de estado

- **WHEN** el gasto es inferior al 80 % del límite
- **THEN** el estado es «Dentro del límite»
- **WHEN** el gasto está entre el 80 % y el 100 %
- **THEN** el estado es «En riesgo»
- **WHEN** el gasto alcanza o supera el 100 %
- **THEN** el estado es «Excedido» y el margen se muestra como importe pasado en negativo

#### Scenario: Límite excedido

- **WHEN** la categoría «Ocio» ha gastado 430,00 € con un límite de 400,00 €
- **THEN** la fila muestra 430,00 € de 400,00 €, un margen de −30,00 € y el estado «Excedido»
- **AND** la fila resume el exceso con «superado un 8 %», la diferencia sobre el límite y no el porcentaje total gastado; cuando queda margen, dice «queda un 77 %»

### Requirement: Panel de límites en el dashboard

El panel de límites SHALL ser la segunda vista del panel de estadísticas del resumen, con un resumen global, un card de la categoría enfocada con su barra y una fila de chips con una categoría por límite y su punto de color. SHALL ordenar las categorías de peor a mejor por estado y porcentaje gastado, SHALL enfocar por defecto la peor, SHALL mantener el foco al cambiar de periodo y SHALL acotar los chips visibles para que el panel no crezca con el número de límites; el resto SHALL consultarse en una hoja con todos los límites. La fila de chips MUST NOT envolver: SHALL mostrar las categorías que quepan en el ancho real disponible de la fila, con las etiquetas truncadas, incluir siempre la de la categoría enfocada y mantener visible el chip «+N» al final cuando haya más límites. SHALL compartir con las demás vistas el filtro de periodo y la navegación horizontal, y MUST NOT mostrar un selector de periodo propio.

#### Scenario: Panel con límites

- **WHEN** existen límites en la divisa de referencia
- **THEN** la vista muestra la cabecera «Límites de gasto» y, debajo, el resumen global con la acción «Añadir límite»
- **AND** el resumen global muestra la etiqueta «Te has pasado» o «Te quedan», la cifra grande del margen o el exceso y una línea con el límite sumado y el porcentaje usado en cursiva
- **AND** el card de la categoría enfocada muestra su punto de color, su nombre, la acción «Editar», la cifra grande de su margen o exceso y una línea con su límite y su porcentaje en cursiva
- **AND** la barra de la categoría va al pie del card, pintada con su color, y el card ocupa todo el alto restante de la vista por debajo del resumen
- **AND** los chips listan una categoría por límite con su punto de color y solo su nombre, con el color de su estado en el texto, ordenados de peor a mejor
- **AND** el chip de la categoría enfocada aparece marcado y el panel no repite la franja de tramos iguales ni filas de detalle para el resto

#### Scenario: Cambio de foco

- **WHEN** se pulsa el chip de otra categoría
- **THEN** el card y su barra pasan a esa categoría y el resumen global se mantiene
- **AND** el chip pulsado queda marcado y el resto no
- **AND** el cambio se anuncia a los lectores de pantalla a través de la etiqueta de la barra

#### Scenario: Más límites que filas

- **WHEN** hay más límites que chips que caben en el ancho actual de la fila
- **THEN** la fila muestra las categorías que caben en ese ancho, en orden de peor a mejor, incluye siempre la enfocada y resume el resto en un chip «+N»
- **AND** al ensanchar la pantalla caben más categorías y al estrecharla caben menos, sin cambiar de fila
- **AND** al pulsar «+N» se abre una hoja con todos los límites ordenados y su detalle
- **AND** el panel conserva su altura y no expande filas en línea

#### Scenario: Chips en una sola línea en móvil

- **WHEN** la vista de límites se muestra a 320 px o 390 px de ancho con varias categorías
- **THEN** los chips ocupan una sola línea, sin envolver a una segunda
- **AND** las etiquetas que no caben se truncan y el chip «+N» sigue visible al final de la fila
- **AND** el resumen global y el card de la categoría enfocada no cambian de alto por ello

#### Scenario: Estados y umbrales

- **WHEN** el gasto de una categoría es menor que el 80 % de su límite
- **THEN** su estado es «Dentro» y se muestra en verde
- **WHEN** el gasto está entre el 80 % y el 99 %
- **THEN** su estado es «En riesgo» (cerca del límite) y se muestra en naranja
- **WHEN** el gasto alcanza o supera el 100 %
- **THEN** su estado es «Excedido» y se muestra en rojo
- **AND** la barra de la categoría enfocada rellena todo el ancho y pinta en rojo el tramo que supera el 100 %

#### Scenario: Sin límites

- **WHEN** no existe ningún límite
- **THEN** la vista muestra un estado vacío con una frase que invita a fijar el primero y la acción «Añadir límite»

#### Scenario: Todo excedido

- **WHEN** el gasto total supera la suma de los límites del periodo
- **THEN** el resumen global muestra «Te has pasado» y su línea con el exceso y el porcentaje, con el tono de peligro
- **AND** el card enfoca la categoría con mayor porcentaje gastado

### Requirement: Selección de periodo y divisa en el panel

El panel de límites SHALL mostrar un selector de divisa cuando existan límites en más de una divisa y SHALL recordar la última selección mientras la pantalla permanezca abierta. El periodo MUST NOT elegirse dentro del panel: lo fija el filtro global del panel de estadísticas.

#### Scenario: Varias divisas

- **WHEN** hay límites en euros y en dólares
- **THEN** el panel muestra un selector de divisa y nunca suma importes de divisas distintas

#### Scenario: Sin selector de periodo

- **WHEN** se revisa la vista de límites
- **THEN** no hay pestañas ni control de periodo propios
- **AND** el periodo mostrado es siempre el del filtro global de estadísticas

#### Scenario: Varios periodos

- **WHEN** existen límites semanales, mensuales y anuales a la vez
- **THEN** todos se convierten al periodo elegido antes de sumarse
- **AND** el panel no mezcla importes sin convertir

### Requirement: Variante compacta reutilizable

El panel SHALL ofrecer una variante compacta con la cifra de margen y la franja, sin lista de filas ni acciones, para reutilizarla en otras pantallas que necesiten el resumen sin el detalle.

#### Scenario: Reutilización compacta

- **WHEN** otra pantalla inserta el panel en variante compacta
- **THEN** muestra la cifra de margen, la franja y el estado del conjunto
- **AND** no muestra filas, pestañas, estado vacío ni la acción de añadir

### Requirement: Edición y borrado de un límite

La aplicación SHALL permitir editar un límite existente desde su fila y borrarlo desde el mismo modal, con una confirmación explícita y un aviso posterior.

#### Scenario: Edición

- **WHEN** se selecciona una fila del panel y se cambia su importe
- **THEN** el panel recalcula el margen y el estado de esa categoría al guardar

#### Scenario: Borrado

- **WHEN** se pulsa «Eliminar» en el modal de edición
- **THEN** se pide confirmación dentro del modal
- **AND** al confirmar, la categoría desaparece del panel y se muestra un aviso de que el límite se ha eliminado

