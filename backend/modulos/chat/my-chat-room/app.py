from flask import Flask, render_template, request
from flask_socketio import SocketIO, emit, disconnect

app = Flask(__name__)
socketio = SocketIO(app)

# Lista para almacenar los mensajes con identificación de usuario
mensajes_chat = []
usuarios_conectados = {}

# Definir el límite de usuarios permitidos
MAX_USUARIOS = 2


# Ruta de inicio
@app.route('/')
def index():
    return render_template('public/inicio.html', lista_mensajes=mensajes_chat)


# Escuchando la conexión
@socketio.on('connect')
def handle_connect():
    session_id = request.sid  # Este es un ID único para cada cliente

    # Si hay menos de MAX_USUARIOS, asignamos un nombre de usuario
    if len(usuarios_conectados) < MAX_USUARIOS:
        usuario = f'Usuario {len(usuarios_conectados) + 1}'
        usuarios_conectados[session_id] = usuario
        print(f'Cliente conectado: {session_id}, Usuario: {usuario}')
    else:
        # Si el límite de usuarios ha sido alcanzado, desconectamos al nuevo cliente
        print(f'Chat lleno: {session_id}')
        socketio.emit('chat_ocupado', 'El chat está ocupado, por favor intenta más tarde.', to=session_id)
        disconnect()  # Esto desconectará al cliente inmediatamente
        return


# Escuchando la desconexión
@socketio.on('disconnect')
def handle_disconnect():
    session_id = request.sid
    print(f'Cliente desconectado: {session_id}')
    # Eliminar usuario del diccionario al desconectarse
    if session_id in usuarios_conectados:
        del usuarios_conectados[session_id]


# Evento para recibir los mensajes
@socketio.on('mensaje_chat')
def recibir_mensaje(mensaje_chat):
    session_id = request.sid
    usuario = usuarios_conectados.get(session_id, "Desconocido")

    # Solo los primeros dos usuarios pueden enviar mensajes
    if len(usuarios_conectados) <= MAX_USUARIOS:
        # Almacenar el mensaje con el nombre de usuario
        mensajes_chat.append({'usuario': usuario, 'mensaje': mensaje_chat, 'fecha_formateada': 'Ahora'})

        # Emitir el mensaje a todos los clientes conectados
        emit('mensaje_chat', render_template('public/mensajes_chat.html', lista_mensajes=mensajes_chat), broadcast=True)
    else:
        # Si el chat está lleno, no permitir el mensaje
        print(f'Usuario {usuario} intento enviar un mensaje pero no puede porque el chat está lleno.')
        pass  # No hacer nada si el chat está lleno


if __name__ == '__main__':
    socketio.run(app, debug=True, host='0.0.0.0', port=5100, allow_unsafe_werkzeug=True)
