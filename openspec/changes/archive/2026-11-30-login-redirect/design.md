# Design

## Context

Ver `proposal.md` para el motivo. El estado actual que condiciona el diseño:

- No hay `middleware.ts`: todas las rutas se renderizan en cliente bajo `Providers` y `CloudProvider`. La sesión de Supabase vive en el navegador (`getSession` + `onAuthStateChange`) y no hay cookie de sesión en servidor.
- `CloudProvider` ya expone `status` y `user`, pero no distingue «sin usuario» de «comprobando sesión». `AppShell` solo redirige al onboarding cuando falta completarlo.
- `/entrar` y `/onboarding` están fuera del grupo `(app)`, así que no pasan por `AppShell`.
- `LoginScreen` ya decide el destino con `routeAfterSkip`/`routeAfterAccess`, y `OnboardingScreen` ya sabe terminar sin cuenta.
- El modo demo fuerza `client = null` y usa otra base local.

## Goals / Non-Goals

**Goals:**

- Una única fuente de verdad para «¿hay usuario?» que combine sesión de nube y sesión temporal local.
- Evitar parpadeos y bucles: no redirigir hasta saber si la sesión de nube existe.
- Conservar los datos locales y el flujo de onboarding existente.
- Que la compuerta funcione igual con y sin Supabase configurado.

**Non-Goals:**

- Middleware o sesión en servidor; Supabase Auth anónimo; sincronización de la sesión temporal.
- Cambiar la propiedad del espacio local, el motor de sync o el selector de datos locales.
- Rediseñar `/entrar`, el onboarding o la identidad local de los grupos.

## Decisions

### 1. Sesión temporal en `localStorage`

Se guarda un objeto mínimo `{ id, startedAt }` bajo una clave propia (`akari:temporary-session`) en `localStorage`, con lectura/escritura tolerante a fallos y sin datos personales.

- **Por qué:** es una sesión de navegador, no un dato financiero; debe sobrevivir recargas y no debe mezclarse con IndexedDB ni con el propietario de sync. Es el mismo mecanismo que ya usa la intención de conexión.
- **Alternativas descartadas:** guardarla en `Settings` de IndexedDB (mezcla sesión y datos, y borrar datos cerraría la sesión); Supabase Auth anónimo (crea usuarios reales, exige configuración remota y toca RLS).
- Si `localStorage` no está disponible, se mantiene la sesión en memoria durante la pestaña y se acepta que una recarga vuelva a pedir acceso; nunca se rompe el flujo.

### 2. La sesión vive en `CloudProvider`

`CloudProvider` pasa a exponer `temporarySession`, `sessionReady`, `hasUser` y `startTemporarySession()`. La compuerta consume `hasUser`; no crea listeners propios.

- **Por qué:** ya es el dueño de `user`, `status` y de los eventos de Supabase. Centralizar evita estados divergentes entre login, shell y onboarding.
- `sessionReady` es `false` hasta que termina la primera comprobación de Supabase; con Supabase desactivado o en modo demo pasa a `true` de inmediato.
- Al conectar una cuenta se descarta la sesión temporal; al cerrar sesión se limpian usuario y sesión temporal.

### 3. Compuerta en `AppShell`

Un efecto de `AppShell` redirige a `/entrar` cuando `sessionReady && !demoMode && !hasUser`. El redirect de onboarding solo se evalúa después de que la compuerta deja pasar. `showApp` también exige `hasUser` para no pintar contenido antes del redirect.

- **Por qué:** `AppShell` cubre exactamente el grupo `(app)` y deja públicas `/entrar` y `/onboarding`.
- **Alternativa descartada:** middleware de Next. No hay cookie de sesión ni estado de `localStorage` en servidor; introducirlo cambiaría la arquitectura de auth y quedaría fuera del alcance.

### 4. Creación de la sesión temporal en las dos salidas sin cuenta

`LoginScreen` llama a `startTemporarySession()` dentro de «Continuar sin registrarte». `OnboardingScreen` lo hace al terminar u omitir el asistente y al cargar datos de ejemplo cuando no hay usuario de nube. Es idempotente.

- **Por qué:** el onboarding sigue siendo público y debe poder terminar en la app sin rebotar al login.
- Los destinos existentes (`routeAfterSkip`, `routeAfterAccess`) no cambian.

### 5. El cierre de sesión navega por la compuerta

`signOut()` limpia el estado y la sesión temporal, pero no navega. El efecto de `AppShell` detecta `hasUser === false` y redirige a `/entrar`. La misma vía cubre la caducidad de la sesión de Supabase.

- **Por qué:** una sola regla de navegación evita duplicar redirects y cubre cualquier pérdida de sesión, no solo el botón de Ajustes.

### 6. Dispositivos existentes: una entrada explícita

No se adopta automáticamente un usuario temporal por tener datos locales u onboarding completado. La primera vez tras el despliegue se muestra `/entrar`; «Continuar sin registrarte» crea la sesión y devuelve a la app con los datos intactos.

- **Por qué:** el requisito es que sin usuario —ni siquiera temporal— siempre se pase por el login. Adoptar datos locales como usuario haría que un cierre de sesión o una sesión caducada siguieran entrando sin login.

### 7. Pruebas con una función pura y E2E por la puerta real

La decisión de redirección se extrae a una función pura (`sessionReady`, `demoMode`, `hasUser` → booleano) para probarla sin montar el shell. Los E2E de primer arranque pasan por `/entrar` y por «Continuar sin registrarte»; los helpers limpian la clave de sesión temporal entre pruebas.

## Risks / Trade-offs

- **[Parpadeo de login al cargar]** → la compuerta espera `sessionReady` y `showApp` exige `hasUser`; mientras tanto se mantiene el loader actual.
- **[Datos locales «inaccesibles» tras el despliegue]** → no se borran; una pulsación en «Continuar sin registrarte» restaura el acceso. Se documenta en `docs/desarrollo/nube-supabase.md`.
- **[`localStorage` bloqueado]** → la sesión funciona en memoria durante la pestaña; una recarga vuelve a pedir acceso, sin errores.
- **[Varias pestañas]** → una sesión temporal creada en una pestaña no se refleja en otra ya abierta hasta recargar. Es aceptable porque la sesión es aditiva y no altera datos; una pestaña sin usuario sigue yendo a `/entrar`.
- **[Bucles de redirección]** → `/entrar` y `/onboarding` no montan `AppShell`; el redirect de onboarding solo corre tras pasar la compuerta.

## Migration Plan

1. Desplegar el código de la compuerta y del módulo de sesión temporal.
2. Los dispositivos existentes verán `/entrar` una vez; al continuar sin cuenta conservan datos y onboarding.
3. Rollback: retirar el efecto de compuerta y la creación de sesión temporal; la clave de `localStorage` es inocua y puede quedarse.
4. Sin migración de IndexedDB ni SQL.
