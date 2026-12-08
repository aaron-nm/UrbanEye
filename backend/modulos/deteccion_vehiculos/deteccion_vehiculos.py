import cv2
import numpy as np
import urllib.request
from flask import Flask, render_template, Response, jsonify
from ultralytics import YOLO
import threading
import time

# Inicializa la aplicación Flask
app = Flask(__name__)

# Carga el modelo YOLO preentrenado (versión pequeña para eficiencia)
model = YOLO("yolov8n.pt")

# Conjunto de clases que consideramos "vehículos"
vehiculo_labels = {"bicycle", "car", "motorcycle", "bus", "truck"}

# Diccionario con las URLs de las cámaras IP a monitorear
camera_urls = {
    'cam1': "https://s18.us-east-1.skyvdn.com/rtplive/60070/chunklist_w1078297122.m3u8",
    'cam2': "http://88.28.202.117:8084/cgi-bin/viewer/video.jpg",
    'cam3': "http://182.171.234.126:80/SnapshotJPEG?Resolution=640x480&Quality=Clarity",
}

# Diccionario para almacenar el número actual de vehículos detectados por cámara
car_counts = {cam_id: 0 for cam_id in camera_urls}

# Diccionario para almacenar el último frame anotado de cada cámara
annotated_frames = {cam_id: None for cam_id in camera_urls}

# Lock para evitar el uso simultáneo del modelo YOLO desde múltiples hilos
model_lock = threading.Lock()


def procesar_camara(cam_id):
    """
    Hilo de fondo que obtiene frames o imágenes de la cámara,
    ejecuta detección y actualiza tanto el conteo como el frame anotado.
    """
    url = camera_urls[cam_id]
    is_image_stream = url.endswith('.jpg') or '.jpg' in url or 'SnapshotJPEG' in url

    cap = None
    if not is_image_stream:
        cap = cv2.VideoCapture(url)

    while True:
        # Obtener frame
        if is_image_stream:
            try:
                with urllib.request.urlopen(url, timeout=5) as response:
                    img_array = np.asarray(bytearray(response.read()), dtype=np.uint8)
                    frame = cv2.imdecode(img_array, cv2.IMREAD_COLOR)
                    ret = frame is not None
            except Exception as e:
                print(f"[{cam_id}] Error al obtener imagen: {e}")
                ret = False
                frame = None
        else:
            if not cap or not cap.isOpened():
                cap = cv2.VideoCapture(url)
                time.sleep(2)
                continue
            ret, frame = cap.read()

        if not ret or frame is None:
            print(f"[{cam_id}] Error al leer frame, reintentando...")
            time.sleep(2)
            continue

        # Detección con YOLO y filtrado por vehículos
        with model_lock:
            results = model.predict(frame, imgsz=640, verbose=False)
            filtered_indices = [
                i for i, box in enumerate(results[0].boxes)
                if model.names[int(box.cls)] in vehiculo_labels
            ]
            results[0].boxes = results[0].boxes[filtered_indices]
            car_counts[cam_id] = len(filtered_indices)
            annotated = results[0].plot()  # Dibujar resultados

        # Guardar el frame anotado
        annotated_frames[cam_id] = annotated

        # Pausar antes del siguiente ciclo
        time.sleep(1 if is_image_stream else 0.5)


def generar_frames(cam_id):
    """
    Genera frames previamente procesados para ser servidos como video MJPEG.
    No realiza inferencia, solo sirve la última imagen anotada disponible.
    """
    while True:
        frame = annotated_frames.get(cam_id)
        if frame is not None:
            _, jpeg = cv2.imencode('.jpg', frame)
            yield (b'--frame\r\n'
                   b'Content-Type: image/jpeg\r\n\r\n' + jpeg.tobytes() + b'\r\n\r\n')
        time.sleep(0.5)  # Controla la velocidad de transmisión


@app.route('/video_feed/<cam_id>')
def video_feed(cam_id):
    """Ruta que devuelve el stream MJPEG de una cámara específica."""
    if cam_id not in camera_urls:
        return "Cámara no encontrada", 404
    return Response(generar_frames(cam_id),
                    mimetype='multipart/x-mixed-replace; boundary=frame')


@app.route('/get_car_count/<cam_id>')
def get_car_count(cam_id):
    """Devuelve en JSON el número actual de vehículos detectados para una cámara."""
    return jsonify({'num_coches': car_counts.get(cam_id, 0)})


@app.route('/')
def index():
    """Ruta principal: devuelve la interfaz HTML del cliente."""
    return render_template('index.html')


if __name__ == '__main__':
    # Inicia un hilo de procesamiento por cada cámara
    for cam_id in camera_urls:
        thread = threading.Thread(target=procesar_camara, args=(cam_id,), daemon=True)
        thread.start()

    # Inicia el servidor Flask
    app.run(host='0.0.0.0', port=5000, debug=True)
