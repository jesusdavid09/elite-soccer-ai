# Eventos, asistencia y ausencias

## Eventos
El entrenador o administrador puede crear eventos desde WhatsApp:
`/crear_evento tipo|AAAA-MM-DDTHH:mm:ss-05:00|lugar|titulo`
Tipos permitidos: `training`, `match`, `meeting`, `other`. La fecha debe incluir zona horaria ISO 8601. Ejemplo ilustrativo:
`/crear_evento match|2027-02-20T15:00:00-05:00|Cancha Alfonso López|Amistoso`

Consultar agenda: `/eventos`. Cancelar: `/cancelar_evento ID`.
Los eventos creados quedan programados; no se envían notificaciones masivas automáticamente.

## Asistencia
El entrenador registra: `/asistencia ID_EVENTO ID_JUGADOR presente`, `ausente`, `tarde` o `justificado`.
Cada cambio queda auditado. No se habilita consulta pública de asistencia individual.

## Ausencias
Jugador o acudiente con vínculo verificado puede solicitar:
`/ausentar ID_EVENTO|motivo breve`
El motivo debe ser breve y no debe incluir diagnósticos, historia clínica ni información médica sensible. Si solo tiene un jugador vinculado, se asocia automáticamente. Para acudientes con más de un jugador vinculado, la solicitud por WhatsApp se rechaza para evitar asignarla al hijo equivocado; el entrenador debe recibir la solicitud por un canal seguro y registrarla manualmente.

Entrenador/admin:
- `/ausencias`
- `/aprobar_ausencia ID`
- `/rechazar_ausencia ID`

Una solicitud queda pendiente hasta la decisión del entrenador. La aprobación no cambia automáticamente la asistencia; el registro de asistencia se realiza con el comando correspondiente.

## Privacidad
Solo roles coach/admin pueden revisar solicitudes y marcar asistencia. Jugadores/acudientes no pueden consultar datos de otros. Los accesos y cambios administrativos se registran en `audit_logs`.
