# Design

El hook `useProfileEditor` es la máquina de estados del perfil:

- `start(seed)` copia nombre, divisa y día de ingreso a los borradores y abre.
- `save()` llama a `updateProfilePreferences`, cierra solo si guarda y devuelve
  `{ ok: true }` o `{ ok: false, message }`.
- Mantiene `saving` y `error` para que el diálogo pinte el estado.

No conoce `toast` ni el router: la pantalla decide los mensajes, igual que antes
(«Perfil actualizado» / «No se ha podido guardar»). El guardado usa el `saving`
propio en lugar del `busy` compartido del almacenamiento, sin cambiar qué botón
se bloquea.

La tarjeta y el diálogo son presentacionales: reciben valores y callbacks y
conservan exactamente las clases, textos y `data-profile="panel"`.

## Riesgos

El riesgo es que el error de validación deje de mostrarse junto al nombre. El
hook lo expone y el diálogo lo pasa a `TextField`; la prueba del hook cubre el
caso de nombre vacío.
