// Comprueba que cada cámara de src/cameras.js sigue en directo y que el
// navegador podrá leer sus fotogramas desde GitHub Pages:
//   - la playlist HLS responde 200 y es un #EXTM3U
//   - la playlist y un segmento de vídeo envían Access-Control-Allow-Origin
//   - en las cámaras de foto, la imagen responde 200, es image/* y envía CORS
// Uso: npm run check-cameras
import { CAMARAS } from '../src/cameras.js';

const ORIGEN = 'https://aaron-nm.github.io';
const TIEMPO_MS = 10_000;

async function pedir(url) {
  const r = await fetch(url, { headers: { Origin: ORIGEN }, signal: AbortSignal.timeout(TIEMPO_MS) });
  return { r, texto: r.headers.get('content-type')?.includes('mpegurl') ? await r.text() : (await r.arrayBuffer(), '') };
}

const permiteOrigen = (r) => ['*', ORIGEN].includes(r.headers.get('access-control-allow-origin'));
const primeraRuta = (m3u8) => m3u8.split('\n').map((l) => l.trim()).find((l) => l && !l.startsWith('#'));

async function comprobarFoto(cam) {
  const r = await fetch(cam.url, { headers: { Origin: ORIGEN }, signal: AbortSignal.timeout(TIEMPO_MS) });
  await r.arrayBuffer();
  if (!r.ok) return `la foto respondió ${r.status}`;
  if (!r.headers.get('content-type')?.startsWith('image/')) return 'la respuesta no es una imagen';
  if (!permiteOrigen(r)) return 'foto sin CORS';
  return null;
}

async function comprobar(cam) {
  if (!cam.url.startsWith('https://')) return 'no es HTTPS (el navegador lo bloqueará desde Pages)';
  if (cam.tipo === 'foto') return comprobarFoto(cam);
  let { r, texto } = await pedir(cam.url);
  if (!r.ok || !texto.includes('#EXTM3U')) return `playlist respondió ${r.status}`;
  if (!permiteOrigen(r)) return 'playlist sin CORS';
  // Playlist maestra → lista de segmentos → un segmento.
  let base = new URL(cam.url);
  for (let i = 0; i < 2; i++) {
    const ruta = primeraRuta(texto);
    if (!ruta) return 'playlist vacía (¿cámara sin emitir?)';
    const url = new URL(ruta, base);
    ({ r, texto } = await pedir(url.href));
    if (!r.ok) return `${url.pathname.split('/').pop()} respondió ${r.status}`;
    if (!permiteOrigen(r)) return 'segmentos sin CORS';
    if (!texto.includes('#EXTM3U')) return null; // ya es un segmento de vídeo
    base = url;
  }
  return null;
}

let fallos = 0;
for (const cam of CAMARAS) {
  let error;
  try {
    error = await comprobar(cam);
  } catch (e) {
    error = e.name === 'TimeoutError' ? 'sin respuesta en 10 s' : e.message;
  }
  if (error) fallos++;
  console.log(`${error ? '✗' : '✓'} ${cam.id.padEnd(24)} ${cam.nombre}${error ? `  → ${error}` : ''}`);
}
console.log(`\n${CAMARAS.length - fallos}/${CAMARAS.length} cámaras utilizables.`);
process.exitCode = fallos ? 1 : 0;
