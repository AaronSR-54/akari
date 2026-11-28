# Spec Delta

## ADDED Requirements

### Requirement: Saldo del resumen alineado con el detalle de cuenta

El bloque de saldo del resumen SHALL replicar la composición del saldo del detalle de cuenta: el importe SHALL ir primero, con la talla grande del saldo total, y la etiqueta «Saldo total · fecha» SHALL ir debajo, con el mismo hueco interno. En escritorio el bloque SHALL arrancar pegado bajo la cabecera fija, a la misma altura y con la misma altura que el saldo del detalle de cuenta, para que al cambiar de pantalla el dato no salte de posición.

#### Scenario: Importe sobre la etiqueta

- **WHEN** se abre el resumen con al menos una cuenta
- **THEN** el bloque de saldo muestra primero el importe o los importes por divisa y después «Saldo total · domingo, 29 de noviembre»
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
