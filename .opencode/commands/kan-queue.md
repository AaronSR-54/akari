---
description: "Revisa la cola de Kan.bn sin escribir en el tablero"
---

Revisa la cola de Kan.bn.

1. Ejecuta `node scripts/kan-sync.mjs queue --json`.
2. Resume las tarjetas libres de `TO DO` (`claimable: true`) y las ya reclamadas con su change, rama y persona.
3. No muevas, asignes ni crees tarjetas: esta consulta es de solo lectura.
4. Pregunta siempre al usuario qué tarjeta o tarjetas quiere reclamar. No elijas por tu cuenta, aunque pida «alguna», «la que sea» o «tú decides»: en ese caso vuelve a listar las libres y espera una elección concreta.
5. Si el usuario pide reclamar una tarjeta, usa el `publicId` de la salida y propone el `claim` correspondiente; no inventes identificadores.
6. Si el usuario confirma el claim, ejecútalo y crea solo el propose del change. Al presentar los artefactos, detente: no ejecutes `/opsx-apply` ni implementes nada hasta que el usuario lo pida expresamente.

Argumentos opcionales: `$ARGUMENTS`
