// Diálogo "Registro": gráfica, tabla, exportación a CSV y borrado.
import { leerTodo, borrarTodo, aCSV } from './db.js';
import { CAMARAS, NOMBRES_CLASE } from './cameras.js';

const MAX_FILAS_TABLA = 200;

export function iniciarVistaRegistro(dialogo, botonAbrir) {
  const $ = (sel) => dialogo.querySelector(sel);
  const selector = $('#filtro-camara');
  const lienzo = $('#grafica');
  let filas = [];

  async function abrir() {
    filas = await leerTodo();
    const conDatos = new Set(filas.map((f) => f.camId));
    const anterior = selector.value;
    selector.innerHTML =
      '<option value="">Todas</option>' +
      CAMARAS.filter((c) => conDatos.has(c.id))
        .map((c) => `<option value="${c.id}">${c.nombre}</option>`)
        .join('');
    if ([...selector.options].some((o) => o.value === anterior)) selector.value = anterior;
    pintar();
    if (!dialogo.open) dialogo.showModal();
  }

  function filtradas() {
    return selector.value ? filas.filter((f) => f.camId === selector.value) : filas;
  }

  function pintar() {
    const datos = filtradas();
    const directo = datos.filter((f) => f.fuente === 'directo');
    $('#resumen-registro').textContent = datos.length
      ? `${datos.length} minutos registrados` + (directo.length < datos.length ? ` · ${datos.length - directo.length} de respaldo (versión anterior)` : '')
      : 'Todavía no hay datos: abre una cámara en el mapa.';
    pintarGrafica(lienzo, datos);

    const hora = new Intl.DateTimeFormat('es-ES', { dateStyle: 'short', timeStyle: 'short' });
    $('#tabla-registro').innerHTML = datos
      .slice(-MAX_FILAS_TABLA)
      .reverse()
      .map((f) => {
        const detalle = Object.entries(f.clases)
          .filter(([, v]) => v > 0)
          .map(([c, v]) => `${NOMBRES_CLASE[c] ?? c} ${v}`)
          .join(' · ');
        return `<tr>
          <td>${hora.format(f.minuto)}</td>
          <td>${f.camNombre}</td>
          <td>${f.modo === 'personas' ? 'Personas' : 'Vehículos'}</td>
          <td class="${f.fuente}">${f.fuente}</td>
          <td>${f.media}</td>
          <td>${f.maximo}</td>
          <td>${detalle || '—'}</td>
        </tr>`;
      })
      .join('');
  }

  botonAbrir.addEventListener('click', abrir);
  selector.addEventListener('change', pintar);

  $('#exportar-csv').addEventListener('click', () => {
    const blob = new Blob([aCSV(filtradas())], { type: 'text/csv;charset=utf-8' });
    const enlace = document.createElement('a');
    enlace.href = URL.createObjectURL(blob);
    enlace.download = `urbaneye-registro-${new Date().toISOString().slice(0, 10)}.csv`;
    enlace.click();
    URL.revokeObjectURL(enlace.href);
  });

  $('#borrar-registro').addEventListener('click', async () => {
    if (!confirm('¿Borrar todo el registro guardado en este navegador?')) return;
    await borrarTodo();
    await abrir();
  });
}

/** Gráfica de la media por minuto (últimas 24 h con datos). Directo en verde, respaldo en ámbar. */
function pintarGrafica(lienzo, datos) {
  const ctx = lienzo.getContext('2d');
  const W = lienzo.width;
  const H = lienzo.height;
  const m = { izq: 36, der: 12, sup: 12, inf: 26 };
  ctx.clearRect(0, 0, W, H);
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillStyle = '#9aa3b2';

  if (!datos.length) {
    ctx.textAlign = 'center';
    ctx.fillText('Sin datos', W / 2, H / 2);
    return;
  }

  const fin = datos.at(-1).minuto;
  const inicio = Math.max(datos[0].minuto, fin - 24 * 3600_000);
  const visibles = datos.filter((f) => f.minuto >= inicio);
  const maxY = Math.max(1, ...visibles.map((f) => f.maximo));
  const x = (t) => m.izq + ((t - inicio) / Math.max(1, fin - inicio)) * (W - m.izq - m.der);
  const y = (v) => H - m.inf - (v / maxY) * (H - m.sup - m.inf);

  // Ejes y rejilla
  ctx.strokeStyle = '#2a2f3a';
  ctx.lineWidth = 1;
  ctx.textAlign = 'right';
  for (let i = 0; i <= 4; i++) {
    const v = (maxY * i) / 4;
    ctx.beginPath();
    ctx.moveTo(m.izq, y(v));
    ctx.lineTo(W - m.der, y(v));
    ctx.stroke();
    ctx.fillText(v.toFixed(v < 10 ? 1 : 0), m.izq - 6, y(v) + 4);
  }
  const hora = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit' });
  ctx.textAlign = 'center';
  for (let i = 0; i <= 4; i++) {
    const t = inicio + ((fin - inicio) * i) / 4;
    ctx.fillText(hora.format(t), x(t), H - 8);
  }

  // Barras por minuto (cada fila es un minuto de una cámara)
  const ancho = Math.max(2, Math.min(10, (W - m.izq - m.der) / Math.max(1, (fin - inicio) / 60_000) - 1));
  for (const f of visibles) {
    ctx.fillStyle = f.fuente === 'directo' ? '#3fb950' : '#f0b429';
    ctx.fillRect(x(f.minuto) - ancho / 2, y(f.media), ancho, H - m.inf - y(f.media));
  }
}
