// Cámaras públicas en directo. Todas son HLS por HTTPS y envían
// `Access-Control-Allow-Origin: *`, requisito para que el navegador pueda
// leer sus fotogramas y pasárselos a YOLO. Compruébalas con `npm run check-cameras`.
//
// Fuentes (cámaras de tráfico oficiales):
//  - Delaware: DelDOT (Delaware Department of Transportation).
//  - Honolulu: City & County of Honolulu y Hawaii DOT.
//  - California: Caltrans (distritos 4, 6, 11 y 12).
//  - Lyon: Métropole de Lyon, sistema Criter (Licence Ouverte, citar la fuente).
//    No emite vídeo: publica una foto en 1080p por minuto (`tipo: 'foto'`).
// Coordenadas: las publicadas por cada organismo (vía OpenTrafficCamMap y la API CCTV de Caltrans).
// Se eligieron por nitidez (la mayoría 1080p y más de 1 Mbps) y, en el modo
// Personas, por estar en calles con tránsito peatonal y no en carreteras.

import { idioma, t } from './i18n.js';

const deldot = (id) => `https://video.deldot.gov/live/${id}.stream/playlist.m3u8`;
const honolulu = (path) => `https://cdn3.wowza.com/5/${path}/playlist.m3u8`;
const caltrans = (path) => `https://wzmedia.dot.ca.gov/${path}.stream/playlist.m3u8`;
const lyon = (codigo) => `https://download.data.grandlyon.com/files/rdata/pvo_patrimoine_voirie.pvocameracriter/${codigo}.JPG`;

const DE = 'America/New_York';
const HI = 'Pacific/Honolulu';
const CA = 'America/Los_Angeles';
const FR = 'Europe/Paris';
const P = ['personas'];
const V = ['vehiculos'];
const PV = ['personas', 'vehiculos'];

// `nombre` es un texto o, si lleva preposiciones, { es, en }: se resuelve al final según el idioma.
const LISTA = [
  // --- Calles con peatones (centros urbanos y campus) ---
  { id: 'de-newark-main-green', nombre: { es: 'E Main St en The Green', en: 'E Main St at The Green' }, ciudad: 'Newark, Delaware', coords: [39.68309, -75.75237], url: deldot('NCAM183'), modos: PV, zonaHoraria: DE },
  { id: 'de-newark-main-pomeroy', nombre: 'E Main St & Pomeroy Trail', ciudad: 'Newark, Delaware', coords: [39.68374, -75.74431], url: deldot('NCAM185'), modos: PV, zonaHoraria: DE },
  { id: 'de-newark-college', nombre: 'S College Ave (campus)', ciudad: 'Newark, Delaware', coords: [39.68301, -75.75366], url: deldot('NCAM070'), modos: P, zonaHoraria: DE },
  { id: 'de-wilmington-2nd-king', nombre: '2nd St & King St', ciudad: 'Wilmington, Delaware', coords: [39.73837, -75.55152], url: deldot('NCAM201'), modos: P, zonaHoraria: DE },
  { id: 'de-lewes-savannah-front', nombre: 'Savannah Rd & Front St', ciudad: 'Lewes, Delaware', coords: [38.77537, -75.13807], url: deldot('SCAM247'), modos: PV, zonaHoraria: DE },
  { id: 'hnl-king-south', nombre: 'King St & South St', ciudad: 'Downtown, Honolulu', coords: [21.30354, -157.85454], url: honolulu('UkxzT2xxVlpwUG9Y/W2CCHNL/TL-0114_King_and_Kapiolani_and_South.stream'), modos: PV, zonaHoraria: HI },
  { id: 'hnl-king-maunakea', nombre: 'King St & Maunakea St', ciudad: 'Chinatown, Honolulu', coords: [21.31182, -157.8636], url: honolulu('UkxzT2xxVlpwUG9Y/W2CCHNL/TL-0112_King_and_Maunakea.stream'), modos: P, zonaHoraria: HI },
  { id: 'hnl-saratoga-kalia', nombre: 'Saratoga Rd & Kalia Rd', ciudad: 'Waikiki, Honolulu', coords: [21.27915, -157.8327], url: honolulu('WTN5aDFuVUlKU1cv/W3CCHNL/TL-0157_Saratoga_and_Kalia.stream'), modos: P, zonaHoraria: HI },
  { id: 'hnl-kuhio-kapahulu', nombre: 'Kuhio Ave & Kapahulu Ave', ciudad: 'Waikiki, Honolulu', coords: [21.27198, -157.81985], url: honolulu('UkxzT2xxVlpwUG9Y/W2CCHNL/TL-0202_Kuhio_and_Kapahulu.stream'), modos: P, zonaHoraria: HI },

  // --- Avenidas y cruces con tráfico variado ---
  { id: 'de-dover-us13-division', nombre: 'US 13 & Division St', ciudad: 'Dover, Delaware', coords: [39.16334, -75.51559], url: deldot('KCAM030'), modos: V, zonaHoraria: DE },
  { id: 'de-dover-us13-connector', nombre: { es: 'US 13 en West Dover Connector', en: 'US 13 at West Dover Connector' }, ciudad: 'Dover, Delaware', coords: [39.12464, -75.53234], url: deldot('KCAM003'), modos: V, zonaHoraria: DE },
  { id: 'de-rehoboth-coastal', nombre: 'Coastal Hwy & Holland Glade Rd', ciudad: 'Rehoboth Beach, Delaware', coords: [38.71663, -75.11073], url: deldot('SCAM243'), modos: V, zonaHoraria: DE },
  { id: 'hnl-nimitz-alakea', nombre: 'Nimitz Hwy & Alakea St', ciudad: 'Downtown, Honolulu', coords: [21.30622, -157.86307], url: honolulu('UkxzT2xxVlpwUG9Y/W2CCHNL/TL-0131_Nimitz_and_Alakea.stream'), modos: V, zonaHoraria: HI },
  { id: 'hnl-nimitz-pacific', nombre: 'Nimitz Hwy & Pacific St', ciudad: 'Iwilei, Honolulu', coords: [21.31304, -157.87062], url: honolulu('UkxzT2xxVlpwUG9Y/W2CCHNL/TL-0137_Nimitz_and_Pacific_EB.stream'), modos: V, zonaHoraria: HI },
  { id: 'hnl-moanalua-kaonohi', nombre: 'Moanalua Rd & Kaonohi St', ciudad: 'Aiea, Honolulu', coords: [21.38643, -157.94199], url: honolulu('UkxzT2xxVlpwUG9Y/W2CCHNL/TL-0126_Moanalua_and_Kaonohi.stream'), modos: V, zonaHoraria: HI },

  // --- Autopistas ---
  { id: 'de-i95-state-line', nombre: { es: 'I-95 en la frontera con Maryland', en: 'I-95 at the Maryland state line' }, ciudad: 'Newark, Delaware', coords: [39.6388, -75.7863], url: deldot('NCAM307'), modos: V, zonaHoraria: DE },
  { id: 'hnl-h1-kualakai', nombre: { es: 'H-1 en Kualakai Pkwy', en: 'H-1 at Kualakai Pkwy' }, ciudad: 'Kapolei, Oahu', coords: [21.37325, -158.05284], url: honolulu('eGNPNml0UHc3RFFI/HDOT/TL-0331_H1_and_Kualakai_Message_Sign.stream'), modos: V, zonaHoraria: HI },
  { id: 'ca-i80-ashby', nombre: { es: 'I-80 en Ashby Ave', en: 'I-80 at Ashby Ave' }, ciudad: 'Berkeley, California', coords: [37.85214, -122.29996], url: caltrans('D4/W80_at_Ashby'), modos: V, zonaHoraria: CA },
  { id: 'ca-sr99-shaw', nombre: { es: 'SR-99 en Shaw Ave', en: 'SR-99 at Shaw Ave' }, ciudad: 'Fresno, California', coords: [36.807656, -119.886741], url: caltrans('D6/99_Shaw_Ave'), modos: V, zonaHoraria: CA },
  { id: 'ca-i405-warner', nombre: { es: 'I-405 al sur de Warner Ave', en: 'I-405 south of Warner Ave' }, ciudad: 'Fountain Valley, California', coords: [33.71363, -117.96393], url: caltrans('D12/NB405Warner'), modos: V, zonaHoraria: CA },
  { id: 'ca-i405-goldenwest', nombre: { es: 'I-405 en Goldenwest St', en: 'I-405 at Goldenwest St' }, ciudad: 'Westminster, California', coords: [33.74514, -118.00494], url: caltrans('D12/NB405Goldenwest'), modos: V, zonaHoraria: CA },
  // --- Lyon: fotos cada minuto (cubren la mañana europea, cuando en EE. UU. es de noche) ---
  { id: 'lyon-vauboin', nombre: 'Place Vauboin', ciudad: 'Tassin, Lyon', coords: [45.76378, 4.7813], url: lyon('CWTA006'), tipo: 'foto', modos: PV, zonaHoraria: FR },
  { id: 'lyon-grange-blanche', nombre: { es: 'Cours Albert Thomas en Grange Blanche', en: 'Cours Albert Thomas at Grange Blanche' }, ciudad: 'Lyon', coords: [45.74958, 4.85958], url: lyon('CWL3005'), tipo: 'foto', modos: PV, zonaHoraria: FR },
  { id: 'lyon-caluire', nombre: 'Bd de Stalingrad', ciudad: 'Caluire, Lyon', coords: [45.77169, 4.85873], url: lyon('CWL6165'), tipo: 'foto', modos: PV, zonaHoraria: FR },
  { id: 'lyon-mulatiere', nombre: 'Pont de la Mulatière', ciudad: 'Lyon', coords: [45.72886, 4.8157], url: lyon('CWML005'), tipo: 'foto', modos: V, zonaHoraria: FR },
  { id: 'lyon-porte-la-pape', nombre: 'Porte de La Pape', ciudad: 'Villeurbanne, Lyon', coords: [45.78344, 4.89207], url: lyon('CWVL802'), tipo: 'foto', modos: V, zonaHoraria: FR },
  { id: 'lyon-pont-poincare', nombre: 'Pont Poincaré', ciudad: 'Villeurbanne, Lyon', coords: [45.78825, 4.86041], url: lyon('CW3CL005'), tipo: 'foto', modos: V, zonaHoraria: FR },

  { id: 'ca-i5-old-town', nombre: { es: 'I-5 al norte de Old Town', en: 'I-5 north of Old Town' }, ciudad: 'San Diego, California', coords: [32.74958, -117.19542], url: caltrans('D11/C009_NB_5_JNO_Old_Town'), modos: V, zonaHoraria: CA },
];

// `nombre` es un getter: así sigue al idioma si se cambia con la página abierta.
export const CAMARAS = LISTA.map(({ nombre, ...c }) => ({
  ...c,
  get nombre() {
    return typeof nombre === 'string' ? nombre : nombre[idioma];
  },
}));

// Clases COCO que se cuentan en cada modo y modelo usado.
// Los dos modos usan YOLO11s (oficial de Ultralytics, COCO) con los pesos en
// FP16: 18 MB y las mismas detecciones que en FP32. En los clips de demo detectó
// 27 motos frente a 2-3 de yolov8n/yolo11n y 16 de yolov8s, con la mitad de tamaño
// que yolov8s. Como es el mismo archivo, cambiar de modo no lo vuelve a cargar.
export const MODOS = {
  personas: {
    get nombre() {
      return t('modo.personas');
    },
    modelo: 'yolo11s-fp16.onnx',
    clases: ['person'],
    confianza: 0.3,
    // Clips del botón Demo: solo se descargan al abrir la demo.
    demos: ['demo/personas-1.mp4', 'demo/personas-2.mp4'],
  },
  vehiculos: {
    get nombre() {
      return t('modo.vehiculos');
    },
    modelo: 'yolo11s-fp16.onnx',
    // Mismo conjunto que `vehiculo_labels` en el detector Flask original.
    clases: ['bicycle', 'car', 'motorcycle', 'bus', 'truck'],
    confianza: 0.35,
    // Motos y bicis suelen verse pequeñas: se aceptan con menos confianza.
    umbrales: { motorcycle: 0.25, bicycle: 0.25 },
    demos: ['demo/vehiculos-1.mp4'],
  },
};

const CLASES = ['person', 'bicycle', 'car', 'motorcycle', 'bus', 'truck'];
// Plural para los recuentos («Coches: 3») y singular para la etiqueta de cada caja («Coche 87%»).
// Con getters, para que sigan al idioma activo.
const traducidas = (prefijo) =>
  Object.defineProperties({}, Object.fromEntries(CLASES.map((c) => [c, { get: () => t(`${prefijo}${c}`), enumerable: true }])));
export const NOMBRES_CLASE = traducidas('clase.');
export const NOMBRE_SINGULAR = traducidas('clase.uno.');
// Color de cada clase: en las cajas del vídeo y en las tarjetas y la gráfica del registro.
export const COLORES_CLASE = { person: '#4cff7a', car: '#38bdf8', truck: '#f97316', bus: '#facc15', motorcycle: '#e879f9', bicycle: '#a3e635' };

export function camarasDelModo(modo) {
  return CAMARAS.filter((c) => c.modos.includes(modo));
}

// Las cámaras sin `tipo` son de vídeo HLS.
export const tipoDe = (cam) => cam.tipo ?? 'video';
