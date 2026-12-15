// Idioma de la interfaz: español si el dispositivo está en español; inglés en cualquier otro caso.
// El botón ES/EN guarda la elección y cambia el idioma sin recargar: `idioma` y `LOCALE` son
// enlaces vivos, así que ningún módulo debe guardar textos traducidos en constantes. Tras el
// cambio se traduce el HTML estático y se lanza el evento 'cambio-idioma' en window para que
// cada módulo redibuje lo que haya pintado (marcadores, avisos, contador, registro…).

const CLAVE = 'urbaneye:idioma';

function detectar() {
  // Fuera del navegador (scripts/check-cameras.mjs importa cameras.js con Node) no hay localStorage.
  if (typeof window === 'undefined') return 'es';
  const guardado = localStorage.getItem(CLAVE);
  if (guardado === 'es' || guardado === 'en') return guardado;
  const preferidos = navigator.languages?.length ? navigator.languages : [navigator.language ?? ''];
  return preferidos.some((l) => l?.toLowerCase().startsWith('es')) ? 'es' : 'en';
}

const localeDe = (i) => (i === 'es' ? 'es-ES' : 'en-US');
export let idioma = detectar();
export let LOCALE = localeDe(idioma);

export function cambiarIdioma(nuevo) {
  if (nuevo === idioma) return;
  localStorage.setItem(CLAVE, nuevo);
  idioma = nuevo;
  LOCALE = localeDe(nuevo);
  aplicarHTML();
  window.dispatchEvent(new Event('cambio-idioma'));
}

const TEXTOS = {
  es: {
    'meta.descripcion': 'UrbanEye: detección de personas y vehículos con YOLO11 en cámaras públicas en directo, ejecutada en tu navegador.',
    'idioma.boton': 'EN',
    'idioma.aria': 'Switch to English',

    'modo.grupo': 'Modo de detección',
    'modo.personas': 'Personas',
    'modo.vehiculos': 'Vehículos',
    'modo.boton.personas': '🚶 Personas',
    'modo.boton.vehiculos': '🚗 Vehículos',
    'demo.boton': '▶ Demo',
    'demo.boton.title': 'Vídeo grabado, por si no hay actividad en las cámaras',
    'registro.boton': '📊 Registro',

    'clase.person': 'Personas',
    'clase.bicycle': 'Bicicletas',
    'clase.car': 'Coches',
    'clase.motorcycle': 'Motos',
    'clase.bus': 'Autobuses',
    'clase.truck': 'Camiones',
    'clase.uno.person': 'Persona',
    'clase.uno.bicycle': 'Bicicleta',
    'clase.uno.car': 'Coche',
    'clase.uno.motorcycle': 'Moto',
    'clase.uno.bus': 'Autobús',
    'clase.uno.truck': 'Camión',

    'mapa.aria': 'Mapa de cámaras',
    'mapa.video': 'Vídeo en directo',
    'mapa.foto': 'Foto cada minuto',
    'inicio.titulo': 'Selecciona una cámara en el mapa para analizarla en vivo',
    'inicio.nota': 'La detección se ejecuta en tu dispositivo: ninguna imagen sale de tu navegador.',

    'modelo.cargando': 'Cargando modelo…',
    'modelo.cargandoNombre': 'Cargando modelo {nombre}…',
    'modelo.listo': 'Modelo {nombre} · {backend}',
    'modelo.error': 'No se pudo cargar el modelo: {error}',
    'rendimiento.ms': '{ms} ms por análisis',
    'rendimiento.porSegundo': ' · {n} análisis/s',

    'contador.personas': 'Personas detectadas: {n}',
    'contador.vehiculos': 'Vehículos detectados: {n}',
    'camara.horaLocal': 'hora local {hora}',
    'camara.fotoDeLas': 'foto de las {hora}',
    'insignia.directo': '● EN DIRECTO',
    'insignia.foto': '⚠ Esta cámara solo envía una imagen por minuto',
    'insignia.demo': '▶ DEMO · grabación',
    'aviso.conectando': 'Conectando…',
    'aviso.conectandoCamara': 'Conectando con la cámara…',
    'aviso.cargandoDemo': 'Cargando vídeo de demostración…',
    'aviso.reconectando': 'Señal perdida · reconectando…',
    'aviso.demoNoDisponible': 'Vídeo de demostración no disponible',
    'aviso.sinSenal': 'Se ha perdido la conexión con la cámara',
    'aviso.sinSenalNota': 'Es habitual en cámaras públicas. Se reintentará automáticamente.',

    'demo.titulo': '▶ Vídeo de demostración',
    'demo.grupo': 'Modo de la demo',
    'demo.cerrar': 'Cerrar la demo',
    'demo.nota': 'Grabación de ejemplo, por si ahora no hay actividad en las cámaras. Lo que se detecta aquí no se guarda en el registro.',
    'demo.anterior': 'Vídeo de demostración anterior',
    'demo.siguiente': 'Vídeo de demostración siguiente',
    'demo.nombre': 'Vídeo de demostración',
    'demo.grabacion': 'grabación',
    'demo.grabacionN': 'grabación {i} de {n}',

    'registro.titulo': 'Registro de detecciones',
    'registro.cerrar': 'Cerrar',
    'registro.nota':
      'Guardado solo en este navegador (IndexedDB) durante 7 días. Un <strong>paso</strong> es un objeto seguido durante al menos dos análisis y contado una vez (es aproximado; las cámaras de foto no tienen pasos). La <strong>ocupación</strong> es cuántos había a la vez. Las horas son las locales de cada cámara.',
    'registro.modo': 'Modo',
    'registro.camara': 'Cámara',
    'registro.todas': 'Todas',
    'registro.porCamara': 'Por cámara',
    'registro.th.camara': 'Cámara',
    'registro.th.observado': 'Observado',
    'registro.th.pasos': 'Pasos',
    'registro.th.pasosHora': 'Pasos/h',
    'registro.th.ocupacion': 'Ocupación media',
    'registro.th.ocupCorta': 'Ocupación',
    'registro.th.maximo': 'Máx.',
    'registro.ayuda': '¿Qué significa cada dato?',
    'registro.th.cuando': 'Fecha y hora local',
    'registro.porHora': 'pasos/h',
    'registro.deMedia': 'a la vez de media',
    'registro.tarjetaDatos': '{tiempo} · ocup. {ocup} · máx. {max}',
    'registro.tarjetaPunta': ' · punta {franja}',
    'registro.verDetalle': 'Ver detalle por hora ({n})',
    'registro.graficaPista': 'Pasa el ratón o toca una barra para ver su detalle',
    'cifra.tiempo': 'Tiempo observado',
    'cifra.pasos': 'Pasos',
    'cifra.pasosHora': 'Pasos por hora',
    'cifra.punta': 'Hora punta',
    'cifra.ocupacion': 'Ocupación media',
    'cifra.maximo': 'Máx. a la vez',
    'registro.exportar': '⬇ Exportar CSV',
    'registro.borrar': '🗑 Borrar registro',
    'registro.confirmarBorrar': '¿Borrar todo el registro guardado en este navegador?',
    'registro.vacio': 'Todavía no hay datos en este modo: abre una cámara en el mapa.',
    'registro.graficaPasos': 'Pasos por hora según la hora del día (hora local de la cámara)',
    'registro.graficaOcupacion': 'Ocupación media según la hora del día (hora local de la cámara)',
    'registro.sinDatos': 'Sin datos suficientes',
    'registro.min': '{m} min',
    'registro.horasMin': '{h} h {m} min',
    'registro.archivo': 'urbaneye-{modo}-{fecha}.csv',

    // Columnas del CSV (sin acentos ni espacios, para que sean cómodas en Excel y en código).
    'csv.fecha_local': 'fecha_local',
    'csv.hora_local': 'hora_local',
    'csv.dia_semana': 'dia_semana',
    'csv.fecha_utc': 'fecha_utc',
    'csv.camara_id': 'camara_id',
    'csv.camara': 'camara',
    'csv.ciudad': 'ciudad',
    'csv.latitud': 'latitud',
    'csv.longitud': 'longitud',
    'csv.modo': 'modo',
    'csv.segundos': 'segundos_observados',
    'csv.pasos_total': 'pasos_total',
    'csv.pasos': 'pasos_{clase}',
    'csv.ocupacion_media': 'ocupacion_media',
    'csv.ocupacion': 'ocupacion_{clase}',
    'csv.maximo': 'maximo',
  },

  en: {
    'meta.descripcion': 'UrbanEye: people and vehicle detection with YOLO11 on live public cameras, running in your browser.',
    'idioma.boton': 'ES',
    'idioma.aria': 'Cambiar a español',

    'modo.grupo': 'Detection mode',
    'modo.personas': 'People',
    'modo.vehiculos': 'Vehicles',
    'modo.boton.personas': '🚶 People',
    'modo.boton.vehiculos': '🚗 Vehicles',
    'demo.boton': '▶ Demo',
    'demo.boton.title': 'Recorded video, for when the cameras show little activity',
    'registro.boton': '📊 Log',

    'clase.person': 'People',
    'clase.bicycle': 'Bicycles',
    'clase.car': 'Cars',
    'clase.motorcycle': 'Motorcycles',
    'clase.bus': 'Buses',
    'clase.truck': 'Trucks',
    'clase.uno.person': 'Person',
    'clase.uno.bicycle': 'Bicycle',
    'clase.uno.car': 'Car',
    'clase.uno.motorcycle': 'Motorcycle',
    'clase.uno.bus': 'Bus',
    'clase.uno.truck': 'Truck',

    'mapa.aria': 'Camera map',
    'mapa.video': 'Live video',
    'mapa.foto': 'Photo every minute',
    'inicio.titulo': 'Pick a camera on the map to analyse it live',
    'inicio.nota': 'Detection runs on your device: no image ever leaves your browser.',

    'modelo.cargando': 'Loading model…',
    'modelo.cargandoNombre': 'Loading model {nombre}…',
    'modelo.listo': 'Model {nombre} · {backend}',
    'modelo.error': 'Could not load the model: {error}',
    'rendimiento.ms': '{ms} ms per analysis',
    'rendimiento.porSegundo': ' · {n} analyses/s',

    'contador.personas': 'People detected: {n}',
    'contador.vehiculos': 'Vehicles detected: {n}',
    'camara.horaLocal': 'local time {hora}',
    'camara.fotoDeLas': 'photo from {hora}',
    'insignia.directo': '● LIVE',
    'insignia.foto': '⚠ This camera only sends one image per minute',
    'insignia.demo': '▶ DEMO · recording',
    'aviso.conectando': 'Connecting…',
    'aviso.conectandoCamara': 'Connecting to the camera…',
    'aviso.cargandoDemo': 'Loading demo video…',
    'aviso.reconectando': 'Signal lost · reconnecting…',
    'aviso.demoNoDisponible': 'Demo video unavailable',
    'aviso.sinSenal': 'Lost connection to the camera',
    'aviso.sinSenalNota': 'This is common with public cameras. It will retry automatically.',

    'demo.titulo': '▶ Demo video',
    'demo.grupo': 'Demo mode',
    'demo.cerrar': 'Close the demo',
    'demo.nota': 'Sample recording, for when the cameras show little activity. Detections here are not saved to the log.',
    'demo.anterior': 'Previous demo video',
    'demo.siguiente': 'Next demo video',
    'demo.nombre': 'Demo video',
    'demo.grabacion': 'recording',
    'demo.grabacionN': 'recording {i} of {n}',

    'registro.titulo': 'Detection log',
    'registro.cerrar': 'Close',
    'registro.nota':
      'Saved only in this browser (IndexedDB) for 7 days. A <strong>pass</strong> is an object tracked for at least two analyses and counted once (an estimate; photo cameras have no passes). <strong>Occupancy</strong> is how many were in view at the same time. Times are each camera’s local time.',
    'registro.modo': 'Mode',
    'registro.camara': 'Camera',
    'registro.todas': 'All',
    'registro.porCamara': 'Per camera',
    'registro.th.camara': 'Camera',
    'registro.th.observado': 'Observed',
    'registro.th.pasos': 'Passes',
    'registro.th.pasosHora': 'Passes/h',
    'registro.th.ocupacion': 'Avg. occupancy',
    'registro.th.ocupCorta': 'Occupancy',
    'registro.th.maximo': 'Peak',
    'registro.ayuda': 'What does each figure mean?',
    'registro.th.cuando': 'Local date and time',
    'registro.porHora': 'passes/h',
    'registro.deMedia': 'in view on average',
    'registro.tarjetaDatos': '{tiempo} · occ. {ocup} · max {max}',
    'registro.tarjetaPunta': ' · peak {franja}',
    'registro.verDetalle': 'Show hourly detail ({n})',
    'registro.graficaPista': 'Hover over or tap a bar to see its breakdown',
    'cifra.tiempo': 'Observed time',
    'cifra.pasos': 'Passes',
    'cifra.pasosHora': 'Passes per hour',
    'cifra.punta': 'Peak hour',
    'cifra.ocupacion': 'Avg. occupancy',
    'cifra.maximo': 'Peak at once',
    'registro.exportar': '⬇ Export CSV',
    'registro.borrar': '🗑 Clear log',
    'registro.confirmarBorrar': 'Delete the whole log stored in this browser?',
    'registro.vacio': 'No data in this mode yet: open a camera on the map.',
    'registro.graficaPasos': 'Passes per hour by time of day (camera local time)',
    'registro.graficaOcupacion': 'Average occupancy by time of day (camera local time)',
    'registro.sinDatos': 'Not enough data',
    'registro.min': '{m} min',
    'registro.horasMin': '{h} h {m} min',
    'registro.archivo': 'urbaneye-{modo}-{fecha}.csv',

    'csv.fecha_local': 'local_date',
    'csv.hora_local': 'local_time',
    'csv.dia_semana': 'weekday',
    'csv.fecha_utc': 'utc_time',
    'csv.camara_id': 'camera_id',
    'csv.camara': 'camera',
    'csv.ciudad': 'city',
    'csv.latitud': 'latitude',
    'csv.longitud': 'longitude',
    'csv.modo': 'mode',
    'csv.segundos': 'observed_seconds',
    'csv.pasos_total': 'passes_total',
    'csv.pasos': 'passes_{clase}',
    'csv.ocupacion_media': 'occupancy_avg',
    'csv.ocupacion': 'occupancy_{clase}',
    'csv.maximo': 'peak',
  },
};

/** Texto de la clave en el idioma activo, con {parámetros} sustituidos. */
export function t(clave, params = {}) {
  const texto = TEXTOS[idioma][clave] ?? TEXTOS.es[clave] ?? clave;
  return texto.replace(/\{(\w+)\}/g, (_, p) => params[p] ?? `{${p}}`);
}

/**
 * Traduce el HTML estático: data-i18n (texto), data-i18n-html (texto con etiquetas),
 * data-i18n-title y data-i18n-aria. El HTML lleva el español escrito para que la página
 * no salga vacía si el JS tarda.
 */
export function aplicarHTML() {
  document.documentElement.lang = idioma;
  document.querySelector('meta[name="description"]')?.setAttribute('content', t('meta.descripcion'));
  for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
  for (const el of document.querySelectorAll('[data-i18n-html]')) el.innerHTML = t(el.dataset.i18nHtml);
  for (const el of document.querySelectorAll('[data-i18n-title]')) el.title = t(el.dataset.i18nTitle);
  for (const el of document.querySelectorAll('[data-i18n-aria]')) el.setAttribute('aria-label', t(el.dataset.i18nAria));
}
