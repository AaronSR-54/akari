# Spec Delta

## MODIFIED Requirements

### Requirement: Saldo del resumen alineado con el detalle de cuenta

El bloque de saldo del resumen SHALL replicar la composición del saldo del detalle de cuenta: el importe SHALL ir primero, con la talla grande del saldo total, y la etiqueta «Saldo total · fecha» SHALL ir debajo, con el mismo hueco interno. En escritorio el bloque SHALL arrancar pegado bajo la cabecera fija, a la misma altura y con la misma altura que el saldo del detalle de cuenta, para que al cambiar de pantalla el dato no salte de posición.

#### Scenario: Importe sobre la etiqueta

- **WHEN** se abre el resumen con al menos una cuenta
- **THEN** el bloque de saldo muestra primero el importe o los importes por divisa y después la etiqueta «Saldo total» con la fecha larga del día actual en español
- **AND** el hueco entre el importe y la etiqueta es el mismo que en el saldo del detalle de cuenta

#### Scenario: Altura y posición compartidas en escritorio

- **WHEN** se abre el resumen en escritorio
- **THEN** el bloque de saldo empieza bajo la cabecera fija a la misma altura que el saldo del detalle de cuenta
- **AND** mide la misma altura que el saldo del detalle de cuenta
- **AND** la gráfica y el resto del hero siguen arrancando a la misma altura que el saldo
- **AND** el punto más alto de la gráfica y su marcador quedan visibles por debajo de la cabecera, sin recortarse

#### Scenario: Tablet y móvil

- **WHEN** el ancho disponible es menor que el breakpoint de escritorio
- **THEN** el bloque de saldo mantiene su altura natural y el centrado horizontal
- **AND** el saludo de tablet y el contenido siguen su disposición habitual

#### Scenario: Varias divisas

- **WHEN** hay totales en más de una divisa
- **THEN** el bloque mantiene el orden importe primero y etiqueta debajo
- **AND** los importes se apilan sin conversión entre divisas

### Requirement: Demo reproducible

La demo SHALL construir su histórico relativo a la fecha de carga, que por defecto es la fecha real del dispositivo y se puede fijar con `NEXT_PUBLIC_AKARI_NOW` para demos y E2E.

#### Scenario: Demo con historial

- **WHEN** se cargan los datos de ejemplo
- **THEN** la demo incluye movimientos del mes en curso y de al menos dos meses anteriores
- **AND** la gráfica muestra el saldo desde el cierre del mes anterior y la tarjeta el mismo saldo total estimado entre sesiones y recargas

#### Scenario: Fecha fijada para pruebas

- **WHEN** se define `NEXT_PUBLIC_AKARI_NOW` con una fecha ISO 8601
- **THEN** la demo y el resto de la aplicación usan esa fecha como «hoy» y el resultado es reproducible

### Requirement: Contexto del resumen en las etiquetas del cuerpo

El resumen SHALL mostrar la fecha actual en la etiqueta del saldo, colocada debajo del importe y con el texto «Saldo actual», y el número de cuentas en el encabezado del panel. El saludo SHALL mostrarse también en móvil como `h1` sobre el saldo, sin subtítulo.

#### Scenario: Fecha junto al saldo total

- **WHEN** se abre el dashboard con al menos una cuenta
- **THEN** la etiqueta bajo el importe incluye la fecha larga en español del día actual, con el formato «Saldo actual · domingo, 29 de noviembre»
- **AND** la etiqueta queda alineada a la izquierda, igual que el importe, en móvil y en escritorio
- **AND** la fecha no aparece como subtítulo del saludo ni duplicada en la cabecera fija

#### Scenario: Saludo en móvil

- **WHEN** se abre el dashboard en móvil
- **THEN** el saludo con el nombre guardado aparece como único `h1` visible, sobre el saldo y alineado a la izquierda
- **AND** el saludo ocupa 40 px de alto y queda pegado al importe, sin hueco intermedio
- **AND** el saludo no lleva subtítulo

#### Scenario: Estado vacío sin subtítulo

- **WHEN** se abre el dashboard sin cuentas
- **THEN** el saludo se muestra sin subtítulo y también en móvil
- **AND** el cuerpo del estado vacío indica que los datos se guardan en este dispositivo

## ADDED Requirements

### Requirement: Saldo del resumen sin importes

El bloque de saldo del resumen SHALL mostrar `0,00 €` en la divisa principal del perfil, sin el guion largo, cuando haya cuentas pero ninguna aporte al saldo total o cuando todavía no exista ningún importe que sumar.

#### Scenario: Cuentas excluidas del total

- **WHEN** todas las cuentas activas están excluidas del saldo total
- **THEN** el bloque de saldo muestra `0,00 €` en la divisa principal en lugar de `—`

#### Scenario: Perfil sin nombre ni cuentas incluidas

- **WHEN** la persona acaba de crear el espacio local y todavía no hay cuentas incluidas en el total
- **THEN** cualquier vista que muestre el saldo total usa la divisa principal del perfil y muestra cero, nunca un guion

### Requirement: Últimos movimientos a altura completa

La tarjeta de últimos movimientos del resumen SHALL ocupar el alto restante de la columna del hero en escritorio, aunque haya pocos o ningún movimiento, para que el bloque no se encoja ni deje un hueco entre el saldo y la tarjeta.

#### Scenario: Pocos movimientos

- **WHEN** el resumen tiene una o dos entradas en últimos movimientos
- **THEN** la tarjeta conserva el alto completo de la columna y las filas se apilan desde arriba

#### Scenario: Sin movimientos

- **WHEN** el resumen todavía no tiene movimientos
- **THEN** la tarjeta de últimos movimientos sigue ocupando el alto completo de la columna y muestra su estado vacío dentro
