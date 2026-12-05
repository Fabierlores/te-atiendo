window.SITE = {
  nome: "te atiendo",

  whatsapp: {
    numero: "447828748802", // solo dígitos, con prefijo de país
    mensagem: "Hola, quiero información sobre te atiendo para mi negocio.",
    saudacoes: ["¡Hola! 👋 ¿Quieres ver cómo la IA atiende a tus clientes?", "Te lo dejamos funcionando en 7 días.", "Escríbenos y te respondemos al momento."], // mensajes de la burbuja del botón flotante
  },

  // Sin formulario: los contactos llegan por WhatsApp.
  // Para activar un formulario más adelante, añade aquí: contato: { email: "tu@correo.com" }

  frames: {
    total: 180, // valor impreso por fatiar_frames.sh
    desktop: "assets/frames/desktop/f_{n}.webp",
    mobile: "assets/frames/mobile/f_{n}.webp",
  },
};
