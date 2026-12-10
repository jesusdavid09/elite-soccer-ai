export type PublicIntent =
  | "greeting"
  | "schedule"
  | "location"
  | "category"
  | "enrollment"
  | "help"
  | "private"
  | "unknown";

export function detectIntent(message: string): PublicIntent {
  const text = message.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

  if (/^(hola|buenas|buenos dias|buenas tardes|buenas noches|hey|que tal)\b/.test(text)) return "greeting";
  if (/horario|entrenamiento|entrenan|practica|dias entrenan|a que hora/.test(text)) return "schedule";
  if (/donde|ubicacion|direccion|cancha|lugar/.test(text)) return "location";
  if (/edad|edades|categoria|cuantos anos|que edades/.test(text)) return "category";
  if (/inscri|ingresar|unirme|entrar al equipo|prueba|quiero jugar|formar parte/.test(text)) return "enrollment";
  if (/convocatoria|convocado|mis datos|mi asistencia|mi rendimiento|mis partidos|mi hijo|informacion de.*jugador/.test(text)) return "private";
  if (/ayuda|opciones|menu|que puedes hacer/.test(text)) return "help";
  return "unknown";
}

export function buildPublicReply(message: string): string {
  switch (detectIntent(message)) {
    case "greeting":
      return "¡Hola! 👋 Soy el asistente virtual de Elite Soccer. Puedo ayudarte con horarios, ubicación, categorías e información para iniciar una inscripción. ¿Qué deseas saber?";
    case "schedule":
      return "⚽ Los entrenamientos habituales de Elite Soccer son lunes, miércoles y viernes, de 6:00 p. m. a 8:00 p. m. Este horario debe confirmarse con el entrenador antes de asistir.";
    case "location":
      return "📍 Entrenamos en la cancha del barrio Alfonso López, en Armenia, Quindío. Te recomendamos confirmar con el entrenador antes de desplazarte.";
    case "category":
      return "⚽ La categoría de referencia de Elite Soccer es de 12 a 18 años. La participación de menores requiere el acompañamiento y autorización de su acudiente.";
    case "enrollment":
      return "¡Qué bueno que quieras conocer Elite Soccer! ⚽ La solicitud de ingreso debe ser revisada y aprobada por el entrenador. Escribe que deseas una inscripción y el equipo te indicará cómo continuar. Este mensaje no confirma un cupo.";
    case "private":
      return "Por seguridad, no puedo consultar convocatorias, asistencia ni datos personales desde este canal todavía. Esa función estará disponible cuando se configure la verificación de identidad y permisos.";
    case "help":
      return "Puedo orientarte sobre:\n• Horarios de entrenamiento\n• Ubicación de la cancha\n• Categorías y edades\n• Cómo solicitar una inscripción\n\nEscríbeme qué información necesitas.";
    default:
      return "No estoy seguro de haber entendido. 😊 Puedes preguntarme por los horarios, la ubicación, las edades de la categoría o cómo solicitar una inscripción.";
  }
}
