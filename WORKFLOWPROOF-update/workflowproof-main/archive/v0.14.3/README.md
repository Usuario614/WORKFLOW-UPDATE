# WorkflowProof 0.14.3

Proyecto unificado de QA y evidencia de entrega para exports n8n. **Empieza por [LEEME-PRIMERO.md](LEEME-PRIMERO.md)**: contiene todas las implementaciones, el estado de las 16 sugerencias, los precios, las pruebas y los pendientes actuales.

## Inicio rápido

Node.js 22 o superior. En Windows, ejecuta `START_HERE_WINDOWS.bat`, o bien:

```powershell
npm ci
npm run dev
```

Para configurar funciones opcionales, copia `.env.example` a `.env.local` si no existe, completa solo los valores necesarios y reconstruye. Los iniciadores de Windows hacen la copia inicial sin sobrescribir configuraciones existentes. Nunca pongas claves administrativas en VITE_*.

## Verificación y producción

```powershell
npm run verify
npm run audit:ci
```

El build está en `dist/`. Utiliza `npm run preview` para revisarlo por HTTP. Para instalar o actualizar la base, sigue [supabase/README.md](supabase/README.md). Para publicación, sigue [docs/ACTIVACION.md](docs/ACTIVACION.md).

La fuente base es v0.14.2, con las correcciones útiles del kit release-ready ya integradas. Los archivos antiguos están en `archive/`; los fixtures SQL bajo tests no son scripts de instalación.
