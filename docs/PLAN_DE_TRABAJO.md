# Plan de trabajo

## Fase 1 — Definición y documentación
- [x] Definir propósito, usuarios y alcance inicial.
- [x] Documentar arquitectura, modelo de datos, privacidad y operación.

## Fase 2 — MVP técnico
- [x] Node.js + TypeScript + Express, PostgreSQL y migraciones ordenadas.
- [x] Webhook Meta con verificación GET y firma HMAC-SHA256.
- [x] Dedupe de mensajes entrantes.
- [x] CI con typecheck, tests y build.
- [x] Resolución de identidad y permisos por rol.
- [ ] Autenticación reforzada para panel web; no hay panel administrativo expuesto en esta versión.

## Fase 3 — Integraciones
- [x] Cliente WhatsApp Cloud API oficial.
- [x] Adaptador IA compatible con Chat Completions y fallback seguro.
- [ ] Credenciales reales de Meta y proveedor IA.
- [ ] Prueba de recepción/envío real y despliegue HTTPS.

## Fase 4 — Funciones del club
- [x] FAQ públicas de horarios, ubicación, categoría e inscripción.
- [x] Solicitudes de inscripción con consentimiento y revisión manual.
- [x] Comandos para revisar inscripciones y verificar vínculos de acudientes.
- [x] Consulta de convocatorias propias y de hijos con vínculo verificado.
- [x] Crear, consultar y cancelar eventos desde WhatsApp.
- [x] Añadir jugadores a convocatorias desde WhatsApp.
- [x] Registrar asistencia (presente, ausente, tarde, justificado).
- [x] Solicitudes de ausencia de jugador/acudiente y revisión por entrenador.
- [ ] Notificaciones proactivas de eventos/cambios y avisos automáticos al entrenador.
- [x] Consulta privada de historial de asistencia con vínculo verificado.\n- [ ] Consulta de rendimiento deportivo (requiere definir indicadores y política de datos).

## Fase 5 — Seguridad y lanzamiento
- [x] Permisos por rol para gestión de eventos, convocatorias y asistencia.
- [x] Auditoría de creación/cancelación de eventos, convocatorias, asistencia y revisión de ausencias.
- [ ] Pruebas de integración con PostgreSQL real y WhatsApp Cloud API.
- [ ] Rate limiting distribuido y observabilidad de producción.
- [ ] Revisión de privacidad con responsables del club y acudientes.
- [ ] Piloto supervisado y aprobación del club antes de lanzamiento.

## Dependencias externas
El propietario debe configurar Meta/WhatsApp, PostgreSQL, hosting HTTPS y opcionalmente el proveedor IA en un gestor de secretos. No se deben subir secretos al repositorio ni compartirlos por chat.

## Documentación
- Inscripciones y vínculos: `docs/INSCRIPCIONES.md`.
- Eventos, asistencia y ausencias: `docs/OPERACION_EVENTOS_ASISTENCIA.md`.
- Configuración: `docs/PUESTA_EN_MARCHA.md`.
- Privacidad: `docs/SEGURIDAD_Y_PRIVACIDAD.md`.
