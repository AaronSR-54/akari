# Design

## Principios

La regla de dos usos y la paridad exacta de clases mandan. Cada extracción
conserva el HTML y las clases renderizadas; si una variante no puede reproducir
las clases exactas, no se crea.

## `FormActions`

Cinco formularios comparten este bloque:

```tsx
<div className="flex flex-wrap justify-end gap-2 pt-2">
  <Button variant="tertiary" onClick={onCancel}>Cancelar</Button>
  <Button type="submit" loading={saving}>…</Button>
</div>
```

La primitiva solo envuelve el contenedor, no los botones: las etiquetas, el
`loading` y los `disabled` son de cada formulario.

```tsx
<FormActions>{/* botones */}</FormActions>
```

`padded` (por defecto `true`) añade `pt-2`; `group-form` es el único uso sin
padding y pasa `padded={false}`. No se usa `className` para quitar una clase
porque `cn` concatena sin deduplicar.

## `Button` con variante `danger`

Hoy:

```tsx
<Button className="bg-status-danger text-text-inverse">Eliminar</Button>
```

Después:

```tsx
<Button variant="danger">Eliminar</Button>
```

La variante añade exactamente `bg-status-danger text-text-inverse`, ni una clase
más. Se mantiene el resto del contrato de `Button` (tipo, foco, `loading`).

## `accountOptions`

```ts
export function accountOptions(accounts: Account[]): SelectOption[] {
  return accounts.map((account) => ({
    value: account.id,
    label: `${account.name} · ${account.currency}`,
  }));
}
```

Es pura y recibe las cuentas; no conoce hooks ni React. Se prueba con dos
cuentas de divisas distintas.

## `lib/upcoming.ts`

El componente `UpcomingInstallments` conserva el JSX, el `useState` del modo de
progreso y los enlaces. Salen a `lib`:

- `ProgressMode`, `nextProgressMode`, `planProgressLabel` (ya eran puras).
- `buildUpcomingEntries(plans, recurrences, today)`: filtra activos, proyecta la
  próxima fecha y ordena con el mismo criterio actual (atrasados primero, luego
  fecha, concepto y clave).
- `upcomingCountLabel(totalActive, listed, hasRecurrences)`: la etiqueta
  «N de M pagos activos» sin ramas dentro del componente.

Los tipos de entrada/salida viven junto a las funciones; no tocan dominio.

## Riesgos

El riesgo es visual: una clase distinta cambia el layout. Se verifica con
pruebas de componente existentes y una comprobación de clases renderizadas en
las pruebas nuevas de la primitiva.
