# Plan de trabajo

## Fase 1 — Definición y documentación
- [x] Definir propósito, usuarios y alcance inicial.
- [x] Documentar arquitectura prevista.
- [x] Definir principios de seguridad y privacidad.
- [x] Documentar modelo de datos conceptual.
- [x] Establecer fases de implementación.

## Fase 2 — MVP técnico
- [x] Crear estructura Node.js + TypeScript + Express.
- [x] Preparar conexión PostgreSQL y migraciones iniciales.
- [x] Crear ejecutor de migraciones ordenado e idempotente.
- [x] Crear endpoint de webhook y validación de firma.
- [x] Añadir pruebas iniciales para firma y respuestas públicas.
- [x] Ejecutar CI y comprobar compilación y pruebas.
- [x] Añadir resolución inicial de identidad por número de WhatsApp contra cuentas activas y vínculos verificados.
- [x] Añadir políticas de permisos por rol y pruebas de aislamiento de jugadores.
- [ ] Completar autenticación reforzada y habilitar handlers privados auditados.
- [x] Añadir persistencia e idempotencia de mensajes entrantes.

## Fase 3 — Integraciones
- [x] Crear cliente inicial para WhatsApp Cloud API.
- [ ] Configurar credenciales reales de Meta/WhatsApp.
- [x] Implementar adaptador configurable para proveedor compatible con OpenAI.
- [ ] Configurar credenciales reales y validar modelo contratado.
- [ ] Probar recepción y envío real de mensajes.
- [ ] Configurar despliegue HTTPS y observabilidad.

## Fase 4 — Funciones del club
- [x] Respuestas iniciales a preguntas públicas frecuentes.
- [x] Implementar solicitudes de inscripción con consentimiento y estado pending.
- [x] Añadir comandos de WhatsApp para que entrenador/admin liste, apruebe o rechace solicitudes y verifique manualmente vínculos de acudientes.
- [ ] Horarios, eventos y convocatorias desde base de datos.
- [ ] Avisos al entrenador y registro de ausencias.
- [x] Consultas de convocatorias propias y de hijos con vínculo verificado, con auditoría.
- [ ] Completar consultas privadas de asistencia, rendimiento y datos personales.

## Fase 5 — Seguridad y lanzamiento
- [ ] Revisar controles de privacidad para menores.
- [ ] Probar accesos indebidos y aislamiento entre usuarios.
- [ ] Probar webhooks, límites de uso y recuperación ante errores.
- [ ] Realizar piloto con supervisión del entrenador.
- [ ] Publicar únicamente después de la aprobación del club.

## Documentación adicional
- Flujo de inscripción y comandos: `docs/INSCRIPCIONES.md`.
- Configuración y despliegue: `docs/PUESTA_EN_MARCHA.md`.
- IA y límites de consultas privadas: `docs/IA_Y_CONVOCATORIAS.md`.

## Dependencias pendientes
Se necesitan credenciales configuradas por el propietario para Meta/WhatsApp, proveedor de IA, base de datos y hosting. No compartir secretos en el repositorio ni en conversaciones.
