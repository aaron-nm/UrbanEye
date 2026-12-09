import 'leaflet/dist/leaflet.css';
import './style.css';
import L from 'leaflet';
import { camarasDelModo, MODOS, NOMBRES_CLASE } from './cameras.js';
import { Stream } from './stream.js';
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

const estado = {
  modo: localStorage.getItem('urbaneye:modo') in MODOS ? localStorage.getItem('urbaneye:modo') : 'vehiculos',
  camara: null,
  fuente: null, // 'directo' | 'respaldo' | null
  cajas: [],
  ultimoConteo: {}, // camId|modo -> total más reciente (colorea el mapa)
  ocupado: false,
  ultimaInferencia: 0,
  modeloListo: false,
};

const registro = new Registro();
const detector = new Detector();
const stream = new Stream(video, alCambiarEstadoStream);

// ---------------------------------------------------------------- Mapa
const mapa = L.map('mapa', { worldCopyJump: true });
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 19,
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
}).addTo(mapa);
const capaMarcadores = L.layerGroup().addTo(mapa);
const marcadores = new Map();

function nivel(total) {
  if (total == null) return '';
  const [medio, alto] = estado.modo === 'personas' ? [1, 6] : [1, 10];
  if (total >= alto) return 'nivel-2';
  if (total >= medio) return 'nivel-1';
  return 'nivel-0';
}

function icono(cam) {
  const total = estado.ultimoConteo[`${cam.id}|${estado.modo}`];
  const activo = estado.camara?.id === cam.id ? ' activo' : '';
  return L.divIcon({
    className: '',
    html: `<span class="pin ${nivel(total)}${activo}">${total ?? ''}</span>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14],
  });
}

function pintarMarcadores(encuadrar) {
  capaMarcadores.clearLayers();
  marcadores.clear();
  const camaras = camarasDelModo(estado.modo);
  for (const cam of camaras) {
    const m = L.marker(cam.coords, { icon: icono(cam), title: cam.nombre })
      .bindTooltip(`<b>${cam.nombre}</b><br>${cam.ciudad}`)
      .on('click', () => seleccionarCamara(cam))
      .addTo(capaMarcadores);
    marcadores.set(cam.id, { m, cam });
  }
  if (encuadrar) mapa.fitBounds(L.latLngBounds(camaras.map((c) => c.coords)), { padding: [30, 30] });
}

function refrescarIcono(camId) {
  const entrada = marcadores.get(camId);
  if (entrada) entrada.m.setIcon(icono(entrada.cam));
}

// ---------------------------------------------------------------- Modo
async function cambiarModo(modo) {
  estado.modo = modo;
  localStorage.setItem('urbaneye:modo', modo);
  document.querySelectorAll('[data-modo]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.modo === modo)));

  registro.guardar();
  estado.cajas = [];
  if (estado.camara && !estado.camara.modos.includes(modo)) cerrarCamara();
  pintarMarcadores(true);
  // Si la cámara sigue abierta, el respaldo debe ser el del nuevo modo.
  if (estado.camara) {
    stream.cambiarRespaldo(BASE + MODOS[modo].respaldo);
    refrescarIcono(estado.camara.id);
  }

  estado.modeloListo = false;
  const m = MODOS[modo];
  $('estado-modelo').textContent = `Cargando modelo ${m.modelo.replace('.onnx', '')}…`;
  try {
    const backend = await detector.cargar(BASE + 'models/' + m.modelo, forzarWasm);
    if (estado.modo !== modo) return; // el usuario cambió de modo mientras cargaba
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
  estado.camara = cam;
  estado.cajas = [];
  if (anterior) refrescarIcono(anterior.id);
  refrescarIcono(cam.id);

  $('mensaje-inicial').hidden = true;
  limpiarLienzo();
  lienzo.hidden = false;
  $('contador').hidden = false;
  $('info-camara').hidden = false;
  actualizarInfoCamara();
  actualizarContador({});
  stream.abrir(cam, BASE + MODOS[estado.modo].respaldo);
}

function cerrarCamara() {
  const anterior = estado.camara;
  stream.cerrar();
  estado.camara = null;
  estado.fuente = null;
  if (anterior) refrescarIcono(anterior.id);
  for (const id of ['contador', 'estado', 'aviso-respaldo', 'info-camara']) $(id).hidden = true;
  mostrarCarga(null);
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

// Rueda de carga en el centro del visor; con `texto` null se oculta.
function mostrarCarga(texto) {
  $('cargando').hidden = texto === null;
  $('visor').classList.toggle('atenuado', texto !== null);
  if (texto !== null) $('cargando-texto').textContent = texto;
}

function actualizarInfoCamara() {
  const cam = estado.camara;
  if (!cam) return;
  const hora = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit', timeZone: cam.zonaHoraria }).format(new Date());
  $('info-camara').innerHTML = `<b>${cam.nombre}</b> · ${cam.ciudad} <span>· hora local ${hora}</span>`;
}
setInterval(actualizarInfoCamara, 30_000);

function alCambiarEstadoStream(e) {
  const insignia = $('estado');
  insignia.hidden = false;
  insignia.className = `insignia ${e}`;
  insignia.textContent = { cargando: 'Conectando…', directo: '● EN DIRECTO', reconectando: 'Reconectando…', respaldo: 'RESPALDO', 'sin-senal': 'SIN SEÑAL' }[e];
  mostrarCarga({ cargando: 'Conectando con la cámara…', reconectando: 'Señal perdida · reconectando…', 'sin-senal': 'Sin señal · reintentando…' }[e] ?? null);
  $('aviso-respaldo').hidden = e !== 'respaldo';
  if (e === 'sin-senal') {
    $('aviso-respaldo').hidden = false;
    $('aviso-respaldo').textContent = '⚠ Cámara inalcanzable y sin vídeo de respaldo disponible';
  } else {
    $('aviso-respaldo').textContent = '⚠ Cámara inalcanzable — usando vídeo de respaldo';
  }
  if (estado.fuente && estado.fuente !== e) registro.guardar();
  estado.fuente = e === 'directo' || e === 'respaldo' ? e : null;
  estado.cajas = [];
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

async function inferir() {
  const cam = estado.camara;
  const modo = estado.modo;
  const fuente = estado.fuente;
  estado.ocupado = true;
  estado.ultimaInferencia = performance.now();
  try {
    const bitmap = await createImageBitmap(video);
    const m = MODOS[modo];
    const { cajas, ms } = await detector.detectar(bitmap, m.clases, m.confianza);
    // Descartar si mientras tanto cambió la cámara, el modo o la fuente.
    if (cam !== estado.camara || modo !== estado.modo || fuente !== estado.fuente) return;
    estado.cajas = cajas;
    const porClase = Object.fromEntries(m.clases.map((c) => [c, 0]));
    for (const c of cajas) porClase[c.clase]++;
    const total = cajas.length;
    actualizarContador(porClase);
    $('rendimiento').textContent = `${Math.round(ms)} ms por análisis`;
    const clave = `${cam.id}|${modo}`;
    if (estado.ultimoConteo[clave] !== total) {
      estado.ultimoConteo[clave] = total;
      refrescarIcono(cam.id);
    }
    registro.anotar(cam, modo, fuente, porClase);
  } catch (e) {
    console.error('Error en la detección:', e);
  } finally {
    estado.ocupado = false;
  }
}

function dibujar() {
  requestAnimationFrame(dibujar);
  if (!estado.camara || video.readyState < 2 || !video.videoWidth) return;

  if (lienzo.width !== video.videoWidth || lienzo.height !== video.videoHeight) {
    lienzo.width = video.videoWidth;
    lienzo.height = video.videoHeight;
  }
  ctx.drawImage(video, 0, 0);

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

  if (
    estado.modeloListo &&
    estado.fuente &&
    !estado.ocupado &&
    !video.paused &&
    performance.now() - estado.ultimaInferencia >= INTERVALO_INFERENCIA_MS
  ) {
    inferir();
  }
}

// ---------------------------------------------------------------- Arranque
addEventListener('pagehide', () => registro.guardar());
document.addEventListener('visibilitychange', () => document.hidden && registro.guardar());
iniciarVistaRegistro($('registro'), $('abrir-registro'));
cambiarModo(estado.modo);
requestAnimationFrame(dibujar);
