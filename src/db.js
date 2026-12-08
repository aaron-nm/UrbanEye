// Registro de detecciones en IndexedDB (en el navegador del visitante; no sale de su equipo).
// Se agrega por minuto, cámara, modo y fuente para ocupar poco: como mucho unas
// 10 000 filas (~1-2 MB) con la retención de 7 días. No se guardan imágenes.

const NOMBRE_BD = 'urbaneye';
const ALMACEN = 'registros';
const RETENCION_MS = 7 * 24 * 60 * 60 * 1000;
const MINUTO = 60_000;

let bdPromesa = null;

function abrir() {
  bdPromesa ??= new Promise((resolver, rechazar) => {
    const peticion = indexedDB.open(NOMBRE_BD, 1);
    peticion.onupgradeneeded = () => {
      const almacen = peticion.result.createObjectStore(ALMACEN, { keyPath: 'clave' });
      almacen.createIndex('minuto', 'minuto');
    };
    peticion.onsuccess = () => resolver(peticion.result);
    peticion.onerror = () => rechazar(peticion.error);
  });
  return bdPromesa;
}

function transaccion(modo, fn) {
  return abrir().then(
    (bd) =>
      new Promise((resolver, rechazar) => {
        const tx = bd.transaction(ALMACEN, modo);
        const resultado = fn(tx.objectStore(ALMACEN));
        tx.oncomplete = () => resolver(resultado?.result ?? resultado);
        tx.onerror = () => rechazar(tx.error);
      }),
  );
}

/** Acumula muestras del minuto en curso y las guarda al cambiar de minuto o cada 10 s. */
export class Registro {
  constructor() {
    this.actual = null;
    this.ultimoGuardado = 0;
    this.limpiarAntiguos();
  }

  /**
   * @param {{id: string, nombre: string}} camara
   * @param {'personas'|'vehiculos'} modo
   * @param {'directo'|'respaldo'} fuente
   * @param {Record<string, number>} porClase  conteo de cada clase en este fotograma
   */
  anotar(camara, modo, fuente, porClase) {
    const minuto = Math.floor(Date.now() / MINUTO) * MINUTO;
    const clave = `${camara.id}|${modo}|${fuente}|${minuto}`;
    if (this.actual && this.actual.clave !== clave) this.guardar();
    if (!this.actual) {
      this.actual = { clave, camId: camara.id, camNombre: camara.nombre, modo, fuente, minuto, muestras: 0, suma: 0, maximo: 0, sumaClase: {} };
    }
    const total = Object.values(porClase).reduce((a, b) => a + b, 0);
    const r = this.actual;
    r.muestras++;
    r.suma += total;
    r.maximo = Math.max(r.maximo, total);
    for (const [clase, n] of Object.entries(porClase)) r.sumaClase[clase] = (r.sumaClase[clase] ?? 0) + n;

    if (Date.now() - this.ultimoGuardado > 10_000) this.guardar(false);
  }

  /** Guarda el minuto en curso. Si `cerrar`, empieza un minuto nuevo. */
  guardar(cerrar = true) {
    const r = this.actual;
    if (!r) return;
    if (cerrar) this.actual = null;
    this.ultimoGuardado = Date.now();
    const fila = {
      clave: r.clave,
      camId: r.camId,
      camNombre: r.camNombre,
      modo: r.modo,
      fuente: r.fuente,
      minuto: r.minuto,
      muestras: r.muestras,
      media: +(r.suma / r.muestras).toFixed(2),
      maximo: r.maximo,
      clases: Object.fromEntries(Object.entries(r.sumaClase).map(([c, s]) => [c, +(s / r.muestras).toFixed(2)])),
    };
    transaccion('readwrite', (a) => a.put(fila)).catch((e) => console.error('No se pudo guardar el registro:', e));
  }

  limpiarAntiguos() {
    const limite = IDBKeyRange.upperBound(Date.now() - RETENCION_MS);
    transaccion('readwrite', (a) => {
      a.index('minuto').openCursor(limite).onsuccess = (e) => {
        const cursor = e.target.result;
        if (cursor) {
          cursor.delete();
          cursor.continue();
        }
      };
    }).catch(() => {});
  }
}

/** Todas las filas, de la más antigua a la más reciente. */
export function leerTodo() {
  return transaccion('readonly', (a) => a.index('minuto').getAll());
}

export function borrarTodo() {
  return transaccion('readwrite', (a) => a.clear());
}

export function aCSV(filas) {
  const clases = [...new Set(filas.flatMap((f) => Object.keys(f.clases)))].sort();
  const cabecera = ['fecha_utc', 'camara_id', 'camara', 'modo', 'fuente', 'muestras', 'media', 'maximo', ...clases.map((c) => `media_${c}`)];
  const escapar = (v) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : v);
  const lineas = filas.map((f) =>
    [new Date(f.minuto).toISOString(), f.camId, f.camNombre, f.modo, f.fuente, f.muestras, f.media, f.maximo, ...clases.map((c) => f.clases[c] ?? 0)]
      .map(escapar)
      .join(','),
  );
  return [cabecera.join(','), ...lineas].join('\n');
}
