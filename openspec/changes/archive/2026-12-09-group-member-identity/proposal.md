# Proposal

## Why

Un grupo recién creado no reconoce a la persona que lo crea. La app deduce quién eres solo comparando el nombre del perfil con el nombre de cada miembro, letra a letra. Si no coincides (o no te añades), el detalle cae en «Pendiente de liquidar», las transferencias se leen en tercera persona y el widget del resumen muestra el grupo como «Entre otros». Además, los contactos guardados no se pueden reutilizar para formar un grupo.

## What Changes

- Marcar de forma explícita qué miembro del grupo corresponde al perfil local, con `Member.isSelf` dentro del JSON de miembros. No requiere migración de IndexedDB ni de Supabase.
- Al crear un grupo, prerrellenar la primera persona con el nombre del perfil, etiquetarla como «Tú» y no permitir quitarla.
- Resolver la posición personal primero por ese marcador y, si no existe, mantener la coincidencia por nombre para los grupos creados antes de este cambio.
- Usar el mismo resolutor en el detalle del grupo, la lista de grupos, el widget del resumen y los avisos.
- Permitir añadir personas desde la libreta de contactos guardados, tanto al crear el grupo como desde «Miembros y roles».
- Rediseñar la lista y el detalle de grupos con el mismo lenguaje que el widget del resumen: balance global por divisa, tarjeta blanca por grupo con las direcciones «Debes» y «Te deben», y filas blancas sobre bloques hundidos en el detalle.
- **Fuera de alcance:** unirse a un grupo por QR o invitación. Hoy los grupos son locales y no se comparten entre cuentas; eso requiere sincronización remota y un change posterior. Tampoco se añade un selector manual de identidad ni el borrado de miembros.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `producto/gastos-grupales`: la identidad del perfil dentro del grupo pasa a ser un dato explícito y se pueden añadir miembros desde los contactos guardados.
- `producto/dashboard-hero`: el widget de grupos pasa a mini-tarjetas por grupo que muestran «Debes» y «Te deben» por separado.

## Impact

- `packages/domain`: `types.ts` (`Member.isSelf`), `group.ts` (resolutor de la persona), `services.ts` (alta de grupo y de miembro desde contacto) y `notifications.ts`.
- `apps/web`: formulario de grupo, diálogo de miembros, lista y detalle de grupos, widget del resumen (rediseñado a mini-tarjetas) y hooks de datos.
- Pruebas de dominio y de componentes, más el E2E de grupos.
- Sin migración de base de datos: el marcador viaja dentro del `members` JSONB de la tabla `groups`.
