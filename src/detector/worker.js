// Web Worker de inferencia: carga el modelo ONNX y procesa fotogramas sin
// bloquear la interfaz ni el vídeo.
import * as ort from 'onnxruntime-web/webgpu';
import { TAMANO, COCO, letterbox, decodificar } from './yolo.js';

// El binario WASM de onnxruntime lo empaqueta Vite junto al worker (mismo origen).
// GitHub Pages no permite las cabeceras COOP/COEP, así que no hay hilos WASM.
ort.env.wasm.numThreads = 1;

let sesion = null;
let backend = null;
let modeloActual = null;
const lienzo = new OffscreenCanvas(TAMANO, TAMANO);
const ctx = lienzo.getContext('2d', { willReadFrequently: true });

async function crearSesion(url, forzarWasm) {
  const opciones = (ep) => ({ executionProviders: [ep], graphOptimizationLevel: 'all' });
  if (!forzarWasm && 'gpu' in navigator) {
    try {
      const s = await ort.InferenceSession.create(url, opciones('webgpu'));
      return { s, backend: 'WebGPU' };
    } catch (e) {
      console.warn('WebGPU no disponible, se usa WASM:', e.message);
    }
  }
  const s = await ort.InferenceSession.create(url, opciones('wasm'));
  return { s, backend: 'WASM' };
}

// Los mensajes se procesan de uno en uno: así un cambio de modelo nunca libera
// la sesión mientras hay un análisis en curso.
let cola = Promise.resolve();
self.onmessage = ({ data }) => {
  cola = cola.then(() => manejar(data));
};

async function manejar(data) {
  try {
    if (data.tipo === 'cargar') {
      if (modeloActual === data.url && sesion) {
        self.postMessage({ tipo: 'cargado', backend });
        return;
      }
      await sesion?.release();
      sesion = null;
      const r = await crearSesion(data.url, data.forzarWasm);
      sesion = r.s;
      backend = r.backend;
      modeloActual = data.url;
      self.postMessage({ tipo: 'cargado', backend });
    } else if (data.tipo === 'detectar') {
      const { bitmap, clases, confianza, id } = data;
      if (!sesion) {
        bitmap.close();
        self.postMessage({ tipo: 'resultado', id, cajas: [], ms: 0 });
        return;
      }
      const t0 = performance.now();
      const pre = letterbox(bitmap, ctx);
      const { width, height } = bitmap;
      bitmap.close();

      const entrada = new ort.Tensor('float32', pre.tensor, [1, 3, TAMANO, TAMANO]);
      const salidas = await sesion.run({ [sesion.inputNames[0]]: entrada });
      const salida = salidas[sesion.outputNames[0]];
      const n = salida.dims[2];
      const permitidas = new Set(clases.map((c) => COCO.indexOf(c)));
      const cajas = decodificar(await salida.getData(), n, permitidas, confianza, pre, width, height);
      salida.dispose?.();

      self.postMessage({ tipo: 'resultado', id, cajas, ms: performance.now() - t0 });
    }
  } catch (e) {
    data.bitmap?.close?.();
    self.postMessage({ tipo: 'error', id: data.id, mensaje: e.message || String(e) });
  }
}
