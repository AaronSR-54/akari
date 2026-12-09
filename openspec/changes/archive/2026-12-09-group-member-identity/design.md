# Design

## Context

Ver `proposal.md` para la motivación.

Hoy la identidad dentro de un grupo se resuelve comparando `Settings.displayName` con `Member.name` mediante `findMemberByName`. La comparación es sensible a mayúsculas solo en el `trim` y en el `toLocaleLowerCase`, y exige igualdad exacta. Los grupos se guardan con sus miembros en la tabla `groups` (columna `members` JSONB en Supabase) y se sincronizan. Los ajustes (`Settings`) no forman parte de `SYNC_TABLES`.

La libreta de contactos ya existe (`Contact`: nombre, código, origen y estado) y es local: no se sincroniza ni comparte grupos.

## Goals / Non-Goals

**Goals:**

- Que un grupo creado en este dispositivo reconozca automáticamente a la persona del perfil.
- Mantener la compatibilidad con grupos creados antes del cambio.
- Reutilizar los contactos guardados para formar el grupo sin introducir sincronización remota.

**Non-Goals:**

- Compartir grupos o invitar por QR entre cuentas.
- Un selector manual de «soy yo» o el borrado de miembros.
- Sincronizar la libreta de contactos.

## Decisions

### `Member.isSelf` dentro del JSON de miembros

Se añade `isSelf?: boolean` a `Member` (`packages/domain/src/types.ts`). El marcador viaja dentro de `members`, que ya se guarda como JSONB y se sincroniza con el grupo.

- **Por qué:** no requiere migración de Dexie ni de Supabase, y la identidad viaja con el grupo al abrir la app en otro dispositivo.
- **Alternativas descartadas:** un mapa `groupId → memberId` en `Settings` sería solo local y se perdería al cambiar de dispositivo; una columna `self_member_id` en `groups` obligaría a una migración SQL y a tocar el motor de sincronización para un dato que cabe en el JSON existente.
- **Límite conocido:** si en el futuro los grupos se comparten entre cuentas, `isSelf` no puede ser un dato compartido. Se revisará en ese change; hasta entonces el grupo pertenece a un único perfil.

### Resolución centralizada

Se añade `resolveCurrentMember(group, profileName)` en `packages/domain/src/group.ts` con este orden:

1. El miembro con `isSelf === true`, si existe.
2. El miembro cuyo nombre coincide con el perfil (comportamiento actual).
3. `undefined`.

Sustituye a las llamadas directas a `findMemberByName` en el detalle, la lista, el widget y los avisos. Se mantiene `findMemberByName` como pieza interna de la resolución por nombre.

### Alta de grupo con la persona del perfil

`createGroup` marca `isSelf` en el primer miembro cuando la entrada no trae ninguno y valida que no haya más de uno. El formulario prerrellena la primera fila con `currentUserName(settings)` y la envía marcada; la fila muestra la etiqueta «Tú» y no se puede quitar.

- **Por qué:** el creador siempre forma parte de un grupo local; marcarlo en el servicio garantiza el comportamiento aunque otra entrada llame a `createGroup`.
- **Compatibilidad:** los grupos antiguos no tienen marcador y siguen resolviéndose por nombre.

### Contactos como miembros

Se añade `addGroupMember(repositories, groupId, { name, role? })` en `services.ts`, con validación de nombre no vacío, duplicado normalizado y rol por defecto `editor`. El formulario de alta y `GroupMembersDialog` ofrecen un selector con los contactos que aún no son miembros; al elegir uno se crea el miembro copiando el nombre.

- **Por qué:** evita teclear nombres ya guardados y mantiene la libreta como fuente de nombres.
- **Decisión:** no se guarda `contactId` en el miembro. El contacto es local y el miembro es una copia; editar el contacto no cambia el grupo. Guardar el vínculo tendría sentido cuando exista la invitación remota.
- **Contactos pendientes:** se permiten si tienen un nombre conocido; el nombre del código solo se usa cuando no hay otro.

### Gramática visual compartida con el widget

La tarjeta de posición —avatares, dos cajas tintadas «Debes»/«Te deben», «—» en el sentido sin deuda, contraparte y fila «Saldado» cuando no hay deuda— se extrae a `group-summary.tsx` y se reutiliza en el widget, la lista y la cabecera del detalle. La lista añade un panel de balance por divisa y ordena por urgencia; el detalle usa una columna lateral clara, con la misma anchura 7/13 que la columna de los calendarios, con la posición y una tarjeta de actividad que reúne total gastado, gastos, media y los accesos «Gestionar miembros» y «Añadir miembro»; el alta de miembro abre un diálogo con el QR propio y la libreta de contactos. A la derecha, dos pestañas —Resumen y Gastos— y cada bloque en su caja blanca con cabecera y filas planas separadas por finas líneas, con el mismo patrón de fila que Movimientos y Pagos.

- **Por qué:** la lista y el detalle dejan de ser una tarjeta plana con un punto de estado y se leen con la misma jerarquía que el resumen.
- **Un solo dato:** los importes se agrupan por divisa y se calculan con la misma posición personal que el widget; no hay sumas entre divisas.

## Risks / Trade-offs

- **El marcador se sincroniza con el grupo** → es correcto mientras cada grupo pertenezca a un perfil; al abrir grupos compartidos habrá que separar identidad local y miembros compartidos.
- **Grupos antiguos sin coincidencia de nombre siguen sin resolverse** → se mantiene el estado «Pendiente de liquidar»; no se inventa una identidad ni se añade un selector manual en este change.
- **Copiar el nombre del contacto puede quedar desactualizado** → se acepta; el grupo no depende de la libreta y no se sincroniza nada.
- **Añadir miembros desde contactos no crea invitaciones** → la UI debe seguir dejando claro que el grupo es local y que la otra persona no recibe nada.

## Migration Plan

No hay migración de datos. `isSelf` es opcional; los grupos existentes se leen igual y caen a la coincidencia por nombre. El despliegue es directo y reversible: quitar el marcador devuelve el comportamiento anterior sin tocar los datos del grupo.
