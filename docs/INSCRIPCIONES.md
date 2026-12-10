# Inscripciones y revisión del entrenador

## Crear una solicitud

La API recibe solicitudes en:

`POST /api/registrations`

JSON requerido:

```json
{
  "playerName": "Nombre del jugador",
  "playerBirthDate": "2012-05-20",
  "guardianName": "Nombre del acudiente",
  "guardianPhone": "+573001234567",
  "guardianConsent": true
}
```

La categoría admitida por el servicio es de 12 a 18 años. La solicitud queda en estado `pending`; no confirma cupo ni participación. La API requiere consentimiento explícito del acudiente. La protección por IP incluida es básica y por proceso; producción debe añadir rate limiting en el gateway y un mecanismo antiabuso.

## Comandos de WhatsApp para entrenador/administrador

El número debe existir en `users`, tener rol `coach` o `admin` y estado `active`.

- `/inscripciones`: muestra hasta 20 solicitudes pendientes.
- `/aprobar ID`: aprueba una solicitud y crea el registro del jugador.
- `/rechazar ID`: rechaza la solicitud.
- `/vinculos`: muestra relaciones de acudientes pendientes.
- `/verificar ID_JUGADOR ID_ACUDIENTE`: activa el vínculo solo después de que el entrenador haya comprobado presencialmente la relación.

La revisión queda registrada en `audit_logs`. La aprobación NO verifica automáticamente el parentesco: el vínculo acudiente-jugador queda `pending`, y la cuenta del acudiente se crea en estado `pending`. El entrenador debe comprobar la relación por un procedimiento presencial y después usar `/vinculos` y `/verificar ID_JUGADOR ID_ACUDIENTE`. Esa acción activa la cuenta y el vínculo, queda auditada y habilita únicamente las convocatorias del jugador relacionado.

## Migraciones

Aplicar en orden con `npm run migrate` después de configurar `DATABASE_URL`. El ejecutor registra cada archivo en `schema_migrations` y no repite migraciones ya aplicadas. Antes de producción, hacer backup y probar en una base de staging.

Archivos aplicados en orden:

1. `001_initial.sql`
2. `002_inbound_message_deduplication.sql`
3. `003_registration_consent_and_review.sql`

Hacer backup antes de migrar una base de datos con datos reales. Las migraciones de este repositorio no se ejecutan automáticamente al arrancar el servidor.

## Límites de seguridad

- No se permite que jugadores revisen solicitudes.
- Solo entrenador/administrador activo puede listar, aprobar, rechazar y verificar vínculos.
- No se confirma automáticamente la inscripción como cupo deportivo.
- La relación con el acudiente permanece pendiente hasta que el entrenador la verifique presencialmente.
- La aprobación no habilita por sí sola datos privados; tras la verificación solo se permiten convocatorias del jugador vinculado.
- No se deben guardar tokens ni secretos en el repositorio.
