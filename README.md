# Elite Soccer AI

Asistente oficial de Elite Soccer para WhatsApp, construido con Node.js, TypeScript, Express y PostgreSQL.

## Funciones implementadas
- FAQ públicas: horarios, ubicación, categoría e inscripción.
- Inscripciones con consentimiento del acudiente, revisión del entrenador y verificación manual del vínculo.
- Identidad por número de WhatsApp y permisos por rol.
- Consulta privada de convocatorias propias y de hijos con vínculo verificado.
- Agenda de eventos, gestión de convocatorias, asistencia y solicitudes de ausencia desde WhatsApp.
- Adaptador IA opcional para preguntas públicas no resueltas, con fallback determinista.
- Webhook de WhatsApp Cloud API oficial, firma HMAC, deduplicación y auditoría.

## Desarrollo
Requiere Node.js 20+ y PostgreSQL. Consulta `docs/PUESTA_EN_MARCHA.md`.

```bash
npm install
npm run typecheck
npm test
npm run build
npm run migrate
npm start
```

## Importante
El código y las pruebas automatizadas no equivalen a un servicio desplegado. Antes del piloto se deben configurar las credenciales de Meta, la base de datos y el hosting HTTPS, y probar el flujo real con cuentas controladas. No se deben subir secretos a GitHub. Al tratarse de un club con menores, se requiere consentimiento del acudiente y revisión humana de los procesos de protección de datos.
