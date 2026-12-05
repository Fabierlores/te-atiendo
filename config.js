window.SITE = {
  nome: "te atiendo",

  whatsapp: {
    numero: "447828748802", // solo dígitos, con prefijo de país
    mensagem: "Hola, quiero información sobre te atiendo para mi negocio.",
    saudacoes: ["¡Hola! 👋 ¿Quieres ver cómo la IA atiende a tus clientes?", "Te lo dejamos funcionando en 7 días.", "Escríbenos y te respondemos al momento."], // mensajes de la burbuja del botón flotante
  },

  // Formulario de contacto: las solicitudes llegan a este correo (vía FormSubmit).
  contato: { email: "faustolores@gmail.com", assunto: "Nueva solicitud desde la web · te atiendo · Negocios" },

  frames: {
    total: 180, // valor impreso por fatiar_frames.sh
    desktop: "assets/frames/desktop/f_{n}.webp",
    mobile: "assets/frames/mobile/f_{n}.webp",
  },
};
