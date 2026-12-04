# Design

## Reparto

- **Lib**: pasos, metadatos y conversión del borrador. Sin React.
- **Hook `useOnboarding`**: estado, refs de inicialización y redirección, efectos
  de ajustes/nube, guardado con `updateProfilePreferences`, demo y cierre.
- **Hook `useOnboardingLayout`**: dos `ResizeObserver` con las mismas
  dependencias (`step`, `error` y `step`).
- **Componentes**: reciben valores, errores, `busy` y callbacks; no conocen
  router, toasts ni repositorios.
- **Pantalla**: compone cabecera, lateral, progreso y paso actual.

## Contratos conservados

- El nombre no se pisa si la persona escribe antes de cargar ajustes
  (`nameTouched`).
- `fromSignup` evita saltar el asistente al venir del alta.
- Con sesión de nube fuera del alta, se marca `onboardingCompleted` y se
  redirige al resumen.
- El cierre marca `onboardingCompleted`, abre sesión temporal si no hay nube,
  limpia la intención de alta y navega a `/`.
- La demo guarda el perfil, carga ejemplos, vuelve a guardar el perfil y navega.

## Riesgos

El riesgo es alterar el orden de efectos o perder la medición de alturas. Los
efectos se mueven sin cambios y la nueva prueba de página recorre nombre, divisa,
ingreso omitido, bancos y cierre, además del atajo de datos de ejemplo.
