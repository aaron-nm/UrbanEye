import 'leaflet/dist/leaflet.css';
import './style.css';
import L from 'leaflet';
import { camarasDelModo, COLORES_CLASE, MODOS, NOMBRES_CLASE, NOMBRE_SINGULAR, tipoDe } from './cameras.js';
import { idioma, LOCALE, t, aplicarHTML, cambiarIdioma } from './i18n.js';
import { Stream } from './stream.js';
import { FotoStream } from './foto.js';
import { Detector } from './detector/index.js';
import { Registro } from './db.js';
import { iniciarVistaRegistro } from './registro-ui.js';
import { Seguimiento, fusionarDuplicados } from './seguimiento.js';
import { TAMANO } from './detector/yolo.js';

aplicarHTML(); // textos de index.html en el idioma del dispositivo, antes de nada
// index.html oculta la página hasta aquí: los CSS de arriba ya están aplicados y los textos traducidos.
document.body.style.visibility = 'visible';

const BASE = import.meta.env.BASE_URL;
// Unos 3 análisis por segundo bastan: entre uno y otro, el seguimiento mueve las
// cajas con su velocidad. Analizar más a menudo hace que tiemblen (cada análisis
// las coloca unos píxeles distintos). Con WASM, que tarda ~1 s, se espera 1,5
// veces lo que dura cada análisis.
const INTERVALO_MIN_MS = 300;
const INTERVALO_MAX_MS = 1000;
const seguimiento = new Seguimiento();
const forzarWasm = new URLSearchParams(location.search).has('wasm');
// DEPURACIÓN (temporal): con ?debug en la dirección, el pie muestra fotogramas perdidos y tirones.
const DEPURAR = new URLSearchParams(location.search).has('debug');

const $ = (id) => document.getElementById(id);
const video = $('video');
const lienzo = $('lienzo');
const ctx = lienzo.getContext('2d');

const estado = {
  modo: localStorage.getItem('urbaneye:modo') in MODOS ? localStorage.getItem('urbaneye:modo') : 'vehiculos',
  camara: null,
  // De dónde salen las imágenes que se analizan: 'directo' (vídeo o foto real),
  // 'demo' o null (nada que analizar: cargando, reconectando o sin señal).
  fuente: null,
  ocupado: false,
  ultimaInferencia: 0,
  msMedio: 300, // duración media de los últimos análisis
  analisis: [], // instantes de los últimos análisis, para calcular cuántos por segundo
  versionAnalizada: -1, // última foto ya analizada (cámaras de foto)
  modeloListo: false,
  modeloCargado: null, // { url, backend } del modelo que ya está en el worker
  estadoStream: null, // último estado del stream ('cargando', 'directo'…), para repintar sus textos
  porSegundo: undefined, // análisis por segundo del vídeo (null en fotos; undefined si aún no hay)
};

const registro = new Registro();
const detector = new Detector();
const stream = new Stream(video, alCambiarEstadoStream);
const fotos = new FotoStream(alCambiarEstadoStream);
let reproductor = stream; // el que corresponde a la cámara abierta

// ---------------------------------------------------------------- Mapa
const mapa = L.map('mapa', { worldCopyJump: true });
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 19,
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
}).addTo(mapa);
const capaMarcadores = L.layerGroup().addTo(mapa);
const marcadores = new Map();

const SVG = {
  video:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m16 13 5.2 3.5a.5.5 0 0 0 .8-.4V7.9a.5.5 0 0 0-.8-.4L16 11"/><rect x="2" y="6" width="14" height="12" rx="2"/></svg>',
  foto: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg>',
};

function icono(cam) {
  const tipo = tipoDe(cam);
  const activo = estado.camara?.id === cam.id ? ' activo' : '';
  return L.divIcon({
    className: '',
    html: `<span class="pin ${tipo}${activo}">${SVG[tipo]}</span>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  });
}

function pintarMarcadores(encuadrar) {
  capaMarcadores.clearLayers();
  marcadores.clear();
  const camaras = camarasDelModo(estado.modo);
  for (const cam of camaras) {
    const tipo = t(tipoDe(cam) === 'foto' ? 'mapa.foto' : 'mapa.video');
    const m = L.marker(cam.coords, { icon: icono(cam), title: cam.nombre })
      .bindTooltip(`<b>${cam.nombre}</b><br>${cam.ciudad}<br><small>${tipo}</small>`)
      .on('click', () => (estado.camara?.id === cam.id ? cerrarCamara() : seleccionarCamara(cam))) // pulsar la cámara abierta la cierra
      .addTo(capaMarcadores);
    marcadores.set(cam.id, { m, cam });
  }
  if (encuadrar) mapa.fitBounds(L.latLngBounds(camaras.map((c) => c.coords)), { padding: [30, 30] });
}

function refrescarIcono(camId) {
  const entrada = marcadores.get(camId);
  if (entrada) entrada.m.setIcon(icono(entrada.cam));
}

// Leyenda de los dos tipos de cámara.
const leyenda = L.control({ position: 'bottomleft' });
const pintarLeyenda = (div) =>
  (div.innerHTML = `<span><i class="pin video">${SVG.video}</i> ${t('mapa.video')}</span><span><i class="pin foto">${SVG.foto}</i> ${t('mapa.foto')}</span>`);
leyenda.onAdd = () => {
  const div = L.DomUtil.create('div', 'leyenda');
  pintarLeyenda(div);
  return div;
};
leyenda.addTo(mapa);

// ---------------------------------------------------------------- Modo
async function cambiarModo(modo) {
  estado.modo = modo;
  localStorage.setItem('urbaneye:modo', modo);
  document.querySelectorAll('[data-modo]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.modo === modo)));

  registro.guardar();
  seguimiento.reiniciar();
  if (estado.camara?.demo) seleccionarDemo(0); // la demo cambia a los clips del nuevo modo
  else if (estado.camara && !estado.camara.modos.includes(modo)) cerrarCamara();
  pintarMarcadores(true);
  if (estado.camara && !estado.camara.demo) refrescarIcono(estado.camara.id);

  estado.versionAnalizada = -1;
  const m = MODOS[modo];
  const url = BASE + 'models/' + m.modelo;
  if (estado.modeloCargado?.url === url) return; // mismo modelo: no hace falta recargarlo
  estado.modeloListo = false;
  mostrarEstadoModelo('modelo.cargandoNombre', { nombre: m.modelo.replace('.onnx', '') });
  try {
    const backend = await detector.cargar(url, forzarWasm);
    if (estado.modo !== modo) return; // el usuario cambió de modo mientras cargaba
    estado.modeloCargado = { url, backend };
    estado.modeloListo = true;
    mostrarEstadoModelo('modelo.listo', { nombre: m.modelo.replace('.onnx', ''), backend });
  } catch (e) {
    console.error(e);
    mostrarEstadoModelo('modelo.error', { error: e.message });
  }
}

// Se guarda la clave y no el texto, para poder traducirlo si cambia el idioma.
let mensajeModelo = null;
function mostrarEstadoModelo(clave, params) {
  mensajeModelo = { clave, params };
  $('estado-modelo').textContent = t(clave, params);
}

document.querySelectorAll('[data-modo]').forEach((b) => b.addEventListener('click', () => b.dataset.modo !== estado.modo && cambiarModo(b.dataset.modo)));

// ---------------------------------------------------------------- Cámara
function seleccionarCamara(cam) {
  const anterior = estado.camara;
  registro.guardar();
  stream.cerrar();
  fotos.cerrar();
  estado.camara = cam;
  estado.fuente = null;
  seguimiento.reiniciar();
  estado.versionAnalizada = -1;
  if (DEPURAR) depuracion.reiniciar();
  if (anterior) refrescarIcono(anterior.id);
  refrescarIcono(cam.id);

  $('mensaje-inicial').hidden = true;
  limpiarLienzo();
  lienzo.hidden = false;
  $('contador').hidden = false;
  $('info-camara').hidden = false;
  actualizarInfoCamara();
  actualizarContador({});
  reproductor = tipoDe(cam) === 'foto' ? fotos : stream;
  reproductor.abrir(cam);
  actualizarFlechasDemo();
}

// El vídeo de demostración solo se descarga al pulsar el botón.
// Si el modo tiene varios clips, las flechas del visor pasan de uno a otro.
function seleccionarDemo(indice = 0) {
  const clips = MODOS[estado.modo].demos;
  const i = ((indice % clips.length) + clips.length) % clips.length;
  seleccionarCamara({
    id: 'demo',
    demo: true,
    indice: i,
    // Getters: siguen al idioma si se cambia con la demo abierta.
    get nombre() {
      return t('demo.nombre');
    },
    get ciudad() {
      return clips.length > 1 ? t('demo.grabacionN', { i: i + 1, n: clips.length }) : t('demo.grabacion');
    },
    url: BASE + clips[i],
    modos: Object.keys(MODOS),
  });
}
// La demo se abre en una ventana: el visor se mueve dentro mientras dura y, al
// cerrarla, vuelve a su sitio y se reabre la cámara que se estaba viendo.
const dialogoDemo = $('demo-dialogo');
let camaraAntesDeDemo = null;
$('abrir-demo').addEventListener('click', () => {
  camaraAntesDeDemo = estado.camara?.demo ? null : estado.camara;
  $('demo-hueco').append($('visor'));
  dialogoDemo.showModal();
  seleccionarDemo(0);
});
$('cerrar-demo').addEventListener('click', () => dialogoDemo.close());
// Pulsar fuera de la ventana (sobre el fondo) también la cierra.
dialogoDemo.addEventListener('click', (e) => {
  const r = dialogoDemo.getBoundingClientRect();
  const fuera = e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  if (e.target === dialogoDemo && fuera) dialogoDemo.close(); // el fondo cuenta como el propio dialog
});
dialogoDemo.addEventListener('close', () => {
  $('panel').prepend($('visor'));
  const anterior = camaraAntesDeDemo;
  camaraAntesDeDemo = null;
  if (anterior && anterior.modos.includes(estado.modo)) seleccionarCamara(anterior);
  else cerrarCamara();
});
$('demo-anterior').addEventListener('click', () => seleccionarDemo(estado.camara.indice - 1));
$('demo-siguiente').addEventListener('click', () => seleccionarDemo(estado.camara.indice + 1));

function actualizarFlechasDemo() {
  const visibles = !!estado.camara?.demo && MODOS[estado.modo].demos.length > 1;
  $('demo-anterior').hidden = !visibles;
  $('demo-siguiente').hidden = !visibles;
}

function cerrarCamara() {
  const anterior = estado.camara;
  registro.guardar();
  seguimiento.reiniciar();
  stream.cerrar();
  fotos.cerrar();
  estado.camara = null;
  estado.fuente = null;
  if (anterior) refrescarIcono(anterior.id);
  for (const id of ['contador', 'estado', 'info-camara', 'demo-anterior', 'demo-siguiente']) $(id).hidden = true;
  mostrarAviso(null);
  lienzo.hidden = true;
  $('mensaje-inicial').hidden = false;
}

// Borra la imagen de la cámara anterior para que no parezca que sigue en pantalla.
// Mantiene el tamaño del lienzo (16:9 si aún no se ha visto ninguna) para que el panel no salte.
function limpiarLienzo() {
  if (lienzo.width === 300 && lienzo.height === 150) {
    lienzo.width = 1280;
    lienzo.height = 720;
  }
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, lienzo.width, lienzo.height);
}

// Mensaje en el centro del visor, con la imagen oscurecida detrás.
// tipo 'carga' muestra la rueda y 'aviso' un icono de advertencia; null lo oculta.
function mostrarAviso(tipo, texto = '', nota = '') {
  const caja = $('cargando');
  caja.hidden = tipo === null;
  $('visor').classList.toggle('atenuado', tipo !== null);
  if (tipo === null) return;
  caja.className = tipo;
  $('cargando-texto').textContent = texto;
  $('cargando-nota').textContent = nota;
  $('cargando-nota').hidden = !nota;
}

function actualizarInfoCamara() {
  const cam = estado.camara;
  if (!cam) return;
  if (cam.demo) {
    $('info-camara').innerHTML = `<b>${cam.nombre}</b> <span>· ${cam.ciudad}</span>`;
    return;
  }
  const formato = (d) => new Intl.DateTimeFormat(LOCALE, { hour: '2-digit', minute: '2-digit', timeZone: cam.zonaHoraria }).format(d);
  const extra = reproductor === fotos && fotos.hora ? ` · ${t('camara.fotoDeLas', { hora: formato(fotos.hora) })}` : '';
  $('info-camara').innerHTML = `<b>${cam.nombre}</b> · ${cam.ciudad} <span>· ${t('camara.horaLocal', { hora: formato(new Date()) })}${extra}</span>`;
}
setInterval(actualizarInfoCamara, 30_000);

function alCambiarEstadoStream(e) {
  estado.estadoStream = e;
  pintarEstadoStream(e);

  const fuente = { directo: estado.camara?.demo ? 'demo' : 'directo', foto: 'directo' }[e] ?? null;
  if (estado.fuente && estado.fuente !== fuente) registro.guardar();
  estado.fuente = fuente;
  seguimiento.reiniciar();
  if (e === 'foto') actualizarInfoCamara();
}

// Insignia y aviso central de un estado del stream (también se repinta al cambiar de idioma).
function pintarEstadoStream(e) {
  const esDemo = !!estado.camara?.demo;

  // Arriba a la derecha: solo qué se está viendo (directo, foto o demo), nunca avisos de conexión.
  const insignia = $('estado');
  const textoInsignia = esDemo
    ? { directo: t('insignia.demo'), reconectando: t('insignia.demo') }[e]
    : { directo: t('insignia.directo'), foto: t('insignia.foto') }[e];
  insignia.hidden = !textoInsignia;
  insignia.className = `insignia ${esDemo ? 'demo' : e}`;
  insignia.textContent = textoInsignia ?? '';

  // En el centro: carga y pérdidas de conexión.
  if (e === 'cargando') mostrarAviso('carga', t(esDemo ? 'aviso.cargandoDemo' : 'aviso.conectandoCamara'));
  else if (e === 'reconectando') mostrarAviso('carga', t('aviso.reconectando'));
  else if (e === 'sin-senal' && esDemo) mostrarAviso('aviso', t('aviso.demoNoDisponible'));
  else if (e === 'sin-senal') mostrarAviso('aviso', t('aviso.sinSenal'), t('aviso.sinSenalNota'));
  else mostrarAviso(null);
}

// ---------------------------------------------------------------- Detección y dibujo
let ultimoPorClase = {};
function actualizarContador(porClase) {
  ultimoPorClase = porClase;
  const m = MODOS[estado.modo];
  const total = Object.values(porClase).reduce((a, b) => a + b, 0);
  const detalle =
    estado.modo === 'vehiculos'
      ? `<small>${m.clases.map((c) => `${NOMBRES_CLASE[c]}: ${porClase[c] ?? 0}`).join(' · ')}</small>`
      : '';
  $('contador').innerHTML = `${t(`contador.${estado.modo}`, { n: total })}${detalle}`;
}

// Pie: ms por análisis y, en vídeo, análisis por segundo. Vacío hasta el primer análisis.
function actualizarRendimiento() {
  if (estado.porSegundo === undefined) return;
  const porSegundo = estado.porSegundo === null ? '' : t('rendimiento.porSegundo', { n: estado.porSegundo.toFixed(0) });
  $('rendimiento').textContent = t('rendimiento.ms', { ms: Math.round(estado.msMedio) }) + porSegundo;
}

// Lo que hay que dibujar y analizar: la foto actual o el fotograma del vídeo.
function origen() {
  if (reproductor === fotos) {
    const img = fotos.imagen;
    return img ? { fuente: img, ancho: img.naturalWidth, alto: img.naturalHeight } : null;
  }
  if (video.readyState < 2 || !video.videoWidth) return null;
  return { fuente: video, ancho: video.videoWidth, alto: video.videoHeight };
}

async function inferir(o) {
  const imagen = o.fuente;
  const cam = estado.camara;
  const modo = estado.modo;
  const fuente = estado.fuente;
  estado.ocupado = true;
  estado.ultimaInferencia = performance.now();
  try {
    // Instante del fotograma analizado (tiempo del vídeo; null en las fotos).
    const t = imagen === video ? tiempoFotograma() : null;
    // Se copia el fotograma ya reducido al tamaño del modelo (640 px de lado mayor):
    // mucho menos trabajo para el hilo principal que copiarlo entero, y el modelo lo
    // iba a reducir igualmente. Si el navegador ignora el redimensionado, se usa el tamaño real.
    const reduccion = Math.min(1, TAMANO / Math.max(o.ancho, o.alto));
    const bitmap = await createImageBitmap(
      imagen,
      reduccion < 1 ? { resizeWidth: Math.round(o.ancho * reduccion), resizeHeight: Math.round(o.alto * reduccion), resizeQuality: 'medium' } : undefined,
    );
    const fx = o.ancho / bitmap.width; // el bitmap se transfiere al worker: medirlo antes
    const fy = o.alto / bitmap.height;
    const m = MODOS[modo];
    // Se pide al modelo el umbral más bajo del modo y luego se aplica el de cada clase.
    const umbral = (clase) => m.umbrales?.[clase] ?? m.confianza;
    const minimo = Math.min(m.confianza, ...Object.values(m.umbrales ?? {}));
    const { cajas: todas, ms } = await detector.detectar(bitmap, m.clases, minimo);
    // Un mismo vehículo puede salir como coche y como camioneta a la vez: se cuenta una vez.
    const cajas = fusionarDuplicados(
      todas.filter((c) => c.puntuacion >= umbral(c.clase)).map((c) => ({ ...c, x: c.x * fx, y: c.y * fy, w: c.w * fx, h: c.h * fy })),
    );
    // Descartar si mientras tanto cambió la cámara, el modo o la fuente.
    if (cam !== estado.camara || modo !== estado.modo || fuente !== estado.fuente) return;
    const nuevos = seguimiento.actualizar(cajas, t); // objetos que se acaban de confirmar: los «pasos»
    estado.msMedio = 0.8 * estado.msMedio + 0.2 * ms;
    const ahora = performance.now();
    estado.analisis = [...estado.analisis.filter((x) => ahora - x < 2000), ahora];
    const porClase = Object.fromEntries(m.clases.map((c) => [c, 0]));
    for (const c of cajas) porClase[c.clase]++;
    actualizarContador(porClase);
    estado.porSegundo = imagen === video ? estado.analisis.length / 2 : null;
    actualizarRendimiento();
    // La demo no ensucia el histórico.
    if (fuente !== 'demo') registro.anotar(cam, modo, porClase, nuevos, tipoDe(cam) === 'foto');
  } catch (e) {
    console.error('Error en la detección:', e);
  } finally {
    estado.ocupado = false;
  }
}

function intervaloInferencia() {
  return Math.min(INTERVALO_MAX_MS, Math.max(INTERVALO_MIN_MS, estado.msMedio * 1.5));
}

// Cada fotograma del vídeo se pinta cuando llega (requestVideoFrameCallback), con
// su tiempo exacto, para que la imagen vaya a ritmo constante y las cajas
// coincidan con ese fotograma. Si el navegador no lo admite o deja de llamarlo, se
// pinta en cada refresco de pantalla como antes.
const fotogramas = {
  disponible: 'requestVideoFrameCallback' in HTMLVideoElement.prototype,
  id: null,
  ultimo: 0, // performance.now() del último aviso de fotograma
  reprogramado: 0,
  mediaMs: null, // tiempo de vídeo del último fotograma pintado
};

function alFotograma(ahora, meta) {
  fotogramas.id = video.requestVideoFrameCallback(alFotograma);
  fotogramas.ultimo = performance.now();
  fotogramas.mediaMs = meta.mediaTime * 1000;
  if (DEPURAR) depuracion.fotograma(ahora, meta);
  if (estado.camara && reproductor === stream) {
    const o = origen();
    if (o) pintar(o, fotogramas.mediaMs);
  }
}

function vigilarFotogramas() {
  if (!fotogramas.disponible) return;
  const ahora = performance.now();
  // Si deja de avisar (cambio de vídeo, pestaña oculta…), se vuelve a pedir como mucho cada segundo.
  if (ahora - fotogramas.ultimo > 500 && ahora - fotogramas.reprogramado > 1000) {
    if (fotogramas.id !== null) video.cancelVideoFrameCallback(fotogramas.id);
    fotogramas.id = video.requestVideoFrameCallback(alFotograma);
    fotogramas.reprogramado = ahora;
  }
}

const usandoFotogramas = () => fotogramas.disponible && performance.now() - fotogramas.ultimo < 250;
const tiempoFotograma = () => (usandoFotogramas() && fotogramas.mediaMs !== null ? fotogramas.mediaMs : video.currentTime * 1000);

function pintar(o, ahora) {
  if (lienzo.width !== o.ancho || lienzo.height !== o.alto) {
    lienzo.width = o.ancho;
    lienzo.height = o.alto;
  }
  ctx.drawImage(o.fuente, 0, 0);

  const grosor = Math.max(2, lienzo.width / 400);
  ctx.lineWidth = grosor;
  ctx.font = `600 ${Math.max(11, lienzo.width / 60)}px system-ui, sans-serif`;
  ctx.textBaseline = 'bottom';
  for (const c of seguimiento.en(ahora)) {
    const color = COLORES_CLASE[c.clase] ?? '#fff';
    ctx.strokeStyle = color;
    // Objeto que no se ha detectado en el último análisis (tapado un momento): discontinua.
    ctx.setLineDash(c.perdida ? [grosor * 3, grosor * 2] : []);
    ctx.strokeRect(c.x, c.y, c.w, c.h);
    ctx.setLineDash([]);
    if (c.perdida) continue; // sin etiqueta: no hay detección nueva que mostrar
    const etiqueta = `${NOMBRE_SINGULAR[c.clase] ?? c.clase} ${Math.round(c.puntuacion * 100)}%`;
    const ancho = ctx.measureText(etiqueta).width + 8;
    const alto = parseInt(ctx.font.split(' ')[1], 10) + 6;
    const y = c.y > alto ? c.y : c.y + alto;
    ctx.fillStyle = color;
    ctx.fillRect(c.x - grosor / 2, y - alto, ancho, alto);
    ctx.fillStyle = '#000';
    ctx.fillText(etiqueta, c.x + 3, y - 2);
  }

}

function bucle() {
  requestAnimationFrame(bucle);
  if (!estado.camara) return;
  const o = origen();
  if (!o) return;

  if (o.fuente === video) {
    vigilarFotogramas();
    if (!usandoFotogramas()) pintar(o, video.currentTime * 1000);
  } else {
    pintar(o, null);
  }

  if (!estado.modeloListo || !estado.fuente || estado.ocupado) return;
  if (reproductor === fotos) {
    // Una foto nueva por minuto: se analiza una sola vez.
    if (fotos.version !== estado.versionAnalizada) {
      estado.versionAnalizada = fotos.version;
      inferir(o);
    }
  } else if (!video.paused && performance.now() - estado.ultimaInferencia >= intervaloInferencia()) {
    inferir(o);
  }
}

// ---------------------------------------------------------------- DEPURACIÓN (temporal, solo con ?debug)
// Cuenta fotogramas que el navegador no llegó a mostrar y «tirones» (huecos de más
// del doble de lo normal entre fotogramas), y cuántos de ellos ocurrieron mientras
// se analizaba una imagen: si casi todos coinciden con un análisis, la culpa es de
// la detección; si no, del vídeo de la cámara.
const depuracion = {
  anterior: null,
  perdidos: 0,
  tirones: 0,
  tironesAnalizando: 0,
  tiempos: [],
  reiniciar() {
    Object.assign(this, { anterior: null, perdidos: 0, tirones: 0, tironesAnalizando: 0, tiempos: [] });
  },
  fotograma(ahora, meta) {
    const a = this.anterior;
    this.anterior = { ahora, mediaTime: meta.mediaTime, presentados: meta.presentedFrames, analizando: estado.ocupado };
    this.tiempos = [...this.tiempos.filter((x) => ahora - x < 1000), ahora];
    if (!a || meta.mediaTime <= a.mediaTime) return; // primer fotograma o bucle
    this.perdidos += Math.max(0, meta.presentedFrames - a.presentados - 1);
    const esperado = (meta.mediaTime - a.mediaTime) * 1000; // lo que avanzó el vídeo
    if (ahora - a.ahora > Math.max(50, esperado * 2)) {
      this.tirones++;
      if (estado.ocupado || a.analizando) this.tironesAnalizando++;
    }
  },
  mostrar() {
    const calidad = video.getVideoPlaybackQuality?.();
    $('depuracion').textContent =
      `debug · ${this.tiempos.length} fps · perdidos ${this.perdidos}` +
      ` · tirones ${this.tirones} (${this.tironesAnalizando} analizando)` +
      ` · descartados por el decodificador ${calidad?.droppedVideoFrames ?? '?'}` +
      (usandoFotogramas() ? '' : ' · sin requestVideoFrameCallback');
  },
};
if (DEPURAR) {
  const span = document.createElement('span');
  span.id = 'depuracion';
  $('pie').append(span);
  setInterval(() => depuracion.mostrar(), 500);
}

// ---------------------------------------------------------------- Arranque
// El favicon empieza siendo el emoji de index.html y solo pasa a favicon.svg si
// carga: así, si falta el archivo, la pestaña no se queda sin icono.
const favicon = new Image();
favicon.onload = () => (document.querySelector('link[rel="icon"]').href = favicon.src);
favicon.src = `${BASE}favicon.svg`;
addEventListener('pagehide', () => registro.guardar());
document.addEventListener('visibilitychange', () => document.hidden && registro.guardar());
iniciarVistaRegistro($('registro'), $('abrir-registro'), () => estado.modo);
// Cambiar de idioma no recarga: cámara, modelo y registro siguen igual y solo se
// vuelven a escribir los textos que ya estaban en pantalla.
$('cambiar-idioma').addEventListener('click', () => cambiarIdioma(idioma === 'es' ? 'en' : 'es'));
addEventListener('cambio-idioma', () => {
  pintarMarcadores(false);
  const divLeyenda = leyenda.getContainer();
  if (divLeyenda) pintarLeyenda(divLeyenda);
  if (mensajeModelo) $('estado-modelo').textContent = t(mensajeModelo.clave, mensajeModelo.params);
  actualizarRendimiento();
  if (estado.camara) {
    actualizarInfoCamara();
    actualizarContador(ultimoPorClase);
    if (estado.estadoStream) pintarEstadoStream(estado.estadoStream);
  }
});
cambiarModo(estado.modo);
requestAnimationFrame(bucle);
