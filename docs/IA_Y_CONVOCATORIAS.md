# Integración de IA y consultas autorizadas

## Proveedor de IA

El servicio `src/services/ai.service.ts` implementa una interfaz compatible con Chat Completions.

Variables:
- `AI_API_KEY`: clave privada del proveedor.
- `AI_MODEL`: identificador del modelo habilitado en la cuenta.
- `AI_BASE_URL`: URL base compatible con OpenAI; por defecto `https://api.openai.com/v1`.

La IA solo se consulta para mensajes públicos que el clasificador no reconoce. Las preguntas conocidas usan respuestas deterministas y las preguntas privadas se enrutan a control de acceso, nunca al proveedor de IA. Si no hay clave o el proveedor falla, se usa una respuesta segura de respaldo.

No enviar al modelo nombres de jugadores, teléfonos, convocatorias, asistencias ni datos de acudientes. No guardar la clave en GitHub.

## Convocatorias

Los jugadores activos vinculados a su propia cuenta pueden consultar sus convocatorias futuras. Los acudientes solo pueden consultar las de jugadores con relación `player_guardians.verification_status = 'verified'`. El servicio limita la respuesta a 10 eventos futuros y registra la consulta en `audit_logs`.

La aprobación de una inscripción no verifica por sí sola el parentesco. El vínculo queda pendiente y no autoriza consultas hasta que el club complete la verificación manual.
