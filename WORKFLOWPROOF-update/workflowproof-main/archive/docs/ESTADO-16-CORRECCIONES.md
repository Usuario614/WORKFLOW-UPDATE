# Estado de las 16 correcciones — WFP 0.14.1

## Implementación

| Punto | Estado verificable |
| --- | --- |
| 1. Sample | Regenerado con el mismo motor; oferta USD 149, enlaces coherentes y sin la oferta USD 49. |
| 2. Pago e intake | Formulario nativo con RPC Supabase y alternativa de recibo local. Alias Naranja X configurado para USD entre cuentas argentinas. Requiere confirmación manual de fondos y alcance; no hay cobro internacional ni renovación automática. |
| 3. Documentación | Precios actuales: USD 149 / USD 59 mensuales / USD 199 mensuales. Los documentos históricos conservan su contenido bajo archive y están etiquetados como tales. |
| 4. Metadatos | Título, descripción, Open Graph, Twitter y PNG 1200×630. La URL absoluta/canónica se configura con VITE_PUBLIC_SITE_URL o RENDER_EXTERNAL_URL al compilar. |
| 5. Reportes | Pie gratuito visible, logo local, agencia, cliente, preparador y fecha de handoff. El modo white-label de pago y su licencia todavía no están implementados; el preview conserva atribución. |
| 6. Suscripciones | Migración con plan, estado, vencimiento, customer ID y campos de agencia; escritura reservada al servidor. Guardado cloud pagado validado en SQL. Webhook automático pendiente; SQL no desplegado ni probado contra una base real. |
| 7. Waitlist | Email, consentimiento, RPC y confirmación sin mailto. Guardado real requiere aplicar la migración y conectar Supabase. Sin conexión, el botón explica que no está disponible. |
| 8. CLI / CI | Plantilla GitHub Actions con permisos de lectura, ejemplo sintético y bloqueo por códigos 0/1/2. Reportes privados en almacenamiento temporal. No se ejecutó CI remoto ni se activó una licencia comercial. |
| 9. Analítica | Cinco eventos permitidos, sin payload de workflow, con consentimiento y Do Not Track. No hay proveedor provisionado ni medición real activa por defecto. |
| 10. Prueba visual | Preview estático sintético con score, gate y tabla de hallazgos; identificado como ilustración. |
| 11. FAQ | Cinco preguntas sobre privacidad, n8n audit, re-auditoría, IA/webhooks y branding. |
| 12. Reembolso | Política propuesta visible como borrador. Prioriza cancelación antes de revisión y fallos de entrega; no incentiva inventar tres hallazgos para justificar cobro. Requiere completar términos del vendedor. |
| 13. Histórico | Movido a archive sin borrar contenido. |
| 14. Legal | Terms, Privacy y Refunds enlazados; borradores comerciales identificados. El titular bancario no se trató como confirmación automática de identidad legal del vendedor. |
| 15. Versión | 0.14.1 en código, paquetes y UI. npm run verify pasó localmente. No se declara CI remoto en verde. |
| 16. End-to-end | Pruebas automatizadas de motor/CLI/exportación con fixture sintético de 64 nodos y renderizado React de planes. Revisión visual a 390px y recorrido DropZone en navegador pendientes: el navegador conectado agotó el tiempo de apertura. No se proporcionó un export real de más de 50 nodos. |

## Pruebas realizadas

TypeScript y compilación de producción sin errores. 16 casos del motor, 7 regresiones CLI/grafo, controles de exportación/redacción/escape HTML y validación de URL de pago, más fixture sintético de 64 nodos, pie gratuito, fecha de entrega, renderizado React de tres planes, eventos con consentimiento y metadatos. git diff --check sin errores.

## Lo que sigue pendiente

Conectar Supabase y ejecutar/probar su migración; confirmar identidad y condiciones finales del vendedor; validar el proceso manual de recepción y devolución de fondos; activar proveedor/webhook si se desean suscripciones automáticas; probar navegador a 390px y con un workflow real grande; ejecutar CI en el repositorio remoto. No hubo despliegue público, transferencias, contacto a agencias ni altas de servicios de pago.

Naranja X documenta que los USD no se reciben directamente desde bancos del exterior: https://www.naranjax.com/blog/novedad-en-que-puedo-usar-los-dolares-de-mi-cuenta-naranja-x
