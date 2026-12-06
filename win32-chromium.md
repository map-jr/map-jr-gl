### win32-chromium (chromium 159.0.8154.6)

win32 10.0.26100 x64, AMD EPYC 9V74 80-Core Processor                

GPU: ANGLE (Microsoft, Microsoft Basic Render Driver (0x0000008C) Direct3D11 vs_5_0 ps_5_0, D3D11) · secure context: yes · screen pixel ratio 1 · map-jr-gl 0.12.0, commit unknown · MapLibre GL JS 6.20.0 · AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/159.0.8154.6 Safari/537.36

Runs of the page: 2 in 15 min.

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 913 ms | 669–1156 | 2 |
| Load to idle | MapLibre GL JS | First frame | 129 ms | 71–188 | 2 |
| Load to idle | MapLibre GL JS | load event | 821 ms | 591–1051 | 2 |
| Load to idle | This library, main thread | Load to idle | 642 ms | 629–655 | 2 |
| Load to idle | This library, main thread | First frame | 80 ms | 74–86 | 2 |
| Load to idle | This library, main thread | load event | 642 ms | 628–655 | 2 |
| Load to idle | This library, worker | Load to idle | 532 ms | 530–534 | 2 |
| Load to idle | This library, worker | First frame | 56 ms | 56–57 | 2 |
| Load to idle | This library, worker | load event | 532 ms | 530–534 | 2 |
| 3D terrain | MapLibre GL JS | Load to idle | 5041 ms | 4079–6004 | 2 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 9.2 fps | 7.9–10.6 | 2 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 69.4 ms | 61.8–76.9 | 2 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 249.1 ms | 218.1–280.2 | 2 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 555 ms | 554–555 | 2 |
| 3D terrain | This library, main thread | Load to idle | 2840 ms | 2812–2867 | 2 |
| 3D terrain | This library, main thread | Pan: frames per second | 12.2 fps | 12.1–12.2 | 2 |
| 3D terrain | This library, main thread | Pan: median frame gap | 48.2 ms | 45.7–50.8 | 2 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 146.7 ms | 130.7–162.8 | 2 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 877 ms | 817–936 | 2 |
| 3D terrain | This library, worker | Load to idle | 3688 ms | 3485–3891 | 2 |
| 3D terrain | This library, worker | Pan: frames per second | 11.6 fps | 11.1–12.1 | 2 |
| 3D terrain | This library, worker | Pan: median frame gap | 46.9 ms | 45.5–48.2 | 2 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 220.1 ms | 203.8–236.4 | 2 |
| 3D terrain | This library, worker | Pan: worst frame gap | 558 ms | 552–563 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 1413 ms | 1399–1427 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 26.5 fps | 25.6–27.3 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 29.0 ms | 27.3–30.8 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 51.1 ms | 50.5–51.7 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 301 ms | 296–306 | 2 |
| Pitch 85 with sky | This library, main thread | Load to idle | 1199 ms | 1102–1296 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 19.7 fps | 19.6–19.8 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 36.2 ms | 34.5–37.8 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 72.1 ms | 71.4–72.8 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 402 ms | 389–416 | 2 |
| Pitch 85 with sky | This library, worker | Load to idle | 1060 ms | 973–1147 | 2 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 19.8 fps | 19.6–20.0 | 2 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 36.2 ms | 36.2–36.3 | 2 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 94.0 ms | 83.2–104.8 | 2 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 314 ms | 261–367 | 2 |
| Globe | MapLibre GL JS | Load to idle | 1930 ms | 1575–2286 | 2 |
| Globe | MapLibre GL JS | Turn: frames per second | 24.5 fps | 24.3–24.8 | 2 |
| Globe | MapLibre GL JS | Turn: median frame gap | 40.6 ms | 40.2–40.9 | 2 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 55.1 ms | 54.3–55.9 | 2 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 87 ms | 70–104 | 2 |
| Globe | This library, main thread | Load to idle | 813 ms | 754–871 | 2 |
| Globe | This library, main thread | Turn: frames per second | 60.1 fps | 60.1–60.2 | 2 |
| Globe | This library, main thread | Turn: median frame gap | 16.6 ms | 16.6–16.7 | 2 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 17.5 ms | 17.4–17.6 | 2 |
| Globe | This library, main thread | Turn: worst frame gap | 22 ms | 20–24 | 2 |
| Globe | This library, worker | Load to idle | 416 ms | 416–416 | 2 |
| Globe | This library, worker | Turn: frames per second | 60.1 fps | 60.1–60.1 | 2 |
| Globe | This library, worker | Turn: median frame gap | 16.7 ms | 16.7–16.8 | 2 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 17.5 ms | 17.3–17.6 | 2 |
| Globe | This library, worker | Turn: worst frame gap | 23 ms | 22–25 | 2 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 20.7 fps | 20.3–21.0 | 2 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 43.7 ms | 43.0–44.4 | 2 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 74.4 ms | 72.1–76.7 | 2 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 114 ms | 96–132 | 2 |
| Camera | MapLibre GL JS | Pan: frames per second | 24.8 fps | 24.6–24.9 | 2 |
| Camera | MapLibre GL JS | Pan: median frame gap | 35.5 ms | 34.7–36.2 | 2 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 63.4 ms | 56.8–70.0 | 2 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 140 ms | 102–178 | 2 |
| Camera | MapLibre GL JS | Rotation: frames per second | 17.5 fps | 17.5–17.5 | 2 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 44.5 ms | 44.0–44.9 | 2 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 81.3 ms | 78.9–83.6 | 2 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 265 ms | 200–330 | 2 |
| Camera | MapLibre GL JS | Zoom: frames per second | 37.5 fps | 37.4–37.7 | 2 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 22.6 ms | 22.1–23.2 | 2 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 41.9 ms | 40.8–42.9 | 2 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 105 ms | 87–123 | 2 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 928 ms | 738–1118 | 2 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera | This library, main thread | Static repaint: frames per second | 22.1 fps | 21.5–22.7 | 2 |
| Camera | This library, main thread | Static repaint: median frame gap | 45.2 ms | 45.2–45.3 | 2 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 60.5 ms | 57.6–63.5 | 2 |
| Camera | This library, main thread | Static repaint: worst frame gap | 88 ms | 78–98 | 2 |
| Camera | This library, main thread | Pan: frames per second | 16.3 fps | 15.4–17.3 | 2 |
| Camera | This library, main thread | Pan: median frame gap | 46.0 ms | 44.8–47.1 | 2 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 94.1 ms | 68.1–120.1 | 2 |
| Camera | This library, main thread | Pan: worst frame gap | 554 ms | 534–574 | 2 |
| Camera | This library, main thread | Rotation: frames per second | 17.6 fps | 17.2–18.0 | 2 |
| Camera | This library, main thread | Rotation: median frame gap | 52.3 ms | 50.3–54.4 | 2 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 85.0 ms | 84.1–86.0 | 2 |
| Camera | This library, main thread | Rotation: worst frame gap | 131 ms | 104–158 | 2 |
| Camera | This library, main thread | Zoom: frames per second | 32.9 fps | 32.6–33.3 | 2 |
| Camera | This library, main thread | Zoom: median frame gap | 22.9 ms | 21.9–23.8 | 2 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 54.0 ms | 50.6–57.5 | 2 |
| Camera | This library, main thread | Zoom: worst frame gap | 135 ms | 104–166 | 2 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 653 ms | 421–885 | 2 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera | This library, worker | Static repaint: frames per second | 18.7 fps | 18.6–18.7 | 2 |
| Camera | This library, worker | Static repaint: median frame gap | 51.5 ms | 50.9–52.0 | 2 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 71.0 ms | 69.1–72.9 | 2 |
| Camera | This library, worker | Static repaint: worst frame gap | 99 ms | 85–113 | 2 |
| Camera | This library, worker | Pan: frames per second | 20.4 fps | 20.3–20.4 | 2 |
| Camera | This library, worker | Pan: median frame gap | 47.0 ms | 46.3–47.8 | 2 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 69.0 ms | 66.3–71.7 | 2 |
| Camera | This library, worker | Pan: worst frame gap | 150 ms | 82–218 | 2 |
| Camera | This library, worker | Rotation: frames per second | 17.8 fps | 17.6–18.0 | 2 |
| Camera | This library, worker | Rotation: median frame gap | 46.1 ms | 41.2–51.0 | 2 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 97.1 ms | 90.6–103.6 | 2 |
| Camera | This library, worker | Rotation: worst frame gap | 424 ms | 319–529 | 2 |
| Camera | This library, worker | Zoom: frames per second | 33.8 fps | 31.9–35.7 | 2 |
| Camera | This library, worker | Zoom: median frame gap | 22.8 ms | 21.5–24.0 | 2 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 42.6 ms | 41.5–43.7 | 2 |
| Camera | This library, worker | Zoom: worst frame gap | 224 ms | 161–286 | 2 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 15.0 fps | 15.0–15.1 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 56.4 ms | 54.9–57.9 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 114.5 ms | 98.5–130.4 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 317 ms | 243–391 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 16.0 fps | 14.9–17.1 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 57.6 ms | 50.7–64.4 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 107.4 ms | 107.2–107.7 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 140 ms | 121–160 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 13.2 fps | 12.9–13.5 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 64.8 ms | 61.1–68.5 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 100.5 ms | 96.1–104.9 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 309 ms | 222–397 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 20.8 fps | 20.2–21.3 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 37.1 ms | 36.7–37.4 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 71.6 ms | 71.5–71.8 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 306 ms | 159–452 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 1691 ms | 1500–1882 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 16.4 fps | 16.2–16.7 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 59.8 ms | 57.9–61.8 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 100.1 ms | 87.9–112.2 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 126 ms | 122–130 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 8.5 fps | 8.1–8.9 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 76.7 ms | 69.3–84.1 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 164.2 ms | 145.4–183.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 826 ms | 794–858 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 11.6 fps | 11.2–12.1 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 85.1 ms | 80.3–89.9 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 137.1 ms | 116.8–157.5 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 204 ms | 190–219 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 21.6 fps | 21.5–21.7 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 41.8 ms | 39.3–44.4 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 72.3 ms | 71.2–73.4 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 157 ms | 133–182 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 714 ms | 642–786 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 13.9 fps | 11.5–16.3 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 66.5 ms | 49.7–83.4 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 102.3 ms | 98.3–106.3 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 302 ms | 231–373 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 13.0 fps | 12.8–13.2 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 75.8 ms | 73.4–78.3 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 116.1 ms | 104.7–127.4 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 146 ms | 132–160 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 11.5 fps | 11.1–12.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 74.6 ms | 70.0–79.2 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 168.2 ms | 113.2–223.2 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 398 ms | 387–408 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 22.6 fps | 22.3–23.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 39.5 ms | 38.4–40.6 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 67.2 ms | 59.6–74.7 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 129 ms | 125–133 | 2 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 12.7 fps | 12.3–13.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 73.4 ms | 67.6–79.1 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 139.8 ms | 116.5–163.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 182 ms | 148–216 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 7.9 fps | 6.5–9.3 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 99.0 ms | 95.4–102.5 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 246.6 ms | 182.2–311.1 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 530 ms | 310–750 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 8.6 fps | 8.1–9.1 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 95.9 ms | 83.2–108.6 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 163.2 ms | 150.8–175.7 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 469 ms | 382–555 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 11.7 fps | 10.9–12.4 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 61.0 ms | 59.9–62.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 141.3 ms | 136.7–146.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 539 ms | 493–584 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 509 ms | 402–616 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 13.0 fps | 13.0–13.1 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 70.1 ms | 64.6–75.5 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 124.2 ms | 122.4–126.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 172 ms | 172–172 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 5.4 fps | 4.8–6.1 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 96.8 ms | 76.4–117.2 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 514.1 ms | 401.7–626.5 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 663 ms | 438–888 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 10.5 fps | 9.9–11.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 92.3 ms | 89.6–95.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 139.9 ms | 128.9–150.9 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 229 ms | 173–285 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 14.7 fps | 14.4–15.1 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 69.0 ms | 61.8–76.1 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 114.7 ms | 113.0–116.4 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 130 ms | 122–137 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 563 ms | 323–803 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 13.8 fps | 13.3–14.4 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 68.5 ms | 66.0–71.1 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 115.3 ms | 109.6–121.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 182 ms | 169–194 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 7.7 fps | 4.5–11.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 39.0 ms | 0.2–77.8 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 496.2 ms | 275.1–717.4 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 745 ms | 714–777 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 8.6 fps | 8.2–9.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 87.9 ms | 64.7–111.2 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 252.2 ms | 232.7–271.7 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 618 ms | 594–642 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 16.7 fps | 13.6–19.8 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 29.7 ms | 0.1–59.4 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 128.6 ms | 113.6–143.6 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 389 ms | 353–424 | 2 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| 1,000 markers | MapLibre GL JS | Add the markers | 92 ms | 86–97 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 18.0 fps | 17.9–18.1 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 72.8 ms | 70.8–74.7 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 99 ms | 85–112 | 2 |
| 1,000 markers | This library, main thread | Add the markers | 21 ms | 20–22 | 2 |
| 1,000 markers | This library, main thread | Pan: frames per second | 34.0 fps | 33.7–34.3 | 2 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 49.9 ms | 49.0–50.8 | 2 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 150 ms | 124–175 | 2 |
| 1,000 markers | This library, worker | Add the markers | 10 ms | 10–10 | 2 |
| 1,000 markers | This library, worker | Pan: frames per second | 40.3 fps | 40.2–40.4 | 2 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 44.5 ms | 43.6–45.5 | 2 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 211 ms | 94–328 | 2 |
| 10,000 markers | MapLibre GL JS | Add the markers | 319 ms | 278–359 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 2.8 fps | 2.7–2.9 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 480.6 ms | 465.8–495.3 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 527 ms | 475–579 | 2 |
| 10,000 markers | This library, main thread | Add the markers | 10 ms | 10–11 | 2 |
| 10,000 markers | This library, main thread | Pan: frames per second | 36.9 fps | 36.0–37.7 | 2 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 44.4 ms | 41.5–47.3 | 2 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 126 ms | 93–159 | 2 |
| 10,000 markers | This library, worker | Add the markers | 12 ms | 7–16 | 2 |
| 10,000 markers | This library, worker | Pan: frames per second | 39.8 fps | 39.8–39.9 | 2 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 47.7 ms | 46.4–49.0 | 2 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 78 ms | 76–81 | 2 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 624 ms | 601–648 | 2 |
| GeoJSON setData | MapLibre GL JS | Frames per second during the updates | 16.2 fps | 15.6–16.8 | 2 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 50.2 /s | 50.0–50.4 | 2 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 112 ms | 109–116 | 2 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 650 ms | 625–675 | 2 |
| GeoJSON setData | This library, main thread | addSource to idle | 461 ms | 318–604 | 2 |
| GeoJSON setData | This library, main thread | Frames per second during the updates | 15.7 fps | 15.4–16.0 | 2 |
| GeoJSON setData | This library, main thread | setData calls per second | 53.5 /s | 53.3–53.8 | 2 |
| GeoJSON setData | This library, main thread | Worst frame gap | 128 ms | 100–157 | 2 |
| GeoJSON setData | This library, main thread | Last setData to idle | 911 ms | 895–927 | 2 |
| GeoJSON setData | This library, worker | addSource to idle | 915 ms | 850–980 | 2 |
| GeoJSON setData | This library, worker | Frames per second during the updates | 16.5 fps | 16.4–16.6 | 2 |
| GeoJSON setData | This library, worker | setData calls per second | 58.5 /s | 58.3–58.8 | 2 |
| GeoJSON setData | This library, worker | Worst frame gap | 104 ms | 101–108 | 2 |
| GeoJSON setData | This library, worker | Last setData to idle | 1154 ms | 1022–1285 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 5225 ms | 5214–5236 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 5.4 ms | 0.6–10.2 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 372 ms | 354–389 | 2 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 1477 ms | 1414–1540 | 2 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 89 ms | 51–126 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 6138 ms | 6085–6192 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 0.8 ms | 0.2–1.3 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 382 ms | 361–403 | 2 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 2069 ms | 1888–2249 | 2 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 54 ms | 13–96 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 3558 ms | 3026–4090 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 0.2 ms | 0.2–0.2 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 530 ms | 395–665 | 2 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 1647 ms | 1422–1871 | 2 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 128 ms | 92–165 | 2 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 848 ms | 716–980 | 2 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 24702 ms | 24336–25068 | 2 |
| Images | MapLibre GL JS | Frames per second during the updates | 20.3 fps | 20.0–20.6 | 2 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 122 ms | 107–137 | 2 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 3.7 ms | 0.7–6.7 | 2 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 70 ms | 70–71 | 2 |
| Images | This library, main thread | addImage and the icon layer: to idle | 780 ms | 660–900 | 2 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 27707 ms | 27459–27956 | 2 |
| Images | This library, main thread | Frames per second during the updates | 18.1 fps | 17.9–18.2 | 2 |
| Images | This library, main thread | Worst frame gap during the updates | 200 ms | 170–230 | 2 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 5.8 ms | 4.3–7.2 | 2 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 41 ms | 28–54 | 2 |
| Images | This library, worker | addImage and the icon layer: to idle | 910 ms | 609–1211 | 2 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 12332 ms | 11041–13624 | 2 |
| Images | This library, worker | Frames per second during the updates | 18.0 fps | 17.9–18.1 | 2 |
| Images | This library, worker | Worst frame gap during the updates | 263 ms | 218–309 | 2 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 6.2 ms | 1.4–11.0 | 2 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 101 ms | 61–141 | 2 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 765 ms | 728–803 | 2 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 66.3 ms | 58.2–74.3 | 2 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -2 | -2–-2 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 1137 ms | 1033–1240 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 18.7 fps | 18.4–18.9 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 123 ms | 107–138 | 2 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 553 ms | 507–600 | 2 |
| Lifecycle | This library, main thread | remove(), median of 8 | 43.4 ms | 41.0–45.9 | 2 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 | 0–0 | 2 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 1198 ms | 1008–1389 | 2 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 15.9 fps | 15.4–16.4 | 2 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 125 ms | 104–146 | 2 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 646 ms | 638–653 | 2 |
| Lifecycle | This library, worker | remove(), median of 8 | 0.2 ms | 0.2–0.3 | 2 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -2 | -2–-2 | 2 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 1434 ms | 1383–1485 | 2 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 16.5 fps | 15.1–17.8 | 2 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 301 ms | 214–388 | 2 |
| Cold start | MapLibre GL JS | First tile request | 411 ms | 406–452 | 5 |
| Cold start | MapLibre GL JS | First frame | 305 ms | 298–333 | 5 |
| Cold start | MapLibre GL JS | Idle | 1201 ms | 1110–1247 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 7 | 7–7 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, main thread | First tile request | 414 ms | 400–429 | 5 |
| Cold start | This library, main thread | First frame | 424 ms | 410–439 | 5 |
| Cold start | This library, main thread | Idle | 1112 ms | 1061–1138 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 30 | 30–30 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, worker | First tile request | 438 ms | 409–457 | 5 |
| Cold start | This library, worker | First frame | 451 ms | 421–470 | 5 |
| Cold start | This library, worker | Idle | 1198 ms | 1114–1231 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 15 | 15–15 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
