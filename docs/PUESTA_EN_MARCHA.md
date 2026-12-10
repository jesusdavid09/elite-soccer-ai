# Puesta en marcha y configuración

Este documento separa lo que ya está implementado en código de las acciones que requieren cuentas externas.

## Requisitos

- Node.js 20 o superior.
- PostgreSQL accesible por TLS en producción.
- Una aplicación de Meta con WhatsApp Cloud API y un número habilitado.
- Una clave de proveedor de IA compatible con Chat Completions (opcional).
- Un hosting con HTTPS y variables de entorno privadas.

## Variables

Configurar en el gestor de secretos del hosting, nunca en Git:

- `NODE_ENV=production`
- `PORT` (si el hosting lo requiere)
- `DATABASE_URL`
- `WHATSAPP_API_VERSION`
- `WHATSAPP_VERIFY_TOKEN`
- `WHATSAPP_ACCESS_TOKEN`
- `WHATSAPP_PHONE_NUMBER_ID`
- `WHATSAPP_APP_SECRET`
- `AI_API_KEY` (opcional)
- `AI_MODEL` (opcional)
- `AI_BASE_URL` (opcional; por defecto proveedor OpenAI)

## Instalación

```bash
npm install
npm run typecheck
npm test
npm run build
npm run migrate
npm start
```

Configurar el webhook de Meta en:

`https://TU-DOMINIO/whatsapp/webhook`

Suscribirse al evento `messages`. Configurar el mismo token de verificación en Meta y en `WHATSAPP_VERIFY_TOKEN`. En producción, el webhook exige `WHATSAPP_APP_SECRET` y base de datos configurada.

## Dar acceso inicial al entrenador

Después de migrar la base, crear manualmente la cuenta del entrenador desde una consola PostgreSQL segura. Usar el teléfono real en formato E.164:

```sql
INSERT INTO users (phone_e164, role, status)
VALUES ('+57XXXXXXXXXX', 'coach', 'active');
```

No ejecutar este ejemplo con el texto de marcador. No poner números reales en GitHub. Limitar quién tiene acceso a la consola de base de datos.

## Comprobación

- Consultar `GET /health`; en producción confirmar `database: "ok"`.
- Enviar un mensaje desde un número de prueba a WhatsApp.
- Verificar respuestas públicas.
- Enviar una solicitud de prueba a `POST /api/registrations` con consentimiento.
- Probar `/inscripciones`, `/aprobar ID` y `/rechazar ID` desde el número del entrenador.
- Verificar manualmente el vínculo acudiente-jugador antes de cualquier consulta privada.
- Probar convocatorias con cuentas de jugador y acudiente verificadas.
- No lanzar a familias hasta probar privacidad, recuperación, límites y mensajes reales.

## Lo que todavía requiere configuración externa

El repositorio no puede crear por sí solo la cuenta de Meta, habilitar el número, contratar el proveedor de IA, crear la base PostgreSQL ni desplegar el servicio. Esos pasos requieren autorización y credenciales del propietario.
