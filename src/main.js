import 'leaflet/dist/leaflet.css';
import './style.css';
import L from 'leaflet';
import { camarasDelModo, MODOS, NOMBRES_CLASE, tipoDe } from './cameras.js';
import { Stream } from './stream.js';
import { FotoStream } from './foto.js';
import { Detector } from './detector/index.js';
import { Registro } from './db.js';
import { iniciarVistaRegistro } from './registro-ui.js';

const BASE = import.meta.env.BASE_URL;
const INTERVALO_INFERENCIA_MS = 300; // como mucho ~3 análisis por segundo
const forzarWasm = new URLSearchParams(location.search).has('wasm');

const $ = (id) => document.getElementById(id);
const video = $('video');
const lienzo = $('lienzo');
const ctx = lienzo.getContext('2d');
const respaldo = (modo) => BASE + MODOS[modo].demos[0];

const estado = {
  modo: localStorage.getItem('urbaneye:modo') in MODOS ? localStorage.getItem('urbaneye:modo') : 'vehiculos',
  camara: null,
  // De dónde salen las imágenes que se analizan: 'directo' (vídeo o foto real),
  // 'respaldo' (clip local porque la cámara cayó), 'demo' o null (nada que analizar).
  fuente: null,
  cajas: [],
  ocupado: false,
  ultimaInferencia: 0,
  versionAnalizada: -1, // última foto ya analizada (cámaras de foto)
  modeloListo: false,
  modeloCargado: null, // { url, backend } del modelo que ya está en el worker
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
    const tipo = tipoDe(cam) === 'foto' ? 'Foto cada minuto' : 'Vídeo en directo';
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
leyenda.onAdd = () => {
  const div = L.DomUtil.create('div', 'leyenda');
  div.innerHTML = `<span><i class="pin video">${SVG.video}</i> Vídeo en directo</span><span><i class="pin foto">${SVG.foto}</i> Foto cada minuto</span>`;
  return div;
};
leyenda.addTo(mapa);

// ---------------------------------------------------------------- Modo
async function cambiarModo(modo) {
  estado.modo = modo;
  localStorage.setItem('urbaneye:modo', modo);
  document.querySelectorAll('[data-modo]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.modo === modo)));

  registro.guardar();
  estado.cajas = [];
  if (estado.camara?.demo) seleccionarDemo(0); // la demo cambia a los clips del nuevo modo
  else if (estado.camara && !estado.camara.modos.includes(modo)) cerrarCamara();
  pintarMarcadores(true);
  // Si la cámara sigue abierta, el respaldo debe ser el del nuevo modo.
  if (estado.camara && !estado.camara.demo) {
    reproductor.cambiarRespaldo(respaldo(modo));
    refrescarIcono(estado.camara.id);
  }

  estado.versionAnalizada = -1;
  const m = MODOS[modo];
  const url = BASE + 'models/' + m.modelo;
  if (estado.modeloCargado?.url === url) return; // mismo modelo: no hace falta recargarlo
  estado.modeloListo = false;
  $('estado-modelo').textContent = `Cargando modelo ${m.modelo.replace('.onnx', '')}…`;
  try {
    const backend = await detector.cargar(url, forzarWasm);
    if (estado.modo !== modo) return; // el usuario cambió de modo mientras cargaba
    estado.modeloCargado = { url, backend };
    estado.modeloListo = true;
    $('estado-modelo').textContent = `Modelo ${m.modelo.replace('.onnx', '')} · ${backend}`;
  } catch (e) {
    console.error(e);
    $('estado-modelo').textContent = `No se pudo cargar el modelo: ${e.message}`;
  }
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
  estado.cajas = [];
  estado.versionAnalizada = -1;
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
  reproductor.abrir(cam, respaldo(estado.modo));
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
    nombre: 'Vídeo de demostración',
    ciudad: clips.length > 1 ? `grabación ${i + 1} de ${clips.length}` : 'grabación',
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
  estado.cajas = [];
  stream.cerrar();
  fotos.cerrar();
  estado.camara = null;
  estado.fuente = null;
  if (anterior) refrescarIcono(anterior.id);
  for (const id of ['contador', 'estado', 'aviso-respaldo', 'info-camara', 'demo-anterior', 'demo-siguiente']) $(id).hidden = true;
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
  const formato = (d) => new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit', timeZone: cam.zonaHoraria }).format(d);
  const extra = reproductor === fotos && fotos.hora ? ` · foto de las ${formato(fotos.hora)}` : '';
  $('info-camara').innerHTML = `<b>${cam.nombre}</b> · ${cam.ciudad} <span>· hora local ${formato(new Date())}${extra}</span>`;
}
setInterval(actualizarInfoCamara, 30_000);

function alCambiarEstadoStream(e) {
  const cam = estado.camara;
  const esDemo = !!cam?.demo;

  // Arriba a la derecha: solo qué se está viendo (directo, foto o demo), nunca avisos de conexión.
  const insignia = $('estado');
  const textoInsignia = esDemo
    ? { directo: '▶ DEMO · grabación', reconectando: '▶ DEMO · grabación' }[e]
    : { directo: '● EN DIRECTO', foto: '⚠ Esta cámara solo envía una imagen por minuto' }[e];
  insignia.hidden = !textoInsignia;
  insignia.className = `insignia ${esDemo ? 'demo' : e}`;
  insignia.textContent = textoInsignia ?? '';

  // En el centro: carga y pérdidas de conexión.
  if (e === 'cargando') mostrarAviso('carga', esDemo ? 'Cargando vídeo de demostración…' : 'Conectando con la cámara…');
  else if (e === 'reconectando') mostrarAviso('carga', 'Señal perdida · reconectando…');
  else if (e === 'sin-senal' && esDemo) mostrarAviso('aviso', 'Vídeo de demostración no disponible');
  else if (e === 'sin-senal')
    mostrarAviso('aviso', 'Se ha perdido la conexión con la cámara', 'Es habitual en cámaras públicas. Se reintentará automáticamente.');
  else mostrarAviso(null);

  // Abajo a la derecha: aviso discreto cuando una cámara caída se sustituye por el clip.
  $('aviso-respaldo').hidden = e !== 'respaldo';

  const fuente = { directo: esDemo ? 'demo' : 'directo', foto: 'directo', respaldo: 'respaldo' }[e] ?? null;
  if (estado.fuente && estado.fuente !== fuente) registro.guardar();
  estado.fuente = fuente;
  estado.cajas = [];
  if (e === 'foto') actualizarInfoCamara();
}

// ---------------------------------------------------------------- Detección y dibujo
const COLORES = { person: '#4cff7a', car: '#38bdf8', truck: '#f97316', bus: '#facc15', motorcycle: '#e879f9', bicycle: '#a3e635' };

function actualizarContador(porClase) {
  const m = MODOS[estado.modo];
  const total = Object.values(porClase).reduce((a, b) => a + b, 0);
  const detalle =
    estado.modo === 'vehiculos'
      ? `<small>${m.clases.map((c) => `${NOMBRES_CLASE[c]}: ${porClase[c] ?? 0}`).join(' · ')}</small>`
      : '';
  $('contador').innerHTML = `${m.nombre} detectad${estado.modo === 'personas' ? 'as' : 'os'}: ${total}${detalle}`;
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

async function inferir(imagen) {
  const cam = estado.camara;
  const modo = estado.modo;
  const fuente = estado.fuente;
  estado.ocupado = true;
  estado.ultimaInferencia = performance.now();
  try {
    const bitmap = await createImageBitmap(imagen);
    const m = MODOS[modo];
    // Se pide al modelo el umbral más bajo del modo y luego se aplica el de cada clase.
    const umbral = (clase) => m.umbrales?.[clase] ?? m.confianza;
    const minimo = Math.min(m.confianza, ...Object.values(m.umbrales ?? {}));
    const { cajas: todas, ms } = await detector.detectar(bitmap, m.clases, minimo);
    const cajas = todas.filter((c) => c.puntuacion >= umbral(c.clase));
    // Descartar si mientras tanto cambió la cámara, el modo o la fuente.
    if (cam !== estado.camara || modo !== estado.modo || fuente !== estado.fuente) return;
    estado.cajas = cajas;
    const porClase = Object.fromEntries(m.clases.map((c) => [c, 0]));
    for (const c of cajas) porClase[c.clase]++;
    actualizarContador(porClase);
    $('rendimiento').textContent = `${Math.round(ms)} ms por análisis`;
    if (fuente !== 'demo') registro.anotar(cam, modo, fuente, porClase); // la demo no ensucia el histórico
  } catch (e) {
    console.error('Error en la detección:', e);
  } finally {
    estado.ocupado = false;
  }
}

function dibujar() {
  requestAnimationFrame(dibujar);
  if (!estado.camara) return;
  const o = origen();
  if (!o) return;

  if (lienzo.width !== o.ancho || lienzo.height !== o.alto) {
    lienzo.width = o.ancho;
    lienzo.height = o.alto;
  }
  ctx.drawImage(o.fuente, 0, 0);

  const grosor = Math.max(2, lienzo.width / 400);
  ctx.lineWidth = grosor;
  ctx.font = `600 ${Math.max(11, lienzo.width / 60)}px system-ui, sans-serif`;
  ctx.textBaseline = 'bottom';
  for (const c of estado.cajas) {
    const color = COLORES[c.clase] ?? '#fff';
    ctx.strokeStyle = color;
    ctx.strokeRect(c.x, c.y, c.w, c.h);
    const etiqueta = `${NOMBRES_CLASE[c.clase] ?? c.clase} ${Math.round(c.puntuacion * 100)}%`;
    const ancho = ctx.measureText(etiqueta).width + 8;
    const alto = parseInt(ctx.font.split(' ')[1], 10) + 6;
    const y = c.y > alto ? c.y : c.y + alto;
    ctx.fillStyle = color;
    ctx.fillRect(c.x - grosor / 2, y - alto, ancho, alto);
    ctx.fillStyle = '#000';
    ctx.fillText(etiqueta, c.x + 3, y - 2);
  }

  if (!estado.modeloListo || !estado.fuente || estado.ocupado) return;
  if (reproductor === fotos) {
    // Una foto nueva por minuto: se analiza una sola vez.
    if (fotos.version !== estado.versionAnalizada) {
      estado.versionAnalizada = fotos.version;
      inferir(o.fuente);
    }
  } else if (!video.paused && performance.now() - estado.ultimaInferencia >= INTERVALO_INFERENCIA_MS) {
    inferir(o.fuente);
  }
}

// ---------------------------------------------------------------- Arranque
addEventListener('pagehide', () => registro.guardar());
document.addEventListener('visibilitychange', () => document.hidden && registro.guardar());
iniciarVistaRegistro($('registro'), $('abrir-registro'));
cambiarModo(estado.modo);
requestAnimationFrame(dibujar);
