// Diálogo "Registro": cifras clave, tarjetas por cámara, perfil horario por tipo,
// detalle por hora (plegado), CSV y borrado.
//
// Las horas son siempre las locales de cada cámara (su `zonaHoraria`): lo que interesa
// es a qué hora del día hay tráfico allí, no la hora de quien lo mira.
import { leerTodo, borrarTodo } from './db.js';
import { CAMARAS, COLORES_CLASE, MODOS, NOMBRES_CLASE } from './cameras.js';
import { idioma, LOCALE, t } from './i18n.js';

const MAX_FILAS_DETALLE = 300;
const MIN_SEGUNDOS_TASA = 60; // con menos tiempo observado, los pasos por hora no son fiables
const MIN_SEGUNDOS_PUNTA = 300; // franja mínima observada para elegirla como hora punta

const camaraDe = (id) => CAMARAS.find((c) => c.id === id);

// ---------------------------------------------------------------- Fechas locales de cada cámara
const formatos = new Map();
/** Fecha (AAAA-MM-DD), hora (0-23), hh:mm y día de la semana del minuto en la zona de la cámara. */
function horaLocal(minuto, zona) {
  const clave = `${LOCALE}|${zona}`; // con el idioma: puede cambiar con la página abierta
  if (!formatos.has(clave)) {
    formatos.set(
      clave,
      new Intl.DateTimeFormat(LOCALE, { timeZone: zona, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', weekday: 'long' }),
    );
  }
  const p = Object.fromEntries(formatos.get(clave).formatToParts(minuto).map((x) => [x.type, x.value]));
  const corta = idioma === 'es' ? `${p.day}/${p.month}` : `${p.month}/${p.day}`;
  return { fecha: `${p.year}-${p.month}-${p.day}`, corta, hora: +p.hour, hhmm: `${p.hour}:${p.minute}`, dia: p.weekday };
}

// ---------------------------------------------------------------- Agregación
/** Acumulador común: tiempo observado, pasos, ocupación ponderada por tiempo y máximo. */
function nuevoGrupo(extra) {
  return { ...extra, segundos: 0, segundosPasos: 0, pasos: {}, totalPasos: 0, tienePasos: false, ocupacion: 0, ocupClase: {}, peso: 0, maximo: 0 };
}
function sumar(g, f) {
  const peso = Math.max(f.segundos, 1);
  g.segundos += f.segundos;
  g.ocupacion += f.media * peso;
  for (const [c, v] of Object.entries(f.ocupacion)) g.ocupClase[c] = (g.ocupClase[c] ?? 0) + v * peso;
  g.peso += peso;
  g.maximo = Math.max(g.maximo, f.maximo);
  if (f.pasos) {
    g.tienePasos = true;
    g.segundosPasos += f.segundos;
    for (const [c, n] of Object.entries(f.pasos)) {
      g.pasos[c] = (g.pasos[c] ?? 0) + n;
      g.totalPasos += n;
    }
  }
}
const ocupacionMedia = (g) => (g.peso ? g.ocupacion / g.peso : 0);
const pasosPorHora = (g) => (g.tienePasos && g.segundosPasos >= MIN_SEGUNDOS_TASA ? (g.totalPasos * 3600) / g.segundosPasos : null);

/** Una entrada por cámara, fecha y hora local, de la más reciente a la más antigua. */
function agruparPorHora(filas) {
  const grupos = new Map();
  for (const f of filas) {
    const cam = camaraDe(f.camId);
    const { fecha, corta, hora } = horaLocal(f.minuto, cam?.zonaHoraria);
    const clave = `${f.camId}|${fecha}|${hora}`;
    if (!grupos.has(clave)) grupos.set(clave, nuevoGrupo({ camId: f.camId, fecha, corta, hora, ultimo: 0 }));
    const g = grupos.get(clave);
    sumar(g, f);
    g.ultimo = Math.max(g.ultimo, f.minuto);
  }
  return [...grupos.values()].sort((a, b) => b.ultimo - a.ultimo);
}

/** Una entrada por cámara, con su hora punta (la hora del día con más pasos por hora). */
function resumirPorCamara(filas) {
  const camaras = new Map();
  for (const f of filas) {
    if (!camaras.has(f.camId)) camaras.set(f.camId, { ...nuevoGrupo({ camId: f.camId }), horas: Array.from({ length: 24 }, () => nuevoGrupo()) });
    const c = camaras.get(f.camId);
    sumar(c, f);
    sumar(c.horas[horaLocal(f.minuto, camaraDe(f.camId)?.zonaHoraria).hora], f);
  }
  for (const c of camaras.values()) {
    let mejor = null;
    c.horas.forEach((h, hora) => {
      const tasa = h.segundosPasos >= MIN_SEGUNDOS_PUNTA ? pasosPorHora(h) : null;
      if (tasa !== null && (mejor === null || tasa > mejor.tasa)) mejor = { hora, tasa };
    });
    c.punta = mejor;
  }
  return [...camaras.values()].sort((a, b) => b.segundos - a.segundos);
}

/**
 * Perfil por hora del día (0-23, hora local de cada cámara). Con pasos: pasos por hora,
 * total y por clase (para apilar las barras). Sin pasos (solo cámaras de foto): ocupación media.
 */
function perfilHorario(filas) {
  const horas = Array.from({ length: 24 }, () => nuevoGrupo());
  for (const f of filas) sumar(horas[horaLocal(f.minuto, camaraDe(f.camId)?.zonaHoraria).hora], f);
  const conPasos = horas.some((h) => h.tienePasos);
  return {
    medida: conPasos ? 'pasos' : 'ocupacion',
    horas: horas.map((h) => {
      if (conPasos) {
        const total = pasosPorHora(h);
        if (total === null) return null;
        const factor = 3600 / h.segundosPasos;
        // total y porClase: estimación por hora (altura de las barras); contados: lo visto de verdad.
        return { total, porClase: Object.fromEntries(Object.entries(h.pasos).map(([c, n]) => [c, n * factor])), segundos: h.segundosPasos, contados: h.totalPasos, contadosClase: h.pasos };
      }
      if (h.segundos === 0) return null;
      return { total: ocupacionMedia(h), porClase: Object.fromEntries(Object.entries(h.ocupClase).map(([c, v]) => [c, v / h.peso])), segundos: h.segundos };
    }),
  };
}

/** Hora del perfil con el valor más alto, entre las que tienen bastante tiempo observado. */
function horaPunta(perfil) {
  let mejor = null;
  perfil.horas.forEach((h, hora) => {
    if (h && h.segundos >= MIN_SEGUNDOS_PUNTA && (mejor === null || h.total > perfil.horas[mejor].total)) mejor = hora;
  });
  return mejor;
}

// ---------------------------------------------------------------- Formato
// Formato de números del idioma activo; se rehace si cambia el idioma.
let formatoNumero = { locale: null, formato: null };
const numero = {
  format(v) {
    if (formatoNumero.locale !== LOCALE) formatoNumero = { locale: LOCALE, formato: new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 }) };
    return formatoNumero.formato.format(v);
  },
};
const fmt = (v) => (v === null || v === undefined ? '—' : numero.format(v));
// Estimación por hora, redondeada: «≈ 4120/h» (no hay medio coche).
const aprox = (v) => (v === null || v === undefined ? '—' : t('registro.porHora', { n: numero.format(Math.round(v)) }));
const unidadDe = (modo) => t(`registro.unidad.${modo}`);
const mayuscula = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const duracion = (s) => {
  const min = Math.round(s / 60);
  return min < 60 ? t('registro.min', { m: min }) : t('registro.horasMin', { h: Math.floor(min / 60), m: String(min % 60).padStart(2, '0') });
};
const franja = (h) => `${String(h).padStart(2, '0')}:00–${String((h + 1) % 24).padStart(2, '0')}:00`;

/** Desglose por clase en texto («Coches 450 · Motos 18»), solo con las clases que aparecen. */
function desglose(porClase, clases, formato = fmt) {
  return clases
    .filter((c) => porClase[c] > 0)
    .sort((a, b) => porClase[b] - porClase[a])
    .map((c) => `${NOMBRES_CLASE[c]} ${formato(porClase[c])}`)
    .join(' · ');
}

/** Barra fina repartida por clase, con los colores de las cajas del vídeo. */
function barraClases(porClase, clases) {
  const total = clases.reduce((s, c) => s + (porClase[c] ?? 0), 0);
  if (!total || clases.length < 2) return '';
  return `<span class="tc-barra">${clases
    .filter((c) => porClase[c] > 0)
    .map((c) => `<i style="flex:${porClase[c]};background:${COLORES_CLASE[c]}" title="${NOMBRES_CLASE[c]} ${porClase[c]}"></i>`)
    .join('')}</span>`;
}

// ---------------------------------------------------------------- Diálogo
export function iniciarVistaRegistro(dialogo, botonAbrir, modoActual) {
  const $ = (sel) => dialogo.querySelector(sel);
  const selModo = $('#filtro-modo');
  const selCamara = $('#filtro-camara');
  const lienzo = $('#grafica');
  const infoGrafica = $('#grafica-info');
  let filas = [];
  let perfil = null; // el último perfil pintado: para repintar al cambiar de tamaño o al señalar una barra

  function rellenarCamaras() {
    const conDatos = new Set(filas.filter((f) => f.modo === selModo.value).map((f) => f.camId));
    const anterior = selCamara.value;
    selCamara.innerHTML =
      `<option value="">${t('registro.todas')}</option>` +
      CAMARAS.filter((c) => conDatos.has(c.id))
        .map((c) => `<option value="${c.id}">${c.nombre}</option>`)
        .join('');
    if ([...selCamara.options].some((o) => o.value === anterior)) selCamara.value = anterior;
  }

  async function abrir() {
    filas = await leerTodo();
    if (!dialogo.open) {
      selModo.value = modoActual();
      dialogo.showModal(); // antes de pintar: la gráfica necesita su tamaño real
    }
    rellenarCamaras();
    pintar();
  }

  const delModo = () => filas.filter((f) => f.modo === selModo.value);
  const filtradas = () => delModo().filter((f) => !selCamara.value || f.camId === selCamara.value);

  function pintar() {
    const clases = MODOS[selModo.value].clases;
    const datos = filtradas();
    $('#resumen-registro').textContent = datos.length ? '' : t('registro.vacio');
    $('#resumen-registro').hidden = datos.length > 0;
    $('.registro-cuerpo').hidden = datos.length === 0;

    perfil = perfilHorario(datos);
    pintarCifras(datos);
    pintarCamaras(clases);
    $('#titulo-grafica').textContent = t(perfil.medida === 'pasos' ? 'registro.graficaPasos' : 'registro.graficaOcupacion', { unidad: unidadDe(selModo.value) });
    $('#leyenda-grafica').innerHTML =
      clases.length > 1 ? clases.map((c) => `<span><i style="background:${COLORES_CLASE[c]}"></i>${NOMBRES_CLASE[c]}</span>`).join('') : '';
    senalarHora(null);
    pintarDetalle(datos, clases);
  }

  /** Cifras clave del filtro activo. Sin pasos (cámaras de foto), ocupación y máximo. */
  function pintarCifras(datos) {
    const g = nuevoGrupo();
    for (const f of datos) sumar(g, f);
    const punta = horaPunta(perfil);
    const cifras = g.tienePasos
      ? [
          [t('cifra.tiempo'), duracion(g.segundos)],
          [t(`cifra.pasos.${selModo.value}`), fmt(g.totalPasos)],
          [t('cifra.pasosHora'), aprox(pasosPorHora(g))],
          [t('cifra.punta'), punta === null ? '—' : franja(punta)],
        ]
      : [
          [t('cifra.tiempo'), duracion(g.segundos)],
          [t('cifra.ocupacion'), fmt(ocupacionMedia(g))],
          [t('cifra.maximo'), fmt(g.maximo)],
          [t('cifra.punta'), punta === null ? '—' : franja(punta)],
        ];
    $('#cifras').innerHTML = cifras.map(([etiqueta, valor]) => `<div class="cifra"><strong>${valor}</strong><span>${etiqueta}</span></div>`).join('');
  }

  /** Una tarjeta por cámara del modo (siempre todas: pulsar una filtra por ella). */
  function pintarCamaras(clases) {
    $('#lista-camaras').innerHTML = resumirPorCamara(delModo())
      .map((c) => {
        const cam = camaraDe(c.camId);
        const tasa = pasosPorHora(c);
        // Lo contado de verdad en grande; la estimación por hora, en la línea de datos.
        const cifra = c.tienePasos
          ? `<strong>${fmt(c.totalPasos)}</strong> ${unidadDe(selModo.value)}`
          : `<strong>${fmt(ocupacionMedia(c))}</strong> ${t('registro.deMedia')}`;
        const datos =
          (tasa !== null ? `${aprox(tasa)} · ` : '') +
          t('registro.tarjetaDatos', { tiempo: duracion(c.segundos), ocup: fmt(ocupacionMedia(c)), max: c.maximo }) +
          (c.punta ? t('registro.tarjetaPunta', { franja: franja(c.punta.hora) }) : '');
        const activa = selCamara.value === c.camId;
        return `<button type="button" class="tarjeta-camara${activa ? ' activa' : ''}" data-cam="${c.camId}" aria-pressed="${activa}">
          <span class="tc-cabecera"><span class="tc-nombre">${cam?.nombre ?? c.camId}</span><span class="tc-cifra">${cifra}</span></span>
          <span class="tc-ciudad">${cam?.ciudad ?? ''}</span>
          ${barraClases(c.pasos, clases)}
          <span class="tc-datos">${datos}</span>
        </button>`;
      })
      .join('');
  }

  /** Detalle por hora: filas compactas (tabla en PC, dos líneas en móvil). */
  function pintarDetalle(datos, clases) {
    const grupos = agruparPorHora(datos);
    $('#detalle-resumen').textContent = t('registro.verDetalle', { n: grupos.length });
    const et = (clave) => `data-et="${t(clave)}"`;
    const cabecera = `<div class="fila-hora cabecera" aria-hidden="true">
      <span>${t('registro.th.cuando')}</span><span>${t('registro.th.camara')}</span><span>${t('registro.th.observado')}</span>
      <span>${t('registro.th.pasos')}</span><span>${t('registro.th.pasosHora')}</span><span>${t('registro.th.ocupacion')}</span><span>${t('registro.th.maximo')}</span>
    </div>`;
    $('#detalle-horas').innerHTML =
      cabecera +
      grupos
        .slice(0, MAX_FILAS_DETALLE)
        .map((g) => {
          const detalle = clases.length > 1 && g.tienePasos ? desglose(g.pasos, clases, String) : '';
          return `<div class="fila-hora">
            <span class="fh-cuando">${g.corta} · ${franja(g.hora)}</span>
            <span class="fh-camara">${camaraDe(g.camId)?.nombre ?? g.camId}</span>
            <span class="fh-obs" ${et('registro.th.observado')}>${duracion(g.segundos)}</span>
            <span class="fh-pasos" ${et('registro.th.pasos')}>${g.tienePasos ? `<b>${g.totalPasos}</b>` : '—'}${detalle ? ` <small>${detalle}</small>` : ''}</span>
            <span class="fh-tasa" ${et('registro.th.pasosHora')}>${aprox(pasosPorHora(g))}</span>
            <span class="fh-ocup" ${et('registro.th.ocupCorta')}>${fmt(ocupacionMedia(g))}</span>
            <span class="fh-max" ${et('registro.th.maximo')}>${g.maximo}</span>
          </div>`;
        })
        .join('');
  }

  const tooltip = $('#grafica-tooltip');
  let senalada = null; // hora con el detalle abierto

  /**
   * Pinta la gráfica resaltando una hora y abre su detalle junto a la barra: franja, total y
   * desglose por clase de mayor a menor. Con null (o una hora sin datos) lo cierra.
   */
  function senalarHora(hora) {
    if (!perfil) return;
    const h = hora === null ? null : perfil.horas[hora];
    senalada = h ? hora : null;
    const clases = MODOS[selModo.value].clases;
    const escala = pintarGrafica(lienzo, perfil, clases, senalada);
    infoGrafica.textContent = perfil.horas.some(Boolean) ? t('registro.graficaPista') : '';
    if (!h || !escala) {
      tooltip.hidden = true;
      return;
    }
    // Con pasos: lo contado (total y por clase) y, debajo, el tiempo observado y la estimación.
    // Sin pasos (cámaras de foto): la ocupación media.
    const conPasos = perfil.medida === 'pasos';
    const porClase = conPasos ? h.contadosClase : h.porClase;
    const total = conPasos
      ? `${fmt(h.contados)} ${unidadDe(selModo.value)}`
      : `${fmt(h.total)} ${t('registro.deMedia')}`;
    const sub = conPasos ? `<div class="tt-sub">${t('registro.ttObservado', { tiempo: duracion(h.segundos), estimacion: aprox(h.total) })}</div>` : '';
    const filasClase =
      clases.length > 1
        ? clases
            .filter((c) => porClase[c] > 0)
            .sort((a, b) => porClase[b] - porClase[a])
            .map((c) => `<div class="tt-fila"><span><i style="background:${COLORES_CLASE[c]}"></i>${NOMBRES_CLASE[c]}</span><b>${fmt(porClase[c])}</b></div>`)
            .join('')
        : '';
    tooltip.innerHTML = `<div class="tt-franja">${franja(hora)}</div><div class="tt-total">${total}</div>${sub}${filasClase}`;
    tooltip.hidden = false;

    // Al lado de la barra, hacia el centro de la gráfica para no salirse, y a la altura de su tope.
    const ancho = tooltip.offsetWidth;
    const alto = tooltip.offsetHeight;
    const centro = escala.centro(hora);
    const izquierda = centro > escala.ancho / 2 ? centro - 12 - ancho : centro + 12;
    const arriba = escala.tope(h.total) - alto / 2;
    tooltip.style.left = `${Math.max(0, Math.min(izquierda, escala.ancho - ancho))}px`;
    tooltip.style.top = `${Math.max(0, Math.min(arriba, escala.alto - alto))}px`;
  }

  function horaEn(evento) {
    const r = lienzo.getBoundingClientRect();
    const x = evento.clientX - r.left - MARGEN_GRAFICA.izq;
    const hora = Math.floor((x / (r.width - MARGEN_GRAFICA.izq - MARGEN_GRAFICA.der)) * 24);
    return hora >= 0 && hora < 24 ? hora : null;
  }
  lienzo.addEventListener('pointermove', (e) => senalarHora(horaEn(e)));
  lienzo.addEventListener('pointerdown', (e) => senalarHora(horaEn(e)));
  // Con ratón, salir de la gráfica cierra el detalle. Con el dedo, el navegador lanza
  // pointerleave al levantarlo: el detalle se queda hasta tocar fuera de la gráfica.
  lienzo.addEventListener('pointerleave', (e) => e.pointerType !== 'touch' && senalarHora(null));
  dialogo.addEventListener('pointerdown', (e) => e.target !== lienzo && senalada !== null && senalarHora(null));
  // El lienzo se ajusta a su ancho real: se repinta cuando cambia (girar el móvil, redimensionar).
  new ResizeObserver(() => dialogo.open && senalarHora(senalada)).observe(lienzo);

  // Pulsar una tarjeta filtra por esa cámara; pulsarla otra vez quita el filtro.
  $('#lista-camaras').addEventListener('click', (e) => {
    const tarjeta = e.target.closest('[data-cam]');
    if (!tarjeta) return;
    selCamara.value = selCamara.value === tarjeta.dataset.cam ? '' : tarjeta.dataset.cam;
    pintar();
  });

  botonAbrir.addEventListener('click', abrir);
  // Por si el idioma cambia con el registro abierto: se vuelve a pintar todo con los mismos datos.
  addEventListener('cambio-idioma', () => {
    if (!dialogo.open) return;
    rellenarCamaras();
    pintar();
  });
  selModo.addEventListener('change', () => {
    selCamara.value = '';
    rellenarCamaras();
    pintar();
  });
  selCamara.addEventListener('change', pintar);

  $('#exportar-csv').addEventListener('click', () => {
    const blob = new Blob([aCSV(filtradas(), selModo.value)], { type: 'text/csv;charset=utf-8' });
    const enlace = document.createElement('a');
    enlace.href = URL.createObjectURL(blob);
    enlace.download = t('registro.archivo', { modo: sinAcentos(MODOS[selModo.value].nombre), fecha: new Date().toISOString().slice(0, 10) });
    enlace.click();
    URL.revokeObjectURL(enlace.href);
  });

  $('#borrar-registro').addEventListener('click', async () => {
    if (!confirm(t('registro.confirmarBorrar'))) return;
    await borrarTodo();
    await abrir();
  });
}

// ---------------------------------------------------------------- CSV
// «Vehículos» → «vehiculos»: para nombres de columna y de archivo.
const sinAcentos = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '_');

/**
 * Una fila por minuto observado, pensado para abrirse con doble clic en Excel: en español,
 * separador «;» y decimales con coma; en inglés, «,» y punto. Lleva BOM para que Excel
 * reconozca los acentos. Las fechas van en la hora local de la cámara (y en UTC, para
 * cruzar cámaras de distintas zonas).
 */
const ORDEN_CSV = ['car', 'truck', 'bus', 'motorcycle', 'bicycle', 'person'];

function aCSV(filas, modo) {
  const separador = idioma === 'es' ? ';' : ',';
  const decimal = idioma === 'es' ? ',' : '.';
  // Tipos en orden de frecuencia habitual (coches primero); solo si el modo tiene varios.
  const clases = MODOS[modo].clases.length > 1 ? ORDEN_CSV.filter((c) => MODOS[modo].clases.includes(c)) : [];
  const cabecera = [
    t('csv.fecha_local'), t('csv.hora_local'), t('csv.dia_semana'), t('csv.camara'), t('csv.ciudad'), t('csv.segundos'),
    t(`cifra.pasos.${modo}`), ...clases.map((c) => NOMBRES_CLASE[c]),
    t('csv.ocupacion_media', { Unidad: mayuscula(unidadDe(modo)) }), t('csv.maximo', { Unidad: mayuscula(unidadDe(modo)) }),
    t('csv.camara_id'), t('csv.fecha_utc'), t('csv.latitud'), t('csv.longitud'),
  ];
  const celda = (v) => {
    if (v === null || v === undefined) return '';
    const s = typeof v === 'number' ? String(v).replace('.', decimal) : String(v);
    return s.includes(separador) || /["\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  // Los que hay en imagen de media: un decimal basta (y evita restos como 2,6999999999999997).
  const unDecimal = (v) => Math.round(v * 10) / 10;
  const lineas = filas.map((f) => {
    const cam = camaraDe(f.camId);
    const local = horaLocal(f.minuto, cam?.zonaHoraria);
    // Las cámaras de foto no cuentan (pasos null): esas celdas quedan vacías.
    const total = f.pasos ? Object.values(f.pasos).reduce((a, b) => a + b, 0) : null;
    return [
      local.fecha, local.hhmm, local.dia, cam?.nombre ?? '', cam?.ciudad ?? '', Math.round(f.segundos),
      total, ...clases.map((c) => (f.pasos ? (f.pasos[c] ?? 0) : null)),
      unDecimal(f.media), f.maximo,
      f.camId, new Date(f.minuto).toISOString().slice(0, 16).replace('T', ' '), cam?.coords[0], cam?.coords[1],
    ]
      .map(celda)
      .join(separador);
  });
  return '\uFEFF' + [cabecera.join(separador), ...lineas].join('\r\n');
}

// ---------------------------------------------------------------- Gráfica
const MARGEN_GRAFICA = { izq: 40, der: 10, sup: 10, inf: 24 }; // en píxeles CSS

/**
 * Barras por hora del día (0-23), apiladas por clase con los colores de las cajas.
 * Las horas sin datos quedan vacías; la señalada se resalta y las demás se atenúan.
 * El lienzo se dimensiona a su tamaño en pantalla × devicePixelRatio para verse nítido.
 */
function pintarGrafica(lienzo, perfil, clases, senalada) {
  const r = lienzo.getBoundingClientRect();
  if (!r.width) return; // diálogo cerrado: se pintará al abrirlo
  const dpr = window.devicePixelRatio || 1;
  const W = r.width;
  const H = r.height;
  if (lienzo.width !== Math.round(W * dpr) || lienzo.height !== Math.round(H * dpr)) {
    lienzo.width = Math.round(W * dpr);
    lienzo.height = Math.round(H * dpr);
  }
  const ctx = lienzo.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const m = MARGEN_GRAFICA;
  ctx.clearRect(0, 0, W, H);
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillStyle = '#9aa3b2';

  if (perfil.horas.every((h) => h === null)) {
    ctx.textAlign = 'center';
    ctx.fillText(t('registro.sinDatos'), W / 2, H / 2);
    return;
  }

  const { paso: pasoY, tope: maxY } = escalaEje(Math.max(...perfil.horas.filter(Boolean).map((h) => h.total)));
  const ancho = (W - m.izq - m.der) / 24;
  const y = (v) => H - m.inf - (v / maxY) * (H - m.sup - m.inf);

  ctx.strokeStyle = '#2a2f3a';
  ctx.lineWidth = 1;
  ctx.textAlign = 'right';
  for (let i = 0; i * pasoY <= maxY + pasoY / 1000; i++) {
    const v = i * pasoY;
    ctx.beginPath();
    ctx.moveTo(m.izq, Math.round(y(v)) + 0.5);
    ctx.lineTo(W - m.der, Math.round(y(v)) + 0.5);
    ctx.stroke();
    ctx.fillText(numero.format(v), m.izq - 6, y(v) + 4);
  }
  ctx.textAlign = 'center';
  const paso = W < 420 ? 6 : 3; // en pantallas estrechas, menos etiquetas para que no se pisen
  for (let h = 0; h < 24; h += paso) ctx.fillText(`${String(h).padStart(2, '0')}:00`, m.izq + ancho * h + ancho / 2, H - 7);

  const hueco = Math.min(3, ancho * 0.2);
  perfil.horas.forEach((h, hora) => {
    if (!h) return;
    ctx.globalAlpha = senalada === null || senalada === hora ? 1 : 0.35;
    const x = m.izq + ancho * hora + hueco / 2;
    // De abajo arriba, en el orden de las clases del modo; si no hay desglose, una barra verde.
    const partes = clases.length > 1 ? clases.map((c) => [h.porClase[c] ?? 0, COLORES_CLASE[c]]) : [[h.total, '#3fb950']];
    let base = 0;
    for (const [v, color] of partes) {
      if (v <= 0) continue;
      ctx.fillStyle = color;
      ctx.fillRect(x, y(base + v), ancho - hueco, y(base) - y(base + v));
      base += v;
    }
  });
  ctx.globalAlpha = 1;
  // Para colocar el detalle junto a la barra: centro de la hora y altura de su tope, en px CSS.
  return { centro: (hora) => m.izq + ancho * hora + ancho / 2, tope: (v) => y(v), ancho: W, alto: H };
}

/**
 * Eje Y con valores redondos (0, 500, 1000…): un paso de 1, 2 o 5 × 10ⁿ que dé unas 4-5
 * divisiones, y el tope en el primer múltiplo del paso que cubre el máximo.
 */
function escalaEje(maximo) {
  const bruto = Math.max(maximo, 1e-6) / 5;
  const potencia = 10 ** Math.floor(Math.log10(bruto));
  const paso = [1, 2, 5, 10].map((f) => f * potencia).find((p) => p >= bruto);
  // Pasos por debajo de 0,1 no se leen con un decimal: el mínimo es 0,1.
  const pasoFinal = Math.max(paso, 0.1);
  return { paso: pasoFinal, tope: Math.max(pasoFinal, Math.ceil(maximo / pasoFinal - 1e-9) * pasoFinal) };
}
