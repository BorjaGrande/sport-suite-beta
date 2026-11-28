# 04 — Especificación de Planner v0.1

Estado: especificación candidata F1, lista para revisión técnica; no release de software. Nombre de trabajo WOD Suite / SPORT Suite. Fuente principal: arquitectura maestra v2.0 §10. En caso de divergencia prevalece Parte I. Objetivo: PWA local que permite preparar, revisar, publicar localmente y reutilizar sesiones CrossFit y rugby con datos sintéticos. Validar que el modelo no obliga a convertir una sesión colectiva en WOD.

## Alcance priorizado

| ID | Prioridad | Requisito y aceptación |
|---|---|---|
| PL-01 | P0 | Inicio, selección/creación de programa y organización demo; identidad separada; no login real |
| PL-02 | P0 | Calendario diario/semanal/mensual, semana ISO lunes-domingo, navegación hoy/anterior/siguiente, cambio de año correcto |
| PL-03 | P0 | CRUD borrador sesión con fecha civil, título, objetivo, deporte, programa; varios entrenos por día |
| PL-04 | P0 | Editor de bloques ordenables y actividades; CrossFit mobility/warmup/strength/skill/WOD/accesorios; rugby warmup/fuerza/potencia/acondicionamiento/técnica/táctica/contacto/recuperación |
| PL-05 | P0 | Campos por perfil, unidades explícitas y validación; WOD config discriminada opcional sólo donde procede |
| PL-06 | P0 | Guardado automático local con indicador guardando/guardado/error; restauración tras cierre y modo avión |
| PL-07 | P0 | Borrador, revisión local, publicación local inmutable, nueva revisión con motivo, archivado; no distribución a usuarios |
| PL-08 | P0 | Duplicar sesión y semana con nuevos IDs; no copiar resultados; previsualizar y confirmar colisiones, no sobrescribir |
| PL-09 | P0 | Plantillas reutilizables CrossFit/rugby, sin nombres reales, conservan estructura; biblioteca mínima de movimientos/actividades y entrada manual |
| PL-10 | P0 | Exportación/importación backup JSON versionado, validar completo antes de escritura atómica; vista previa, reemplazo con confirmación y backup previo; no fusionar automáticamente |
| PL-11 | P0 | Historial de revisiones y eventos locales mínimos; distinguir demo/real, sólo sintético admitido en F1 |
| PL-12 | P0 | PWA responsive e instalable cuando navegador lo permita; offline tras precarga, sin depender de CDN runtime; no prometer instalación automática |
| PL-13 | P1 | Ciclos opcionales macro/meso/micro; programas por temporada; biblioteca ampliada y filtros |
| PL-14 | P1 posterior | Exportadores v2 y adapters, sin abrir enlaces incompatibles; integración activa F3 tras F2 y pruebas |
| PL-15 | P2 | Análisis de carga/interferencias, adaptadores adicionales; no inteligencia clínica |

Fuera de alcance v0.1: gestión real de socios, personal, clases, pagos, horarios laborales, convocatorias, portal deportista, sincronización multiusuario, consultoría, IA externa, integración activa con betas, importar backups privados de estas apps. No backend real ni datos identificables. P0 incluye plantillas y publicación local según arquitectura maestra; ciclos y analítica no bloquean la primera entrega.

## Pantallas y navegación

1. Calendario (vista por defecto): cabecera nombre provisional, selector organización demo/programa, fecha y vistas, botón nueva sesión; tarjetas con deporte, título, estado, duración si conocida. Día con varias sesiones ordenado por orden manual, no fingir horario. Accesibilidad con texto además de color.
2. Editor: cabecera título/fecha/programa/objetivo, selector deporte antes de crear bloques, añadir/reordenar/duplicar bloques y actividades, controles numéricos con unidades; vista previa texto. Cambiar deporte de sesión no vacía datos silenciosamente: validar y confirmar conversiones o duplicar.
3. Programas y plantillas: crear/editar metadatos de programas, elegir plantillas, previsualizar, duplicar. Cada instancia tiene IDs propios; editar plantilla no cambia sesiones anteriores.
4. Historial: versiones de sesión, estado, fecha, motivo y comparación; restaurar versión como nuevo borrador. Publicación local no implica notificación ni envío.
5. Ajustes y datos: idioma inicial español, zona de demo Europe/Madrid configurable, exportar, importar, restablecer demo con doble confirmación, información de versión/estado offline.

Flujo principal: crear programa → elegir día → crear borrador → añadir bloques → validar → revisar → publicar localmente → duplicar a otra fecha. La acción guardar no significa realizar entrenamiento. No sumar RPE prescrito como resultado real. La interfaz muestra errores junto a campo y conserva contenido. El botón publicar se deshabilita con errores estructurales. Se puede editar borrador incompleto; datos desconocidos no se autocompletan como hechos.

## Prescripciones sintéticas para pruebas (no planes reales)

CrossFit demo, fecha 2026-11-30: movilidad 5 min, warm-up 3 rondas con movimientos de ejemplo, strength 3×5 (carga no especificada), WOD AMRAP 8 min, 6 air squat / 8 sit-up. Rugby demo, fecha 2026-12-01: preparación física 20 min con bloques warmup 5 min, aceleración 4×10 m con descanso indicado, fuerza/potencia y vuelta a calma, objetivo técnico genérico; fecha relativa al partido opcional, no requiere AMRAP ni FT. Estos fixtures prueban datos y UI, no prescriben carga a deportistas reales. Incluir segundo entrenamiento mismo día, sesión sin duración, y semana que cruza diciembre/enero.

## Persistencia y repositorio

Propuesta `sport-suite-beta` con `apps/web`, `modules/planner`, `packages/core`, `packages/contracts`, `packages/sports`, `tests`, `docs`; placeholders de Manager/Intelligence/HQ sólo documentación, no módulos vacíos innecesarios. `domain` sin dependencias de navegador, `application` casos de uso, `infrastructure` IndexedDB/backup, `ui` React. API de repositorio: get/list/create/saveDraft/publish/revise/archive/duplicate/export/import; transacción entidad+evento. Base nueva `sport-suite-planner-v1`, schemaVersion 1, stores organizations/programs/sessions/revisions/templates/events/settings. IndexedDB migración versionada; no borrar datos al actualizar. Límites propuestos F1: backup 5 MiB, 1000 sesiones, 50 bloques por revisión, 100 actividades por bloque; validar límites totales, no truncar; evaluar rendimiento antes de elevarlos. Archivo JSON envelope con kind `planner.backup`, schemaVersion, exportedAt UTC, dataClass synthetic, datos y eventos; excluir cache, tokens y preferencias sensibles. F1 no importa otros kinds. Al restaurar, comprobar todas FK y IDs, cardinalidades, perfiles, fechas y versiones antes de modificar; transacción aborta en fallo, export previo. No depender de localStorage común de las betas.

Build estático: URL base compatible con subruta GitHub Pages; service worker de scope propio, recursos hash/version, caché de assets sólo, actualización notificada y diferida si cambios sin guardar; versión visible. No borrar cachés ajenas. HTTPS en staging. No fijar versiones de dependencias hasta disponer de entorno y lockfile; build reproducible y rollback por tag/snapshot. No publicar secretos ni datos reales. Soporte inicialmente iPhone Safari/PWA y escritorio Chromium; otros navegadores se evalúan. No mezclar pruebas del motor con validaciones reales en dispositivo.

## Backlog de ejecución

| Sprint lógico | Resultado | Dependencia |
|---|---|---|
| F1.01 | Skeleton, dominio, tipos/perfiles, IndexedDB y tests de repositorio | Cierre baseline F0 para contratos; scaffold aislado posible |
| F1.02 | Calendario, CRUD programas/sesiones y editor | F1.01 |
| F1.03 | Revisiones, duplicado, plantillas, backup/import, eventos | F1.02 |
| F1.04 | PWA, accesibilidad, pruebas, README, CHANGELOG, ZIP y publicación beta | F1.03 |
| F1.05 | Validación iPhone/escritorio y defectos, decisión P1 | F1.04 |

## Pruebas de aceptación previstas (no ejecutadas)

P01 calendario ISO semana cruzando año; P02 fechas bisiestas y zona; P03 dos sesiones mismo día; P04 CRUD borrador; P05 CrossFit AMRAP con config válida; P06 FT CAP=0 y objetivo opcional; P07 Rugby sin WOD; P08 errores de unidades y campos; P09 reordenar actividades; P10 publicación y revisión inmutable; P11 duplicado sin compartir IDs; P12 semana con colisión; P13 plantilla desacoplada; P14 cierre/recarga persistencia; P15 modo avión después de precarga; P16 export/import roundtrip; P17 JSON corrupto, versión desconocida y exceso de tamaño no alteran DB; P18 FK cruzada rechazada; P19 falta de espacio muestra error; P20 update SW conserva datos/cachés ajenas; P21 teclado/lector/contraste/táctil; P22 datos demo no se confunden con resultados reales; P23 no envío de datos a red salvo assets; P24 rollback y backup previo; P25 compatibilidad iPhone Safari/PWA y escritorio; P26 no se modifican las betas existentes. Registrar evidencia, fecha, versión, dispositivo y resultado esperado/obtenido. Puerta F1: todos P0 probados, cero defectos críticos, backup restaurado y funcionamiento offline validado. F2 se diseña para seguridad/aislamiento antes de cualquier piloto real.
