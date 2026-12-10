# Eventos, convocatorias, asistencia y ausencias

## Eventos
Entrenador/admin:
- Crear: `/crear_evento tipo|AAAA-MM-DDTHH:mm:ss-05:00|lugar|titulo`
- Cancelar: `/cancelar_evento ID`

Tipos: `training`, `match`, `meeting`, `other`. La fecha debe ser ISO 8601 e incluir zona horaria. Ejemplo:
`/crear_evento match|2027-02-20T15:00:00-05:00|Cancha Alfonso López|Amistoso`

Cualquier usuario puede consultar los próximos eventos con `/eventos`. El listado no revela datos privados de jugadores.

## Convocatorias
Entrenador/admin añade un jugador: `/convocar ID_EVENTO ID_JUGADOR`.
Jugador y acudiente con vínculo verificado consultan sus próximas convocatorias escribiendo, por ejemplo, "¿Estoy convocado?". La consulta se limita a sus propios registros.

## Asistencia
Entrenador/admin registra o actualiza:
`/asistencia ID_EVENTO ID_JUGADOR presente`
Estados permitidos: `presente`, `ausente`, `tarde`, `justificado`. Cada cambio queda auditado. Jugador/acudiente con identidad activa y vínculo verificado puede consultar sus últimos registros preguntando “mi asistencia”. No existe consulta pública de asistencia individual.

## Ausencias
Jugador o acudiente con vínculo verificado puede solicitar:
`/ausentar ID_EVENTO|motivo breve`

El motivo debe ser breve y no debe incluir diagnósticos, historia clínica ni información médica sensible. Si el acudiente tiene varios jugadores vinculados, debe contactar al entrenador para identificar al jugador y evitar asociar la solicitud al hijo equivocado.

Entrenador/admin:
- Listar pendientes: `/ausencias`
- Aprobar: `/aprobar_ausencia ID`
- Rechazar: `/rechazar_ausencia ID`

La solicitud queda pendiente hasta decisión del entrenador. Aprobarla no cambia automáticamente la asistencia: el entrenador registra la asistencia con el comando anterior.

## Privacidad y límites
Solo entrenador/admin pueden crear/cancelar eventos, convocar jugadores, revisar ausencias y registrar asistencia. Jugadores/acudientes no pueden consultar datos de terceros. Las acciones administrativas quedan en `audit_logs`. Los eventos no envían todavía notificaciones masivas automáticas.
