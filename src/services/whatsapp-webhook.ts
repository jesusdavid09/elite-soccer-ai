import { pool } from "../db/pool.js";
import { buildPublicReply, detectIntent } from "./conversation.service.js";
import { resolveWhatsAppIdentity } from "./access-control.service.js";
import { hasPermission } from "./authorization.service.js";
import { listPendingRegistrationRequests, reviewRegistrationRequest } from "./registration.service.js";
import { sendWhatsAppText } from "./whatsapp.client.js";
import { getUpcomingCallups } from "./callup.service.js";
import { generatePublicAIReply } from "./ai.service.js";
import { listPendingGuardianLinks, verifyGuardianLink } from "./guardian-verification.service.js";
import { assignCallup, cancelClubEvent, createClubEvent, getAuthorizedAttendance, listUpcomingEvents, recordAttendance } from "./club-events.service.js";
import { listPendingAbsences, requestAbsence, reviewAbsence } from "./absences.service.js";

interface IncomingMessage {
  id?: string;
  from?: string;
  type?: string;
  text?: { body?: string };
}
interface WebhookPayload {
  entry?: Array<{ changes?: Array<{ value?: { messages?: IncomingMessage[] } }> }>;
}

function formatEventList(events: Awaited<ReturnType<typeof listUpcomingEvents>>): string {
  if (!events.length) return "No hay eventos próximos programados.";
  return "Próximos eventos:\n" + events.map(event => {
    const date = new Intl.DateTimeFormat("es-CO", {
      dateStyle: "medium", timeStyle: "short", timeZone: "America/Bogota"
    }).format(new Date(event.startsAt));
    return `#${event.id} · ${event.title} · ${date} · ${event.location ?? "Lugar por confirmar"}`;
  }).join("\n");
}

async function handleCoachCommand(sender: string, text: string): Promise<string | null> {
  const match = text.trim().match(/^\/(inscripciones|aprobar|rechazar|vinculos|verificar|crear_evento|cancelar_evento|convocar|asistencia|ausencias|aprobar_ausencia|rechazar_ausencia)\s*(.*)$/i);
  if (!match) return null;
  const action = match[1].toLowerCase();
  const args = match[2].trim();
  const identity = await resolveWhatsAppIdentity(sender);
  if (!identity) return "Este comando requiere una cuenta de entrenador o administrador activa.";

  if (["inscripciones", "aprobar", "rechazar", "vinculos", "verificar"].includes(action) &&
      !hasPermission(identity.role, "registration:review")) {
    return "Este comando está reservado al entrenador o administrador autorizado.";
  }
  if (["crear_evento", "cancelar_evento", "convocar"].includes(action) && !hasPermission(identity.role, "event:manage")) {
    return "Solo entrenador o administrador puede gestionar eventos.";
  }
  if (["asistencia", "ausencias", "aprobar_ausencia", "rechazar_ausencia"].includes(action) &&
      !hasPermission(identity.role, "attendance:manage")) {
    return "Solo entrenador o administrador puede gestionar asistencia y ausencias.";
  }

  if (action === "eventos") return formatEventList(await listUpcomingEvents(10));
  if (action === "crear_evento") {
    const parts = args.split("|").map(value => value.trim());
    if (parts.length !== 4) return "Formato: /crear_evento tipo|AAAA-MM-DDTHH:mm:ss-05:00|lugar|titulo";
    const [eventType, startsAt, location, title] = parts;
    if (!["training", "match", "meeting", "other"].includes(eventType)) {
      return "Tipo inválido. Usa training, match, meeting u other.";
    }
    const id = await createClubEvent(identity, {
      title, eventType: eventType as "training" | "match" | "meeting" | "other", startsAt, location
    });
    return `Evento #${id} creado y programado.`;
  }
  if (action === "convocar") {
    const parts = args.split(/\\s+/);
    if (parts.length !== 2) return "Formato: /convocar ID_EVENTO ID_JUGADOR";
    await assignCallup(identity, parts[0], parts[1]);
    return `Jugador #${parts[1]} añadido a la convocatoria del evento #${parts[0]}.`;
  }
  if (action === "cancelar_evento") {
    if (!/^\d+$/.test(args)) return "Formato: /cancelar_evento ID";
    await cancelClubEvent(identity, args);
    return `Evento #${args} cancelado.`;
  }
  if (action === "asistencia") {
    const parts = args.split(/\s+/);
    if (parts.length !== 3) return "Formato: /asistencia ID_EVENTO ID_JUGADOR presente|ausente|tarde|justificado";
    const statuses: Record<string, "present" | "absent" | "late" | "excused"> = {
      presente: "present", ausente: "absent", tarde: "late", justificado: "excused"
    };
    const status = statuses[parts[2].toLowerCase()];
    if (!status) return "Estado inválido. Usa presente, ausente, tarde o justificado.";
    await recordAttendance(identity, parts[0], parts[1], status);
    return "Asistencia actualizada y registrada.";
  }
  if (action === "ausencias") {
    const pending = await listPendingAbsences(identity);
    return pending.length
      ? "Ausencias pendientes:\n" + pending.map(item =>
          `#${item.id} · ${item.playerName} · ${item.eventTitle ?? "Sin evento asociado"} · ${item.reason}`
        ).join("\n")
      : "No hay solicitudes de ausencia pendientes.";
  }
  if (action === "aprobar_ausencia" || action === "rechazar_ausencia") {
    if (!/^\d+$/.test(args)) return "Indica el ID. Ejemplo: /aprobar_ausencia 5";
    await reviewAbsence(identity, args, action === "aprobar_ausencia" ? "approve" : "reject");
    return `Solicitud de ausencia #${args} ${action === "aprobar_ausencia" ? "aprobada" : "rechazada"}.`;
  }
  if (action === "vinculos") {
    const links = await listPendingGuardianLinks(identity);
    return links.length
      ? "Vínculos pendientes (verifica presencialmente la relación):\n" +
        links.map(item => `Jugador #${item.playerId} ${item.playerName} · acudiente #${item.guardianId} ${item.guardianName}`).join("\n") +
        "\nPara confirmar: /verificar ID_JUGADOR ID_ACUDIENTE."
      : "No hay vínculos de acudientes pendientes de verificación.";
  }
  if (action === "verificar") {
    const ids = args.split(/\s+/);
    if (ids.length !== 2 || !ids.every(id => /^\d+$/.test(id))) return "Formato: /verificar ID_JUGADOR ID_ACUDIENTE";
    await verifyGuardianLink(identity, ids[0], ids[1]);
    return "Vínculo verificado. El acudiente podrá consultar únicamente las convocatorias del jugador vinculado.";
  }
  if (action === "inscripciones") {
    const pending = await listPendingRegistrationRequests(identity);
    return pending.length
      ? "Solicitudes pendientes:\n" + pending.map(item =>
          `#${item.id} · ${item.playerName} · nacimiento: ${item.birthDate} · acudiente: ${item.guardianName}`
        ).join("\n") + "\nPara aprobar: /aprobar ID. Para rechazar: /rechazar ID."
      : "No hay solicitudes de inscripción pendientes.";
  }
  const requestId = args.split(/\s+/)[0];
  if (!/^\d+$/.test(requestId)) return "Indica el número de solicitud. Ejemplo: /aprobar 12";
  await reviewRegistrationRequest(identity, requestId, action === "aprobar" ? "approve" : "reject");
  return action === "aprobar"
    ? `Solicitud #${requestId} aprobada. El vínculo del acudiente queda pendiente de verificación manual.`
    : `Solicitud #${requestId} rechazada.`;
}

export async function processWhatsAppWebhook(payload: unknown): Promise<void> {
  if (!payload || typeof payload !== "object") return;
  const data = payload as WebhookPayload;
  const messages = (data.entry ?? [])
    .flatMap(entry => entry.changes ?? [])
    .flatMap(change => change.value?.messages ?? []);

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

    const body = message.text.body.trim();
    let reply: string;
    const coachReply = await handleCoachCommand(message.from, body);
    if (coachReply !== null) {
      reply = coachReply;
    } else if (body.toLowerCase() === "/eventos") {
      reply = formatEventList(await listUpcomingEvents(10));
    } else if (/^\/ausentar\s+/i.test(body)) {
      const identity = await resolveWhatsAppIdentity(message.from);
      if (!identity || !["player", "guardian"].includes(identity.role)) {
        reply = "Para solicitar una ausencia necesitas una cuenta de jugador o acudiente con vínculo verificado.";
      } else {
        const payloadText = body.replace(/^\/ausentar\s+/i, "");
        const split = payloadText.indexOf("|");
        if (split < 0) {
          reply = "Formato: /ausentar ID_EVENTO|motivo breve. No incluyas información médica sensible.";
        } else {
          const eventId = payloadText.slice(0, split).trim();
          const reason = payloadText.slice(split + 1).trim();
          try {
            const id = await requestAbsence(identity, reason, eventId || undefined);
            reply = `Solicitud de ausencia #${id} recibida y pendiente de revisión del entrenador.`;
          } catch (error) {
            reply = error instanceof Error && error.message === "PLAYER_SELECTION_REQUIRED"
              ? "Tu cuenta tiene más de un jugador vinculado. Contacta al entrenador para identificar a quién corresponde la ausencia."
              : "No pude registrar la solicitud. Verifica el evento y que tu cuenta esté activa y vinculada.";
          }
        }
      }
    } else if (detectIntent(body) === "private") {
      const identity = await resolveWhatsAppIdentity(message.from);
      const asksCallups = /convocatoria|convocado|mis partidos|partidos próximos|proximos partidos/i.test(body);
      const asksAttendance = /mi asistencia|mis asistencias|asistencia del jugador/i.test(body);
      if (identity && asksAttendance && (identity.role === "player" || identity.role === "guardian")) {
        const records = await getAuthorizedAttendance(identity);
        reply = records.length === 0
          ? "Todavía no hay registros de asistencia disponibles para tu cuenta."
          : "Últimos registros de asistencia autorizados:\\n" + records.map(item => {
              const date = new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeZone: "America/Bogota" })
                .format(new Date(item.startsAt));
              const labels = { present: "Presente", absent: "Ausente", late: "Tarde", excused: "Justificado" };
              return `• ${item.playerName}: ${item.eventTitle} · ${date} · ${labels[item.status]}`;
            }).join("\\n");
      } else if (identity && asksCallups && (identity.role === "player" || identity.role === "guardian")) {
        const callups = await getUpcomingCallups(identity);
        reply = callups.length === 0
          ? "No aparecen convocatorias futuras para tu cuenta. Si crees que falta información, consulta con el entrenador."
          : "Estas son las próximas convocatorias autorizadas:\\n" + callups.map(item => {
              const date = new Intl.DateTimeFormat("es-CO", {
                dateStyle: "medium", timeStyle: "short", timeZone: "America/Bogota"
              }).format(new Date(item.startsAt));
              return `• ${item.playerName}: ${item.eventTitle} · ${date} · ${item.location ?? "Lugar por confirmar"} · ${item.status}`;
            }).join("\\n");
      } else {
        reply = "Por seguridad, no puedo mostrar esa información desde este número. La consulta requiere una cuenta activa y, si corresponde, un vínculo de acudiente verificado. Comunícate con el entrenador para completar la verificación.";
      }
    } else {
      const publicReply = buildPublicReply(body);
      if (detectIntent(body) === "unknown") {
        try {
          reply = await generatePublicAIReply(body) ?? publicReply;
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
