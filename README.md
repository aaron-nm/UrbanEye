<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="public/logo.svg">
  <img src="docs/logo-icono.svg" alt="UrbanEye logo" width="130">
</picture>

# UrbanEye

**Turn public traffic cameras into live, private traffic counters, right in your browser.**

[![Live demo](https://img.shields.io/badge/▶_Live_demo-aaron--nm.github.io%2FUrbanEye-3fb950?style=for-the-badge)](https://aaron-nm.github.io/UrbanEye/)

![YOLO11](https://img.shields.io/badge/YOLO11-ONNX_Runtime_Web-0f1115?style=flat-square) ![WebGPU](https://img.shields.io/badge/WebGPU-WASM_fallback-0f1115?style=flat-square) ![No backend](https://img.shields.io/badge/backend-none-0f1115?style=flat-square) [![License: AGPL-3.0](https://img.shields.io/badge/license-AGPL--3.0-0f1115?style=flat-square)](LICENSE)

**English** | [Español](README.es.md)

</div>

![UrbanEye: map of public cameras and a Lyon camera analysed live](docs/app-en.jpg)

## Why UrbanEye

Knowing how many vehicles or people use a street usually means installing sensors in the road, paying for manual counts or sending video to a server to be processed. Meanwhile, thousands of public traffic cameras are already filming those streets.

UrbanEye puts them to work. Pick a camera on the map and a YOLO11 model detects and tracks every vehicle or pedestrian in real time, counts each one once and keeps a per-minute log you can explore or export. Everything runs on your own device: there is no server, nothing to install and no image ever leaves the browser.

## Highlights

- **Live detection on real cameras.** 28 official cameras in Delaware, Honolulu, California and Lyon, with people and vehicle modes and a count per type: cars, trucks, buses, motorcycles and bicycles.
- **A traffic counter, not just boxes.** A tracker follows each object across frames, so a car waiting at a red light is counted once, not on every frame. The log turns that into counts, an estimate per hour and the peak hour of each camera.
- **Private by design.** Inference runs in a Web Worker on your device, with WebGPU when available and WebAssembly otherwise. Only counts are stored, and only in your browser.
- **Zero infrastructure.** A static site on GitHub Pages. The 18 MB model is downloaded once and cached.
- **Works on a phone.** The layout adapts to small screens, and detection runs on the phone itself.
- **English and Spanish.** The interface follows the device language and switches instantly, without reloading or interrupting the camera.

![Recorded demo clip: 20 vehicles detected and classified by type](docs/demo-en.jpg)

## What the data tells you

Every minute, for each camera, UrbanEye logs:

- **Counted**: how many distinct vehicles or people went past.
- **In view**: how many could be seen at the same time, on average and at peak.
- **Observed time**: how long the camera was actually analysed. Combined with the count, it gives an **estimate per hour** (412 counted in 6 min ≈ 4120/h), so streets and hours watched for different lengths of time can be compared fairly.

That is enough to answer practical questions:

| Question | Where to look |
|---|---|
| Which street is busiest? | *Per camera* cards: vehicles counted and estimate per hour |
| When is rush hour there? | Peak hour and the hourly chart, in each camera's **local time** (8 am in Honolulu means 8 am in Honolulu) |
| What kind of traffic is it? | Breakdown by type, also in the tooltip of each bar of the chart |
| Is it flowing or congested? | Many in view with few counted means vehicles standing still; few of both, an empty street |
| How does it change from day to day? | *Hourly detail* table, or the CSV |

The **CSV export** has one row per minute with readable columns (date, local time, weekday, camera, seconds observed, vehicles counted in total and by type, vehicles in view) and the camera ID, UTC time and coordinates at the end. It opens directly in Excel in the interface language and is ready for pivot tables, dashboards or a database.

## Where it can go

The browser version analyses a camera while someone has it open. The same pipeline running unattended on a server or an edge device, with one process per camera, becomes a continuous monitoring system:

- **Mobility studies**: daily and weekly traffic patterns for each street, by vehicle type.
- **Before-and-after comparisons**: measure the effect of a new junction, a cycle lane or roadworks.
- **Footfall**: pedestrian counts in shopping streets, campuses or events.
- **Alerts**: notice when a road fills up unexpectedly.

Because the model only produces counts, no footage needs to be stored, which keeps the system simple and respectful of privacy.

## How it works

```
HLS camera (HTTPS + CORS) ─► hls.js ─► <video> ─► createImageBitmap
                                                       │
                    Web Worker: 640×640 letterbox ─► YOLO11 (ONNX Runtime Web)
                                                       │
                           decode [1,84,8400] + NMS ─► boxes ─► tracker
                                                       │
                <canvas> with detections · counter · map colour · IndexedDB log
```

- **Model**: the official Ultralytics `yolo11s` (COCO) with FP16 weights, 18 MB. In the demo clips it found far more small, distant motorcycles than `yolov8n`, `yolo11n` or `yolov8s`, at half the size of `yolov8s`. Motorcycles and bicycles use a lower confidence threshold because they usually appear small.
- **Faithful pre- and post-processing**: letterbox, output decoding and NMS reproduce the Ultralytics pipeline. On the same image they return the same boxes, classes and scores as `ultralytics` in Python.
- **Camera selection**: a browser can only read the frames of a camera hosted on another domain if it is served over **HTTPS** and sends an **`Access-Control-Allow-Origin`** header. Most public cameras meet neither requirement, so UrbanEye's were chosen among those that do. `npm run check-cameras` verifies that they are still live and compliant.
- **Resilience**: a spinner appears while a camera reconnects, and if it stays down a warning is shown over its last image while the live stream is retried every minute.

| Part | Technology |
|---|---|
| Build | Vite, plain JavaScript (no framework) |
| Inference | ONNX Runtime Web (WebGPU, WebAssembly) in a Web Worker |
| Video | hls.js |
| Map | Leaflet + OpenStreetMap |
| Log | IndexedDB, 7-day retention |

<p align="center"><img src="docs/movil-en.jpg" alt="UrbanEye on a phone" width="300"></p>

## Run locally

```bash
npm install
npm run dev            # http://localhost:5173
npm run build          # static site in dist/
npm run check-cameras  # check that every camera is live and sends CORS headers
```

## Limitations

- Outside the US, public authorities only publish still images, not video (mostly for privacy reasons), so the Lyon cameras are photos refreshed every minute. They report how many are in view, but cannot count passes.
- Public cameras go down or change without notice.
- Counts are approximate: an object hidden for a while (behind a bus, for example) can be counted twice, and a very fast one can be missed. Accurate enough to compare streets and hours, but not an exact census.
- Without WebGPU, inference falls back to single-threaded WebAssembly (GitHub Pages cannot set the COOP/COEP headers that multi-threading needs). The model then takes about 1 s per frame: the video stays smooth, but the boxes update more slowly, and people who cross the view in a second or two may not be counted.

## Project history

UrbanEye started as part of an older, larger project of mine: a Docker setup with two Django task apps (PostgreSQL and MongoDB), a Flask chat with Socket.IO and two Flask + YOLOv8 detectors that processed the cameras on the server. I rebuilt the detection part as a standalone web app that runs entirely in the browser. The original version is preserved in the [`original-docker`](../../tree/original-docker) tag.

## License

[AGPL-3.0](LICENSE), the same license as [Ultralytics YOLO](https://github.com/ultralytics/ultralytics), whose YOLO11 model is used here. Camera footage belongs to its respective agencies: Delaware Department of Transportation (DelDOT), City & County of Honolulu, Hawaii Department of Transportation, Caltrans and Métropole de Lyon (Licence Ouverte).
