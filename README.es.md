# UrbanEye 👁

[English](README.md) | **Español**

**Detección de personas y vehículos en tiempo real con YOLO11 sobre cámaras públicas en directo, ejecutada por completo en el navegador.**

<!-- Añade aquí una captura o un GIF de la app: ![UrbanEye](docs/demo.gif) -->

Elige una cámara en el mapa y UrbanEye analiza su vídeo en tiempo real: dibuja las detecciones, cuenta personas o vehículos (coches, autobuses, camiones, motos y bicicletas) y guarda un registro histórico. No hay servidor: el modelo se descarga una vez y la inferencia se hace en tu dispositivo, así que ninguna imagen sale de tu navegador.

## Funciones

- **Mapa Leaflet** con cámaras de tráfico oficiales de Delaware, Honolulu, California y Lyon (Francia), situadas en las coordenadas que publica cada organismo. La mayoría son 1080p. El icono del marcador indica el tipo de cámara: vídeo en directo (EE. UU.) o una foto que se renueva cada minuto (Lyon, que cubre la mañana europea, cuando en EE. UU. es de noche).
- **Cámaras elegidas según el modo**: el modo Personas usa calles peatonales (centros urbanos, un campus universitario, Waikiki y Chinatown), y el modo Vehículos añade avenidas y autopistas.
- **Dos modos**, Personas y Vehículos (con recuento por tipo de vehículo), que comparten un mismo modelo: el `yolo11s` oficial de Ultralytics (COCO) con pesos FP16, de 18 MB. En los clips de demo encontró muchas más motos pequeñas y lejanas que `yolov8n`, `yolo11n` o `yolov8s`, con la mitad de tamaño que `yolov8s`. Las motos y las bicicletas usan un umbral de confianza más bajo porque suelen verse pequeñas.
- **Inferencia en el navegador** con [ONNX Runtime Web](https://onnxruntime.ai/docs/tutorials/web/): WebGPU si está disponible y, si no, WebAssembly, dentro de un Web Worker para que la interfaz nunca se bloquee.
- **Botón Demo**: reproduce una grabación de peatones o de tráfico (según el modo) para cuando las cámaras tienen poca actividad. El clip solo se descarga al pedirlo.
- **Gestión de cámaras caídas**: mientras se reconecta aparece una rueda de carga y, si la cámara sigue sin responder, se muestra un aviso sobre su última imagen y se vuelve a probar el directo cada minuto.
- **Español e inglés**: la interfaz sigue el idioma del dispositivo, y un botón en la cabecera permite cambiarlo a mano.
- **Registro de tráfico**: recuento por minuto de los vehículos o personas que pasan por cada cámara, guardado 7 días en IndexedDB, con un resumen por cámara, una gráfica del perfil horario y exportación a CSV lista para Excel. Los datos no salen de tu navegador. Más detalles en [Qué dicen los datos](#qué-dicen-los-datos).

## Qué dicen los datos

UrbanEye no se limita a dibujar cajas: convierte cada cámara en un contador de tráfico. Cada minuto registra tres medidas:

- **Contados**: cuántos vehículos o personas distintos han pasado. El seguimiento sigue a cada objeto entre fotogramas y lo cuenta una sola vez, así que un coche parado en un semáforo cuenta una vez, no en cada fotograma.
- **En imagen**: cuántos se veían a la vez, de media y como máximo. Indica lo cargada que está la calle.
- **Tiempo observado**: cuánto tiempo se ha analizado realmente la cámara. Con lo contado y el tiempo observado, el registro da una **estimación por hora** (412 contados en 6 min ≈ 4120/h), para poder comparar cámaras y franjas horarias aunque se hayan observado durante tiempos distintos.

Con esas medidas, el registro responde a preguntas como estas:

| Pregunta | Dónde mirarlo |
|---|---|
| ¿Qué calle tiene más tráfico? | Tarjetas *Por cámara*: vehículos contados y estimación por hora |
| ¿Cuál es la hora punta allí? | Columna *Hora punta* y gráfica del perfil horario, en la **hora local** de cada cámara (las 8:00 en Honolulu son las 8:00 de Honolulu) |
| ¿Qué tipo de tráfico es? | Desglose por tipo: coches, camiones, autobuses, motos y bicicletas |
| ¿Circula o está atascado? | Muchos en imagen y pocos contados indica vehículos parados; pocos de ambos, una calle vacía |
| ¿Cómo cambia de un día a otro? | Tabla *Detalle por hora*, o el CSV |

El CSV tiene una fila por minuto, con columnas legibles: fecha y hora locales, día de la semana, cámara, segundos observados, vehículos contados (en total y por tipo), vehículos en imagen (media y máximo), y al final el ID de la cámara, la hora UTC y las coordenadas. Se abre directamente en Excel en el idioma de la interfaz (en español, separado por punto y coma y con decimales con coma, como espera el Excel en español; en inglés, separado por comas) y está listo para tablas dinámicas, paneles o para cargarlo en una base de datos.

**De demo de portfolio a sistema de monitorización.** En esta versión, que funciona solo en el navegador, una cámara se analiza mientras alguien la tiene abierta, así que la cobertura depende del visitante. El mismo sistema ejecutándose de forma desatendida en un servidor o en un dispositivo en el borde, con un proceso por cámara, vigilaría todas las cámaras las 24 horas y convertiría el registro en estadísticas de tráfico continuas: patrones diarios y semanales por calle, comparaciones del antes y el después cuando cambia un cruce, o alertas cuando una vía se llena de forma inesperada. Como el modelo solo produce recuentos, no hace falta guardar ninguna grabación.

## Cómo funciona

```
Cámara HLS (HTTPS + CORS) ─► hls.js ─► <video> ─► createImageBitmap
                                                       │
                    Web Worker: letterbox 640×640 ─► YOLO11 (ONNX Runtime Web)
                                                       │
                       decodificación [1,84,8400] + NMS ─► cajas
                                                       │
                <canvas> con detecciones · contador · color del mapa · IndexedDB
```

Un navegador solo puede leer los fotogramas de una cámara alojada en otro dominio si se sirve por **HTTPS** y envía la cabecera **`Access-Control-Allow-Origin`**. La mayoría de las cámaras IP públicas no cumplen ninguno de los dos requisitos, así que las cámaras de UrbanEye se eligieron entre las que sí. `npm run check-cameras` comprueba que siguen en directo y que siguen cumpliendo ambos.

El preprocesado y el posprocesado (letterbox, decodificación de la salida y NMS) reproducen los de Ultralytics. Sobre la misma imagen, dan las mismas cajas, clases y puntuaciones que `ultralytics` en Python.

## Ejecutar en local

```bash
npm install
npm run dev   # http://localhost:5173
```

## Limitaciones

- Fuera de EE. UU., las administraciones públicas solo publican imágenes fijas, no vídeo (sobre todo por privacidad), así que las cámaras europeas son fotos que se renuevan cada minuto.
- Las cámaras públicas se caen o cambian sin previo aviso.
- Los recuentos son aproximados: un objeto que queda tapado un rato (por ejemplo, detrás de un autobús) y reaparece puede contarse dos veces, y uno muy rápido puede no contarse. Es lo bastante preciso para comparar calles y horas, pero no es un censo exacto. Las cámaras de foto (Lyon) solo dan cuántos hay en imagen, porque no hay continuidad entre una foto y la siguiente.
- En navegadores o dispositivos sin WebGPU, la inferencia pasa a WebAssembly. Ahí el modelo tarda alrededor de 1 s por fotograma: el vídeo sigue fluido, pero las cajas se actualizan más despacio.
- WebAssembly funciona con un solo hilo, porque usar varios hilos exige cabeceras de aislamiento entre orígenes (COOP/COEP) que GitHub Pages no permite configurar.

## Historia del proyecto

UrbanEye nació como parte de un proyecto mío anterior y más grande: un entorno Docker con dos aplicaciones de tareas en Django (PostgreSQL y MongoDB), un chat en Flask con Socket.IO y dos detectores con Flask + YOLOv8 que procesaban las cámaras en el servidor. Después reconstruí la parte de detección como una aplicación web independiente que funciona por completo en el navegador. La versión original se conserva en la etiqueta [`original-docker`](../../tree/original-docker).

## Licencia

[AGPL-3.0](LICENSE), la misma licencia que [Ultralytics YOLO](https://github.com/ultralytics/ultralytics), cuyo modelo YOLO11 se usa aquí. Las imágenes de las cámaras pertenecen a sus respectivos organismos: Delaware Department of Transportation (DelDOT), City & County of Honolulu, Hawaii Department of Transportation, Caltrans y Métropole de Lyon (Licence Ouverte).
