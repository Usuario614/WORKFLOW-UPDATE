# Verificación local del paquete unificado 0.14.3

El 17 de diciembre de 2026 se ejecutaron desde la fuente actual `npm run sample:handoff`, `npm run verify` y `npm run audit:ci`, con salida exitosa.

La suite incluye TypeScript; 16 escenarios del motor; 7 regresiones de CLI/grafo; exportación y redacción; escape HTML; URL de pago; fixture sintético de 64 nodos; renderizado React de tres planes; telemetría con consentimiento; severidades opcionales/Markdown; atribución; vigencia de permisos; y gate con carpeta ausente/vacía, subcarpetas, entrada inválida y protección de logs.

PGlite ejecutó cuatro rutas SQL: instalación nueva, v0.14.1, kit de Gemini y v0.13.1 original. Pasaron migración repetida, consentimiento, leads privados, RLS, ACL de billing, créditos, permisos pagados, vencimiento y cancelación. El gate del ejemplo sintético devolvió PASS, score 100 y cero High/Critical abiertos.

El build de producción se generó con Vite desde el código 0.14.3. Package, lockfile y versión del motor/UI están alineados; la dependencia directa Supabase se fijó al valor ya resuelto en el lockfile. No se afirma una actualización nueva de la biblioteca.

No se acredita aquí CI remota, aplicación de migraciones a una cuenta real, pagos, despliegue alojado o prueba visual completa a 390 px. Los fixtures son sintéticos; falta probar un export real grande y la integración remota en staging. Este registro documenta comprobaciones locales de esta entrega.
