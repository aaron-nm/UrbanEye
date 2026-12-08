const mensajeInput = document.querySelector("#mensaje");
mensajeInput.focus();

const socket = io();

// Escuchando el evento de "connect"
socket.on("connect", function () {
  console.log("Socket Activo y escuchando!");
});

// Escuchando el evento de "disconnect"
socket.on("disconnect", function () {
  console.log("Socket Desconectado!");
});

const form_chat = document.querySelector("#formulario_chat");
if (form_chat) {
  form_chat.addEventListener("submit", async (event) => {
    event.preventDefault();

    // Verificar si el mensaje está vacío
    if (mensajeInput && mensajeInput.value.trim() === "") {
      console.log("Formulario vacío");
      mensajeInput.style.border = "1px solid #ffb2a0";
      return; // Detener el envío del formulario
    }

    // Reproducir el sonido después de enviar el mensaje
    // const audio = new Audio("../static/audio/audio_chat.mp3");
    // audio.play();

    // Limpiar el borde del input
    mensajeInput.style.border = "";

    // Emitir el mensaje al servidor
    socket.emit("mensaje_chat", mensajeInput.value);
    console.log(`Mensaje enviado`);
    mensajeInput.value = "";
  });
}

// Recibir mensajes desde el servidor
socket.on("mensaje_chat", (mensaje) => {
  // Reemplazar el contenido del chat con los nuevos mensajes
  scroll_chat();
  const divContent = document.querySelector(".chat__content");
  divContent.innerHTML = "";
  divContent.innerHTML += mensaje;

  // Reproducir el sonido después de enviar el mensaje
  // const audio = new Audio("../static/audio/audio_chat.mp3");
  // audio.play();
});

// Recibir mensaje de chat ocupado
socket.on("chat_ocupado", (mensaje) => {
  alert(mensaje);  // Mostrar el mensaje en una alerta
});


// Manejar el desplazamiento hacia abajo del chat
const scroll_chat = () => {
  const chatContent = document.querySelector(".chat__content");
  const scrollHeight = chatContent.scrollHeight;

  const scrollToBottom = () => {
    const scrollOptions = {
      top: scrollHeight,
      behavior: "smooth",
    };
    chatContent.scrollTo(scrollOptions);
  };

  setTimeout(scrollToBottom, 100);
};
