# Seguridad y privacidad

Elite Soccer trabaja con jugadores de 12 a 18 años. La protección de sus datos es un requisito central del diseño.

## Principios
- Recoger únicamente los datos necesarios para una finalidad clara.
- Informar qué datos se recogen, para qué se usan y quién puede consultarlos.
- Gestionar la participación y autorización del acudiente cuando corresponda.
- Verificar la relación entre acudiente y jugador; un número telefónico por sí solo no demuestra parentesco o representación.
- Un jugador solo puede consultar sus propios datos.
- Un acudiente solo puede consultar los datos de menores vinculados y verificados.
- Los visitantes solo reciben información pública.
- Registrar en auditoría las acciones administrativas relevantes.
- Definir plazos de conservación y eliminación de datos.

## Controles técnicos
- Guardar secretos únicamente en variables de entorno o gestor de secretos.
- No registrar tokens, contraseñas ni información personal innecesaria.
- Exigir HTTPS y validar las firmas de webhooks.
- Validar entradas y usar consultas SQL parametrizadas.
- Aplicar autenticación, autorización por rol y límites de frecuencia.
- Proteger sesiones y contraseñas con mecanismos seguros.
- Mantener dependencias actualizadas y revisar errores de acceso.

## Supervisión humana
La IA no debe aprobar inscripciones, modificar datos sensibles, enviar comunicados masivos ni ejecutar cambios administrativos importantes sin autorización explícita de una persona autorizada.

## Incidentes
Definir un procedimiento para revocar credenciales, limitar accesos, investigar incidentes, preservar registros necesarios y comunicar lo que corresponda a los responsables.
