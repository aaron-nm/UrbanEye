// Reproduce una cámara HLS en un <video>. Si la cámara no responde, cambia a un
// clip local de respaldo y reintenta el directo cada minuto.
import Hls from 'hls.js';

const TIEMPO_CONGELADO_MS = 2_500; // sin fotogramas nuevos → "reconectando"
const TIEMPO_SIN_IMAGEN_MS = 10_000; // sin fotogramas nuevos → se da por caída
const REINTENTO_MS = 60_000;

export class Stream {
  /**
   * @param {HTMLVideoElement} video
   * @param {(estado: 'cargando'|'directo'|'reconectando'|'respaldo'|'sin-senal') => void} alCambiarEstado
   */
  constructor(video, alCambiarEstado) {
    this.video = video;
    // Debe fijarse antes de asignar `src` para que el canvas no quede bloqueado (Safari usa HLS nativo).
    this.video.crossOrigin = 'anonymous';
    this.video.muted = true;
    this.video.playsInline = true;
    this.alCambiarEstado = alCambiarEstado;
    this.hls = null;
    this.estado = null;
    this.vigilante = null;
    this.reintento = null;
    this.ultimoTiempo = -1;
    this.ultimoAvance = 0;
    this.generacion = 0; // invalida callbacks de cámaras anteriores
  }

  abrir(camara, urlRespaldo) {
    this.cerrar();
    this.camara = camara;
    this.urlRespaldo = urlRespaldo;
    this._intentarDirecto();
  }

  /** Cambia el clip de respaldo sin cortar el directo. */
  cambiarRespaldo(url) {
    if (url === this.urlRespaldo) return;
    this.urlRespaldo = url;
    if (this.estado === 'respaldo' || this.estado === 'sin-senal') {
      clearTimeout(this.reintento);
      this._usarRespaldo();
    }
  }

  cerrar() {
    this.generacion++;
    clearInterval(this.vigilante);
    clearTimeout(this.reintento);
    this._destruirHls();
    this.video.onerror = null;
    this.video.removeAttribute('src');
    this.video.load();
    this.estado = null;
  }

  _destruirHls() {
    this.hls?.destroy();
    this.hls = null;
  }

  _cambiar(estado) {
    if (this.estado === estado) return;
    this.estado = estado;
    this.alCambiarEstado(estado);
  }

  _intentarDirecto() {
    const gen = this.generacion;
    this._cambiar('cargando');
    this._destruirHls();
    const video = this.video;
    video.loop = false;

    const fallo = (motivo) => {
      if (gen !== this.generacion) return;
      console.warn(`[${this.camara.id}] Cámara inalcanzable: ${motivo}`);
      this._usarRespaldo();
    };

    if (/\.mp4(\?|$)/.test(this.camara.url)) {
      // Clip local (demo): se reproduce en bucle y no tiene respaldo propio.
      video.src = this.camara.url;
      video.loop = true;
      video.onerror = () => {
        if (gen !== this.generacion) return;
        clearInterval(this.vigilante);
        this._cambiar('sin-senal');
      };
      video.play().catch(() => {});
      this._vigilar(gen, () => {});
      return;
    } else if (Hls.isSupported()) {
      const hls = new Hls({ liveSyncDurationCount: 3, manifestLoadingMaxRetry: 2, levelLoadingMaxRetry: 2 });
      this.hls = hls;
      hls.on(Hls.Events.ERROR, (_, d) => {
        if (d.fatal) fallo(`${d.type} / ${d.details}`);
      });
      hls.loadSource(this.camara.url);
      hls.attachMedia(video);
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      // Safari reproduce HLS de forma nativa.
      video.src = this.camara.url;
      video.onerror = () => fallo('error del reproductor nativo');
    } else {
      fallo('el navegador no soporta HLS');
      return;
    }

    video.play().catch(() => {});
    this._vigilar(gen, () => fallo('sin imagen durante 10 s'));
  }

  // Comprueba que el vídeo avanza. Si se congela un momento, pasa a
  // "reconectando"; si sigue sin imagen, se considera caído.
  _vigilar(gen, alCongelarse) {
    clearInterval(this.vigilante);
    this.ultimoTiempo = -1;
    this.ultimoAvance = performance.now();
    this.vigilante = setInterval(() => {
      if (gen !== this.generacion) return;
      const t = this.video.currentTime;
      const parado = performance.now() - this.ultimoAvance;
      if (t !== this.ultimoTiempo) {
        this.ultimoTiempo = t;
        this.ultimoAvance = performance.now();
        if ((this.estado === 'cargando' || this.estado === 'reconectando') && t > 0) this._cambiar('directo');
      } else if (parado > TIEMPO_SIN_IMAGEN_MS) {
        alCongelarse();
      } else if (parado > TIEMPO_CONGELADO_MS && this.estado === 'directo') {
        this._cambiar('reconectando');
      }
    }, 500);
  }

  _usarRespaldo() {
    const gen = this.generacion;
    clearInterval(this.vigilante);
    this._destruirHls();
    const video = this.video;
    video.onerror = () => {
      if (gen === this.generacion) this._cambiar('sin-senal');
    };
    video.src = this.urlRespaldo;
    video.loop = true;
    video.play().catch(() => {});
    this._cambiar('respaldo');
    this.reintento = setTimeout(() => this._probarDirecto(gen), REINTENTO_MS);
  }

  // Prueba el directo en segundo plano, sin cortar el respaldo hasta que funcione.
  _probarDirecto(gen) {
    if (gen !== this.generacion) return;
    if (!Hls.isSupported()) {
      this.video.onerror = null;
      this._intentarDirecto();
      return;
    }
    const sonda = document.createElement('video');
    sonda.muted = true;
    sonda.crossOrigin = 'anonymous';
    const hls = new Hls({ manifestLoadingMaxRetry: 1 });
    const terminar = (ok) => {
      clearTimeout(limite);
      hls.destroy();
      if (gen !== this.generacion) return;
      if (ok) {
        this.video.onerror = null;
        this._intentarDirecto();
      } else {
        this.reintento = setTimeout(() => this._probarDirecto(gen), REINTENTO_MS);
      }
    };
    const limite = setTimeout(() => terminar(false), 15_000);
    hls.on(Hls.Events.FRAG_LOADED, () => terminar(true));
    hls.on(Hls.Events.ERROR, (_, d) => d.fatal && terminar(false));
    hls.loadSource(this.camara.url);
    hls.attachMedia(sonda);
  }
}
