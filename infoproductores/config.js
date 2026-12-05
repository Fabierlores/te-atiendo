window.SITE = {
  nome: "te atiendo",

  whatsapp: {
    numero: "12539211951", // solo dígitos, con prefijo de país
    mensagem: "Hola, soy infoproductor y quiero información sobre te atiendo.",
    saudacoes: ["¡Hola! 👋 ¿Vendemos juntos tu curso o programa?", "Setters, closers reales y tu web cinematográfica.", "Escríbenos y te respondemos al momento."], // mensajes de la burbuja del botón flotante
  },

  // Sin formulario: los contactos llegan por WhatsApp.
  // Para activar un formulario más adelante, añade aquí: contato: { email: "tu@correo.com" }

  frames: {
    total: 180, // valor impreso por fatiar_frames.sh
    desktop: "assets/frames/desktop/f_{n}.webp",
    mobile: "assets/frames/mobile/f_{n}.webp",
  },
};
