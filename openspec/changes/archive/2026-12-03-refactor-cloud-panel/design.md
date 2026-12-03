# Design

## Utilidades puras

`cloud-session.ts` agrupa lo que no depende de React:

- `rememberConnectIntent`, `readConnectIntent`, `clearConnectIntent`.
- `cloudAuthMessage` y `cloudErrorMessage`, con los mismos textos traducidos.
- `cloudProfileKey`.
- `cloudConnectMode(owner)`, que conserva la cuenta existente (`keep`) y solo
  lee la intención cuando el dispositivo aún no tiene dueño.

`cloud-status.ts` traduce `CloudStatus` a etiqueta, tono y explicación, y
formatea la última sincronización con `date-fns` y locale `es`.

## Componentes

- `CloudAuthForm` conserva el hook `useCloudAuthForm` y todo el formulario.
- `CloudAuthDialog` compone el modal con logo y formulario.
- `CloudAccountCard` usa `useCloud`, `useRouter` y `useToast`; recibe el mismo
  `variant`, `bare`, `defaultName` y `onConnected`.

`account-panel.tsx` reexporta los tres componentes para que `login`,
`onboarding`, `settings` y las pruebas mantengan su import actual.

## Riesgos

El riesgo es doble: cambiar un mensaje de Auth o perder la animación de altura.
Los textos se copian literalmente y las pruebas de `account-panel` siguen
cubriendo el formulario y el diálogo; las nuevas pruebas fijan las traducciones
y los estados.
