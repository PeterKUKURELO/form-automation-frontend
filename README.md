# Camila Automation

Automatización inteligente de registros desde Excel, con monitoreo en tiempo
real y reportes claros. Esta interfaz Vite se conecta al backend FastAPI de
automatización.

## Configuración

```bash
cp .env.example .env
npm run dev
```

En desarrollo, el navegador usa `/api` y Vite lo reenvía al backend local. Esto
evita que una vista previa abierta desde otra IP intente conectarse a su propio
`localhost`:

```env
VITE_API_URL=/api
BACKEND_API_URL=http://127.0.0.1:8000
```

La compilación de producción usa `.env.production` y apunta al backend público
sin `/upload/` ni slash final:

```env
VITE_API_URL=https://camila-automation.duckdns.org
```

Si el proxy publica el backend bajo `/api`, incluye ese prefijo:

```env
VITE_API_URL=https://app.ejemplo.com/api
```

La aplicación comprueba `GET /health`, envía el Excel a `POST /upload/`, permite
detenerlo mediante `POST /stop` y consume el stream SSE para mostrar validación,
preparación, llenado y resultado de cada fila en tiempo real.
