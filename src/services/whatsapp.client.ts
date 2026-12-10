import { env } from "../config/env.js";

interface SendTextResult {
  messages?: Array<{ id: string }>;
}

export async function sendWhatsAppText(to: string, body: string): Promise<void> {
  if (!env.WHATSAPP_ACCESS_TOKEN || !env.WHATSAPP_PHONE_NUMBER_ID) {
    throw new Error("WhatsApp Cloud API credentials are not configured");
  }

  const endpoint = `https://graph.facebook.com/${env.WHATSAPP_API_VERSION}/${env.WHATSAPP_PHONE_NUMBER_ID}/messages`;
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.WHATSAPP_ACCESS_TOKEN}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to,
      type: "text",
      text: { preview_url: false, body }
    }),
    signal: AbortSignal.timeout(10_000)
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`WhatsApp API request failed (${response.status}): ${errorBody.slice(0, 300)}`);
  }

  await response.json() as SendTextResult;
}
