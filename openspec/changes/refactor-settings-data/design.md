# Design

`useSettingsDataActions` compone `useSettingsStorage` (I/O) con `useToast` y el
router:

- `exportData`: obtiene el JSON, lo descarga con `downloadTextFile` y avisa.
- `importData`: rechaza si hay cuenta conectada, importa, limpia el input y
  conserva el `finally`.
- `loadDemoData`: sustituye por ejemplos y navega al resumen.
- `resetData`: borra la base local y navega al onboarding.
- `confirm` distingue demo y borrado; la importación abre el selector de archivo
  directamente, igual que antes.

Los paneles reciben valores y callbacks. `SettingsDataPanel` conserva cada
`SettingRow`, su tono y sus textos; `SettingsStorageCards` calcula el porcentaje
con `storageUsagePercent` y pinta las mismas tarjetas. El tipo `StorageStatus` se
toma de `lib/storage-error`, que ya reexporta `@akari/data`.

## Riesgos

El riesgo es que un `catch` deje de limpiar `busy` o que el input de importación
no se vacíe. Se conservan ambos y la prueba de página cubre exportación, cambio
de tema, edición de perfil y confirmación de datos de ejemplo.
