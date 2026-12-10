# Plan de trabajo

## Fase 1 — Definición y documentación
- [x] Definir propósito, usuarios y alcance inicial.
- [x] Documentar arquitectura prevista.
- [x] Definir principios de seguridad y privacidad.
- [x] Documentar modelo de datos conceptual.
- [x] Establecer fases de implementación.

## Fase 2 — MVP técnico
- [ ] Crear estructura Node.js + TypeScript + Express.
- [ ] Configurar PostgreSQL y migraciones.
- [ ] Implementar webhook y validación de eventos.
- [ ] Crear pruebas automatizadas y manejo de errores.
- [ ] Implementar autenticación y autorización por roles.

## Fase 3 — Integraciones
- [ ] Configurar una aplicación de Meta y WhatsApp Cloud API.
- [ ] Configurar proveedor de IA mediante variables de entorno.
- [ ] Probar recepción y envío de mensajes.
- [ ] Configurar despliegue HTTPS y observabilidad.

## Fase 4 — Funciones del club
- [ ] Preguntas frecuentes con información aprobada.
- [ ] Solicitudes de inscripción con aprobación del entrenador.
- [ ] Horarios, eventos y convocatorias.
- [ ] Avisos al entrenador y registro de ausencias.
- [ ] Consultas personales con permisos verificados.

## Fase 5 — Seguridad y lanzamiento
- [ ] Revisar controles de privacidad para menores.
- [ ] Probar accesos indebidos y aislamiento entre usuarios.
- [ ] Probar webhooks, límites de uso y recuperación ante errores.
- [ ] Realizar piloto con supervisión del entrenador.
- [ ] Publicar únicamente después de la aprobación del club.

## Dependencias pendientes
Aún se necesitan credenciales configuradas por el propietario para Meta/WhatsApp, proveedor de IA, base de datos y hosting. No compartir secretos en el repositorio ni en conversaciones.
