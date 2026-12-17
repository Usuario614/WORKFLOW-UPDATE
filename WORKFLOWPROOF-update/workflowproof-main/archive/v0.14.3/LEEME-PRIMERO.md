# WorkflowProof 0.14.3 — proyecto unificado

Actualizado el 17 de diciembre de 2026.

Este paquete es la base única para continuar WFP. Integra el código corregido de v0.14.2 y las mejoras útiles del kit v0.13.1 release-ready. No hace falta superponer los dos ZIP anteriores. La versión 0.14.3 consolida documentación, arranque, versiones y configuración; mantiene las correcciones del motor, los informes, la base de datos y la CI ya verificadas.

## 1. Cómo abrirlo

En Windows, extrae el ZIP completo y ejecuta `START_HERE_WINDOWS.bat`. Se requiere Node.js 22 o superior e internet para descargar las dependencias. El iniciador crea `.env.local` desde la plantilla pública solo si ese archivo no existe, instala las versiones del lockfile y abre el servidor de desarrollo. Usa la dirección que muestre Vite.

Alternativa desde una terminal en la raíz del proyecto:

```powershell
Copy-Item .env.example .env.local # Solo si no existe una configuración local
npm ci
npm run dev
```

Para revisar la versión antes de publicarla:

```powershell
npm run verify
npm run audit:ci
```

`dist/` contiene la compilación de producción. No abras `dist/index.html` directamente como un archivo local: utiliza un servidor HTTP o el alojamiento estático. `npm run preview` permite revisar la compilación después de `npm run build`.

## 2. Qué está implementado

- Motor determinístico de 60 reglas en Reliability, Recovery, Data Safety, Security, Maintainability y AI Safety.
- Análisis del grafo, conexiones rotas y nombres duplicados; manejo de ciclos y descendientes compartidos.
- Production Gates que separan el puntaje técnico de los riesgos abiertos. Un promedio alto no oculta hallazgos High/Critical.
- Cambios automáticos acotados, propuestas guiadas con aprobación y nueva auditoría del resultado.
- Comparación entre versiones y clasificación de hallazgos nuevos, resueltos, modificados y persistentes.
- Aceptación de riesgos con responsable y motivo; vencimiento opcional en la interfaz. El fingerprint impide heredar una aceptación si cambia materialmente el nodo. La penalización técnica se conserva.
- Release Pack con workflow, auditoría, plan de remediación, pruebas, riesgos aceptados, comparación, evidencia de self-test y SHA-256. Modo share-safe con redacción y conteo de cambios.
- Informes HTML listos para imprimir como PDF. El PDF se obtiene con Imprimir → Guardar como PDF del navegador.
- Informe ejecutivo de agencia con nombre, logo local, cliente, preparador, fecha de handoff, prioridades, checklist y fingerprint.
- Formularios de reserva y lista de espera; almacenamiento mediante RPC de Supabase cuando está configurado.
- Recibo de solicitud local descargable cuando no existe conexión a Supabase. Prepararlo no envía el pedido ni confirma un pago.
- Instrucciones de transferencia manual en USD, metadatos sociales, imagen social, preview sintético, FAQ y páginas legales en borrador.
- CLI, plantilla GitHub Actions, controles de permisos y vencimiento en SQL, pruebas reproducibles y versiones de dependencias fijadas al lockfile.

El análisis estático no ejecuta n8n, no prueba el comportamiento real del negocio y no constituye certificación de seguridad o cumplimiento.

## 3. Qué cambió respecto del kit release-ready

El kit v0.13.1 recibido tenía una cadena partida en `testsToMarkdown()` y comparaciones sobre `openCritical` y `openHigh` que podían ser undefined. Se corrigieron al integrar el diseño de informes.

También se reemplazaron tres comportamientos inseguros o incompletos: la comprobación de billing con `current_user` dentro de SECURITY DEFINER; el acceso ilimitado sin comprobar vencimiento; y la CI que aprobaba una carpeta sin exports, omitía subcarpetas o imprimía errores con contenido potencialmente sensible.

La nueva CI recorre subcarpetas, rechaza enlaces simbólicos y falla si faltan exports. Sus resultados muestran números de workflow y métricas agregadas, sin nombres, rutas de archivos, nodos, evidencia ni errores crudos del parser. Los documentos históricos se conservan en `archive/` y no son las instrucciones actuales.

## 4. Estado de las 16 sugerencias

“Implementado” significa presente en el código de este paquete. No significa publicado o conectado a una cuenta real. “Verificado local” significa cubierto por la suite de pruebas; no acredita el entorno remoto.

| # | Sugerencia | Estado actualizado |
| --- | --- | --- |
| 1 | Sincronizar el sample | Implementado. Se genera con el renderer del producto y muestra Handoff Sprint USD 149; no conserva la oferta de USD 49. |
| 2 | Pago e intake | Intake nativo y transferencia manual configurada. Existe soporte para un enlace público HTTPS de pago. No hay pasarela operativa, confirmación bancaria automática ni cobro recurrente demostrado. |
| 3 | Unificar documentación y precios | Guía única actual y referencias históricas archivadas. Precios: Free USD 0, Sprint USD 149, Agency Pro previsto USD 59/mes y Team & CI previsto USD 199/mes. |
| 4 | Metadatos y redes | Título, descripción, Open Graph, Twitter y PNG 1200×630. Las URL absolutas/canónica dependen del dominio real configurado al compilar. |
| 5 | Informes de agencia | Logo local, agencia, cliente, preparador y fecha. Atribución gratuita visible. Retirarla exige una consulta actual al servidor y un permiso activo no vencido; no se activa por entrar a la waitlist. |
| 6 | Preparar suscripciones | Campos y RPC de billing protegidos, lectura de permisos y control de vencimiento implementados y probados en SQL aislado. Webhook, conciliación de pagos y renovación automática pendientes. |
| 7 | Waitlist sin mailto | Formulario con consentimiento y RPC; tablas privadas. Requiere conexión y migración en el Supabase real. Sin conexión se informa que no puede guardarse. |
| 8 | CLI / Team & CI | CLI con códigos 0/1/2, gate recursivo y GitHub Action. Plantilla verificable localmente. La licencia/distribución comercial, políticas custom y soporte no se dan por activados. |
| 9 | Analítica mínima | Cinco hooks permitidos, consentimiento explícito y respeto de Do Not Track. No incluyen contenido del workflow. Requieren un cliente Plausible provisionado; no hay medición real por defecto. |
| 10 | Preview de informe | Preview estático sintético identificado como tal. No se presenta como captura de un cliente real. |
| 11 | FAQ | Cinco preguntas sobre privacidad, n8n audit, re-auditoría, IA/webhooks y branding. |
| 12 | Política de reembolso | Borrador sobre cancelación antes de revisión y fallos de entrega. No se promete encontrar tres defectos ni se incentiva inventar hallazgos. Falta confirmación comercial final. |
| 13 | Limpieza histórica | Documentos antiguos conservados bajo archive. Los fixtures SQL históricos de pruebas permanecen en supabase/tests/fixtures y no son migraciones de producción. |
| 14 | Terms / Privacy / Refunds | Páginas enlazadas y avisos actualizados. Los términos y reembolsos siguen como borradores; faltan datos legales finales y su revisión aplicable. |
| 15 | Versión coherente | Paquetes, lockfile, motor, UI y caché corresponden a 0.14.3. Se conserva una compilación dist generada desde esta fuente. |
| 16 | Pruebas E2E y móvil | Motor, CLI, exportación, renderizado React, gate y SQL aislado cubiertos. Fixture sintético de 64 nodos probado. El recorrido visual completo a 390 px, un export real grande y el entorno alojado siguen sin validación acreditada. |

## 5. Oferta comercial coherente

| Oferta | Precio | Alcance y condición |
| --- | --- | --- |
| Free Local | USD 0 | Escaneos locales, hallazgos, remediación segura y evidencia con atribución. Sin cuenta para analizar. |
| Handoff Sprint | USD 149, pago único | Hasta tres workflows sanitizados, revisión humana acotada, reporte ejecutivo, plan de remediación y una revisión posterior de los mismos flujos corregidos. |
| Agency Pro | USD 59/mes, previsto | Propuesta de informes sin atribución e historial cloud recurrente. Los componentes de permisos existen; las ventas y renovaciones automáticas no están activadas. |
| Team & CI | USD 199/mes, previsto | Propuesta de licencia comercial para pipelines privados, políticas y soporte. El gate técnico ya existe; el paquete comercial completo requiere implementación y validación adicionales. |

La entrega objetivo del Sprint es de dos días hábiles después de un intake válido y la confirmación de alcance. No equivale a una garantía universal de 48 horas desde cualquier transferencia. Se excluyen cambios en producción, ejecución de workflows, acceso a credenciales, implementación arbitraria y rondas adicionales no pactadas.

No hay un plan anual aprobado/configurado. La expresión “USD 49 anual” del dossier anterior no debe utilizarse como precio vigente. No se acreditan ventas, MRR, churn, retención o valor de adquisición con estos ZIP.

## 6. Cobro manual en USD

La plantilla pública configura el alias informado por el propietario, el beneficiario, Naranja X y la restricción a transferencias en USD entre cuentas argentinas. Naranja X no admite transferencias directas desde bancos del exterior según su información pública [R1]. No se incluyeron CUIL, CBU ni número de cuenta en la configuración pública del proyecto.

Proceso operativo: preparar o guardar intake, confirmar el alcance y las condiciones, recibir la transferencia por un medio compatible, verificar fondos efectivamente acreditados y asociarlos al pedido correcto. Un recibo local, una captura, un mensaje o una URL de retorno no confirman que haya dinero recibido. El Sprint es un servicio de pago único y no otorga automáticamente una suscripción.

Si Supabase no está conectado, el recibo se prepara solo en el dispositivo: el comprador debe enviarlo por el canal de soporte acordado para que el vendedor reciba la solicitud. No existe integración automática con la cuenta bancaria.

## 7. Supabase y permisos

Para una instalación nueva se utiliza `supabase/schema.sql`. Para actualizar la base original v0.13.1, v0.14.1 o el kit de Gemini se utiliza únicamente `supabase/migrations/20261217_release_hardening.sql`, con copia de seguridad previa y prueba en staging. No ejecutes fixtures SQL ni todos los archivos históricos como si fueran migraciones nuevas. Después de una migración exitosa se despliega la app actualizada.

El upgrade es atómico e idempotente en las rutas probadas. Si detecta la waitlist antigua del kit, la conserva en una tabla privada de legado. No incorpora esos correos como consentimiento nuevo. La captura activa usa consentimiento y RPC, con permisos de lectura de leads revocados a clientes públicos.

Los perfiles incluyen plan, estado, vencimientos y referencias de billing. Los clientes no pueden modificar billing o créditos directamente. `update_agency_branding` limita los campos de marca a la cuenta autenticada; `get_my_entitlements` lee sus propios permisos; `set_billing_subscription` está reservado a service_role. La clave service_role no debe entrar en VITE_*, el navegador, una CLI distribuida o un archivo público.

El guardado cloud de pago y la retirada de atribución necesitan plan Agency Pro/Team, estado active y vencimiento futuro. Si existen dos fechas de vencimiento, gobierna la anterior. Sin fechas válidas, o con estado trialing, canceled o past_due, no se concede el acceso de pago de esta versión. La función de billing actualiza ambas fechas a la vez. Un operador confiable debe confirmar pago y cuenta antes de conceder derechos.

La verificación de permisos en la app no convierte un HTML editable en DRM. Los derechos cloud sí se comprueban en SQL; cualquier producto local distribuible también necesita condiciones y un modelo de licencia comercial apropiado.

## 8. Privacidad y analítica

El JSON se analiza localmente. Solo la acción explícita de guardar envía a Supabase el informe completo, score, nombres de workflow/archivo y evidencia de nodos. Los campos de marca y los nombres introducidos en el informe se incluyen tal como se escriben. La redacción automática reduce exposición, pero exige revisión antes de compartir.

La reserva envía email, agencia, cantidad de flujos, propósito breve y consentimiento cuando Supabase está configurado; la waitlist guarda email y consentimiento. Esos formularios no deben recibir credenciales, datos de clientes o exports JSON.

Los hooks de analítica son demo_loaded, workflow_scanned, release_pack_downloaded, sample_report_opened y pricing_cta_clicked. Solo se invoca un cliente Plausible ya configurado después del consentimiento; no se aceptan propiedades del workflow y se omiten parámetros de consulta en la URL enviada por estos hooks. No hay proveedor activo ni script externo incluido por defecto. Antes de activar analítica debe revisarse también la configuración efectiva del proveedor y su tratamiento de metadatos de red.

## 9. CLI, CI y evidencia de pruebas

`node scripts/audit-workflow.cjs workflow.json` devuelve 0 si no hay High/Critical abiertos, 1 si el gate exige revisión y 2 ante entrada o análisis inválidos. Una salida 0 no equivale a certificación ni sustituye staging. `npm run audit:ci` revisa los exports de workflows/ y escribe solo agregados; el ejemplo incluido es sintético.

La suite `npm run verify` integra TypeScript, 16 escenarios del motor, siete regresiones de CLI/grafo, pruebas de redacción/escape/renderizado, fixture sintético de 64 nodos, renderizado React de los tres planes, hooks de analítica con consentimiento, casos de permisos/atribución y errores de CI, cuatro rutas de instalación/upgrade SQL mediante PGlite y el build de producción.

Las pruebas de PostgreSQL se ejecutan en memoria, con usuarios y roles sintéticos, sin datos reales. Comprueban idempotencia, consentimiento, RLS, protección de billing, créditos gratuitos, acceso vigente, vencimiento ausente/expirado y cancelación. No prueban por sí solas el despliegue de Supabase/PostgREST de una cuenta real.

Quedan por validar en un entorno conectado: auth y RLS reales, formularios y guardado cloud, cuenta/permiso pagado vigente y vencido, logs de CI remota, móvil a 390 px y el flujo completo DropZone → Dashboard → Exportar usando un export real grande. Los tests locales registrados no se presentan como esas validaciones externas.

## 10. Activación y prioridades

1. Ejecutar la suite local y revisar esta versión única. Mantener los ZIP anteriores como referencia histórica, no como archivos para sobrescribir encima.
2. Confirmar dominio y datos legales del vendedor. Revisar alcance, reembolsos y soporte antes de aceptar pagos.
3. Respaldar y actualizar Supabase por la ruta correcta; probar permisos y usuarios en staging. Configurar VITE_SUPABASE_URL y la clave publicable/anon en el host y reconstruir.
4. Configurar VITE_PUBLIC_SITE_URL con el origen HTTPS real, o utilizar RENDER_EXTERNAL_URL en el build de Render. Verificar metadatos, preview y enlaces legales.
5. Desplegar la app que corresponde a esa base y probar formularios, guardado, exportación y móvil. Configurar el job de GitHub Actions como requisito antes de desplegar cambios de workflows.
6. Probar recepción/conciliación manual del Sprint. Si se desea cobro internacional o recurrente, provisionar un proveedor y desarrollar webhook firmado, idempotencia, manejo de eventos fuera de orden, cancelaciones y reembolsos. No confiar en redirecciones del cliente para activar un plan.
7. Probar la oferta con agencias y registrar resultados reales antes de ampliar producto o presentar proyecciones como tracción.

## 11. Sugerencias estratégicas actualizadas

El posicionamiento verificable hoy es QA y evidencia de entrega para workflows n8n. “AI & Automation Governance Gate” puede ser una hipótesis de categoría futura, pero no acredita gobierno enterprise, cobertura completa de IA ni cumplimiento normativo. Mantener WorkflowProof evita un cambio de marca innecesario mientras se valida la oferta.

La prospección propuesta de 30–50 agencias y los primeros 3–5 Sprints son objetivos, no ventas o resultados acreditados aquí. Medir solicitudes calificadas, entregas pagadas, tiempo de revisión, hallazgos confirmados, segundas compras y objeciones. Publicar casos o testimonios solo con autorización específica. No se realiza prospección ni se envían mensajes por generar este paquete.

Para Agency Pro, medir uso repetido y necesidad de evidencia/historial antes de prometer que las agencias pagarán sin dudar. Para Team & CI, completar licenciamiento, políticas y soporte antes de vender esa oferta como producto completo. El mapeo a OWASP, adaptadores Make/Zapier y una página de verificación son líneas futuras de investigación, no capacidades presentes.

Un eventual badge debe identificar fingerprint, fecha y alcance de la revisión sin prometer certificación. La aceptación de riesgos de alto impacto con vencimiento obligatorio, la protección antibots de formularios y los procesos de retención/borrado son mejoras operativas que conviene evaluar; no se declaran ya implementadas.

## 12. Ingresos y eventual venta

Las cifras del dossier anterior son escenarios. Cinco Sprints a USD 149 suman USD 745 de ingreso puntual, no MRR. Veinte Agency a USD 59 serían USD 1.180 de MRR; tres Sprints adicionales aportarían USD 447 puntuales. Veinticinco Agency y ocho Team sumarían USD 3.067 de MRR teórico y USD 36.804 de ARR si fueran suscripciones reales sostenidas.

Aplicar 3× al ARR anterior produce USD 110.412 como operación matemática; no demuestra que exista un comprador ni que ese múltiplo corresponda a WFP. En adquisiciones de SaaS pequeños también pesan beneficios, retención, crecimiento, dependencia del fundador, propiedad intelectual y riesgo técnico [R2]. No se presenta una valuación actual probada de USD 7.000, USD 15.000 o USD 100.000.

La preparación de una venta debería reunir propiedad/IP y licencias, código y CI reproducibles, métricas reales, costos, concentración de clientes, términos definitivos, obligaciones de soporte y un plan de transferencia. Soporte de transición, exclusividad y una eventual licencia perpetua se negocian por separado; no hay condiciones de venta nuevas aprobadas en este paquete.

## 13. Archivos y referencias principales

- `src/engine/`: reglas, scoring, grafo, reparación, propuestas, pruebas y redacción.
- `src/components/AgencyHandoff.tsx` y `src/utils/handoff.ts`: informe de agencia.
- `src/components/AgencyMarketing.tsx`: planes, intake, waitlist, FAQ y preferencias de eventos.
- `src/lib/entitlements.ts`: validación de vigencia de permisos del cliente oficial.
- `scripts/ci-gate.cjs` y `.github/workflows/workflowproof.yml`: gate de CI.
- `supabase/README.md`, `schema.sql` y la migración release_hardening: instalación y upgrade.
- `public/terms.html`, `privacy.html`, `refunds.html`: textos de producto y borradores comerciales.
- `archive/`: documentación de versiones anteriores; `supabase/tests/fixtures/`: esquemas históricos usados solo como entradas de prueba.

Fuentes internas: los dos ZIP indicados por el propietario, el código de v0.14.2 y el historial de comprobaciones locales. El dossier estratégico anterior se usa como referencia de sugerencias, no como prueba de ingresos, estado productivo o instrucciones autorizadas de publicación.

[R1] Naranja X, transferencias en USD: https://www.naranjax.com/blog/novedad-en-que-puedo-usar-los-dolares-de-mi-cuenta-naranja-x

[R2] Acquire.com, informe de múltiplos de adquisiciones de 2026: https://blog.acquire.com/acquire-com-biannual-acquisition-multiples-report-jan-2026/

La presencia de conectores o permisos en un chat no acredita que una migración o un despliegue se hayan ejecutado. Este paquete entrega código, compilado, instrucciones y evidencia local; la activación real se confirma con resultados del entorno alojado.
