# Arquitectura

## Flujo principal
WhatsApp Cloud API → webhook Express → validación del evento y remitente → servicio de conversación → comprobación de permisos → servicios del club → PostgreSQL → respuesta por WhatsApp.

## Componentes previstos
- `server.ts`: arranque del servidor.
- `config/`: configuración y validación de variables de entorno.
- `routes/`: endpoints HTTP y webhook.
- `services/`: conversación, IA, WhatsApp y lógica del club.
- `db/`: conexión, consultas y migraciones.
- `middleware/`: autenticación, autorización, validación y límites de uso.

## Tecnologías
Node.js, TypeScript, Express y PostgreSQL. La aplicación web existente utiliza PostgreSQL/Neon; se buscará una integración segura y explícita si se comparten datos. No se creará una base MySQL independiente sin una decisión técnica justificada.

## WhatsApp
Usar WhatsApp Business Platform / Cloud API oficial. No automatizar WhatsApp Web ni usar librerías no oficiales que simulen la aplicación. La posibilidad de coexistencia con WhatsApp Business App depende de la elegibilidad y configuración que permita Meta; no debe darse por garantizada.

## Inteligencia artificial
La IA se encapsula detrás de un servicio intercambiable. Sus respuestas deben basarse en información autorizada y no confiable por defecto. No puede ejecutar SQL arbitrario ni saltarse los controles de permisos. Las operaciones sensibles pasan por servicios deterministas y aprobación humana.

## Integración con la aplicación web
Este repositorio es independiente de `jesusdavid09/elite_soccer`. Cualquier integración futura debe usar una API documentada y permisos mínimos, sin reconstruir ni modificar la aplicación existente de forma no autorizada.

## Despliegue
El servicio debe ejecutarse detrás de HTTPS, con variables de entorno seguras, registro de errores sin datos sensibles y verificación de firma de los webhooks.
