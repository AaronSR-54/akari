# Spec Delta

## MODIFIED Requirements

### Requirement: Destino activo de las rutas de cuenta

La ruta `/cuentas/{id}` SHALL mostrar «Resumen» como destino activo de la navegación principal en todas sus variantes, sin un destino propio de cuentas. Ningún otro destino SHALL quedar activo en esa ruta. La edición y el borrado de una cuenta SHALL ocurrir en un modal sobre el detalle, sin cambiar de ruta.

#### Scenario: Detalle de una cuenta

- **WHEN** la persona abre el detalle de una cuenta
- **THEN** «Resumen» aparece como destino activo con `aria-current`
- **AND** no existe un destino de cuentas que pueda quedar activo

#### Scenario: Edición de una cuenta

- **WHEN** la persona abre la edición de una cuenta desde el detalle
- **THEN** el modal se abre sin cambiar la ruta y «Resumen» sigue siendo el destino activo

#### Scenario: Mismo destino en todas las variantes

- **WHEN** se compara el estado activo de la sidebar, la cabecera superior y la barra inferior móvil con una ruta de cuenta abierta
- **THEN** las cuatro variantes marcan «Resumen» como activo

#### Scenario: Rutas sin destino propio

- **WHEN** la persona abre una ruta que no pertenece a ningún destino, como `/ajustes` o `/preguntas`
- **THEN** ningún destino aparece como activo
- **AND** la navegación sigue visible y operable

### Requirement: Vuelta desde las subpáginas

Las subpáginas SHALL ofrecer una vuelta a su ruta padre conocida. En móvil ocupa el hueco de la marca y sustituye al logo; en escritorio con navegación lateral va delante del título de `DesktopHeader`. SHALL medir al menos 44×44 px, MUST NOT añadir altura ni una fila y SHALL seguir visible al hacer scroll en móvil. En reposo SHALL ser plana, sin fondo ni borde; al desplazar la página SHALL aparecer una burbuja redonda con el mismo tratamiento que la píldora de acciones sobre el mismo hueco, sin cambiar el tamaño ni la posición del control ni la altura de la cabecera. Las páginas principales MUST NOT mostrarla y conservan el logo. SHALL ser un enlace, MUST NOT depender del historial y SHALL anunciarse como «Volver a {sección}».

#### Scenario: Detalle de movimiento en móvil

- **WHEN** la persona abre `/movimientos/<id>` en un ancho de móvil
- **THEN** la barra superior muestra una vuelta de 44 px en el hueco del logo y el logo no aparece
- **AND** el botón se anuncia como «Volver a Movimientos» y enlaza a `/movimientos`
- **AND** el título de la página sigue visible en el contenido

#### Scenario: Vuelta en burbuja al hacer scroll

- **WHEN** la persona desplaza el contenido de una subpágina en móvil
- **THEN** aparece una burbuja redonda con fondo, sombra y desenfoque sobre el mismo hueco de la vuelta, con el tratamiento de la píldora de buscar y avisos
- **AND** el control conserva tamaño, posición y centro vertical, así que el chevron no salta, y la cabecera no cambia de altura ni de posición
- **AND** al volver al inicio la vuelta recupera su estado plano

#### Scenario: Vuelta al resumen desde una cuenta

- **WHEN** la persona abre el detalle de una cuenta
- **THEN** la vuelta enlaza a `/` y se anuncia como «Volver al resumen»

#### Scenario: Vuelta a la cuenta desde su edición

- **WHEN** la persona abre la edición de una cuenta desde su detalle
- **THEN** la ruta sigue siendo la del detalle y la vuelta conserva el enlace a `/` anunciándose como «Volver al resumen»

#### Scenario: Vuelta a grupos y pagos

- **WHEN** la persona abre el detalle de un grupo, de una cuota o de una recurrencia
- **THEN** la vuelta enlaza a `/grupos` en el grupo y a `/pagos` en la cuota o la recurrencia
- **AND** la etiqueta accesible nombra la sección de destino

#### Scenario: Páginas principales sin vuelta

- **WHEN** la persona abre `/`, `/movimientos`, `/grupos`, `/pagos` o `/ajustes`
- **THEN** no aparece el botón volver
- **AND** el logo sigue visible en la barra superior móvil y en la navegación

#### Scenario: Planificación sin vuelta

- **WHEN** la persona abre `/pagos/planificacion`
- **THEN** no aparece el botón volver y el selector de vistas de Pagos conserva el contexto

#### Scenario: Vuelta visible al hacer scroll

- **WHEN** la persona desplaza una subpágina en móvil
- **THEN** el botón volver permanece visible y operable aunque el logo se hubiera desvanecido en una página principal

#### Scenario: Vuelta en escritorio sin duplicar el título

- **WHEN** la persona abre una subpágina con la navegación lateral en escritorio
- **THEN** el botón volver aparece delante del título en `DesktopHeader`
- **AND** existe un único `h1` visible con el título de la pantalla

#### Scenario: Enlace directo y recarga

- **WHEN** la persona abre directamente o recarga una subpágina sin historial previo
- **THEN** la vuelta lleva a la ruta padre conocida y no sale de la aplicación
