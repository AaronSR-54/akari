# Nube y sincronización (Supabase)

Akari sigue siendo local-first: IndexedDB es la fuente inmediata y la app funciona sin conexión. Para usar la app sin cuenta se elige «Continuar sin registrarte», que crea una sesión temporal local. La nube es una copia opcional por usuario en Supabase (PostgreSQL + Auth) que permite recuperar los datos en otro dispositivo.

## Puesta en marcha

1. Crea un proyecto en <https://supabase.com/dashboard>.
2. Aplica los archivos de `supabase/migrations/` en orden desde el SQL Editor. El detalle está en [`supabase/README.md`](../../supabase/README.md).
3. Configura Auth con email y contraseña. Para desarrollo puedes desactivar la confirmación de correo.
4. Crea `apps/web/.env.local` (Next.js lee los `.env.local` desde el directorio de la app):

```bash
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon-public-key>
```

Sin estas variables la app arranca en modo local y el panel de cuenta explica que la nube no está disponible. Nunca uses la `service_role` key en el cliente.

Los worktrees enlazan automáticamente `apps/web/.env.local` desde el checkout principal al reclamar o al arrancar el frontal. Si un worktree necesita credenciales distintas, puede sustituir el enlace por su propio `.env.local`.

## Arquitectura

```
Pantalla / hook
  → caso de uso (@akari/domain)
    → repositorio con seguimiento (@akari/data · sync/tracked.ts)
      → IndexedDB (Dexie v4)
        → syncState (dirty, deletedAt)
          → motor de sync (sync/engine.ts)
            → CloudGateway (sync/supabase-gateway.ts)
              → Supabase (RLS por auth.uid())
```

- **Dexie v4** añade `syncState` (una fila por entidad con `dirty` y `deletedAt`) y `syncMeta` (`ownerId`, `lastSyncedAt`). Las entidades del dominio no cambian.
- **Repositorios con seguimiento.** `createTrackedRepositories` marca `dirty` en cada `put` y guarda una tumba en cada `delete`. Se usa en `Providers`; los casos de uso no saben que existe la nube.
- **Motor.** Empuja primero los cambios pendientes y después descarga todas las filas del usuario. La descarga es idempotente y se pagina por tablas.
- **Conflictos.** Un cambio local pendiente gana y se empuja; el resto se resuelve con el estado remoto. No hay fusión por campo.
- **Borrados.** Se hacen con `deleted_at` para poder propagarlos. La descarga elimina también la fila local.
- **Propietario.** `syncMeta.ownerId` impide mezclar dos cuentas en el mismo navegador. Para cambiar de cuenta hay que desconectar y restablecer los datos locales.
- **Disparadores.** Inicio de sesión, cambio local (1,5 s), foco/visibilidad, evento `online`, intervalo de 60 s si hay pendientes y botón «Sincronizar ahora».

## Modelo remoto

| Tabla | Contenido |
| --- | --- |
| `profiles` | Perfil público: nombre, divisa principal y día de ingreso |
| `accounts` | Cuentas personales, conjuntas y depósitos |
| `movements` | Movimientos; `amount_minor` siempre positivo |
| `recurrences` | Suscripciones e ingresos periódicos |
| `installment_plans` | Planes de cuotas |
| `category_budgets` | Límites de gasto por categoría y periodo |
| `categories` | Catálogo de categorías y su color |
| `groups` | Grupos y miembros en JSONB |
| `group_expenses` | Gastos de grupo y repartos en JSONB |
| `transfers` | Transferencias y liquidaciones |

Todas las tablas de datos llevan `user_id`, `created_at`, `updated_at` y `deleted_at`. Los identificadores son `text` porque Akari usa ids como `acc_<uuid>`; el prefijo reservado `demo-` identifica el seed local y nunca se sincroniza. La clave primaria es `(user_id, id)` para aislar a cada usuario. Los importes son `bigint` en la unidad menor y las fechas de negocio `date`.

## Seguridad

- RLS activo en todas las tablas con políticas por `auth.uid()`.
- El cliente usa solo la clave anónima; la sesión la gestiona Supabase Auth.
- El acceso con Google usa OAuth de Supabase: el proveedor debe estar habilitado en el proyecto y `${origin}/entrar` debe estar autorizado como URL de redirección.
- `user_id` tiene `default auth.uid()` y las políticas comprueban el propietario en lectura, alta, actualización y borrado.
- Verificación manual con dos usuarios en [`supabase/README.md`](../../supabase/README.md).
- El espacio local está cifrado con contraseña, pero la sincronización descifra en memoria antes de empujar: Supabase recibe y devuelve las filas en claro. El motor no sincroniza mientras el espacio está bloqueado.
- Ver [`Cifrado local`](./cifrado-local.md) para el modelo de amenaza y los formatos.

No hay cifrado de extremo a extremo: Supabase cifra en tránsito y en reposo según su infraestructura, pero el contenido es legible para quien administre el proyecto. El cifrado local protege el dispositivo y las copias, no la nube.

## Acceso y sesión

- Las rutas del grupo `(app)` requieren un usuario de nube o una sesión temporal local; el espacio local se descifra solo con su clave de dispositivo. Sin sesión, `AppShell` redirige a `/entrar`; la compuerta espera a que Supabase responda para no rebotar una sesión activa y no se aplica a `/entrar`, `/onboarding` ni al modo demo de desarrollo.
- «Continuar sin registrarte» crea una sesión temporal en `localStorage` (`akari:temporary-session`) con un identificador y la fecha de inicio. No crea cuenta, no se sincroniza, sobrevive a recargas y se descarta al conectar una cuenta.
- Al cerrar sesión o perder la sesión de Supabase se vuelve a `/entrar`; los datos locales siguen en el dispositivo y se recuperan al continuar sin cuenta o al volver a iniciar sesión.
- Un dispositivo que ya tenía datos antes de esta compuerta verá `/entrar` una vez; al continuar sin cuenta recupera su espacio local intacto. No hay migración de IndexedDB ni SQL.

## Onboarding y ajustes

- `/onboarding` es un asistente de cinco pasos: nombre, divisa principal, día de ingreso opcional, bancos compatibles con la importación de movimientos (CSV o Excel) y cuenta en la nube. Hay un atajo para omitir todo el asistente.
- La primera cuenta y el primer movimiento se crean ya dentro de la app, sin tarjeta de «Primeros pasos» ni invitaciones duplicadas en el detalle de una cuenta vacía.
- El paso de bancos muestra los iconos circulares de los bancos soportados y explica que la importación de movimientos (CSV o Excel) ya está disponible desde Movimientos y el resumen; el asistente no procesa archivos. La copia de privacidad indica que el archivo se procesa en el navegador, que no se sube a ningún servicio ni se usa para nada más y que Supabase cifra en tránsito y en reposo, sin prometer cifrado de extremo a extremo.
- Al crear cuenta se suben los datos propios existentes (bootstrap). La demo local se descarta antes de vincular y nunca se sube. Si el alta viene de `/entrar` y el asistente no estaba completado, se continúa en `/onboarding`; al terminar u omitir se abre el resumen.
- Al iniciar sesión se descargan los de la cuenta. Si el dispositivo tiene datos propios que aún no pertenecen a ninguna cuenta, al pulsar «Entrar» la misma caja muestra el paso para subirlos a la cuenta o empezar solo con los de la cuenta. La demo y el catálogo de categorías de fábrica no activan ese paso. Un inicio de sesión normal abre el resumen sin repetir el asistente.
- «Continuar sin registrarte» crea la sesión temporal local y abre el resumen si el dispositivo ya tiene datos locales (el asistente queda completado); si está vacío, abre el onboarding.
- Si el correo requiere confirmación, se muestra el aviso y la sesión se reanuda al volver desde el enlace.
- `/ajustes` permite editar nombre, divisa principal y día de ingreso, y muestra el estado, el último sync, los cambios pendientes, «Sincronizar ahora» y «Cerrar sesión».
- La modal de cuenta en la nube reutiliza el formulario de acceso y alta, muestra el logo de Akari en la parte superior y conserva las pestañas de iniciar sesión y crear cuenta. El cambio de pestaña, el paso entre opciones y la altura del contenedor se animan y respetan `prefers-reduced-motion`.
- El acceso con Google está disponible como atajo en iniciar sesión y como opción de alta; guarda la intención de subida o descarga antes de salir y la recupera al volver a `/entrar`.
- La pestaña de alta pide solo email y «Continuar»; después pide la contraseña dos veces antes de crear la cuenta y oculta Google. El nombre se recoge en el onboarding. «Continuar sin registrarte» está siempre visible debajo del formulario, en ambas pestañas. La ruta `/entrar` no muestra redirección inferior, aviso de cifrado ni menciones internas a Supabase.
- `/entrar` es la página de acceso dedicada y la primera pantalla de un dispositivo sin usuario: reutiliza el mismo formulario de la modal, muestra la marca de Akari y abre en «Iniciar sesión»; si ya hay una sesión de nube activa redirige al resumen. `/onboarding` sigue accesible sin usuario y redirige al resumen cuando la persona ya tiene sesión, salvo que llegue de crear la cuenta desde `/entrar`.
- Mientras hay una cuenta conectada, importar una copia, cargar ejemplos y borrar la base local están deshabilitados para no sustituir la nube por accidente. Exportar sigue disponible.
- La demo de ejemplo es solo local: no se marca como cambio pendiente, no se descarga y se descarta al vincular una cuenta, conservando las entidades propias creadas sin cuenta. Las filas `demo-*` que ya estuvieran en la nube se eliminan de la cuenta en el siguiente ciclo.

## Cambios de esquema

Cada modificación de la base de datos remota debe entregarse como un archivo nuevo en `supabase/migrations/` con fecha y nombre descriptivo. No se reescriben migraciones ya aplicadas. Actualiza la tabla de orden de `supabase/README.md` y aplica el archivo antes de desplegar el código que lo usa.

## Pruebas

- `packages/data/src/sync/*.test.ts` cubre el mapeo, el bootstrap, el empuje, la descarga, los conflictos, la propagación de borrados y la exclusión de la demo con un gateway en memoria.
- Los E2E no requieren Supabase: sin variables de entorno, la app arranca en local y la tarjeta de nube muestra el estado «Sin configurar».
- Prueba manual recomendada: dos navegadores con la misma cuenta, crear un movimiento en uno y comprobar que aparece en el otro al recuperar el foco.

## Limitaciones actuales

- Sin grupos compartidos entre usuarios, invitaciones ni permisos por grupo.
- Sin cifrado de extremo a extremo.
- Sin resolución de conflictos por campo ni historial de versiones.
- Descarga completa por tabla; si el volumen crece, se añadirá un cursor incremental.
- Las tumbas remotas no se limpian automáticamente.
- Las filas `demo-*` que ya estuvieran en la nube se eliminan en el siguiente ciclo de sincronización; no hace falta limpiar la base a mano.
- El modo demo y la importación de copias no están disponibles con una cuenta conectada.
