# Elite Soccer AI

Asistente oficial de Elite Soccer para WhatsApp. Su objetivo es facilitar la comunicación entre el club, el entrenador, los jugadores, acudientes y personas interesadas en inscribirse.

## Estado del proyecto

Fase inicial: documentación y definición del producto. Todavía no están configuradas las credenciales de WhatsApp, el proveedor de IA, la base de datos ni el despliegue.

## Principios

- La información privada solo se comparte con personas autorizadas.
- Las solicitudes de inscripción quedan pendientes hasta la aprobación del entrenador.
- Las acciones sensibles requieren revisión humana.
- La IA no ejecuta SQL arbitrario ni toma decisiones deportivas o administrativas por su cuenta.
- Se utilizará la integración oficial de WhatsApp Business Platform (Cloud API).
- Este proyecto es independiente de la aplicación web `jesusdavid09/elite_soccer`, que no debe modificarse.

## Tecnologías previstas

- Node.js + TypeScript + Express
- PostgreSQL
- WhatsApp Business Platform / Cloud API
- Proveedor de IA intercambiable mediante una capa de servicio

## Documentación

- [Producto](docs/PRODUCTO.md)
- [Arquitectura](docs/ARQUITECTURA.md)
- [Seguridad y privacidad](docs/SEGURIDAD_Y_PRIVACIDAD.md)
- [Modelo de datos](docs/MODELO_DE_DATOS.md)
- [Plan de trabajo](docs/PLAN_DE_TRABAJO.md)

## Configuración

Copia `.env.example` a `.env` y completa los valores localmente. Nunca subas tokens, contraseñas ni claves reales al repositorio.

## Datos iniciales del club

Como referencia pendiente de confirmación antes de publicarse en respuestas automáticas: categoría de 12 a 18 años; entrenamientos lunes, miércoles y viernes de 6:00 p. m. a 8:00 p. m.; cancha del barrio Alfonso López, Armenia, Quindío. Identidad visual azul.

Lema: “Talento, disciplina y corazón. Jugamos como equipo, vivimos como familia.”
