import { pool } from "../db/pool.js";
import { buildPublicReply, detectIntent } from "./conversation.service.js";
import { resolveWhatsAppIdentity } from "./access-control.service.js";
import { hasPermission } from "./authorization.service.js";
import { listPendingRegistrationRequests, reviewRegistrationRequest } from "./registration.service.js";
import { sendWhatsAppText } from "./whatsapp.client.js";

interface IncomingMessage {
  id?: string;
  from?: string;
  type?: string;
  text?: { body?: string };
}

interface WebhookPayload {
  entry?: Array<{
    changes?: Array<{
      value?: {
        messages?: IncomingMessage[];
      };
    }>;
  }>;
}

async function handleCoachCommand(sender: string, text: string): Promise<string | null> {
  const command = text.trim().match(/^\/(inscripciones|aprobar|rechazar)(?:\s+(\d+))?$/i);
  if (!command) return null;

  const identity = await resolveWhatsAppIdentity(sender);
  if (!identity || !hasPermission(identity.role, "registration:review")) {
    return "Este comando está reservado al entrenador o administrador autorizado.";
  }

  const action = command[1].toLowerCase();
  const requestId = command[2];
  if (action === "inscripciones") {
    const pending = await listPendingRegistrationRequests(identity);
    if (pending.length === 0) return "No hay solicitudes de inscripción pendientes.";
    return "Solicitudes pendientes:\n" + pending.map(item =>
      `#${item.id} · ${item.playerName} · nacimiento: ${item.birthDate} · acudiente: ${item.guardianName}`
    ).join("\n") + "\nPara aprobar: /aprobar ID. Para rechazar: /rechazar ID.";
  }
  if (!requestId) return "Indica el número de solicitud. Ejemplo: /aprobar 12";
  await reviewRegistrationRequest(identity, requestId, action === "aprobar" ? "approve" : "reject");
  return action === "aprobar"
    ? `Solicitud #${requestId} aprobada. El vínculo del acudiente queda pendiente de verificación manual antes de habilitar consultas privadas.`
    : `Solicitud #${requestId} rechazada.`;
}

export async function processWhatsAppWebhook(payload: unknown): Promise<void> {
  if (!payload || typeof payload !== "object") return;
  const data = payload as WebhookPayload;
  const messages = (data.entry ?? [])
    .flatMap((entry) => entry.changes ?? [])
    .flatMap((change) => change.value?.messages ?? []);

  for (const message of messages) {
    if (message.type !== "text" || !message.from || !message.text?.body) continue;

    let storedMessageId: number | undefined;
    if (pool && message.id) {
      const inserted = await pool.query<{ id: number }>(
        `INSERT INTO inbound_messages (whatsapp_message_id, sender_phone, message_type)
         VALUES ($1, $2, $3)
         ON CONFLICT (whatsapp_message_id) DO UPDATE
           SET sender_phone = EXCLUDED.sender_phone
           WHERE inbound_messages.processed_at IS NULL
         RETURNING id`,
        [message.id, message.from, message.type]
      );
      if (inserted.rowCount === 0) continue;
      storedMessageId = inserted.rows[0]?.id;
    }

    let reply: string;
    const coachReply = await handleCoachCommand(message.from, message.text.body);
    if (coachReply) {
      reply = coachReply;
    } else if (detectIntent(message.text.body) === "private") {
      await resolveWhatsAppIdentity(message.from);
      reply = "Por seguridad, las consultas personales aún no están habilitadas. El sistema debe completar la verificación y los permisos antes de mostrar convocatorias, asistencia o información de jugadores. Si necesitas esos datos, comunícate directamente con el entrenador.";
    } else {
      reply = buildPublicReply(message.text.body);
    }

    await sendWhatsAppText(message.from, reply);

    if (pool && storedMessageId !== undefined) {
      await pool.query("UPDATE inbound_messages SET processed_at = NOW() WHERE id = $1", [storedMessageId]);
    }
  }
}
