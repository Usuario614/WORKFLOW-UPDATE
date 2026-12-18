# WFP 0.14.3 — consolidación única

- Base: v0.14.2 corregida, que ya incorpora las mejoras útiles de v0.13.1 release-ready.
- Versión coherente en paquetes, motor, UI y caché.
- Guía central en español con las 16 sugerencias, capacidades presentes, pruebas, precios y activaciones pendientes.
- Notas de activación/release antiguas archivadas; rutas de instalación vigentes unificadas.
- Inicio de Windows actualizado a Node.js 22+, npm ci y copia inicial no destructiva de la plantilla de entorno.
- Dependencia directa de Supabase fijada a la misma versión ya resuelta en el lockfile; no se introduce una actualización de versión de esa biblioteca.
- El compilado dist se genera desde esta fuente. No se redistribuyen node_modules, .git, configuraciones privadas ni el ZIP antiguo como código activo.

Se mantienen los tests de motor, CLI, informes, privacidad, vigencia de permisos, CI y migraciones SQL aisladas. Las notas v0.14.2 preservadas en archive describen la corrección técnica previa; esta consolidación no afirma nuevos cobros, ventas o despliegues remotos.
