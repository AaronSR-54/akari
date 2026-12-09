# Spec Delta

## MODIFIED Requirements

### Requirement: Widget de grupos en el resumen

El resumen SHALL incluir un widget de grupos con la posición personal de hasta tres grupos con liquidaciones pendientes, ordenados primero por lo que la persona debe pagar y después por lo que le deben, mostrados de uno en uno en un carrusel con puntos, y un enlace a la lista completa de grupos. SHALL NOT sumar importes de grupos con divisas distintas.

#### Scenario: Grupos con liquidaciones pendientes

- **WHEN** se abre el resumen y hay grupos con transferencias pendientes
- **THEN** el widget resume por divisa lo que la persona debe y lo que le deben en dos cajas neutras —«Debes en total» y «Te deben en total»— y muestra hasta tres grupos, primero los que debe pagar y después los que le deben
- **AND** cada grupo aparece como una tarjeta blanca dentro de un bloque hundido, con avatares, nombre, número de miembros y los dos importes —«Debes» y «Te deben»— en cajas tintadas, mostrando «—» en el sentido que no tenga deuda
- **AND** los grupos se separan por el fondo hundido y el aire entre tarjetas, sin líneas divisorias
- **AND** un grupo con deudas en ambos sentidos muestra los dos importes a la vez
- **AND** debajo de los importes se resume la contraparte: «Pagas a…», «… te debe», «Entre otros» o «Sin tu parte»
- **AND** los grupos que no afectan a la persona aparecen después con «Entre otros»
- **AND** cada mini-tarjeta enlaza al detalle del grupo y «Ver todos» enlaza a `/grupos`
- **AND** los grupos saldados no ocupan filas

#### Scenario: Paginación de grupos

- **WHEN** hay más de un grupo pendiente
- **THEN** el widget muestra una tarjeta por página y puntos para cambiar de grupo, conservando el orden por urgencia
- **AND** con un solo grupo pendiente no aparecen puntos

#### Scenario: Sin grupos

- **WHEN** no hay ningún grupo
- **THEN** el widget invita a crear uno y enlaza a `/grupos`

#### Scenario: Todo saldado

- **WHEN** hay grupos pero ninguno tiene liquidaciones pendientes
- **THEN** el widget resume «Todo saldado» sin listar los grupos

#### Scenario: Carga de los resúmenes

- **WHEN** los resúmenes de los grupos aún no han llegado
- **THEN** el widget muestra un esqueleto y no bloquea el resto del resumen
