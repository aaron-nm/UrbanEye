import cv2
from flask import Flask, render_template, Response, jsonify
from ultralytics import YOLO
import threading
import time

# Inicializa la aplicación Flask
app = Flask(__name__)

# Carga el modelo YOLO
model = YOLO("yolov8n.pt")

# URLs de cámaras IP (puedes reemplazarlas con otras válidas)
camera_urls = {
    'cam1': "http://91.192.168.58:8080/mjpg/video.mjpg",
    'cam2': "http://77.89.48.24:89/cgi-bin/faststream.jpg?stream=half&fps=15&rand=COUNTER",
}

# Diccionarios globales
person_counts = {cam_id: 0 for cam_id in camera_urls}
annotated_frames = {cam_id: None for cam_id in camera_urls}

# Lock para evitar acceso concurrente al modelo
model_lock = threading.Lock()

def procesar_camara(cam_id):
    """
    Procesa una cámara: captura frames, realiza inferencia con YOLO y actualiza el conteo + frame anotado.
    """
    url = camera_urls[cam_id]

    while True:
        cap = cv2.VideoCapture(url)
        if not cap.isOpened():
            print(f"[{cam_id}] Error al abrir cámara, reintentando en 5s...")
            time.sleep(5)
            continue

        while cap.isOpened():
            ret, frame = cap.read()
            if not ret:
                print(f"[{cam_id}] Error al leer frame, reintentando...")
                break

            with model_lock:
                results = model.predict(frame, imgsz=640, verbose=False)[0]

                # Filtrar solo detecciones de personas
                person_boxes = [
                    box for box in results.boxes
                    if model.names[int(box.cls)] == "person"
                ]

                results.boxes = results.boxes[[i for i, box in enumerate(results.boxes) if model.names[int(box.cls)] == "person"]]
                person_counts[cam_id] = len(person_boxes)
                annotated = results.plot()

            # Guardar frame anotado
            annotated_frames[cam_id] = annotated

            time.sleep(0.5)

        cap.release()
        time.sleep(5)


def generar_frames(cam_id):
    """
    Sirve los últimos frames anotados por la función de procesamiento.
    """
    while True:
        frame = annotated_frames.get(cam_id)
        if frame is not None:
            _, jpeg = cv2.imencode('.jpg', frame)
            yield (b'--frame\r\n'
                   b'Content-Type: image/jpeg\r\n\r\n' + jpeg.tobytes() + b'\r\n\r\n')
        time.sleep(0.5)


@app.route('/video_feed/<cam_id>')
def video_feed(cam_id):
    """
    Stream de video MJPEG con anotaciones.
    """
    if cam_id not in camera_urls:
        return "Cámara no encontrada", 404
    return Response(generar_frames(cam_id),
                    mimetype='multipart/x-mixed-replace; boundary=frame')


@app.route('/get_person_count/<cam_id>')
def get_person_count(cam_id):
    """
    Devuelve el número de personas detectadas en formato JSON.
    """
    return jsonify({'num_personas': person_counts.get(cam_id, 0)})


@app.route('/')
def index():
    """
    Página principal HTML (si existe 'index.html').
    """
    return render_template('index.html')


if __name__ == '__main__':
    # Lanza un hilo por cada cámara
    for cam_id in camera_urls:
        thread = threading.Thread(target=procesar_camara, args=(cam_id,), daemon=True)
        thread.start()

    # Inicia el servidor Flask
    app.run(host='0.0.0.0', port=5000, debug=True)
