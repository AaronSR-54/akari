# Spec Delta

## ADDED Requirements

### Requirement: La demo queda fuera de la sincronización

La sincronización SHALL excluir las entidades de ejemplo del seed: MUST NOT subirlas, MUST NOT descargarlas y MUST NOT contarlas en el estado de cambios pendientes. Al crear una cuenta desde un dispositivo con la demo cargada, la cuenta SHALL empezar sin esos datos.

#### Scenario: Alta con demo cargada

- **WHEN** se crea una cuenta desde un dispositivo que tiene la demo cargada
- **THEN** la cuenta nueva no recibe cuentas, movimientos ni grupos de ejemplo
- **AND** el dispositivo queda con el espacio limpio y conserva solo los datos propios

#### Scenario: Cuenta con demo antigua en la nube

- **WHEN** una cuenta contiene filas antiguas con identificadores de la demo
- **THEN** el cliente no las muestra, no las vuelve a insertar en el espacio local y las elimina de la cuenta
- **AND** el resto de los datos de la cuenta siguen sincronizándose con normalidad
