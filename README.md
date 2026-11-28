# WOD Suite / SPORT Suite — Planner Alpha 2

Versión `0.1.0-alpha.2` · F1.02. Nombre provisional. Sólo datos sintéticos. Sin backend, sin integraciones.

## Desarrollo
Requiere Node y TypeScript 5.8.3. `npm run build` compila en `dist/`. `npm test` compila y ejecuta las pruebas unitarias. `node scripts/bundle.mjs` produce `release/index.html` independiente para subir a Pages desde iPhone y `release/bundle-check.mjs` para comprobar sintaxis (`node --check release/bundle-check.mjs`). `npm run serve` sirve el build modular localmente. `python tests/browser.py` ejecuta la prueba E2E con Playwright/Chromium si el entorno permite navegación de prueba. Ver informe `docs/F1_02.md`.

## Publicación
Subir solamente `release/index.html` a la raíz del repositorio de pruebas `sport-suite-beta` y mantener Pages en `main / (root)`. No subir documentos internos a un repositorio público. No cambiar Contador ni Generador. Conservar el HTML anterior, pero no hacer rollback de datos automáticamente: Alpha 1 no conoce los nuevos estados de Alpha 2. La base IndexedDB sigue siendo `sport-suite-planner-v1`, schema 1. Actualizar con mismo navegador y URL, sin limpiar datos. Antes de editar, verificar el borrador de Alpha 1. No usar datos de terceros. No existe backup de registros de usuario hasta F1.03.

## Verificación
31 pruebas unitarias superadas, compilación y sintaxis del bundle correctas. Pruebas E2E bloqueadas por política de navegación del entorno; no se acredita funcionamiento completo en dispositivo. El fixture `tests/fixtures/alpha1.html` es el HTML publicado de Alpha 1. Las pruebas de migración y UX deben completarse antes de cerrar F1.02.
