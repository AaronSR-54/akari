# Spec Delta

## ADDED Requirements

### Requirement: Sincronización de partidas previstas

Las partidas previstas SHALL sincronizarse con Supabase como el resto de entidades locales, con aislamiento por usuario y borrado propagado. Mientras no haya cuenta o conexión SHALL seguir funcionando en local y quedar marcadas como pendientes.

#### Scenario: Partida creada sin conexión

- **WHEN** se crea una partida prevista sin conexión
- **THEN** la partida queda visible y guardada en local y marcada como pendiente de sincronizar
- **AND** se sube a la nube cuando vuelve la conexión

#### Scenario: Partida recuperada en otro dispositivo

- **WHEN** otra sesión del mismo usuario ha creado o editado una partida prevista y este dispositivo sincroniza
- **THEN** la partida remota aparece en el planificador sin recargar la página

#### Scenario: Borrado de una partida

- **WHEN** una partida prevista se elimina en un dispositivo y otro sincroniza
- **THEN** la partida desaparece también del segundo dispositivo

#### Scenario: Partida marcada en otro dispositivo

- **WHEN** una partida se marca como pagada en otro dispositivo y este sincroniza
- **THEN** el movimiento vinculado aparece y la partida deja de contar como pendiente
