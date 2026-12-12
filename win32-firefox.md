### win32-firefox (firefox 159.0)

win32 10.0.26100 x64, AMD EPYC 9V45 96-Core Processor                

GPU: ANGLE (Microsoft, Microsoft Basic Render Driver (0x0000008C) Direct3D11 vs_5_0 ps_5_0), or similar · secure context: yes · screen pixel ratio 1 · map-jr-gl 0.13.0, commit unknown · MapLibre GL JS 6.21.0 · Gecko/20100101 Firefox/159.0

Runs of the page: 2 in 13.6 min.

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 921 ms | 899–942 | 2 |
| Load to idle | MapLibre GL JS | First frame | 74 ms | 71–77 | 2 |
| Load to idle | MapLibre GL JS | load event | 874 ms | 866–881 | 2 |
| Load to idle | This library, main thread | Load to idle | 579 ms | 554–603 | 2 |
| Load to idle | This library, main thread | First frame | 306 ms | 305–306 | 2 |
| Load to idle | This library, main thread | load event | 579 ms | 554–603 | 2 |
| Load to idle | This library, worker | Load to idle | 503 ms | 485–520 | 2 |
| Load to idle | This library, worker | First frame | 279 ms | 274–283 | 2 |
| Load to idle | This library, worker | load event | 501 ms | 485–516 | 2 |
| 3D terrain | MapLibre GL JS | Load to idle | 5363 ms | 5325–5401 | 2 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 6.0 fps | 5.0–7.0 | 2 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 123.3 ms | 76.0–170.5 | 2 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 435.5 ms | 324.0–547.0 | 2 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 747 ms | 621–872 | 2 |
| 3D terrain | This library, main thread | Load to idle | 1272 ms | 1170–1373 | 2 |
| 3D terrain | This library, main thread | Pan: frames per second | 14.2 fps | 14.2–14.2 | 2 |
| 3D terrain | This library, main thread | Pan: median frame gap | 65.3 ms | 64.0–66.5 | 2 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 97.0 ms | 94.0–100.0 | 2 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 134 ms | 130–138 | 2 |
| 3D terrain | This library, worker | Load to idle | 1886 ms | 1673–2098 | 2 |
| 3D terrain | This library, worker | Pan: frames per second | 18.4 fps | 18.3–18.5 | 2 |
| 3D terrain | This library, worker | Pan: median frame gap | 38.5 ms | 38.0–39.0 | 2 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 119.5 ms | 112.0–127.0 | 2 |
| 3D terrain | This library, worker | Pan: worst frame gap | 266 ms | 211–321 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 1091 ms | 1069–1113 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 27.2 fps | 26.2–28.1 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 36.0 ms | 35.0–37.0 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 53.0 ms | 52.0–54.0 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 74 ms | 70–77 | 2 |
| Pitch 85 with sky | This library, main thread | Load to idle | 712 ms | 673–751 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 21.8 fps | 21.4–22.1 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 44.5 ms | 44.0–45.0 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 65.5 ms | 65.0–66.0 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 94 ms | 83–104 | 2 |
| Pitch 85 with sky | This library, worker | Load to idle | 679 ms | 661–696 | 2 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 23.8 fps | 23.3–24.2 | 2 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 32.3 ms | 32.0–32.5 | 2 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 77.0 ms | 76.0–78.0 | 2 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 263 ms | 137–388 | 2 |
| Globe | MapLibre GL JS | Load to idle | 2453 ms | 1640–3265 | 2 |
| Globe | MapLibre GL JS | Turn: frames per second | 29.5 fps | 29.2–29.8 | 2 |
| Globe | MapLibre GL JS | Turn: median frame gap | 34.0 ms | 34.0–34.0 | 2 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 36.5 ms | 36.0–37.0 | 2 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 44 ms | 40–48 | 2 |
| Globe | This library, main thread | Load to idle | 835 ms | 771–899 | 2 |
| Globe | This library, main thread | Turn: frames per second | 57.8 fps | 56.6–59.0 | 2 |
| Globe | This library, main thread | Turn: median frame gap | 16.0 ms | 16.0–16.0 | 2 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 23.0 ms | 22.0–24.0 | 2 |
| Globe | This library, main thread | Turn: worst frame gap | 34 ms | 33–35 | 2 |
| Globe | This library, worker | Load to idle | 644 ms | 639–648 | 2 |
| Globe | This library, worker | Turn: frames per second | 54.8 fps | 52.4–57.3 | 2 |
| Globe | This library, worker | Turn: median frame gap | 17.5 ms | 17.0–18.0 | 2 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 24.0 ms | 23.0–25.0 | 2 |
| Globe | This library, worker | Turn: worst frame gap | 31 ms | 31–31 | 2 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 25.0 fps | 24.6–25.4 | 2 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 40.5 ms | 40.0–41.0 | 2 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 43.5 ms | 41.0–46.0 | 2 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 51 ms | 50–51 | 2 |
| Camera | MapLibre GL JS | Pan: frames per second | 28.0 fps | 26.9–29.2 | 2 |
| Camera | MapLibre GL JS | Pan: median frame gap | 33.8 ms | 32.5–35.0 | 2 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 45.0 ms | 43.0–47.0 | 2 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 65 ms | 62–68 | 2 |
| Camera | MapLibre GL JS | Rotation: frames per second | 22.8 fps | 21.7–23.9 | 2 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 44.0 ms | 42.0–46.0 | 2 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 54.0 ms | 52.0–56.0 | 2 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 63 ms | 59–67 | 2 |
| Camera | MapLibre GL JS | Zoom: frames per second | 40.5 fps | 40.4–40.7 | 2 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 23.0 ms | 22.0–24.0 | 2 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 33.5 ms | 33.0–34.0 | 2 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 52 ms | 46–57 | 2 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera | This library, main thread | Static repaint: frames per second | 22.2 fps | 21.9–22.5 | 2 |
| Camera | This library, main thread | Static repaint: median frame gap | 45.5 ms | 45.0–46.0 | 2 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 49.5 ms | 49.0–50.0 | 2 |
| Camera | This library, main thread | Static repaint: worst frame gap | 64 ms | 63–64 | 2 |
| Camera | This library, main thread | Pan: frames per second | 20.7 fps | 20.4–21.1 | 2 |
| Camera | This library, main thread | Pan: median frame gap | 47.0 ms | 47.0–47.0 | 2 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 60.5 ms | 58.0–63.0 | 2 |
| Camera | This library, main thread | Pan: worst frame gap | 93 ms | 92–94 | 2 |
| Camera | This library, main thread | Rotation: frames per second | 20.3 fps | 19.8–20.7 | 2 |
| Camera | This library, main thread | Rotation: median frame gap | 49.0 ms | 48.0–50.0 | 2 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 62.0 ms | 61.0–63.0 | 2 |
| Camera | This library, main thread | Rotation: worst frame gap | 73 ms | 71–74 | 2 |
| Camera | This library, main thread | Zoom: frames per second | 39.9 fps | 38.2–41.7 | 2 |
| Camera | This library, main thread | Zoom: median frame gap | 20.5 ms | 19.0–22.0 | 2 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 41.5 ms | 40.0–43.0 | 2 |
| Camera | This library, main thread | Zoom: worst frame gap | 59 ms | 55–62 | 2 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera | This library, worker | Static repaint: frames per second | 24.5 fps | 22.1–26.9 | 2 |
| Camera | This library, worker | Static repaint: median frame gap | 41.5 ms | 39.0–44.0 | 2 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 62.0 ms | 57.0–67.0 | 2 |
| Camera | This library, worker | Static repaint: worst frame gap | 90 ms | 77–102 | 2 |
| Camera | This library, worker | Pan: frames per second | 18.5 fps | 17.5–19.5 | 2 |
| Camera | This library, worker | Pan: median frame gap | 45.5 ms | 43.0–48.0 | 2 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 79.5 ms | 78.0–81.0 | 2 |
| Camera | This library, worker | Pan: worst frame gap | 224 ms | 92–356 | 2 |
| Camera | This library, worker | Rotation: frames per second | 21.0 fps | 20.2–21.8 | 2 |
| Camera | This library, worker | Rotation: median frame gap | 47.0 ms | 44.0–50.0 | 2 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 67.0 ms | 67.0–67.0 | 2 |
| Camera | This library, worker | Rotation: worst frame gap | 78 ms | 75–81 | 2 |
| Camera | This library, worker | Zoom: frames per second | 39.1 fps | 38.6–39.7 | 2 |
| Camera | This library, worker | Zoom: median frame gap | 21.0 ms | 21.0–21.0 | 2 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 50.5 ms | 50.0–51.0 | 2 |
| Camera | This library, worker | Zoom: worst frame gap | 87 ms | 85–89 | 2 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 16.2 fps | 15.8–16.6 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 62.8 ms | 62.0–63.5 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 75.5 ms | 72.0–79.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 85 ms | 78–91 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 18.4 fps | 18.0–18.8 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 52.3 ms | 51.0–53.5 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 65.5 ms | 65.0–66.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 86 ms | 85–86 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 15.8 fps | 15.6–16.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 63.3 ms | 62.0–64.5 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 86.5 ms | 85.0–88.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 105 ms | 93–117 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 25.9 fps | 25.5–26.4 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 33.8 ms | 32.5–35.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 52.0 ms | 50.0–54.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 66 ms | 66–66 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 14.5 fps | 14.3–14.6 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 69.0 ms | 67.0–71.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 93.0 ms | 86.0–100.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 103 ms | 100–105 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 13.7 fps | 13.2–14.2 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 75.0 ms | 71.0–79.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 96.5 ms | 94.0–99.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 127 ms | 111–142 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 13.7 fps | 13.7–13.8 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 74.8 ms | 74.0–75.5 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 92.5 ms | 92.0–93.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 110 ms | 105–114 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 24.4 fps | 24.3–24.5 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 34.8 ms | 33.0–36.5 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 66.5 ms | 66.0–67.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 92 ms | 80–104 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 23.2 fps | 15.3–31.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 48.3 ms | 31.5–65.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 77.0 ms | 54.0–100.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 135 ms | 68–202 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 8.6 fps | 4.4–12.8 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 126.0 ms | 71.0–181.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 257.0 ms | 114.0–400.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 301 ms | 202–400 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 15.2 fps | 14.4–16.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 61.8 ms | 56.5–67.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 100.5 ms | 94.0–107.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 222 ms | 202–241 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 21.7 fps | 18.8–24.6 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 32.8 ms | 32.5–33.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 67.5 ms | 62.0–73.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 324 ms | 107–540 | 2 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 10.6 fps | 10.5–10.6 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 94.8 ms | 94.0–95.5 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 123.5 ms | 123.0–124.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 137 ms | 135–139 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 12.0 fps | 11.7–12.3 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 81.3 ms | 81.0–81.5 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 111.5 ms | 103.0–120.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 134 ms | 128–140 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 10.6 fps | 10.5–10.8 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 95.3 ms | 95.0–95.5 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 130.0 ms | 128.0–132.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 142 ms | 137–146 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 15.7 fps | 15.3–16.2 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 59.0 ms | 54.0–64.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 89.0 ms | 82.0–96.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 110 ms | 106–114 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 9.8 fps | 9.7–10.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 103.5 ms | 103.0–104.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 140.5 ms | 140.0–141.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 156 ms | 154–158 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 9.5 fps | 9.5–9.6 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 106.5 ms | 106.0–107.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 134.0 ms | 133.0–135.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 152 ms | 146–158 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 9.7 fps | 9.5–9.9 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 107.8 ms | 106.5–109.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 142.5 ms | 137.0–148.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 159 ms | 148–170 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 14.8 fps | 14.7–15.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 61.0 ms | 58.0–64.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 101.5 ms | 96.0–107.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 132 ms | 117–147 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 21.8 fps | 18.3–25.3 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 43.0 ms | 39.0–47.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 88.0 ms | 73.0–103.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 160 ms | 94–226 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 6.6 fps | 6.2–7.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 116.3 ms | 85.5–147.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 254.0 ms | 207.0–301.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 616 ms | 301–930 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 10.5 fps | 8.3–12.6 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 87.3 ms | 65.5–109.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 179.0 ms | 159.0–199.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 278 ms | 257–299 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 11.6 fps | 8.0–15.2 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 63.8 ms | 55.0–72.5 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 191.5 ms | 102.0–281.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 406 ms | 288–524 | 2 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| 1,000 markers | MapLibre GL JS | Add the markers | 50 ms | 48–52 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 24.0 fps | 22.6–25.4 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 55.0 ms | 52.0–58.0 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 107 ms | 105–109 | 2 |
| 1,000 markers | This library, main thread | Add the markers | 11 ms | 10–11 | 2 |
| 1,000 markers | This library, main thread | Pan: frames per second | 32.5 fps | 31.3–33.6 | 2 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 51.5 ms | 49.0–54.0 | 2 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 90 ms | 83–97 | 2 |
| 1,000 markers | This library, worker | Add the markers | 5 ms | 5–5 | 2 |
| 1,000 markers | This library, worker | Pan: frames per second | 33.2 fps | 32.6–33.8 | 2 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 51.5 ms | 48.0–55.0 | 2 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 125 ms | 90–160 | 2 |
| 10,000 markers | MapLibre GL JS | Add the markers | 464 ms | 449–478 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 5.8 fps | 5.4–6.1 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 202.5 ms | 192.0–213.0 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 226 ms | 225–226 | 2 |
| 10,000 markers | This library, main thread | Add the markers | 10 ms | 7–13 | 2 |
| 10,000 markers | This library, main thread | Pan: frames per second | 32.0 fps | 31.6–32.3 | 2 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 50.0 ms | 49.0–51.0 | 2 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 80 ms | 76–83 | 2 |
| 10,000 markers | This library, worker | Add the markers | 16 ms | 0–32 | 2 |
| 10,000 markers | This library, worker | Pan: frames per second | 32.1 fps | 32.0–32.3 | 2 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 56.0 ms | 54.0–58.0 | 2 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 115 ms | 107–122 | 2 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 453 ms | 452–454 | 2 |
| GeoJSON setData | MapLibre GL JS | Frames per second during the updates | 18.4 fps | 18.0–18.7 | 2 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 43.5 /s | 41.3–45.8 | 2 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 102 ms | 100–104 | 2 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 469 ms | 386–552 | 2 |
| GeoJSON setData | This library, main thread | addSource to idle | 505 ms | 378–632 | 2 |
| GeoJSON setData | This library, main thread | Frames per second during the updates | 16.4 fps | 16.1–16.8 | 2 |
| GeoJSON setData | This library, main thread | setData calls per second | 45.0 /s | 44.6–45.4 | 2 |
| GeoJSON setData | This library, main thread | Worst frame gap | 129 ms | 125–133 | 2 |
| GeoJSON setData | This library, main thread | Last setData to idle | 937 ms | 827–1046 | 2 |
| GeoJSON setData | This library, worker | addSource to idle | 605 ms | 576–634 | 2 |
| GeoJSON setData | This library, worker | Frames per second during the updates | 16.1 fps | 15.8–16.4 | 2 |
| GeoJSON setData | This library, worker | setData calls per second | 48.1 /s | 47.1–49.2 | 2 |
| GeoJSON setData | This library, worker | Worst frame gap | 145 ms | 132–157 | 2 |
| GeoJSON setData | This library, worker | Last setData to idle | 650 ms | 539–761 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 4330 ms | 4317–4342 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 0.0 ms | 0.0–0.0 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 358 ms | 353–362 | 2 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 1186 ms | 1185–1186 | 2 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 81 ms | 81–81 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 5384 ms | 5337–5431 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 11.0 ms | 5.0–17.0 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 376 ms | 362–389 | 2 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 1550 ms | 1513–1586 | 2 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 12 ms | 11–13 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 2707 ms | 2587–2827 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 1.0 ms | 0.0–2.0 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 392 ms | 371–413 | 2 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 1502 ms | 1322–1682 | 2 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 40 ms | 36–43 | 2 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 695 ms | 647–742 | 2 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 19715 ms | 19328–20102 | 2 |
| Images | MapLibre GL JS | Frames per second during the updates | 25.4 fps | 24.9–25.9 | 2 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 162 ms | 66–258 | 2 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 6.5 ms | 5.0–8.0 | 2 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 37 ms | 36–37 | 2 |
| Images | This library, main thread | addImage and the icon layer: to idle | 582 ms | 563–600 | 2 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 22540 ms | 22430–22650 | 2 |
| Images | This library, main thread | Frames per second during the updates | 22.2 fps | 22.1–22.3 | 2 |
| Images | This library, main thread | Worst frame gap during the updates | 159 ms | 64–254 | 2 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 13.5 ms | 12.0–15.0 | 2 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 21 ms | 19–23 | 2 |
| Images | This library, worker | addImage and the icon layer: to idle | 383 ms | 313–453 | 2 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 12358 ms | 12050–12665 | 2 |
| Images | This library, worker | Frames per second during the updates | 27.9 fps | 27.7–28.1 | 2 |
| Images | This library, worker | Worst frame gap during the updates | 709 ms | 600–818 | 2 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 26.0 ms | 17.0–35.0 | 2 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 86 ms | 82–90 | 2 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 826 ms | 803–849 | 2 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 3.3 ms | 3.0–3.5 | 2 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -2 | -2–-2 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 1361 ms | 1331–1390 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 22.9 fps | 22.6–23.2 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 94 ms | 94–94 | 2 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 442 ms | 437–448 | 2 |
| Lifecycle | This library, main thread | remove(), median of 8 | 11.5 ms | 8.5–14.5 | 2 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 | 0–0 | 2 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 940 ms | 940–940 | 2 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 16.6 fps | 16.4–16.8 | 2 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 113 ms | 111–115 | 2 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 584 ms | 555–613 | 2 |
| Lifecycle | This library, worker | remove(), median of 8 | 4.0 ms | 3.5–4.5 | 2 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -2 | -2–-2 | 2 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 1027 ms | 973–1081 | 2 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 17.0 fps | 16.5–17.4 | 2 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 264 ms | 252–276 | 2 |
| Cold start | MapLibre GL JS | First tile request | 459 ms | 452–465 | 5 |
| Cold start | MapLibre GL JS | First frame | 371 ms | 369–380 | 5 |
| Cold start | MapLibre GL JS | Idle | 1328 ms | 1279–1345 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 7 | 7–7 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 6 | 6–6 | 5 |
| Cold start | This library, main thread | First tile request | 443 ms | 436–495 | 5 |
| Cold start | This library, main thread | First frame | 613 ms | 602–677 | 5 |
| Cold start | This library, main thread | Idle | 1037 ms | 1020–1145 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 30 | 30–31 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 7 | 7–7 | 5 |
| Cold start | This library, worker | First tile request | 461 ms | 446–476 | 5 |
| Cold start | This library, worker | First frame | 637 ms | 631–674 | 5 |
| Cold start | This library, worker | Idle | 1058 ms | 1050–1174 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 15 | 12–15 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 2 | 2–2 | 5 |
