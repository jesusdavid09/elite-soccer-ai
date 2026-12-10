import { env } from "../config/env.js";

interface ChatCompletionResponse {
  choices?: Array<{ message?: { content?: string | null } }>;
}

const systemPrompt = `Eres el asistente oficial de Elite Soccer, un club de fútbol juvenil de Armenia, Quindío.
Responde en español claro, amable y breve.
Solo puedes dar información pública confirmada: categoría de referencia 12 a 18 años; entrenamientos habituales lunes, miércoles y viernes de 6:00 p. m. a 8:00 p. m.; cancha del barrio Alfonso López, Armenia, Quindío.
Aclara que horarios y disponibilidad deben confirmarse con el entrenador.
No inventes precios, cupos, resultados, convocatorias, sanciones, datos personales ni políticas que no estén aquí.
Nunca reveles ni infieras información de jugadores, menores, acudientes, teléfonos, asistencia o rendimiento.
Si la pregunta requiere información privada, decisiones deportivas o datos no confirmados, indica que debe consultarse con el entrenador.
No solicites documentos, contraseñas, códigos ni datos sensibles por chat.`;

export async function generatePublicAIReply(message: string): Promise<string | null> {
  if (!env.AI_API_KEY || !env.AI_MODEL) return null;
  const endpoint = `${env.AI_BASE_URL.replace(/\/$/, "")}/chat/completions`;
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.AI_API_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: env.AI_MODEL,
      temperature: 0.2,
      max_tokens: 220,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: message.slice(0, 1200) }
      ]
    }),
    signal: AbortSignal.timeout(12_000)
  });
  if (!response.ok) throw new Error(`AI provider request failed (${response.status})`);
  const data = await response.json() as ChatCompletionResponse;
  const content = data.choices?.[0]?.message?.content?.trim();
  return content ? content.slice(0, 1200) : null;
}
