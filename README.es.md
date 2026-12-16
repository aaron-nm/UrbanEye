<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="public/logo.svg">
  <img src="docs/logo-icono.svg" alt="Logo de UrbanEye" width="130">
</picture>

# UrbanEye

**Convierte las cámaras de tráfico públicas en contadores de tráfico en directo y privados, desde el navegador.**

[![Demo en directo](https://img.shields.io/badge/▶_Demo_en_directo-aaron--nm.github.io%2FUrbanEye-3fb950?style=for-the-badge)](https://aaron-nm.github.io/UrbanEye/)

![YOLO11](https://img.shields.io/badge/YOLO11-ONNX_Runtime_Web-0f1115?style=flat-square) ![WebGPU](https://img.shields.io/badge/WebGPU-WASM_de_reserva-0f1115?style=flat-square) ![Sin servidor](https://img.shields.io/badge/servidor-ninguno-0f1115?style=flat-square) [![Licencia: AGPL-3.0](https://img.shields.io/badge/licencia-AGPL--3.0-0f1115?style=flat-square)](LICENSE)

[English](README.md) | **Español**

</div>

![UrbanEye: mapa de cámaras públicas y una cámara de Lyon analizada en directo](docs/app-es.jpg)

## Por qué UrbanEye

Saber cuántos vehículos o personas pasan por una calle suele exigir instalar sensores en la calzada, pagar aforos manuales o enviar vídeo a un servidor para procesarlo. Mientras tanto, miles de cámaras de tráfico públicas ya están grabando esas calles.

UrbanEye las aprovecha. Eliges una cámara en el mapa y un modelo YOLO11 detecta y sigue cada vehículo o peatón en tiempo real, cuenta cada uno una sola vez y guarda un registro por minuto que puedes explorar o exportar. Todo se ejecuta en tu propio dispositivo: no hay servidor, no hay nada que instalar y ninguna imagen sale del navegador.

## Lo más destacado

- **Detección en directo sobre cámaras reales.** 28 cámaras oficiales en Delaware, Honolulu, California y Lyon, con modo personas y modo vehículos, y recuento por tipo: coches, camiones, autobuses, motos y bicicletas.
- **Un contador de tráfico, no solo cajas.** Un sistema de seguimiento sigue cada objeto entre fotogramas, así que un coche parado en un semáforo cuenta una vez, no en cada fotograma. El registro lo convierte en recuentos, una estimación por hora y la hora punta de cada cámara.
- **Privado por diseño.** La inferencia se ejecuta en un Web Worker en tu dispositivo, con WebGPU si está disponible y WebAssembly si no. Solo se guardan recuentos, y solo en tu navegador.
- **Sin infraestructura.** Una web estática en GitHub Pages. El modelo de 18 MB se descarga una vez y queda en caché.
- **Funciona en el móvil.** El diseño se adapta a pantallas pequeñas y la detección se ejecuta en el propio teléfono.
- **En inglés y en español.** La interfaz sigue el idioma del dispositivo y cambia al instante, sin recargar ni cortar la cámara.

![Clip de demostración grabado: 20 vehículos detectados y clasificados por tipo](docs/demo-es.jpg)

## Qué dicen los datos

Cada minuto, para cada cámara, UrbanEye registra:

- **Contados**: cuántos vehículos o personas distintos han pasado.
- **En imagen**: cuántos se veían a la vez, de media y como máximo.
- **Tiempo observado**: cuánto tiempo se ha analizado realmente la cámara. Junto con lo contado, da una **estimación por hora** (412 contados en 6 min ≈ 4120/h), para comparar con justicia calles y horas que se han mirado durante tiempos distintos.

Con eso basta para responder preguntas prácticas:

| Pregunta | Dónde mirarlo |
|---|---|
| ¿Qué calle tiene más tráfico? | Tarjetas *Por cámara*: vehículos contados y estimación por hora |
| ¿Cuál es la hora punta allí? | Hora punta y gráfica por horas, en la **hora local** de cada cámara (las 8:00 en Honolulu son las 8:00 de Honolulu) |
| ¿Qué tipo de tráfico es? | Desglose por tipo, también en el detalle de cada barra de la gráfica |
| ¿Circula o está atascado? | Muchos en imagen y pocos contados indica vehículos parados; pocos de ambos, una calle vacía |
| ¿Cómo cambia de un día a otro? | Tabla *Detalle por hora*, o el CSV |

La **exportación a CSV** tiene una fila por minuto con columnas legibles (fecha, hora local, día de la semana, cámara, segundos observados, vehículos contados en total y por tipo, vehículos en imagen) y, al final, el ID de la cámara, la hora UTC y las coordenadas. Se abre directamente en Excel en el idioma de la interfaz y está lista para tablas dinámicas, paneles o una base de datos.

## Hasta dónde puede llegar

La versión del navegador analiza una cámara mientras alguien la tiene abierta. El mismo proceso funcionando sin supervisión en un servidor o en un dispositivo edge, con un proceso por cámara, se convierte en un sistema de monitorización continua:

- **Estudios de movilidad**: patrones diarios y semanales de tráfico en cada calle, por tipo de vehículo.
- **Comparativas de antes y después**: medir el efecto de un nuevo cruce, un carril bici o unas obras.
- **Aforos peatonales**: recuentos de personas en calles comerciales, campus o eventos.
- **Alertas**: detectar cuándo una vía se llena de forma inesperada.

Como el modelo solo produce recuentos, no hace falta guardar ninguna grabación, lo que mantiene el sistema sencillo y respetuoso con la privacidad.

## Cómo funciona

```
Cámara HLS (HTTPS + CORS) ─► hls.js ─► <video> ─► createImageBitmap
                                                       │
                  Web Worker: letterbox 640×640 ─► YOLO11 (ONNX Runtime Web)
                                                       │
                      decodificar [1,84,8400] + NMS ─► cajas ─► seguimiento
                                                       │
           <canvas> con detecciones · contador · color en el mapa · registro en IndexedDB
```

- **Modelo**: el `yolo11s` oficial de Ultralytics (COCO) con pesos en FP16, 18 MB. En los clips de demostración encontró muchas más motos pequeñas y lejanas que `yolov8n`, `yolo11n` o `yolov8s`, con la mitad de tamaño que `yolov8s`. Motos y bicicletas usan un umbral de confianza más bajo porque suelen verse pequeñas.
- **Pre y posprocesado fieles**: el letterbox, la decodificación de la salida y el NMS reproducen el proceso de Ultralytics. Con la misma imagen devuelven las mismas cajas, clases y puntuaciones que `ultralytics` en Python.
- **Selección de cámaras**: un navegador solo puede leer los fotogramas de una cámara alojada en otro dominio si se sirve por **HTTPS** y envía la cabecera **`Access-Control-Allow-Origin`**. La mayoría de las cámaras públicas no cumplen ninguna de las dos cosas, así que las de UrbanEye se eligieron entre las que sí. `npm run check-cameras` comprueba que siguen en directo y las cumplen.
- **Tolerancia a fallos**: mientras una cámara se reconecta aparece una rueda de carga, y si sigue caída se muestra un aviso sobre su última imagen mientras se reintenta el directo cada minuto.

| Parte | Tecnología |
|---|---|
| Compilación | Vite, JavaScript sin framework |
| Inferencia | ONNX Runtime Web (WebGPU, WebAssembly) en un Web Worker |
| Vídeo | hls.js |
| Mapa | Leaflet + OpenStreetMap |
| Registro | IndexedDB, se conserva 7 días |

<p align="center"><img src="docs/movil-es.jpg" alt="UrbanEye en el móvil" width="300"></p>

## Ejecutar en local

```bash
npm install
npm run dev            # http://localhost:5173
npm run build          # web estática en dist/
npm run check-cameras  # comprueba que cada cámara está en directo y envía cabeceras CORS
```

## Limitaciones

- Fuera de EE. UU., las administraciones públicas solo publican imágenes fijas, no vídeo (sobre todo por privacidad), así que las cámaras de Lyon son fotos que se renuevan cada minuto. Dan cuántos hay en imagen, pero no pueden contar los que pasan.
- Las cámaras públicas se caen o cambian sin previo aviso.
- Los recuentos son aproximados: un objeto que queda tapado un rato (detrás de un autobús, por ejemplo) puede contarse dos veces, y uno muy rápido puede no contarse. Es lo bastante preciso para comparar calles y horas, pero no es un censo exacto.
- Sin WebGPU, la inferencia pasa a WebAssembly con un solo hilo (GitHub Pages no permite configurar las cabeceras COOP/COEP que hacen falta para usar varios). El modelo tarda entonces alrededor de 1 s por fotograma: el vídeo sigue fluido, pero las cajas se actualizan más despacio y puede no contarse a quien cruza la imagen en uno o dos segundos.

## Historia del proyecto

UrbanEye nació como parte de un proyecto mío anterior y más grande: un entorno Docker con dos aplicaciones de tareas en Django (PostgreSQL y MongoDB), un chat en Flask con Socket.IO y dos detectores con Flask + YOLOv8 que procesaban las cámaras en el servidor. Reconstruí la parte de detección como una aplicación web independiente que funciona por completo en el navegador. La versión original se conserva en la etiqueta [`original-docker`](../../tree/original-docker).

## Licencia

[AGPL-3.0](LICENSE), la misma licencia que [Ultralytics YOLO](https://github.com/ultralytics/ultralytics), cuyo modelo YOLO11 se usa aquí. Las imágenes de las cámaras pertenecen a sus respectivos organismos: Delaware Department of Transportation (DelDOT), City & County of Honolulu, Hawaii Department of Transportation, Caltrans y Métropole de Lyon (Licence Ouverte).
