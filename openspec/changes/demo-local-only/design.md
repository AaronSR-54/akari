# Design

## Context

Ver `proposal.md`. El seed usa identificadores deterministas con prefijo `demo-` (`demo-acc-day`, `demo-grp-flat`, etc.), mientras que las entidades creadas por la persona usan `<prefijo>_<uuid>`. La demo se carga con `loadDemoDatabase` y deja `demoLoaded: true`; el alta vincula el espacio con `bootstrapLocalState`, que marca como pendiente todo lo que haya en las tablas sincronizables. `hasLocalData` recorre esas mismas tablas y hoy cuenta tanto la demo como las categorías de fábrica que siembra `resetDatabase`.

## Goals / Non-Goals

**Goals:**

- Que la demo siga disponible para desarrollo y revisión local.
- Que ninguna entidad de demo se suba, se descargue ni cuente como cambio pendiente.
- Que al vincular una cuenta se descarte la demo local y se conserven los datos propios.
- Que los datos creados sin cuenta se sigan subiendo al crear o iniciar sesión.

**Non-Goals:**

- Cambiar el esquema remoto o añadir migraciones SQL.
- Permitir cargar la demo con una cuenta conectada.
- Rediseñar el selector de datos locales del acceso.

## Decisions

1. **Reservar el prefijo `demo-` en la capa de datos.** Se añade un helper `isDemoEntityId` en `packages/data/src/demo.ts`. Los identificadores reales usan `prefijo_uuid`, así que no hay colisión. Alternativa descartada: añadir una columna `is_demo` a todas las tablas remotas; obligaría a migrar el esquema y a mantener el flag en cada fila.

2. **Filtrar en la capa de datos, no en la interfaz.** `bootstrapLocalState` omite la demo, el motor ignora la demo al empujar y al descargar, y `hasLocalData` no la cuenta. Así cualquier punto de entrada queda protegido, incluidos los flujos que no pasan por `CloudProvider`. Alternativa descartada: limpiar solo desde el alta; dejaría vías abiertas (sincronización manual, reapertura con la misma cuenta) y filas antiguas en la nube.

3. **Descartar la demo al vincular, antes de subir.** `CloudProvider` detecta `demoLoaded` al conectar y ejecuta `discardDemoData` antes de `bootstrapLocalState` o `clearSyncedData`. Si la demo se subiera primero, el filtro del motor evitaría la subida, pero la persona seguiría viendo las cuentas de ejemplo dentro de su cuenta.

4. **Borrar solo entidades con id de demo.** `discardDemoData` elimina las filas `demo-*` de las tablas sincronizables, sus marcas de `syncState` y apaga `demoLoaded`/`demoSeedVersion`. No borra entidades propias. Alternativa descartada: vaciar todo el espacio al crear la cuenta; perdería datos reales creados sin cuenta, que es justo lo que se quiere conservar.

5. **Limpiar la demo también en la nube.** Al descargar, las filas `demo-*` se excluyen del espacio local y se borran de la cuenta con un `delete` acotado por `user_id` e id. Así las cuentas que ya tenían el seed subido se limpian solas en el siguiente ciclo. Alternativa descartada: borrado lógico; dejaría filas invisibles para siempre y las seguiría descargando en cada ciclo.

6. **Excluir las categorías de fábrica de la detección de datos propios.** `hasLocalData` compara contra `defaultCategories`, de modo que un espacio restablecido no se considera «con datos» solo por el catálogo que siembra `resetDatabase`. Las categorías creadas por la persona sí cuentan.

7. **Modo demo con base separada y bandera de entorno.** `NEXT_PUBLIC_AKARI_DEMO_MODE=1` activa el modo solo cuando `NODE_ENV` es `development`; `Providers` abre `akari-demo` y `CloudProvider` no crea cliente de Supabase. Alternativa descartada: un usuario o credencial secreta en Supabase; cualquier secreto que llegue al navegador deja de serlo y el modo seguiría escribiendo en la cuenta. Otra alternativa descartada: reutilizar la base `akari` con un flag; un error del flag mezclaría la demo con los datos reales.

8. **Sembrar la demo antes de marcar la app como lista.** La apertura de la base, la comprobación de `demoLoaded`/`hasLocalData` y el seed se hacen dentro del mismo arranque que abre Dexie, antes de `ready`. Así el shell no llega a redirigir a `/onboarding` ni se ve un estado vacío intermedio. Si la base ya tiene la demo, no se vuelve a sembrar.

9. **Sobrescritura `--no-demo` en el proceso de arranque.** `scripts/dev.mjs` filtra el flag y define `NEXT_PUBLIC_AKARI_DEMO_MODE=0` en el entorno del hijo; Next no pisa variables ya definidas, así que gana sobre `apps/web/.env.local`. `scripts/worktree-ports.mjs` acepta el mismo flag y, además, define `1` por defecto: los worktrees arrancan en demo sin depender de `.env.local`, mientras el checkout principal sigue siendo opt-in. Los E2E fuerzan el valor a `0` para que una `.env.local` de demo no altere las pruebas. Alternativa descartada: una opción propia de Next; no existe y obligaría a tocar su CLI.

10. **Distintivo visible.** Ajustes y la tarjeta de cuenta muestran «Modo demo» y explican que la nube está desactivada. No es un mecanismo de seguridad: la protección real es la base separada y la ausencia de cliente de Supabase.

## Risks / Trade-offs

- [Una entidad propia puede depender de una cuenta o grupo de demo] → Se conserva para no perder datos; si queda huérfana, no se borra ni se reasigna. Es un caso poco probable y prefiero no destruir datos reales.
- [Filas `demo-*` antiguas en la nube] → Se excluyen del espacio local y se eliminan de la cuenta en el siguiente ciclo de sincronización.
- [El prefijo `demo-` podría coincidir con un id manual] → No ocurre con los ids generados por la app (`prefijo_uuid`); se documenta como reservado para el seed.
- [El alta desde un dispositivo con demo descarta el sandbox] → Es el comportamiento esperado: la demo es un espacio de prueba y no forma parte de la cuenta.
- [`NEXT_PUBLIC_AKARI_DEMO_MODE` no es un secreto] → Solo se activa en desarrollo y la protección real es la base `akari-demo` sin cliente de Supabase; en build/start/E2E se fuerza a apagado.
- [`--no-demo` no se aplica si se arranca Next directamente] → El flag se documenta para `npm run dev` y `npm run dev:worktree`; el arranque directo del workspace no lo interpreta.
- [La base `akari-demo` persiste entre sesiones] → Es intencionado para conservar el estado de prueba; se puede reiniciar desde Ajustes o borrando IndexedDB.
