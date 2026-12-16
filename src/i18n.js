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
      'Guardado solo en este navegador (IndexedDB) durante 7 días. <strong>Contados</strong>: los objetos distintos que se han visto pasar, cada uno contado una vez al seguirlo durante al menos dos análisis (es aproximado; las cámaras de foto no cuentan). La <strong>estimación por hora</strong> extrapola lo contado al tiempo observado (412 en 6 min ≈ 4120/h), para comparar horas y cámaras que se han mirado durante tiempos distintos. <strong>En imagen</strong> es cuántos se veían a la vez: muchos en imagen y pocos contados indica tráfico parado. Las horas son las locales de cada cámara.',
    'registro.modo': 'Modo',
    'registro.camara': 'Cámara',
    'registro.todas': 'Todas',
    'registro.porCamara': 'Por cámara',
    'registro.th.camara': 'Cámara',
    'registro.th.observado': 'Observado',
    'registro.th.pasos': 'Contados',
    'registro.th.pasosHora': 'Estim. por hora',
    'registro.th.ocupacion': 'En imagen (media)',
    'registro.th.ocupCorta': 'En imagen (media)',
    'registro.th.maximo': 'En imagen (máx.)',
    'registro.ayuda': '¿Qué significa cada dato?',
    'registro.th.cuando': 'Fecha y hora local',
    'registro.unidad.vehiculos': 'vehículos',
    'registro.unidad.personas': 'personas',
    'registro.porHora': '≈ {n}/h',
    'registro.ttObservado': 'en {tiempo} · {estimacion}',
    'registro.deMedia': 'en imagen de media',
    'registro.tarjetaDatos': '{tiempo} observados · {ocup} en imagen de media, {max} como máximo',
    'registro.tarjetaPunta': ' · punta {franja}',
    'registro.verDetalle': 'Ver detalle por hora ({n})',
    'registro.graficaPista': 'Pasa el ratón o toca una barra para ver su detalle',
    'cifra.tiempo': 'Tiempo observado',
    'cifra.pasos.vehiculos': 'Vehículos contados',
    'cifra.pasos.personas': 'Personas contadas',
    'cifra.pasosHora': 'Estimación por hora',
    'cifra.punta': 'Hora punta',
    'cifra.ocupacion': 'En imagen de media',
    'cifra.maximo': 'Máximo en imagen a la vez',
    'registro.exportar': '⬇ Exportar CSV',
    'registro.borrar': '🗑 Borrar registro',
    'registro.confirmarBorrar': '¿Borrar todo el registro guardado en este navegador?',
    'registro.vacio': 'Todavía no hay datos en este modo: abre una cámara en el mapa.',
    'registro.graficaPasos': 'Estimación de {unidad} por hora según la hora del día (hora local de la cámara)',
    'registro.graficaOcupacion': 'Media de {unidad} en imagen según la hora del día (hora local de la cámara)',
    'registro.sinDatos': 'Sin datos suficientes',
    'registro.min': '{m} min',
    'registro.horasMin': '{h} h {m} min',
    'registro.archivo': 'urbaneye-{modo}-{fecha}.csv',

    // Columnas del CSV: legibles en Excel. Las técnicas (id, UTC, coordenadas) van al final.
    'csv.fecha_local': 'Fecha',
    'csv.hora_local': 'Hora local',
    'csv.dia_semana': 'Día',
    'csv.camara': 'Cámara',
    'csv.ciudad': 'Ciudad',
    'csv.segundos': 'Segundos observados',
    'csv.ocupacion_media': '{Unidad} en imagen (media)',
    'csv.maximo': '{Unidad} en imagen (máximo)',
    'csv.camara_id': 'ID cámara',
    'csv.fecha_utc': 'Fecha y hora UTC',
    'csv.latitud': 'Latitud',
    'csv.longitud': 'Longitud',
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
      'Saved only in this browser (IndexedDB) for 7 days. <strong>Counted</strong>: the distinct objects seen passing, each counted once after being tracked for at least two analyses (approximate; photo cameras do not count). The <strong>estimate per hour</strong> scales the count to the observed time (412 in 6 min ≈ 4120/h), so hours and cameras watched for different lengths of time can be compared. <strong>In view</strong> is how many could be seen at the same time: many in view with few counted means traffic is standing still. Times are each camera’s local time.',
    'registro.modo': 'Mode',
    'registro.camara': 'Camera',
    'registro.todas': 'All',
    'registro.porCamara': 'Per camera',
    'registro.th.camara': 'Camera',
    'registro.th.observado': 'Observed',
    'registro.th.pasos': 'Counted',
    'registro.th.pasosHora': 'Est. per hour',
    'registro.th.ocupacion': 'In view (avg.)',
    'registro.th.ocupCorta': 'In view (avg.)',
    'registro.th.maximo': 'In view (peak)',
    'registro.ayuda': 'What does each figure mean?',
    'registro.th.cuando': 'Local date and time',
    'registro.unidad.vehiculos': 'vehicles',
    'registro.unidad.personas': 'people',
    'registro.porHora': '≈ {n}/h',
    'registro.ttObservado': 'in {tiempo} · {estimacion}',
    'registro.deMedia': 'in view on average',
    'registro.tarjetaDatos': '{tiempo} observed · {ocup} in view on average, {max} at most',
    'registro.tarjetaPunta': ' · peak {franja}',
    'registro.verDetalle': 'Show hourly detail ({n})',
    'registro.graficaPista': 'Hover over or tap a bar to see its breakdown',
    'cifra.tiempo': 'Observed time',
    'cifra.pasos.vehiculos': 'Vehicles counted',
    'cifra.pasos.personas': 'People counted',
    'cifra.pasosHora': 'Estimate per hour',
    'cifra.punta': 'Peak hour',
    'cifra.ocupacion': 'In view on average',
    'cifra.maximo': 'Most in view at once',
    'registro.exportar': '⬇ Export CSV',
    'registro.borrar': '🗑 Clear log',
    'registro.confirmarBorrar': 'Delete the whole log stored in this browser?',
    'registro.vacio': 'No data in this mode yet: open a camera on the map.',
    'registro.graficaPasos': 'Estimated {unidad} per hour by time of day (camera local time)',
    'registro.graficaOcupacion': 'Average {unidad} in view by time of day (camera local time)',
    'registro.sinDatos': 'Not enough data',
    'registro.min': '{m} min',
    'registro.horasMin': '{h} h {m} min',
    'registro.archivo': 'urbaneye-{modo}-{fecha}.csv',

    'csv.fecha_local': 'Date',
    'csv.hora_local': 'Local time',
    'csv.dia_semana': 'Weekday',
    'csv.camara': 'Camera',
    'csv.ciudad': 'City',
    'csv.segundos': 'Seconds observed',
    'csv.ocupacion_media': '{Unidad} in view (average)',
    'csv.maximo': '{Unidad} in view (peak)',
    'csv.camara_id': 'Camera ID',
    'csv.fecha_utc': 'UTC date and time',
    'csv.latitud': 'Latitude',
    'csv.longitud': 'Longitude',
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
