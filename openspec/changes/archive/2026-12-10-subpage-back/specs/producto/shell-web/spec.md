# Spec Delta

## ADDED Requirements

### Requirement: Vuelta desde las subpáginas

Las subpáginas SHALL ofrecer una vuelta plana a su ruta padre conocida. En móvil ocupa el hueco de la marca y sustituye al logo; en escritorio con navegación lateral va delante del título de `DesktopHeader`. SHALL medir al menos 44×44 px, MUST NOT añadir altura ni una fila y SHALL seguir visible al hacer scroll en móvil. Las páginas principales MUST NOT mostrarla y conservan el logo. SHALL ser un enlace, MUST NOT depender del historial y SHALL anunciarse como «Volver a {sección}».

#### Scenario: Detalle de movimiento en móvil

- **WHEN** la persona abre `/movimientos/<id>` en un ancho de móvil
- **THEN** la barra superior muestra un botón volver plano de 44 px en el hueco del logo y el logo no aparece
- **AND** el botón se anuncia como «Volver a Movimientos» y enlaza a `/movimientos`
- **AND** el título de la página sigue visible en el contenido

#### Scenario: Vuelta al resumen desde una cuenta

- **WHEN** la persona abre el detalle de una cuenta
- **THEN** la vuelta enlaza a `/` y se anuncia como «Volver al resumen»

#### Scenario: Vuelta a la cuenta desde su edición

- **WHEN** la persona abre `/cuentas/<id>/editar`
- **THEN** la vuelta enlaza a `/cuentas/<id>` y se anuncia como «Volver a la cuenta»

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
