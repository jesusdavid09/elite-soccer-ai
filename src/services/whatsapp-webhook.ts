import { buildPublicReply } from "./conversation.service.js";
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

export async function processWhatsAppWebhook(payload: unknown): Promise<void> {
  if (!payload || typeof payload !== "object") return;
  const data = payload as WebhookPayload;
  const messages = (data.entry ?? [])
    .flatMap((entry) => entry.changes ?? [])
    .flatMap((change) => change.value?.messages ?? []);

  for (const message of messages) {
    if (message.type !== "text" || !message.from || !message.text?.body) continue;
    const reply = buildPublicReply(message.text.body);
    await sendWhatsAppText(message.from, reply);
  }
}
