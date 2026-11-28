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

Cada límite SHALL tener un periodo mensual, semanal o anual, mensual por defecto, y el límite SHALL aplicarse al periodo natural en curso según la fecha de negocio.

#### Scenario: Límite mensual

- **WHEN** un límite mensual está activo y se consulta el panel en cualquier día del mes
- **THEN** el gasto computado va del primer día del mes a hoy
- **AND** la cabecera del panel indica que el margen es del mes

#### Scenario: Cambio de periodo

- **WHEN** se edita un límite mensual y se cambia a anual
- **THEN** el gasto computado pasa a ir del 1 de enero a hoy y el panel muestra el margen del año

### Requirement: Cálculo del gasto y del margen

La aplicación SHALL calcular el gasto de un límite sumando los movimientos de tipo gasto de su categoría y divisa con fecha dentro del periodo natural en curso, hasta hoy, y SHALL obtener el margen restando ese gasto al importe del límite.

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

El dashboard SHALL mostrar bajo el desglose por categorías, en la columna izquierda, un panel «Límites de gasto» con una cifra grande de margen restante del periodo, una barra de uso por categoría y una lista de las categorías en riesgo o excedidas, ordenada de mayor a menor porcentaje gastado.

#### Scenario: Panel con límites

- **WHEN** existen límites en la divisa de referencia
- **THEN** el panel aparece bajo el desglose por categorías, en la columna izquierda, con la cabecera «Límites de gasto», el número de límites y la acción «Añadir límite»
- **AND** la cifra grande indica cuánto queda del total de límites del periodo
- **AND** la franja reparte el ancho en tramos iguales, uno por categoría con límite, cada uno teñido con el color de su categoría
- **AND** cada tramo se rellena según el porcentaje gastado de su límite y deja el pendiente en un tono suave del mismo color, de modo que toda categoría conserva su color aunque no tenga gasto
- **AND** el tramo de una categoría excedida se muestra lleno y la parte que supera su límite se pinta en rojo
- **AND** al pasar el ratón o enfocar un tramo se muestra su categoría, el gasto, el límite y el porcentaje
- **AND** la lista muestra primero las categorías en riesgo y excedidas y como máximo cuatro filas

#### Scenario: Más límites que filas

- **WHEN** hay más de cuatro límites en el periodo
- **THEN** el panel ofrece «Ver los N límites» y, al activarlo, muestra todas las filas sin cambiar de pantalla

#### Scenario: Sin límites

- **WHEN** no existe ningún límite
- **THEN** el panel muestra un estado vacío con una frase que invita a fijar el primero y la acción «Añadir límite»

#### Scenario: Todo excedido

- **WHEN** el gasto total supera la suma de los límites del periodo
- **THEN** la cifra grande muestra el importe pasado con signo negativo y el tono de peligro
- **AND** el resumen dice cuánto se ha superado el límite en porcentaje («has superado tu límite un 20 %»), no el porcentaje total gastado

### Requirement: Selección de periodo y divisa en el panel

El panel SHALL mostrar un selector de periodo cuando existan límites en más de un periodo y un selector de divisa cuando existan límites en más de una divisa, y SHALL recordar la última selección mientras la pantalla permanezca abierta.

#### Scenario: Varios periodos

- **WHEN** hay límites mensuales y anuales
- **THEN** el panel muestra las pestañas «Mensual» y «Anual» y solo agrega los límites del periodo activo
- **AND** sin pestañas, el panel no mezcla importes de periodos distintos

#### Scenario: Varias divisas

- **WHEN** hay límites en euros y en dólares
- **THEN** el panel muestra un selector de divisa y nunca suma importes de divisas distintas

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
