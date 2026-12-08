// Cámaras públicas en directo. Todas son HLS por HTTPS y envían
// `Access-Control-Allow-Origin: *`, requisito para que el navegador pueda
// leer sus fotogramas y pasárselos a YOLO. Compruébalas con `npm run check-cameras`.
//
// Fuentes:
//  - Honolulu (City & County of Honolulu, cámaras de tráfico de cruces urbanos).
//  - Los Ángeles (Caltrans District 7, cámaras de autopista).
// Coordenadas: las publicadas por cada organismo (vía OpenTrafficCamMap y la API CCTV de Caltrans).

const honolulu = (path) => `https://cdn3.wowza.com/5/${path}/playlist.m3u8`;
const caltrans = (id) => `https://wzmedia.dot.ca.gov/D7/CCTV-${id}.stream/playlist.m3u8`;

export const CAMARAS = [
  // --- Waikiki y centro de Honolulu: cruces con mucho tránsito peatonal ---
  { id: 'hnl-kalakaua-kuhio', nombre: 'Kalakaua Ave y Kuhio Ave', ciudad: 'Waikiki, Honolulu', coords: [21.28382, -157.831879], url: honolulu('SXBEWXZIK3ZOTG5U/W1CCHNL_A/TL-0079_Kalakaua_and_Kuhio.stream'), modos: ['personas', 'vehiculos'], zonaHoraria: 'Pacific/Honolulu' },
  { id: 'hnl-kalakaua-alamoana', nombre: 'Kalakaua Ave y Ala Moana Blvd', ciudad: 'Waikiki, Honolulu', coords: [21.285675, -157.83316], url: honolulu('SXBEWXZIK3ZOTG5U/W1CCHNL_A/TL-0219_Kalakaua_and_Ala_Moana.stream'), modos: ['personas', 'vehiculos'], zonaHoraria: 'Pacific/Honolulu' },
  { id: 'hnl-kalakaua-beachwalk', nombre: 'Kalakaua Ave y Beachwalk', ciudad: 'Waikiki, Honolulu', coords: [21.2814064, -157.830551], url: honolulu('SXBEWXZIK3ZOTG5U/W1CCHNL_A/TL-0222_Kalakaua_and_Beachwalk.stream'), modos: ['personas', 'vehiculos'], zonaHoraria: 'Pacific/Honolulu' },
  { id: 'hnl-kalakaua-kaiulani', nombre: 'Kalakaua Ave y Kaiulani Ave', ciudad: 'Waikiki, Honolulu', coords: [21.2764988, -157.8261], url: honolulu('SXBEWXZIK3ZOTG5U/W1CCHNL_A/TL-0077_Kalakaua_and_Kaiulani.stream'), modos: ['personas', 'vehiculos'], zonaHoraria: 'Pacific/Honolulu' },
  { id: 'hnl-kalakaua-kapahulu', nombre: 'Kalakaua Ave y Kapahulu Ave', ciudad: 'Waikiki, Honolulu', coords: [21.27154, -157.822723], url: honolulu('SXBEWXZIK3ZOTG5U/W1CCHNL_A/TL-0078_Kalakaua_and_Kapahulu.stream'), modos: ['personas', 'vehiculos'], zonaHoraria: 'Pacific/Honolulu' },
  { id: 'hnl-kuhio-seaside', nombre: 'Kuhio Ave y Seaside Ave', ciudad: 'Waikiki, Honolulu', coords: [21.2802525, -157.827057], url: honolulu('WTN5aDFuVUlKU1cv/W3CCHNL/TL-0338_Kuhio_and_Seaside.stream'), modos: ['personas', 'vehiculos'], zonaHoraria: 'Pacific/Honolulu' },
  { id: 'hnl-king-maunakea', nombre: 'King St y Maunakea St', ciudad: 'Chinatown, Honolulu', coords: [21.31182, -157.8636], url: honolulu('UkxzT2xxVlpwUG9Y/W2CCHNL/TL-0112_King_and_Maunakea.stream'), modos: ['personas', 'vehiculos'], zonaHoraria: 'Pacific/Honolulu' },
  { id: 'hnl-alakea-hotel', nombre: 'Alakea St y Hotel St', ciudad: 'Downtown, Honolulu', coords: [21.3087864, -157.859619], url: honolulu('SXBEWXZIK3ZOTG5U/W1CCHNL_A/TL-0193_Alakea_and_Hotel.stream'), modos: ['personas', 'vehiculos'], zonaHoraria: 'Pacific/Honolulu' },

  // --- Avenidas de Honolulu con mucho tráfico ---
  { id: 'hnl-nimitz-bishop', nombre: 'Nimitz Hwy y Bishop St', ciudad: 'Honolulu', coords: [21.3070889, -157.863617], url: honolulu('WTN5aDFuVUlKU1cv/W3CCHNL/TL-0358_Nimitz_and_Bishop_WB.stream'), modos: ['vehiculos'], zonaHoraria: 'Pacific/Honolulu' },
  { id: 'hnl-alamoana-piikoi', nombre: 'Ala Moana Blvd y Piikoi St', ciudad: 'Honolulu', coords: [21.29094, -157.8478], url: honolulu('SXBEWXZIK3ZOTG5U/W1CCHNL_A/TL-0005_Ala_Moana_and_Piikoi.stream'), modos: ['vehiculos'], zonaHoraria: 'Pacific/Honolulu' },

  // --- Autopistas de Los Ángeles (Caltrans) ---
  { id: 'la-5-zoo', nombre: 'I-5 en Zoo Drive', ciudad: 'Griffith Park, LA', coords: [34.15109, -118.28078], url: caltrans(31), modos: ['vehiculos'], zonaHoraria: 'America/Los_Angeles' },
  { id: 'la-710-3rd', nombre: 'I-710 en 3rd St', ciudad: 'East LA', coords: [34.03242, -118.17007], url: caltrans(285), modos: ['vehiculos'], zonaHoraria: 'America/Los_Angeles' },
  { id: 'la-110-ave26', nombre: 'I-110 en Avenue 26', ciudad: 'Cypress Park, LA', coords: [34.0837, -118.2215], url: caltrans(196), modos: ['vehiculos'], zonaHoraria: 'America/Los_Angeles' },
  { id: 'la-10-channing', nombre: 'I-10 en Channing St', ciudad: 'Los Ángeles', coords: [34.0246, -118.2379], url: caltrans(126), modos: ['vehiculos'], zonaHoraria: 'America/Los_Angeles' },
  { id: 'la-10-santamonica', nombre: 'I-10 en McClure Tunnel', ciudad: 'Santa Monica', coords: [34.0115, -118.4962], url: caltrans(101), modos: ['vehiculos'], zonaHoraria: 'America/Los_Angeles' },
  { id: 'la-105-sepulveda', nombre: 'I-105 en Sepulveda Blvd', ciudad: 'cerca de LAX', coords: [33.93146, -118.39582], url: caltrans(301), modos: ['vehiculos'], zonaHoraria: 'America/Los_Angeles' },
];

// Clases COCO que se cuentan en cada modo y modelo usado.
// Personas usa yolov8s: en estas cámaras la gente sale pequeña y lejos, y el
// modelo "s" la detecta bastante mejor que "n" a cambio de pesar más (~45 MB).
export const MODOS = {
  personas: {
    nombre: 'Personas',
    modelo: 'yolov8s.onnx',
    clases: ['person'],
    confianza: 0.3,
    respaldo: 'fallback/personas.mp4',
  },
  vehiculos: {
    nombre: 'Vehículos',
    modelo: 'yolov8n.onnx',
    // Mismo conjunto que `vehiculo_labels` en el detector Flask original.
    clases: ['bicycle', 'car', 'motorcycle', 'bus', 'truck'],
    confianza: 0.35,
    respaldo: 'fallback/vehiculos.mp4',
  },
};

export const NOMBRES_CLASE = {
  person: 'Personas',
  bicycle: 'Bicicletas',
  car: 'Coches',
  motorcycle: 'Motos',
  bus: 'Autobuses',
  truck: 'Camiones',
};

export function camarasDelModo(modo) {
  return CAMARAS.filter((c) => c.modos.includes(modo));
}
