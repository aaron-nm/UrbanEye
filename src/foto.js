// "Cámara" que publica una foto nueva cada minuto en lugar de vídeo (Lyon).
// Misma interfaz que Stream: abrir(), cerrar(), cambiarRespaldo() y un
// callback con el estado.
const REFRESCO_MS = 60_000;
const REINTENTO_MS = 15_000;
const FALLOS_MAX = 3; // fallos seguidos antes de dar la cámara por perdida

export class FotoStream {
  /**
   * @param {(estado: 'cargando'|'foto'|'reconectando'|'sin-senal') => void} alCambiarEstado
   */
  constructor(alCambiarEstado) {
    this.alCambiarEstado = alCambiarEstado;
    this.imagen = null; // última foto válida (se dibuja en el lienzo)
    this.version = 0; // sube con cada foto nueva: se analiza una vez por foto
    this.hora = null; // momento en que se recibió la última foto
    this.estado = null;
    this.temporizador = null;
    this.fallos = 0;
    this.generacion = 0;
  }

  abrir(camara) {
    this.cerrar();
    this.camara = camara;
    this._cambiar('cargando');
    this._cargar(this.generacion);
  }

  cambiarRespaldo() {}

  cerrar() {
    this.generacion++;
    clearTimeout(this.temporizador);
    this.imagen = null;
    this.hora = null;
    this.fallos = 0;
    this.estado = null;
  }

  _cambiar(estado) {
    if (this.estado === estado) return;
    this.estado = estado;
    this.alCambiarEstado(estado);
  }

  _cargar(gen) {
    const img = new Image();
    img.crossOrigin = 'anonymous'; // sin esto el lienzo quedaría bloqueado y YOLO no podría leerla
    img.onload = () => {
      if (gen !== this.generacion) return;
      this.imagen = img;
      this.version++;
      this.hora = new Date();
      this.fallos = 0;
      this._cambiar('foto');
      this.temporizador = setTimeout(() => this._cargar(gen), REFRESCO_MS);
    };
    img.onerror = () => {
      if (gen !== this.generacion) return;
      this.fallos++;
      console.warn(`[${this.camara.id}] No se pudo cargar la foto (intento ${this.fallos})`);
      // Se mantiene la última foto en pantalla mientras se reintenta.
      if (this.fallos >= FALLOS_MAX || !this.imagen) this._cambiar(this.fallos >= FALLOS_MAX ? 'sin-senal' : 'reconectando');
      this.temporizador = setTimeout(() => this._cargar(gen), REINTENTO_MS);
    };
    // El parámetro evita que el navegador devuelva la foto anterior desde la caché.
    const sep = this.camara.url.includes('?') ? '&' : '?';
    img.src = `${this.camara.url}${sep}t=${Date.now()}`;
  }
}
