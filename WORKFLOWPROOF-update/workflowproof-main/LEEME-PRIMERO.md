# WorkflowProof — AI & Automation Governance Gate · v0.15.0

Este es el único proyecto consolidado. No superpongas ZIP anteriores. Incluye código, compilación `dist/`, pruebas, términos comerciales, kit de ventas, herramientas de licencias y data room interno.

## Arranque

Requiere Node.js 22+. Extraé el ZIP y ejecutá `START_HERE_WINDOWS.bat`, o `npm ci`, copiá `.env.example` a `.env.local` si no existe y ejecutá `npm run dev`. Para revisar la compilación incluida: `npm ci` y `npm run preview`. No abras index.html directamente como archivo.

## Vender hoy con operación manual

1. Leé `sales/EMPEZAR-A-VENDER.md`. Ofertas: Free Local USD 0; Sprint USD 149 hasta 3 flujos; Agency USD 59 por 30 días; Team & CI USD 199 por 30 días. Renovación manual.
2. Acordá alcance por escrito y verificá los fondos recibidos en Naranja X. El sitio muestra alias y beneficiario, no valida transferencias. No actives por capturas.
3. Para Sprint, usá el intake y entregables de `sales/`. Para licencias, seguí `operator/README.md`. La clave privada nunca va en este ZIP: en una instalación nueva ejecutá `node operator/license-authority.cjs init` y recompilá antes de emitir licencias. La autoridad de esta compilación se conserva en la PC original, indicada en `operator/README.md`.
4. Publicá solamente `dist/`. No publiques `data-room/`, `operator/`, fuentes privadas, variables o registros de clientes.

## Estado real

Las mejoras de código y venta manual están implementadas. No se activó un checkout internacional ni un proveedor de cobro recurrente; el webhook incluido acepta eventos firmados del operador, no eventos de Naranja X. La nube requiere desplegar SQL y Edge Function en un proyecto activo y configurar las variables públicas. El proyecto Supabase visible estaba INACTIVE en la revisión; no se cambió ese estado.

Las pruebas locales incluyen motor, CLI, SQL real en PGlite y navegador Chromium a 1280/390px, con 64 nodos sintéticos. No hay evidencia de prueba con un flujo de cliente real >50 nodos ni métricas comerciales verificadas. `docs/ESTADO-FINAL.md` distingue los puntos externos que aún requieren activación. El paquete no equivale a una publicación ni acredita pagos o MRR.

Validación: `npm run verify`; instalar navegador con `npx playwright install chromium --only-shell`, luego `npm run test:browser`. Ver evidencias sintéticas y checklist en `data-room/`. Si cambiás la clave pública, logo, términos o variables, recompilá con `npm run build`.
