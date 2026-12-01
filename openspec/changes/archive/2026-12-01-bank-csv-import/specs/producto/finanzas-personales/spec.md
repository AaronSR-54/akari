# Spec Delta

## ADDED Requirements

### Requirement: Pago de recurrencia idempotente

La aplicación SHALL impedir que el mismo pago de una recurrencia se registre dos veces para la misma fecha. Un segundo registro MUST devolver el movimiento ya creado y MUST NOT volver a avanzar la próxima fecha.

#### Scenario: Doble registro del mismo pago

- **WHEN** se registra el pago de una recurrencia dos veces con la misma fecha
- **THEN** solo existe un movimiento asociado a esa recurrencia y fecha
- **AND** la próxima fecha de la recurrencia avanza una sola vez

## MODIFIED Requirements

### Requirement: Resumen coherente con el periodo

La cabecera del listado SHALL mostrar un saldo dinámico: el saldo agregado de las cuentas activas incluidas en el total cuando no hay filtro de cuenta, y el saldo de la cuenta filtrada cuando lo haya. El importe del saldo SHALL NOT mostrar signo explícito ni en el agregado ni al filtrar por cuenta. En todos los anchos, bajo el importe SHALL mostrar un desplegable de cuenta que diga «Todas las cuentas» o el nombre de la cuenta filtrada y que abra el filtro de cuentas, en lugar de la etiqueta «Saldo Actual» con la fecha; SHALL NOT mostrar un logo de banco separado en el saldo, porque el nombre de la cuenta ya incluye su distintivo. En escritorio y tablet «Importar», «Exportar» y «Añadir movimiento» SHALL estar juntos, alineados a la derecha y justo encima del listado. En móvil el hero SHALL mostrar el título «Movimientos» y, debajo, «Importar» y «Exportar» como botones con icono y texto visible que reparten el ancho, sin «Añadir movimiento» en la tarjeta de filtros; el alta SHALL hacerse desde el botón flotante. La pantalla SHALL NOT mostrar un recuento de movimientos.

#### Scenario: Saldo sin filtro de cuenta

- **WHEN** no hay filtro de cuenta aplicado
- **THEN** la tarjeta muestra el saldo agregado por divisa de las cuentas activas que aportan al total, calculado hasta la fecha de la app, sin signo explícito en los importes positivos

#### Scenario: Saldo con filtro de cuenta

- **WHEN** se aplica un filtro de cuenta
- **THEN** la tarjeta muestra el saldo de esa cuenta, aunque la cuenta no aporte al saldo agregado, sin signo explícito en el importe; el desplegable pasa a mostrar el nombre de la cuenta con su distintivo, sin logo separado en el saldo

#### Scenario: Acciones sobre el listado

- **WHEN** se consulta el listado en escritorio o tablet
- **THEN** «Importar», «Exportar» y «Añadir movimiento» están juntos, alineados a la derecha y justo encima del primer grupo de días, fuera de la tarjeta de saldo, y conservan su comportamiento

#### Scenario: Acciones en móvil

- **WHEN** se consulta el listado en móvil
- **THEN** el hero muestra el título «Movimientos» y, debajo, los botones «Importar» y «Exportar» con icono y texto visible, sin «Añadir movimiento» en la tarjeta de saldo
- **AND** el alta se hace desde el botón flotante de la navegación

#### Scenario: Alta en móvil

- **WHEN** se consulta el listado en móvil
- **THEN** la tarjeta de saldo no muestra «Añadir movimiento» y el alta se hace desde el botón flotante de la navegación

#### Scenario: Recuento y periodo

- **WHEN** se aplica un filtro o un periodo
- **THEN** el control de periodo muestra el periodo aplicado y la tarjeta de saldo se actualiza con el filtro de cuenta

#### Scenario: Sin resultados

- **WHEN** el periodo u otro filtro no devuelve movimientos
- **THEN** se muestra el estado vacío con la acción de limpiar filtros
