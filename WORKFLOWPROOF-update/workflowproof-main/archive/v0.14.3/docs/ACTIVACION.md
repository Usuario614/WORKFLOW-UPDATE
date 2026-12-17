# Activación de WFP 0.14.3

La guía vigente es [LEEME-PRIMERO.md](../LEEME-PRIMERO.md), secciones 6–10.

1. Ejecuta `npm ci` y `npm run verify` en Node.js 22 o superior.
2. En Supabase nuevo usa `supabase/schema.sql`. En una base anterior original v0.13.1, v0.14.1 o kit Gemini, respalda y usa únicamente `supabase/migrations/20261217_release_hardening.sql`. Valida en staging primero.
3. Configura URL y clave publicable de Supabase en el host. La clave service_role queda solo en un servidor u operación administrativa confiable.
4. Confirma el dominio y los datos/términos finales del vendedor. Configura VITE_PUBLIC_SITE_URL; Render también puede aportar RENDER_EXTERNAL_URL al build.
5. En el repositorio existente, conserva como Root Directory la carpeta que realmente contiene package.json (por ejemplo WORKFLOWPROOF-update/workflowproof-main). Build: `npm ci && npm run build`. Publish Directory: `dist`.
6. Despliega el código que coincide con la base migrada y valida auth, formularios, RLS, guardado cloud y exportación. Exige el gate de CI antes de los despliegues de workflows.
7. Verifica recepción bancaria manual y conciliación del Sprint por referencia de pedido. No concedas un plan automáticamente a partir de un comprobante o una redirección. El Sprint no es una suscripción.
8. Las renovaciones automáticas, el webhook y la pasarela internacional siguen requiriendo una integración real del proveedor. La retirada de atribución usa los permisos vigentes del servidor, no un plan creado en el navegador.

No está acreditado por estos archivos que esa secuencia se haya ejecutado en producción. El ZIP unificado no cambia tus cuentas remotas al extraerlo.
