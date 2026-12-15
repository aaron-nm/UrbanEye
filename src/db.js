// Registro de detecciones en IndexedDB (en el navegador del visitante; no sale de su equipo).
// Se agrega por minuto, cámara y modo para ocupar poco: como mucho unas 10 000 filas
// (~1-2 MB) con la retención de 7 días. No se guardan imágenes.
//
// Cada fila guarda dos medidas:
// - pasos: objetos distintos que han pasado (cada pista del seguimiento cuenta una vez).
//   Es aproximado: si el seguimiento pierde un objeto y lo recupera, cuenta dos veces.
//   En las cámaras de foto es null, porque entre una foto y la siguiente no hay continuidad.
// - ocupación: cuántos objetos había a la vez (media de los análisis del minuto) y el máximo.
// Con `segundos` (tiempo realmente observado) se calculan los pasos por hora, que permiten
// comparar cámaras y franjas aunque se hayan mirado durante tiempos distintos.

const NOMBRE_BD = 'urbaneye';
const VERSION_BD = 2; // la 1 guardaba solo la ocupación, sin pasos ni tiempo observado
const ALMACEN = 'registros';
const RETENCION_MS = 7 * 24 * 60 * 60 * 1000;
const MINUTO = 60_000;
const HUECO_MAX_MS = 5000; // entre dos análisis, más tiempo que esto es un corte: no cuenta como observado
const SEGUNDOS_FOTO = 60; // cada foto representa el minuto que tarda en llegar la siguiente

let bdPromesa = null;

function abrir() {
  bdPromesa ??= new Promise((resolver, rechazar) => {
    const peticion = indexedDB.open(NOMBRE_BD, VERSION_BD);
    peticion.onupgradeneeded = () => {
      const bd = peticion.result;
      // Las filas de la versión 1 no tienen pasos ni tiempo observado: se descartan.
      if (bd.objectStoreNames.contains(ALMACEN)) bd.deleteObjectStore(ALMACEN);
      bd.createObjectStore(ALMACEN, { keyPath: 'clave' }).createIndex('minuto', 'minuto');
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

const redondear = (v) => +v.toFixed(2);

/** Acumula los análisis del minuto en curso y los guarda al cambiar de minuto o cada 10 s. */
export class Registro {
  constructor() {
    this.actual = null;
    this.ultimoGuardado = 0;
    this.ultimaMuestra = null; // { serie, t }: para medir el tiempo observado entre análisis
    this.limpiarAntiguos();
  }

  /**
   * @param {{id: string}} camara
   * @param {'personas'|'vehiculos'} modo
   * @param {Record<string, number>} porClase  objetos de cada clase en este análisis
   * @param {string[]} nuevos  clase de cada objeto que se acaba de confirmar (pasos)
   * @param {boolean} esFoto  cámara de fotos: sin pasos, y cada foto vale un minuto observado
   */
  anotar(camara, modo, porClase, nuevos, esFoto) {
    const ahora = Date.now();
    const minuto = Math.floor(ahora / MINUTO) * MINUTO;
    const serie = `${camara.id}|${modo}`;
    const clave = `${serie}|${minuto}`;

    let segundos = 0;
    if (esFoto) segundos = SEGUNDOS_FOTO;
    else if (this.ultimaMuestra?.serie === serie) segundos = Math.min(ahora - this.ultimaMuestra.t, HUECO_MAX_MS) / 1000;
    this.ultimaMuestra = { serie, t: ahora };

    if (this.actual && this.actual.clave !== clave) this.guardar();
    if (!this.actual) {
      this.actual = { clave, camId: camara.id, modo, minuto, muestras: 0, segundos: 0, suma: 0, maximo: 0, sumaClase: {}, pasos: esFoto ? null : {} };
    }
    const r = this.actual;
    const total = Object.values(porClase).reduce((a, b) => a + b, 0);
    r.muestras++;
    r.segundos += segundos;
    r.suma += total;
    r.maximo = Math.max(r.maximo, total);
    for (const [clase, n] of Object.entries(porClase)) r.sumaClase[clase] = (r.sumaClase[clase] ?? 0) + n;
    if (r.pasos) for (const clase of nuevos) r.pasos[clase] = (r.pasos[clase] ?? 0) + 1;

    if (ahora - this.ultimoGuardado > 10_000) this.guardar(false);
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
      modo: r.modo,
      minuto: r.minuto,
      muestras: r.muestras,
      segundos: +r.segundos.toFixed(1),
      pasos: r.pasos && { ...r.pasos },
      ocupacion: Object.fromEntries(Object.entries(r.sumaClase).map(([c, s]) => [c, redondear(s / r.muestras)])),
      media: redondear(r.suma / r.muestras),
      maximo: r.maximo,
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
