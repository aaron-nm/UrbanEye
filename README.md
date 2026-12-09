# UrbanEye 👁

**Real-time people and vehicle detection with YOLOv8 on live public cameras, running entirely in the browser.**

<!-- Add a screenshot or GIF of the app here: ![UrbanEye](docs/demo.gif) -->

Pick a camera on the map and UrbanEye analyses its video in real time: it draws the detections, counts people or vehicles (cars, buses, trucks, motorcycles and bicycles) and keeps a history log. There is no backend: the model is downloaded once and inference runs on your device, so no image ever leaves your browser.

## Features

- **Leaflet map** with official traffic cameras in Delaware, Honolulu and California, placed at the coordinates published by each agency. Most stream in 1080p. Each marker's colour shows the last measured occupancy.
- **Cameras chosen per mode**: people mode uses walkable streets (town centres, a university campus, Waikiki and Chinatown), while vehicle mode adds avenues and freeways.
- **Two modes**, each with its own model:
  - **People** with `yolov8s`, more accurate on small, distant pedestrians.
  - **Vehicles** with `yolov8n`, lighter, with a count per vehicle type.
- **In-browser inference** with [ONNX Runtime Web](https://onnxruntime.ai/docs/tutorials/web/): WebGPU when available, WebAssembly otherwise, inside a Web Worker so the UI never blocks.
- **Unreachable cameras are handled**: a notice appears in the corner and the live stream is retried every minute. Support for analysing a local fallback clip meanwhile is built in; the clips will be added soon.
- **IndexedDB log**: per-minute averages and peaks for each camera over 7 days, with a chart, a table and CSV export. The data stays in your browser.

## How it works

```
HLS camera (HTTPS + CORS) ─► hls.js ─► <video> ─► createImageBitmap
                                                       │
                    Web Worker: 640×640 letterbox ─► YOLOv8 (ONNX Runtime Web)
                                                       │
                           decode [1,84,8400] + NMS ─► boxes
                                                       │
                <canvas> with detections · counter · map colour · IndexedDB
```

A browser can only read the frames of a camera hosted on another domain if it is served over **HTTPS** and sends an **`Access-Control-Allow-Origin`** header. Most public IP cameras meet neither requirement, so UrbanEye's cameras were chosen among those that do. `npm run check-cameras` verifies that they are still live and still meet both.

Pre- and post-processing (letterbox, output decoding and NMS) reproduce Ultralytics' pipeline. On the same image, they return the same boxes, classes and scores as `ultralytics` in Python.

## Run locally

```bash
npm install
npm run dev   # http://localhost:5173
```

## Limitations

- The cameras are in the US: during the European daytime it is night there, with far fewer people and vehicles to detect.
- Public cameras go down or change without notice.
- On browsers or devices without WebGPU, inference falls back to WebAssembly. There, `yolov8s` takes about 1 s per frame: the video stays smooth, but the boxes update more slowly.
- WebAssembly runs on a single thread, because multi-threading requires cross-origin isolation headers (COOP/COEP) that GitHub Pages cannot set.

## Project history

UrbanEye started as part of an older, larger project of mine: a Docker setup with two Django task apps (PostgreSQL and MongoDB), a Flask chat with Socket.IO and two Flask + YOLOv8 detectors that processed the cameras on the server. I have since rebuilt the detection part as a standalone web app that runs entirely in the browser. The original version is preserved in the [`original-docker`](../../tree/original-docker) tag.

## License

[AGPL-3.0](LICENSE), the same license as [Ultralytics YOLOv8](https://github.com/ultralytics/ultralytics), whose models are used here. Camera footage belongs to its respective agencies: Delaware Department of Transportation (DelDOT), City & County of Honolulu, Hawaii Department of Transportation and Caltrans.
