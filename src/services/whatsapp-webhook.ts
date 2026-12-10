import { pool } from "../db/pool.js";
import { buildPublicReply, detectIntent } from "./conversation.service.js";
import { resolveWhatsAppIdentity } from "./access-control.service.js";
import { hasPermission } from "./authorization.service.js";
import { listPendingRegistrationRequests, reviewRegistrationRequest } from "./registration.service.js";
import { sendWhatsAppText } from "./whatsapp.client.js";
import { getUpcomingCallups } from "./callup.service.js";
import { generatePublicAIReply } from "./ai.service.js";
import { listPendingGuardianLinks, verifyGuardianLink } from "./guardian-verification.service.js";
import { cancelClubEvent, createClubEvent, listUpcomingEvents, recordAttendance } from "./club-events.service.js";
import { listPendingAbsences, requestAbsence, reviewAbsence } from "./absences.service.js";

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
  const command = text.trim().match(/^\/(inscripciones|aprobar|rechazar|vinculos|verificar)(?:\s+(\d+)(?:\s+(\d+))?)?$/i);
  if (!command) return null;

  const identity = await resolveWhatsAppIdentity(sender);
  if (!identity || !hasPermission(identity.role, "registration:review")) {
    return "Este comando está reservado al entrenador o administrador autorizado.";
  }

  const action = command[1].toLowerCase();
  const requestId = command[2];
  const guardianId = command[3];

  if (action === "eventos") {
    const events = await listUpcomingEvents(10);
    if (!events.length) return "No hay eventos próximos programados.";
    return "Próximos eventos:\\n" + events.map(event => {
      const date = new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Bogota" }).format(new Date(event.startsAt));
      return `#${event.id} · ${event.title} · ${date} · ${event.location ?? "Lugar por confirmar"}`;
    }).join("\\n");
  }
  if (action === "crear_evento") {
    if (!hasPermission(identity.role, "event:manage")) return "Solo entrenador o administrador puede crear eventos.";
    const parts = args.split("|").map(value => value.trim());
    if (parts.length !== 4) return "Formato: /crear_evento tipo|AAAA-MM-DDTHH:mm:ss-05:00|lugar|titulo";
    const [eventType, startsAt, location, title] = parts;
    if (!["training", "match", "meeting", "other"].includes(eventType)) return "Tipo inválido. Usa training, match, meeting u other.";
    const id = await createClubEvent(identity, { title, eventType: eventType as "training" | "match" | "meeting" | "other", startsAt, location });
    return `Evento #${id} creado y programado.`;
  }
  if (action === "cancelar_evento") {
    if (!hasPermission(identity.role, "event:manage")) return "Solo entrenador o administrador puede cancelar eventos.";
    if (!/^\\d+$/.test(args)) return "Formato: /cancelar_evento ID";
    await cancelClubEvent(identity, args);
    return `Evento #${args} cancelado.`;
  }
  if (action === "asistencia") {
    if (!hasPermission(identity.role, "attendance:manage")) return "Solo entrenador o administrador puede registrar asistencia.";
    const parts = args.split(/\\s+/);
    if (parts.length !== 3) return "Formato: /asistencia ID_EVENTO ID_JUGADOR presente|ausente|tarde|justificado";
    const statusMap: Record<string, "present" | "absent" | "late" | "excused"> = {
      presente: "present", ausente: "absent", tarde: "late", justificado: "excused"
    };
    const status = statusMap[parts[2].toLowerCase()];
    if (!status) return "Estado inválido. Usa presente, ausente, tarde o justificado.";
    await recordAttendance(identity, parts[0], parts[1], status);
    return "Asistencia actualizada y registrada.";
  }
  if (action === "ausencias") {
    if (!hasPermission(identity.role, "attendance:manage")) return "Solo entrenador o administrador puede revisar ausencias.";
    const pending = await listPendingAbsences(identity);
    if (!pending.length) return "No hay solicitudes de ausencia pendientes.";
    return "Ausencias pendientes:\\n" + pending.map(item =>
      `#${item.id} · ${item.playerName} · ${item.eventTitle ?? "Sin evento asociado"} · ${item.reason}`
    ).join("\\n");
  }
  if (action === "aprobar_ausencia" || action === "rechazar_ausencia") {
    if (!/^\\d+$/.test(args)) return "Indica el ID. Ejemplo: /aprobar_ausencia 5";
    await reviewAbsence(identity, args, action === "aprobar_ausencia" ? "approve" : "reject");
    return `Solicitud de ausencia #${args} ${action === "aprobar_ausencia" ? "aprobada" : "rechazada"}.`;
  }
  if (action === "vinculos") {
    const links = await listPendingGuardianLinks(identity);
    if (links.length === 0) return "No hay vínculos de acudientes pendientes de verificación.";
    return "Vínculos pendientes (verifica primero la relación por un procedimiento presencial):\n" +
      links.map(item => `Jugador #${item.playerId} ${item.playerName} · acudiente #${item.guardianId} ${item.guardianName}`).join("\n") +
      "\nPara confirmar: /verificar ID_JUGADOR ID_ACUDIENTE.";
  }
  if (action === "verificar") {
    if (!requestId || !guardianId) return "Indica ambos IDs. Ejemplo: /verificar 12 4";
    await verifyGuardianLink(identity, requestId, guardianId);
    return "Vínculo verificado. La cuenta del acudiente queda activa y podrá consultar únicamente las convocatorias del jugador vinculado.";
  }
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
      const identity = await resolveWhatsAppIdentity(message.from);
      const asksCallups = /convocatoria|convocado|mis partidos|partidos próximos|proximos partidos/i.test(message.text.body);
      if (identity && asksCallups && (identity.role === "player" || identity.role === "guardian")) {
        const callups = await getUpcomingCallups(identity);
        reply = callups.length === 0
          ? "No aparecen convocatorias futuras para tu cuenta. Si crees que falta información, consulta con el entrenador."
          : "Estas son las próximas convocatorias autorizadas:\n" + callups.map(item => {
              const date = new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Bogota" }).format(new Date(item.startsAt));
              return `• ${item.playerName}: ${item.eventTitle} · ${date} · ${item.location ?? "Lugar por confirmar"} · ${item.status}`;
            }).join("\n");
      } else {
        reply = "Por seguridad, no puedo mostrar esa información desde este número. La consulta requiere una cuenta activa y, si corresponde, un vínculo de acudiente verificado. Comunícate con el entrenador para completar la verificación.";
      }
    } else {
      const publicReply = buildPublicReply(message.text.body);
      if (detectIntent(message.text.body) === "unknown") {
        try {
          reply = await generatePublicAIReply(message.text.body) ?? publicReply;
        } catch {
          reply = publicReply;
        }
      } else {
        reply = publicReply;
      }
    }

    await sendWhatsAppText(message.from, reply);

    if (pool && storedMessageId !== undefined) {
      await pool.query("UPDATE inbound_messages SET processed_at = NOW() WHERE id = $1", [storedMessageId]);
    }
  }
}
