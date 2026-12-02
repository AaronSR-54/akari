# Línea base de rendimiento

Generado: 2026-12-02T17:28:39.530Z
Commit: `4561514`
Viewport: 1440x900 · CPU: 4× · Reloj: 2026-11-29T12:00:00
Plataforma: darwin-arm64 · Node: v26.4.0

| Ruta | TTFB | DCL | Load | LCP | CLS | Tareas largas | JS | CSS | Total | IDB (open/tx) | Muestras |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `/` | 5 ms | 26 ms | 75 ms | 250 ms | 0.000 | 0 (0 ms) | 353.0 kB | 60.3 kB | 435.0 kB | 1/50 | 2 |
| `/cuentas/demo-acc-day` | 8 ms | 65 ms | 65 ms | 262 ms | 0.000 | 0.5 (26 ms) | 354.3 kB | 60.3 kB | 435.1 kB | 1/44 | 2 |
| `/movimientos` | 2 ms | 22 ms | 65 ms | 234 ms | 0.000 | 0 (0 ms) | 347.9 kB | 60.3 kB | 424.5 kB | 1/38 | 2 |
| `/movimientos/demo-mov-dinner` | 10 ms | 72 ms | 72 ms | 244 ms | 0.000 | 0 (0 ms) | 353.9 kB | 60.3 kB | 431.8 kB | 1/43 | 2 |
| `/pagos` | 2 ms | 26 ms | 68 ms | 456 ms | 0.000 | 1 (226 ms) | 347.9 kB | 60.3 kB | 432.8 kB | 1/39 | 2 |
| `/cuotas/demo-plan-trip` | 6 ms | 67 ms | 67 ms | 238 ms | 0.000 | 0 (0 ms) | 351.5 kB | 60.3 kB | 430.1 kB | 1/36 | 2 |
| `/recurrentes/demo-rec-netflix` | 6 ms | 67 ms | 67 ms | 228 ms | 0.000 | 0 (0 ms) | 352.5 kB | 60.3 kB | 430.3 kB | 1/37 | 2 |
| `/grupos/demo-grp-flat` | 7 ms | 66 ms | 67 ms | 260 ms | 0.000 | 0 (0 ms) | 357.0 kB | 60.3 kB | 434.8 kB | 1/43 | 2 |
| `/preguntas` | 3 ms | 23 ms | 69 ms | 200 ms | 0.000 | 0 (0 ms) | 353.0 kB | 60.3 kB | 429.5 kB | 1/36 | 2 |
| `/ajustes` | 2 ms | 24 ms | 68 ms | 212 ms | 0.000 | 0 (0 ms) | 347.9 kB | 60.3 kB | 424.5 kB | 1/34 | 2 |

Los bytes usan `encodedBodySize`, así que no dependen de la caché. Los contadores de IndexedDB son aproximados: cuentan aperturas y transacciones, no consultas individuales.
