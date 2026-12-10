# UrbanEye 👁

**Real-time people and vehicle detection with YOLO11 on live public cameras, running entirely in the browser.**

<!-- Add a screenshot or GIF of the app here: ![UrbanEye](docs/demo.gif) -->

Pick a camera on the map and UrbanEye analyses its video in real time: it draws the detections, counts people or vehicles (cars, buses, trucks, motorcycles and bicycles) and keeps a history log. There is no backend: the model is downloaded once and inference runs on your device, so no image ever leaves your browser.

## Features

- **Leaflet map** with official traffic cameras in Delaware, Honolulu, California and Lyon (France), placed at the coordinates published by each agency. Most are 1080p. The marker icon shows the camera type: live video (US) or a photo refreshed every minute (Lyon, which covers the European morning, when it is night in the US).
- **Cameras chosen per mode**: people mode uses walkable streets (town centres, a university campus, Waikiki and Chinatown), while vehicle mode adds avenues and freeways.
- **Two modes**, people and vehicles (with a count per vehicle type), sharing one model: the official Ultralytics `yolo11s` (COCO) with FP16 weights, 18 MB. In the demo clips it found far more small, distant motorcycles than `yolov8n`, `yolo11n` or `yolov8s`, at half the size of `yolov8s`. Motorcycles and bicycles use a lower confidence threshold because they usually appear small.
- **In-browser inference** with [ONNX Runtime Web](https://onnxruntime.ai/docs/tutorials/web/): WebGPU when available, WebAssembly otherwise, inside a Web Worker so the UI never blocks.
- **Demo button**: plays a recorded clip of pedestrians or traffic (depending on the mode), for when the cameras show little activity. The clip is only downloaded when requested.
- **Unreachable cameras are handled**: a spinner appears while reconnecting, and if a camera stays down the same demo clip is analysed instead, with a notice, while the live stream is retried every minute.
- **IndexedDB log**: per-minute averages and peaks for each camera over 7 days, with a chart, a table and CSV export. The data stays in your browser.

## How it works

```
HLS camera (HTTPS + CORS) ─► hls.js ─► <video> ─► createImageBitmap
                                                       │
                    Web Worker: 640×640 letterbox ─► YOLO11 (ONNX Runtime Web)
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

- Outside the US, public authorities only publish still images, not video (mostly for privacy reasons), so the European cameras are photos refreshed every minute.
- Public cameras go down or change without notice.
- On browsers or devices without WebGPU, inference falls back to WebAssembly. There, the model takes about 1 s per frame: the video stays smooth, but the boxes update more slowly.
- WebAssembly runs on a single thread, because multi-threading requires cross-origin isolation headers (COOP/COEP) that GitHub Pages cannot set.

## Project history

UrbanEye started as part of an older, larger project of mine: a Docker setup with two Django task apps (PostgreSQL and MongoDB), a Flask chat with Socket.IO and two Flask + YOLOv8 detectors that processed the cameras on the server. I have since rebuilt the detection part as a standalone web app that runs entirely in the browser. The original version is preserved in the [`original-docker`](../../tree/original-docker) tag.

## License

[AGPL-3.0](LICENSE), the same license as [Ultralytics YOLO](https://github.com/ultralytics/ultralytics), whose YOLO11 model is used here. Camera footage belongs to its respective agencies: Delaware Department of Transportation (DelDOT), City & County of Honolulu, Hawaii Department of Transportation, Caltrans and Métropole de Lyon (Licence Ouverte).
