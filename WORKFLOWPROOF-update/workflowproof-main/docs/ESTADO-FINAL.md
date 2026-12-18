# Estado final — WorkflowProof v0.15.0

17 diciembre 2026. Esta matriz informa implementación y evidencia; no presenta integraciones externas como activas.

| Solicitud | Estado y evidencia |
|---|---|
| Free $0 / Sprint $149 hasta 3 / Agency $59 | Implementado; Agency renovado manualmente cada 30 días; Team $199 adicional |
| Hero, trust-row, features, dashboard para agencias | Implementado; banner según riesgos abiertos |
| App en inglés, SEO/OG/Twitter | Implementado; origen HTTPS real se configura antes de publicar |
| Sample y documentación comercial sincronizados | Implementado; sample generado por renderer real con demo sintética y hash real |
| WorkflowProof — AI & Automation Governance Gate | Implementado en UI, metadatos y documentación activa |
| Preview visual junto al ingreso | Captura real del reporte, con datos sintéticos, visible antes del DropZone |
| FAQ 5 preguntas | Implementado antes del footer |
| SQL de planes/branding/entitlements/waitlist | Implementado y probado en PostgreSQL PGlite; no desplegado en nube activa |
| Modal waitlist con Supabase | Implementado; sin variables nube se informa indisponibilidad y no simula envío |
| Link real PSP / intake postpago | Intake funcional local o RPC. Cobro elegido: transferencia USD doméstica. No hay link internacional/PSP activo |
| Webhook compra/cancelación/renovación | Receptor HMAC de eventos del operador + SQL atómico, idempotente y ordenado, probado localmente. No es webhook de banco ni PSP automático y requiere despliegue |
| Garantía Sprint | Política clara de entrega/corrección/devolución, sin inventar una cantidad mínima de hallazgos |
| White-label reportes | Modal, encabezado ejecutivo, KPIs, badge gratuito y verificación de licencia/entitlement |
| Logo directo PNG/SVG | Implementado; SVG simple validado y convertido localmente a PNG; contenido activo rechazado |
| Resumen y SHA-256 portada | Implementado; huella de contenido, no firma de aprobación |
| Print / Save as PDF | Botón real dentro del HTML; PDF renderizado en Chromium |
| Catálogo 60 reglas | Verificado con integridad del array y clasificación de cada ID |
| Action/guía CI sin evidencia sensible | Plantillas incluidas; resumen agregado sin nombres/contenido |
| OWASP API/LLM | 60 reglas clasificadas; relaciones contextuales, reglas operativas sin equivalencia explícita; no certificación |
| CLI directorio y summary-only | Implementado y probado; rechazo de symlinks, vacío y errores sin exponer evidencia |
| verify en CI remoto obligatorio | CI remota SUCCESS; protección obligatoria de rama aún no configurada. Ver evidencia y límites debajo |
| >50 nodos y móvil 390px | 64 nodos sintéticos, recorrido navegador a 1280/390px y exportación. Flujo REAL de cliente >50 nodos: no disponible |
| Licencia y páginas legales | Términos comerciales, privacidad, devoluciones y arrepentimiento con identidad/domicilio confirmados, footer enlazado |
| Archivo histórico | Conservado bajo archive/, fuera de documentación activa |
| Versión | 0.15.0 coherente en package/lock, UI, engine y arranque. Supera 0.14.0/0.14.2 anteriores |
| Seis eventos de embudo | Instrumentados; consentimiento/DNT, solo nombres permitidos; contadores privados Supabase o locales sin nube. No implica métricas reales |
| Data room | Carpeta interna con arquitectura, QA, capturas/PDF sintéticos, métricas vacías y plantillas; excluida de Git y dist |
| Venta manual Agency/Team | Autoridad Ed25519, licencias firmadas con vencimiento y herramienta de emisión después de confirmar fondos; claves fuera del ZIP |

## Verificación local

npm run verify completo: TypeScript, 16 self-tests motor, 7 regresiones CLI originales, reportes/redacción/inyección, UI SSR, consentimiento, CLI batch/summary, licencias (firma/vencimiento/tamper), HMAC (firma/timestamp/tamaño/método), cuatro rutas SQL con RLS/ACL/vencimiento/cancelación/idempotencia/conflicto/orden y build Vite 6.4.6.

npm run test:browser: Chromium 1280/390px, carga de 64 nodos sintéticos, dashboard, modales, intake local, logo SVG→PNG, rechazo SVG activo, HTML descargado, impresión y PDF. Sin desbordamiento horizontal ni errores JavaScript en esos recorridos. npm run audit:ci: fixture sintético PASS. npm audit: 0 vulnerabilidades reportadas en el momento de revisión; no es garantía permanente.

## CI remota

**SUCCESS confirmado** en [GitHub Actions run 49990159929](https://github.com/Usuario614/WORKFLOW-UPDATE/actions/runs/49990159929), commit `5f228fa0567f2e85465bca181bd4899e58088452`, rama `codex/wfp-sale-v0150`. Pasaron npm ci, npm run verify, Chromium headless, npm run test:browser y npm run audit:ci. La rama main no se modificó y no se creó una etiqueta de release. Evidencia estructurada: data-room/evidence/remote-ci.json.

La regla de branch protection que haga obligatorio ese check no fue configurada; la conexión disponible permite consultar ese estado pero no modificar reglas administrativas. CI remota verificada y protección obligatoria son estados distintos. Antes de etiquetar o fusionar una release, exigir el check `WorkflowProof verify / verify` en las reglas del repositorio.

## Activaciones externas pendientes

Publicación HTTPS/dominio y variables reales; proyecto Supabase activo y pruebas live si se vende cloud; proveedor internacional/renovación automática si se desea ese canal; regla obligatoria de CI en el repositorio; validación con flujo real grande y métricas comerciales. La venta manual local no depende de prometer esas funciones.
