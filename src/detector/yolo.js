// Pre y post-procesado de YOLOv8/YOLO11 (detección, exportado a ONNX con imgsz=640;
// los dos tienen la misma salida [1, 84, 8400]).
// Reproduce en JS lo que ultralytics hacía en Python: letterbox, decodificar
// la salida [1, 84, 8400] (4 coordenadas + 80 clases COCO) y NMS.

export const TAMANO = 640;

export const COCO = [
  'person', 'bicycle', 'car', 'motorcycle', 'airplane', 'bus', 'train', 'truck', 'boat', 'traffic light',
  'fire hydrant', 'stop sign', 'parking meter', 'bench', 'bird', 'cat', 'dog', 'horse', 'sheep', 'cow',
  'elephant', 'bear', 'zebra', 'giraffe', 'backpack', 'umbrella', 'handbag', 'tie', 'suitcase', 'frisbee',
  'skis', 'snowboard', 'sports ball', 'kite', 'baseball bat', 'baseball glove', 'skateboard', 'surfboard',
  'tennis racket', 'bottle', 'wine glass', 'cup', 'fork', 'knife', 'spoon', 'bowl', 'banana', 'apple',
  'sandwich', 'orange', 'broccoli', 'carrot', 'hot dog', 'pizza', 'donut', 'cake', 'chair', 'couch',
  'potted plant', 'bed', 'dining table', 'toilet', 'tv', 'laptop', 'mouse', 'remote', 'keyboard',
  'cell phone', 'microwave', 'oven', 'toaster', 'sink', 'refrigerator', 'book', 'clock', 'vase',
  'scissors', 'teddy bear', 'hair drier', 'toothbrush',
];

/**
 * Escala la imagen manteniendo proporción dentro de 640x640 y rellena con gris
 * (114), como hace ultralytics. Devuelve el tensor CHW normalizado y los
 * parámetros para deshacer la transformación.
 */
export function letterbox(bitmap, ctx) {
  const escala = Math.min(TAMANO / bitmap.width, TAMANO / bitmap.height);
  const w = Math.round(bitmap.width * escala);
  const h = Math.round(bitmap.height * escala);
  const dx = Math.floor((TAMANO - w) / 2);
  const dy = Math.floor((TAMANO - h) / 2);

  ctx.fillStyle = 'rgb(114,114,114)';
  ctx.fillRect(0, 0, TAMANO, TAMANO);
  ctx.drawImage(bitmap, dx, dy, w, h);
  const { data } = ctx.getImageData(0, 0, TAMANO, TAMANO);

  const area = TAMANO * TAMANO;
  const tensor = new Float32Array(3 * area);
  for (let i = 0, p = 0; i < area; i++, p += 4) {
    tensor[i] = data[p] / 255;
    tensor[i + area] = data[p + 1] / 255;
    tensor[i + 2 * area] = data[p + 2] / 255;
  }
  return { tensor, escala, dx, dy };
}

/**
 * Convierte la salida cruda del modelo en cajas en coordenadas de la imagen
 * original, quedándose solo con las clases pedidas.
 * @param {Float32Array} salida  datos de forma [1, 84, N]
 * @param {number} n             número de anclas (8400 para 640)
 * @param {Set<number>} clases   índices COCO permitidos
 */
export function decodificar(salida, n, clases, confianza, { escala, dx, dy }, anchoOrig, altoOrig) {
  const candidatas = [];
  for (let a = 0; a < n; a++) {
    // Clase con mayor puntuación de las 80 (igual que ultralytics); luego se filtra.
    let mejor = 0;
    let clase = -1;
    for (let c = 0; c < 80; c++) {
      const s = salida[(4 + c) * n + a];
      if (s > mejor) {
        mejor = s;
        clase = c;
      }
    }
    if (mejor < confianza || !clases.has(clase)) continue;

    const cx = salida[a];
    const cy = salida[n + a];
    const w = salida[2 * n + a];
    const h = salida[3 * n + a];
    const x1 = Math.max(0, (cx - w / 2 - dx) / escala);
    const y1 = Math.max(0, (cy - h / 2 - dy) / escala);
    const x2 = Math.min(anchoOrig, (cx + w / 2 - dx) / escala);
    const y2 = Math.min(altoOrig, (cy + h / 2 - dy) / escala);
    candidatas.push({ x: x1, y: y1, w: x2 - x1, h: y2 - y1, clase: COCO[clase], idx: clase, puntuacion: mejor });
  }
  return nms(candidatas, 0.45);
}

function iou(a, b) {
  const x1 = Math.max(a.x, b.x);
  const y1 = Math.max(a.y, b.y);
  const x2 = Math.min(a.x + a.w, b.x + b.w);
  const y2 = Math.min(a.y + a.h, b.y + b.h);
  const inter = Math.max(0, x2 - x1) * Math.max(0, y2 - y1);
  return inter / (a.w * a.h + b.w * b.h - inter || 1);
}

/** Non-Maximum Suppression por clase. */
function nms(cajas, umbral) {
  cajas.sort((a, b) => b.puntuacion - a.puntuacion);
  const elegidas = [];
  for (const caja of cajas) {
    if (elegidas.every((e) => e.idx !== caja.idx || iou(e, caja) < umbral)) elegidas.push(caja);
  }
  return elegidas;
}
