# Spec Delta

## ADDED Requirements

### Requirement: Widget de grupos en el resumen

El resumen SHALL incluir un widget de grupos con la posición personal de hasta tres grupos con liquidaciones pendientes, ordenados primero por lo que la persona debe pagar y después por lo que le deben, y un enlace a la lista completa de grupos. SHALL NOT sumar importes de grupos con divisas distintas.

#### Scenario: Grupos con liquidaciones pendientes

- **WHEN** se abre el resumen y hay grupos con transferencias pendientes
- **THEN** el widget resume por divisa lo que la persona debe y lo que le deben, y muestra hasta tres grupos, primero los que debe pagar y después los que le deben, con avatares de los miembros, contraparte, etiqueta, importe y divisa
- **AND** los grupos que no afectan a la persona aparecen después con «Entre otros»
- **AND** cada fila enlaza al detalle del grupo y «Ver todos» enlaza a `/grupos`
- **AND** los grupos saldados no ocupan filas

#### Scenario: Sin grupos

- **WHEN** no hay ningún grupo
- **THEN** el widget invita a crear uno y enlaza a `/grupos`

#### Scenario: Todo saldado

- **WHEN** hay grupos pero ninguno tiene liquidaciones pendientes
- **THEN** el widget resume «Todo saldado» sin listar los grupos

#### Scenario: Carga de los resúmenes

- **WHEN** los resúmenes de los grupos aún no han llegado
- **THEN** el widget muestra un esqueleto y no bloquea el resto del resumen
