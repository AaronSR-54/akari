# producto/accesos-rapidos Specification

## Purpose

Ofrece desde el resumen los atajos más usados (nueva cuenta, importar) sin obligar a navegar por el shell ni a rebuscar enlaces a pie de otros paneles. En móvil, registrar un movimiento vive como acción central de la barra de navegación.

## Requirements

### Requirement: Panel de accesos rápidos

El dashboard SHALL mostrar unos «Accesos rápidos» en una fila sin caja que ocupa el ancho de su columna, con píldoras siempre expandidas (icono + etiqueta visible) que reparten ese ancho: dos en móvil y tres en escritorio. En escritorio la fila SHALL vivir solo en la columna derecha del hero, justo debajo del widget de balance/movimientos. La cabecera del resumen no repite esos atajos y MUST NOT incluir «Preguntas».

#### Scenario: Contenido del panel

- **WHEN** se abre el resumen con al menos una cuenta
- **THEN** en móvil la fila muestra dos píldoras con icono y etiqueta visible: `wallet` «Nueva cuenta» clara con borde y `upload` «Importar» clara con borde
- **AND** las dos ocupan todo el ancho del panel en una sola línea a 390 px de ancho
- **AND** «Nueva cuenta» abre el modal de alta de cuenta sin cambiar de ruta e «Importar» abre el modal de importación de movimientos
- **AND** en viewport de 768 px o más la fila muestra tres píldoras con este orden: `add` «Nuevo movimiento» (acento), `wallet` «Nueva cuenta» y `upload` «Importar» (claras con borde)
- **AND** «Nuevo movimiento» abre el modal global de alta de movimiento sin cambiar de ruta
- **AND** cada píldora expone su nombre a lectores de pantalla

#### Scenario: Sin acceso a preguntas

- **WHEN** se revisa la fila de accesos rápidos en cualquier ancho
- **THEN** no aparece ninguna píldora «Preguntas» ni ningún enlace a `/preguntas`
- **AND** cada destino de la fila abre su modal o su ruta sin duplicar otro atajo

#### Scenario: Nuevo movimiento abre el modal

- **WHEN** se pulsa la píldora «Nuevo movimiento» en escritorio
- **THEN** se abre el modal de alta sobre el resumen sin cambiar la URL
- **AND** al cerrarlo o guardar, el resumen sigue visible

#### Scenario: Alta desde el estado vacío

- **WHEN** el resumen se abre sin cuentas y se pulsa «Añadir cuenta»
- **THEN** se abre el mismo modal de alta de cuenta que en el panel de accesos
- **AND** al guardar, la nueva cuenta queda disponible y se puede abrir su detalle

### Requirement: Atajo central de nuevo movimiento en móvil

En viewport estrecho, la barra de navegación inferior SHALL mostrar «Añadir movimiento» como acción central destacada (botón circular elevado) que abre el modal de alta, de modo que cada destino aparece una sola vez entre barra y panel. En escritorio el atajo de «Nuevo movimiento» vive en la fila de accesos rápidos, fuera del hero.

#### Scenario: Acción central en móvil

- **WHEN** se abre la app en viewport estrecho
- **THEN** la barra inferior muestra el botón circular «Añadir movimiento» entre Movimientos y Grupos
- **AND** abre el modal de alta sobre la pantalla actual sin cambiar la URL
- **AND** el panel de accesos no repite ese destino en ese viewport

#### Scenario: Sin duplicar atajos

- **WHEN** se revisa el resumen con cuentas
- **THEN** la cabecera no muestra botones de acción
- **AND** cada destino aparece una sola vez en el resumen

#### Scenario: Posición en desktop

- **WHEN** se abre el resumen en escritorio
- **THEN** la fila de accesos rápidos vive solo en la columna derecha del hero, justo debajo del widget de balance/movimientos
- **AND** no ocupa una fila a todo el ancho ni aparece duplicada en la columna izquierda
- **AND** «Nuevo movimiento» abre el modal sin cambiar de ruta

#### Scenario: Posición en viewport estrecho

- **WHEN** el ancho disponible no permite mostrar dos columnas en el hero
- **THEN** la fila de accesos se apila después del grupo formado por la gráfica y el widget de balance/movimientos, y antes de cuentas

#### Scenario: Sin duplicar el acceso a preguntas

- **WHEN** se revisa cualquier variante de la navegación y el resumen
- **THEN** no existe ningún acceso a preguntas rápidas, ni en la barra ni en el panel de accesos
- **AND** el panel de movimientos conserva su enlace «Ver todos» hacia `/movimientos`

#### Scenario: Estado vacío

- **WHEN** el resumen se abre sin cuentas activas
- **THEN** el hero muestra el estado vacío existente y no el panel de accesos

