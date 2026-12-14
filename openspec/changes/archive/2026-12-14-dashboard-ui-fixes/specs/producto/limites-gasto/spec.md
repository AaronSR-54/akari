# Spec Delta

## MODIFIED Requirements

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
