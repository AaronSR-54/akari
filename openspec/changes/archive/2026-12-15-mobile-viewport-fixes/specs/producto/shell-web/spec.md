# Spec Delta

## ADDED Requirements

### Requirement: Pantalla de carga sin scroll en móvil

La pantalla de carga a pantalla completa SHALL quedar fijada al viewport, sin generar scroll vertical ni horizontal, en cualquier ancho desde 320 px, tanto en el arranque del shell como mientras se abre el espacio local. La marca animada MUST NOT desbordar el ancho visible y el documento MUST NOT desplazarse mientras la pantalla de carga esté visible.

#### Scenario: Pantalla de carga a pantalla completa

- **WHEN** la pantalla de carga a pantalla completa está visible en un viewport móvil
- **THEN** el documento no tiene altura ni anchura desplazable (`scrollHeight <= clientHeight` y `scrollWidth <= clientWidth`)
- **AND** la marca animada permanece centrada dentro del viewport sin recortarse ni provocar scroll horizontal

#### Scenario: Arranque y gate del espacio local

- **WHEN** la aplicación arranca o el espacio local aún se está abriendo y se muestra la pantalla de carga a pantalla completa
- **THEN** el fondo no se puede desplazar ni rebotar y la capa ocupa exactamente el viewport visible

### Requirement: Adaptación del shell al teclado virtual en móvil

En el breakpoint móvil, cuando aparece el teclado virtual, el shell SHALL adaptar el área de contenido y las capas fijas al viewport visual para que el campo enfocado siga visible y operativo. Al cerrarse el teclado SHALL restaurarse la disposición original sin saltos ni pérdida de scroll.

#### Scenario: Teclado abierto con un campo enfocado

- **WHEN** la persona enfoca un campo de texto en móvil y se abre el teclado virtual
- **THEN** el contenido y las hojas o diálogos fijos se redimensionan o desplazan al viewport visible
- **AND** el campo enfocado permanece visible por encima del teclado y no queda bajo la cabecera ni la barra inferior flotante

#### Scenario: Teclado cerrado

- **WHEN** el teclado virtual se cierra
- **THEN** el contenido recupera el alto completo del viewport y las capas fijas vuelven a su posición de reposo

#### Scenario: Foco sin teclado

- **WHEN** un campo recibe el foco y el navegador desplaza la página para mostrarlo
- **THEN** el campo queda fuera de las zonas cubiertas por la cabecera fija y la barra inferior flotante
