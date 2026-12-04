# Design

## Estructura

```text
apps/web/src/hooks/
  index.ts                 # export * from './data'
  data/                    # lecturas de repositorios y live queries
  cloud/                   # auth, contadores, polling y cambios locales
  forms/                   # borradores y envío de formularios
  layout/                  # sticky, alturas, scroll, carrusel y medidas
  screens/                 # estado de pantallas, onboarding y acciones
```

## Reparto

- `data/`: accounts, categories, groups, installments, movements, notifications,
  overview, recurrences, settings y live-query.
- `cloud/`: use-cloud-auth-form, use-cloud-counters, use-cloud-local-changes y
  use-cloud-polling.
- `forms/`: use-account-form, use-group-expense-form, use-installment-plan-form,
  use-movement-form y use-recurrence-form.
- `layout/`: use-account-detail-layout, use-detail-columns-height,
  use-movements-scroll, use-sticky-column, use-carousel, use-fit-count y
  use-min-width.
- `screens/`: onboarding, app-shell, ajustes, pagos, categorías, detalles y
  acciones de pantalla.

## Imports

El movimiento cambia la profundidad de las rutas relativas. Se recalcula cada
import relativo desde la nueva ubicación; los componentes pasan de
`../hooks/...` a `../../hooks/...` o `../hooks/...` según su profundidad. El
barrel `hooks/index.ts` mantiene `useAccounts`, `useSettings`, etc.

## Guard

`test/architecture-layers.test.mjs` excluye hoy `components/hooks/`. La
exclusión pasa a `hooks/`; los componentes siguen sin poder importar
`@akari/data`, Dexie o Supabase directamente.
