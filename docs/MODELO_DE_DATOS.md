# Modelo de datos conceptual

El esquema definitivo se implementará mediante migraciones versionadas de PostgreSQL. Las entidades iniciales previstas son:
- `users`: identidad de acceso, teléfono verificado, rol y estado.
- `players`: perfil deportivo del jugador.
- `guardians`: información mínima del acudiente.
- `player_guardians`: relación entre jugador y acudiente, estado de verificación y evidencia/fecha de autorización.
- `registration_requests`: solicitudes de inscripción con estado inicial `pending`, revisión, decisión y responsable.
- `events`: entrenamientos, partidos y actividades.
- `callups`: convocatorias vinculadas a eventos y jugadores.
- `messages`: metadatos mínimos de interacción y estado de entrega, evitando conservar contenido innecesario.
- `audit_logs`: actor, acción, recurso, fecha y resultado para operaciones relevantes.

## Reglas
1. No considerar una solicitud pendiente como inscripción aprobada.
2. Verificar la vinculación de acudientes antes de permitir consultas sobre un menor.
3. Aplicar autorización en el servidor para cada lectura o modificación.
4. No confiar en el rol o identificador enviado por el cliente o por el modelo de IA.
5. No permitir que la IA cambie directamente el estado de registros.
6. Usar claves foráneas, restricciones e índices apropiados.
7. Minimizar y limitar la conservación de datos personales.
