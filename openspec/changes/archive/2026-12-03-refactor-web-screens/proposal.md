# Proposal

## Why

`docs/desarrollo/convenciones-componentes.md` ya define qué puede contener un componente, pero las pantallas de `apps/web` todavía no lo cumplen. El caso más claro es `payments.tsx`: 663 líneas con diez `useMemo`, una función `accountName` que se recrea en cada render y que invalida el memo de la proyección anual. La medición base confirma el coste: `/pagos` tiene un LCP de 456–462 ms y una tarea larga de 226–265 ms, el doble que el resto de pantallas.

Alrededor hay más deuda del mismo tipo: `hooks.ts` concentra 24 hooks en un solo archivo, los formularios acumulan 10–16 `useState` con cálculos y validaciones dentro del componente, y `account-panel.tsx` esconde una máquina de estados de autenticación. El refactor debe sacar esa lógica a módulos puros y hooks sin cambiar el comportamiento visible.

## What Changes

- **Fundación de hooks**: dividir `apps/web/src/components/hooks.ts` en `components/hooks/` por dominio, con un `index.ts` que conserva las rutas de importación actuales. Centralizar `useLiveQuery` en un único módulo y actualizar la lista base del guard.
- **Pagos (primera ola, por impacto medido)**:
  - Extraer a `apps/web/src/lib/payments.ts` la proyección de recurrencias y planes, la agrupación por mes, el compromiso mensual y el filtrado, con pruebas unitarias.
  - Crear un hook de pantalla que estabilice `accountName`, memoice con dependencias correctas y mueva el efecto de la columna fija a un hook.
  - Medir antes/después. Si la extracción no reduce la tarea larga, diferir la proyección de 12 meses con `useDeferredValue`/`startTransition` sin cambiar el contenido final.
- **Formularios**: extraer cálculos, valores derivados y validación de `installment-plan-form`, `group-expense-form`, `movement-form`, `recurrence-form` y `account-form` a módulos puros y hooks de formulario; los componentes se quedan con JSX y el cableado.
- **Auth y nube**: extraer la máquina de estados de `CloudAuthForm` a un hook y la validación a funciones puras; dividir `cloud-provider` en hooks sin tocar el orden de providers, la hidratación ni el shell.
- **Pantallas de detalle**: extraer datos derivados de cuenta, movimiento, cuota, recurrencia, grupo y resumen a hooks puros; el componente conserva el markup y los contratos ARIA.
- **Pruebas**: cada función pura extraída recibe prueba unitaria; las pruebas de componente existentes se mantienen y solo se re-apuntan si cambia el dueño de un contrato.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

Ninguna. Es un refactor que preserva comportamiento, rutas, copy, estilos y contratos de accesibilidad; `.openspec.yaml` declara `skip_specs: true`.

## Impact

- **Hooks**: `apps/web/src/components/hooks.ts` desaparece como archivo único; nace `apps/web/src/components/hooks/` con módulos por dominio e `index.ts`.
- **Pantallas**: `payments.tsx`, `account-panel.tsx`, `cloud-provider.tsx`, `pages/account-detail.tsx`, `pages/movement-detail.tsx`, `pages/installment-detail.tsx`, `pages/recurrence-detail.tsx`, `pages/group-detail.tsx`, `pages/dashboard.tsx` y los formularios de `components/forms/`.
- **Lógica pura nueva**: `apps/web/src/lib/payments.ts`, `lib/installment-plan-form.ts`, `lib/group-expense-form.ts`, `lib/movement-form.ts`, `lib/recurrence-form.ts`, `lib/account-form.ts`, `lib/cloud-auth.ts` y los módulos de detalle que aparezcan al medir.
- **Pruebas**: nuevas pruebas unitarias de las funciones extraídas y actualización de las pruebas de componente afectadas.
- **Guard**: la lista base de `tests/architecture-layers.test.mjs` se reduce al mover los hooks y se actualiza su ruta.
- **Dependencias**: ninguna.
- **Fuera de alcance**: `refactor-ui-primitives`, optimización de transacciones de IndexedDB (change aparte), división del bundle, i18n y cualquier cambio visual o de comportamiento.
