// Seguimiento de objetos entre análisis.
//
// El modelo analiza unos pocos fotogramas por segundo y tarda en responder, así
// que las cajas llegan tarde y a saltos. Este módulo mantiene una lista de
// «pistas» (un objeto seguido) y, en cada fotograma, dibuja cada una donde
// debería estar según su velocidad.
//
// Qué tiene en cuenta:
// - Emparejamiento global: se calculan todas las parejas pista-detección y se
//   asignan primero las mejores, para que dos coches juntos no se intercambien.
// - Se compara con la posición predicha (donde estaba + velocidad), no con la
//   anterior, para seguir a los objetos rápidos.
// - Se descartan parejas incoherentes (demasiado lejos o con un cambio de tamaño
//   brusco): se tratan como un objeto nuevo.
// - Cambios de clase: un coche detectado un momento como camioneta sigue siendo
//   la misma pista. La clase mostrada es la más votada recientemente.
// - Oclusiones breves: si un objeto deja de detectarse, se sigue moviendo con su
//   velocidad (con línea discontinua) durante un rato antes de olvidarlo.
// - Suavizado adaptativo: si la medida se aleja mucho de la predicción, se le
//   hace caso enseguida en lugar de arrastrar la caja poco a poco.
//
// Los tiempos son los del vídeo (currentTime en ms): si la imagen se congela,
// las cajas también; si el vídeo vuelve atrás (bucle de la demo), se empieza de
// cero. En las fotos (t = null) no hay movimiento ni memoria.
//
// Recuento («contados»): una pista se cuenta una vez, cuando se ha visto en
// CONFIRMAR análisis. Tras un corte (reiniciar() al volver de «reconectando», o
// un salto en el tiempo del vídeo) no se sabe qué se había contado ya, así que lo
// que se ve en el primer análisis es la línea base y no se cuenta: si no, cada
// corte volvería a contar todo lo que hay en imagen. El tiempo de olvido se adapta
// al ritmo real de análisis, para que en equipos lentos (WebAssembly, más de 1 s
// por análisis) las pistas duren lo suficiente para confirmarse.

// Clases que pueden confundirse entre sí y seguir siendo la misma pista.
const GRUPO = { car: 'vehiculo', truck: 'vehiculo', bus: 'vehiculo', motorcycle: 'dos-ruedas', bicycle: 'dos-ruedas', person: 'persona' };

const SUAVIZADO_VELOCIDAD = 0.35; // peso de la velocidad medida frente a la que ya tenía
const SUAVIZADO_CAJA = 0.6; // peso mínimo de la caja medida frente a la predicha
const OLVIDO_VOTOS = 0.7; // cuánto conservan los votos de clase anteriores en cada análisis
const PENALIZACION_CLASE = 0.8; // una pareja con distinta clase (mismo grupo) puntúa algo menos
const DISTANCIA_MAX = 1.0; // distancia máxima entre centros, en tamaños de caja
// Sin velocidad conocida (pista vista una vez) no se puede predecir: se permite más distancia
// cuanto más tiempo pasa, a razón de DISTANCIA_MAX cada TIEMPO_DISTANCIA_MS.
const TIEMPO_DISTANCIA_MS = 600;
const PROPORCION_AREA_MAX = 2.5; // cambio máximo de área entre predicción y medida
const PUNTUACION_MIN = 0.05; // por debajo, no se considera la misma pista
const MOSTRAR_PERDIDA_MS = 700; // tiempo que se sigue dibujando una pista sin detectar
const OLVIDAR_MS = 1200; // tiempo mínimo tras el que se olvida (con análisis rápidos)
const OLVIDAR_INTERVALOS = 2.5; // con análisis lentos, se olvida tras estos intervalos sin verla
const SALTO_INTERVALOS = 4; // un hueco de más intervalos que esto (o de OLVIDAR_MS) es un corte
const EXTRAPOLACION_MAX = 1.5; // intervalos máximos de extrapolación de una pista visible
const SOLAPE_DUPLICADO = 0.6; // dos cajas del mismo grupo que se solapan tanto son el mismo objeto
const CONFIRMAR = 2; // análisis en que hay que ver una pista para contarla como un objeto que pasa

const centro = (c) => [c.x + c.w / 2, c.y + c.h / 2];

function iou(a, b) {
  const x1 = Math.max(a.x, b.x);
  const y1 = Math.max(a.y, b.y);
  const x2 = Math.min(a.x + a.w, b.x + b.w);
  const y2 = Math.min(a.y + a.h, b.y + b.h);
  const inter = Math.max(0, x2 - x1) * Math.max(0, y2 - y1);
  return inter / (a.w * a.h + b.w * b.h - inter || 1);
}

// Votos de una detección: su clase y, con la mitad de peso, las de sus duplicados.
function votosDe(d) {
  const votos = { [d.clase]: d.puntuacion };
  for (const o of d.otras ?? []) votos[o.clase] = (votos[o.clase] ?? 0) + o.puntuacion / 2;
  return votos;
}

function claseMasVotada(votos) {
  let mejor = null;
  for (const c in votos) if (mejor === null || votos[c] > votos[mejor]) mejor = c;
  return mejor;
}

/**
 * El modelo a veces da dos cajas casi iguales para el mismo vehículo con clases
 * distintas (coche y camioneta, por ejemplo), porque descarta duplicados solo
 * dentro de cada clase. Se queda la de más confianza y la otra cuenta como voto.
 */
export function fusionarDuplicados(cajas) {
  const ordenadas = [...cajas].sort((a, b) => b.puntuacion - a.puntuacion);
  const resultado = [];
  for (const c of ordenadas) {
    const igual = resultado.find((r) => GRUPO[r.clase] === GRUPO[c.clase] && iou(r, c) > SOLAPE_DUPLICADO);
    if (igual) (igual.otras ??= []).push({ clase: c.clase, puntuacion: c.puntuacion });
    else resultado.push({ ...c });
  }
  return resultado;
}

export class Seguimiento {
  constructor() {
    this.reiniciar();
  }

  reiniciar() {
    this.pistas = [];
    this.t = null; // tiempo del último análisis
    this.intervalo = 300; // ms de vídeo entre los dos últimos análisis
    this.cadencia = null; // media de los intervalos entre análisis (sin contar los cortes)
    this.lineaBase = true; // el próximo análisis no cuenta lo que vea: no se sabe qué se contó antes
  }

  /** Tiempo sin ver una pista tras el que se olvida: más largo si los análisis van despacio. */
  _olvido() {
    return Math.max(OLVIDAR_MS, (this.cadencia ?? 0) * OLVIDAR_INTERVALOS);
  }

  /** Caja de la pista desplazada hasta el instante t, sin pasar del horizonte dado. */
  _predecir(p, t, horizonte) {
    const dt = Math.min(Math.max(t - p.t, 0), horizonte);
    return { x: p.x + p.vx * dt, y: p.y + p.vy * dt, w: p.w, h: p.h };
  }

  /**
   * Incorpora las detecciones de un análisis hecho sobre el fotograma del instante t (ms de vídeo, o null en fotos).
   * Devuelve la clase de cada pista que se acaba de confirmar (vista en CONFIRMAR análisis): cada
   * objeto seguido se cuenta una sola vez. Se exige más de un análisis para no contar falsos
   * positivos sueltos. En las fotos no hay continuidad, así que nunca se cuenta nada.
   */
  actualizar(detecciones, t) {
    const nuevos = [];
    const hueco = t !== null && this.t !== null ? t - this.t : null;
    const salto = hueco !== null && hueco > Math.max(this._olvido(), (this.cadencia ?? Infinity) * SALTO_INTERVALOS);
    if (t === null || this.t === null || hueco < 0 || salto) {
      // Sin tiempo (fotos), primer análisis, vídeo hacia atrás (bucle) o salto hacia
      // delante (el directo se cortó y volvió más adelante): sin continuidad.
      this.pistas = [];
      this.lineaBase = true;
    } else if (hueco > 0) {
      this.intervalo = hueco;
      this.cadencia = this.cadencia === null ? hueco : 0.8 * this.cadencia + 0.2 * hueco;
      // Se olvidan las pistas que llevan demasiado tiempo sin verse.
      this.pistas = this.pistas.filter((p) => t - p.tVisto <= this._olvido());
    }

    // Todas las parejas posibles, con su puntuación.
    const parejas = [];
    this.pistas.forEach((p, ip) => {
      const pred = this._predecir(p, t, this._olvido());
      const [px, py] = centro(pred);
      const tamano = Math.max(pred.w, pred.h, 1);
      detecciones.forEach((d, id) => {
        if (GRUPO[d.clase] !== GRUPO[p.clase]) return;
        const [dx, dy] = centro(d);
        const distancia = Math.hypot(dx - px, dy - py) / tamano;
        const proporcion = (d.w * d.h) / (pred.w * pred.h || 1);
        const maxima = p.vista === 1 ? DISTANCIA_MAX * Math.max(1, (t - p.tVisto) / TIEMPO_DISTANCIA_MS) : DISTANCIA_MAX;
        if (distancia > maxima || proporcion > PROPORCION_AREA_MAX || proporcion < 1 / PROPORCION_AREA_MAX) return;
        let puntos = Math.max(iou(d, pred), 0.3 * (1 - distancia / maxima));
        if (d.clase !== p.clase) puntos *= PENALIZACION_CLASE;
        if (puntos >= PUNTUACION_MIN) parejas.push({ puntos, ip, id, distancia });
      });
    });
    parejas.sort((a, b) => b.puntos - a.puntos);

    const pistaUsada = new Set();
    const deteccionUsada = new Set();
    for (const { ip, id, distancia } of parejas) {
      if (pistaUsada.has(ip) || deteccionUsada.has(id)) continue;
      pistaUsada.add(ip);
      deteccionUsada.add(id);
      const p = this.pistas[ip];
      this._actualizarPista(p, detecciones[id], t, distancia);
      if (!p.contada && p.vista >= CONFIRMAR) {
        p.contada = true;
        nuevos.push(p.clase);
      }
    }

    // Las detecciones sin pareja empiezan una pista nueva. En la línea base (tras un
    // corte) nacen ya contadas: estaban en imagen y quizá se contaron antes del corte.
    const lineaBase = this.lineaBase && t !== null;
    this.lineaBase = false;
    detecciones.forEach((d, id) => {
      if (deteccionUsada.has(id)) return;
      const [cx, cy] = centro(d);
      this.pistas.push({
        x: d.x, y: d.y, w: d.w, h: d.h,
        vx: 0, vy: 0,
        cx, cy, // último centro medido, para calcular la velocidad
        t, tVisto: t,
        clase: d.clase,
        votos: votosDe(d),
        puntuacion: d.puntuacion,
        vista: 1,
        contada: lineaBase,
      });
    });

    this.t = t;
    return nuevos;
  }

  _actualizarPista(p, d, t, distancia) {
    const pred = this._predecir(p, t, this._olvido());
    const [cx, cy] = centro(d);
    const dtMedida = t - p.tVisto;

    // Velocidad a partir del centro medido anterior (no del suavizado, que la sesgaría).
    if (dtMedida > 0) {
      const vx = (cx - p.cx) / dtMedida;
      const vy = (cy - p.cy) / dtMedida;
      // Primera medida, o la predicción falló mucho: se toma la velocidad medida tal cual.
      const k = p.vista === 1 || distancia > 0.5 ? 1 : SUAVIZADO_VELOCIDAD;
      p.vx = k * vx + (1 - k) * p.vx;
      p.vy = k * vy + (1 - k) * p.vy;
    }

    // Cuanto más se aleja la medida de la predicción, más peso tiene la medida.
    const a = Math.min(1, SUAVIZADO_CAJA + distancia);
    const mezcla = (m, pr) => a * m + (1 - a) * pr;
    p.x = mezcla(d.x, pred.x);
    p.y = mezcla(d.y, pred.y);
    p.w = mezcla(d.w, pred.w);
    p.h = mezcla(d.h, pred.h);

    // Votos de clase: los recientes pesan más; se muestra la más votada.
    for (const c in p.votos) p.votos[c] *= OLVIDO_VOTOS;
    for (const [c, v] of Object.entries(votosDe(d))) p.votos[c] = (p.votos[c] ?? 0) + v;
    p.clase = claseMasVotada(p.votos);

    p.puntuacion = d.puntuacion;
    p.cx = cx;
    p.cy = cy;
    p.t = t;
    p.tVisto = t;
    p.vista++;
  }

  /**
   * Cajas que dibujar en el instante ahora (ms de vídeo, o null en fotos).
   * Las pistas que no se han detectado en el último análisis llevan perdida: true.
   */
  en(ahora) {
    const salida = [];
    const visibles = [];
    for (const p of this.pistas) {
      const perdida = p.tVisto !== this.t;
      if (ahora === null || this.t === null) {
        if (!perdida) salida.push({ x: p.x, y: p.y, w: p.w, h: p.h, clase: p.clase, puntuacion: p.puntuacion, perdida });
        continue;
      }
      if (perdida && ahora - p.tVisto > MOSTRAR_PERDIDA_MS) continue;
      const horizonte = perdida ? MOSTRAR_PERDIDA_MS : Math.max(this.intervalo, 100) * EXTRAPOLACION_MAX;
      const caja = { ...this._predecir(p, ahora, horizonte), clase: p.clase, puntuacion: p.puntuacion, perdida };
      salida.push(caja);
      if (!perdida) visibles.push(caja);
    }
    // Un rastro (pista perdida) que coincide con un objeto que sí se ve es el mismo
    // objeto con otra etiqueta: no se dibuja, para no dejar una caja discontinua encima.
    return salida.filter((c) => !c.perdida || !visibles.some((v) => GRUPO[v.clase] === GRUPO[c.clase] && iou(v, c) > 0.4));
  }
}
