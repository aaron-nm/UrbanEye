# UrbanEye 👁

**Detección de personas y vehículos con YOLOv8 sobre cámaras públicas en directo, ejecutada por completo en el navegador.**

🔗 Demo: https://aaron-nm.github.io/urbaneye/

<!-- Añade aquí una captura o GIF de la app: ![UrbanEye](docs/demo.gif) -->

Elige una cámara en el mapa y UrbanEye analiza su vídeo en tiempo real: dibuja las detecciones, cuenta personas o vehículos (coches, autobuses, camiones, motos y bicis) y guarda un registro histórico. No hay servidor: el modelo se descarga una vez y la inferencia se hace en tu dispositivo, así que ninguna imagen sale de tu navegador.

## Características

- **Mapa Leaflet** con cámaras reales de Honolulu (cruces de Waikiki y el centro) y autopistas de Los Ángeles, situadas con las coordenadas que publica cada organismo. El color de cada marcador indica la última ocupación medida.
- **Dos modos**, cada uno con su modelo:
  - **Personas** con `yolov8s`, más preciso con gente pequeña y lejana.
  - **Vehículos** con `yolov8n`, más ligero, con conteo por tipo.
- **Inferencia en el navegador** con [ONNX Runtime Web](https://onnxruntime.ai/docs/tutorials/web/): usa WebGPU si está disponible y WebAssembly si no, dentro de un Web Worker para no bloquear la interfaz.
- **Vídeo de respaldo**: si una cámara no responde, se analiza un clip local, aparece un aviso en la esquina y se reintenta el directo cada minuto.
- **Registro en IndexedDB**: medias y máximos por minuto y cámara durante 7 días, con gráfica, tabla y exportación a CSV. Los datos se quedan en tu navegador.

## Cómo funciona

```
Cámara HLS (HTTPS + CORS) ─► hls.js ─► <video> ─► createImageBitmap
                                                       │
                     Web Worker: letterbox 640×640 ─► YOLOv8 (ONNX Runtime Web)
                                                       │
                          decodificar [1,84,8400] + NMS ─► cajas
                                                       │
            <canvas> con detecciones · contador · color del mapa · IndexedDB
```

El navegador solo puede leer los fotogramas de una cámara de otro dominio si se sirve por **HTTPS** y envía la cabecera **`Access-Control-Allow-Origin`**. La mayoría de cámaras IP públicas no cumplen ninguna de las dos cosas, así que las de UrbanEye se han elegido entre las que sí lo hacen. `npm run check-cameras` comprueba que siguen en directo y cumplen esos requisitos.

El pre y post-procesado (letterbox, decodificación de la salida y NMS) reproduce el de Ultralytics. Se ha comprobado que, sobre la misma imagen, devuelve las mismas cajas, clases y puntuaciones que `ultralytics` en Python.

## Ejecutar en local

Requisitos: Node.js 20 o superior.

```bash
npm install
npm run dev            # http://localhost:5173
npm run check-cameras  # comprueba que las cámaras responden y envían CORS
npm run build          # genera dist/ con la ruta base /urbaneye/
npm run preview        # sirve dist/ en http://localhost:4173/urbaneye/
```

Para forzar WebAssembly en lugar de WebGPU, añade `?wasm` a la URL.

### Vídeos de respaldo

Coloca dos clips cortos en `public/fallback/`: `personas.mp4` y `vehiculos.mp4`. Lo ideal es H.264, unos 720p y menos de 10 MB. Si falta un clip y la cámara cae, la app muestra «sin señal».

### Regenerar los modelos

Los `.onnx` de `public/models/` se exportaron con Ultralytics:

```bash
pip install ultralytics onnx onnxslim
yolo export model=yolov8n.pt format=onnx imgsz=640 opset=12 simplify=True
yolo export model=yolov8s.pt format=onnx imgsz=640 opset=12 simplify=True
```

## Limitaciones

- Las cámaras están en EE. UU. Cuando en Europa es de día, allí es de noche, y hay muchos menos peatones y vehículos que detectar.
- Las cámaras públicas caen o cambian sin aviso. Por eso existen el vídeo de respaldo y `npm run check-cameras`.
- Sin WebGPU, yolov8s tarda alrededor de 1 s por fotograma: el vídeo se ve fluido, pero las cajas se actualizan más despacio.
- GitHub Pages no permite las cabeceras COOP/COEP, así que WebAssembly va en un solo hilo.

## Historia del proyecto

UrbanEye nació como parte de un proyecto mayor en Docker: dos apps Django de gestión de tareas (PostgreSQL y MongoDB), un chat Flask con Socket.IO y dos detectores Flask + YOLOv8 que procesaban las cámaras en el servidor. Esa versión se conserva en la etiqueta [`original-docker`](../../tree/original-docker). Esta versión lleva la detección al navegador para poder publicarla gratis como página estática.

## Licencia

[AGPL-3.0](LICENSE), la misma licencia que [Ultralytics YOLOv8](https://github.com/ultralytics/ultralytics), cuyos modelos se usan aquí. Las imágenes de las cámaras pertenecen a sus organismos: City & County of Honolulu y Caltrans.
