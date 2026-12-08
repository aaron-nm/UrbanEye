// Fachada del Web Worker de inferencia: convierte los mensajes en promesas.
export class Detector {
  constructor() {
    this.worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
    this.pendientes = new Map();
    this.siguienteId = 1;
    this.carga = null;
    this.worker.onmessage = ({ data }) => {
      if (data.tipo === 'cargado' || (data.tipo === 'error' && data.id === 0)) {
        const c = this.carga;
        this.carga = null;
        if (data.tipo === 'cargado') c?.resolver(data.backend);
        else c?.rechazar(new Error(data.mensaje));
        return;
      }
      const p = this.pendientes.get(data.id);
      if (!p) return;
      this.pendientes.delete(data.id);
      if (data.tipo === 'error') p.rechazar(new Error(data.mensaje));
      else p.resolver(data);
    };
  }

  /** Carga (o cambia) el modelo. Devuelve el backend usado: 'WebGPU' o 'WASM'. */
  cargar(url, forzarWasm = false) {
    this.carga?.rechazar(new Error('Carga sustituida por otra'));
    return new Promise((resolver, rechazar) => {
      this.carga = { resolver, rechazar };
      this.worker.postMessage({ tipo: 'cargar', url, forzarWasm, id: 0 });
    });
  }

  /** Analiza un fotograma. El ImageBitmap se transfiere al worker (no se copia). */
  detectar(bitmap, clases, confianza) {
    const id = this.siguienteId++;
    return new Promise((resolver, rechazar) => {
      this.pendientes.set(id, { resolver, rechazar });
      this.worker.postMessage({ tipo: 'detectar', id, bitmap, clases, confianza }, [bitmap]);
    });
  }
}
