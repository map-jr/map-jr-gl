### darwin-chromium (chromium 159.0.8154.6)

darwin 25.6.0 arm64, Apple M1 (Virtual)

GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version) · secure context: yes · screen pixel ratio 1 · map-jr-gl 0.13.0, commit unknown · MapLibre GL JS 6.21.0 · AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/159.0.8154.6 Safari/537.36

Runs of the page: 2 in 14 min.

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 1733 ms | 682–2784 | 2 |
| Load to idle | MapLibre GL JS | First frame | 327 ms | 63–590 | 2 |
| Load to idle | MapLibre GL JS | load event | 1710 ms | 673–2747 | 2 |
| Load to idle | This library, main thread | Load to idle | 720 ms | 595–846 | 2 |
| Load to idle | This library, main thread | First frame | 191 ms | 159–224 | 2 |
| Load to idle | This library, main thread | load event | 720 ms | 594–846 | 2 |
| Load to idle | This library, worker | Load to idle | 530 ms | 429–631 | 2 |
| Load to idle | This library, worker | First frame | 103 ms | 78–127 | 2 |
| Load to idle | This library, worker | load event | 530 ms | 429–630 | 2 |
| 3D terrain | MapLibre GL JS | Load to idle | 1827 ms | 1109–2545 | 2 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 23.8 fps | 19.5–28.1 | 2 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 33.8 ms | 31.1–36.5 | 2 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 89.5 ms | 68.0–110.9 | 2 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 110 ms | 79–142 | 2 |
| 3D terrain | This library, main thread | Load to idle | 953 ms | 624–1282 | 2 |
| 3D terrain | This library, main thread | Pan: frames per second | 28.5 fps | 17.3–39.7 | 2 |
| 3D terrain | This library, main thread | Pan: median frame gap | 36.8 ms | 18.4–55.2 | 2 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 83.8 ms | 56.1–111.5 | 2 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 113 ms | 83–142 | 2 |
| 3D terrain | This library, worker | Load to idle | 766 ms | 717–816 | 2 |
| 3D terrain | This library, worker | Pan: frames per second | 24.9 fps | 19.3–30.5 | 2 |
| 3D terrain | This library, worker | Pan: median frame gap | 27.0 ms | 25.9–28.1 | 2 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 92.4 ms | 67.3–117.6 | 2 |
| 3D terrain | This library, worker | Pan: worst frame gap | 113 ms | 78–148 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 918 ms | 866–970 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 30.1 fps | 23.1–37.1 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 23.0 ms | 19.6–26.3 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 88.5 ms | 62.5–114.4 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 110 ms | 88–131 | 2 |
| Pitch 85 with sky | This library, main thread | Load to idle | 763 ms | 650–876 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 23.8 fps | 18.9–28.7 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 35.7 ms | 32.6–38.9 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 94.4 ms | 68.3–120.5 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 121 ms | 86–157 | 2 |
| Pitch 85 with sky | This library, worker | Load to idle | 722 ms | 529–915 | 2 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 29.6 fps | 22.4–36.8 | 2 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 21.4 ms | 21.1–21.7 | 2 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 81.4 ms | 56.4–106.5 | 2 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 112 ms | 83–141 | 2 |
| Globe | MapLibre GL JS | Load to idle | 1732 ms | 969–2495 | 2 |
| Globe | MapLibre GL JS | Turn: frames per second | 26.7 fps | 20.5–32.9 | 2 |
| Globe | MapLibre GL JS | Turn: median frame gap | 31.5 ms | 25.9–37.1 | 2 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 84.0 ms | 58.1–109.9 | 2 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 143 ms | 130–157 | 2 |
| Globe | This library, main thread | Load to idle | 805 ms | 585–1026 | 2 |
| Globe | This library, main thread | Turn: frames per second | 31.8 fps | 22.3–41.4 | 2 |
| Globe | This library, main thread | Turn: median frame gap | 28.5 ms | 23.8–33.2 | 2 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 71.8 ms | 38.6–105.0 | 2 |
| Globe | This library, main thread | Turn: worst frame gap | 117 ms | 83–150 | 2 |
| Globe | This library, worker | Load to idle | 496 ms | 465–528 | 2 |
| Globe | This library, worker | Turn: frames per second | 27.3 fps | 17.6–36.9 | 2 |
| Globe | This library, worker | Turn: median frame gap | 40.3 ms | 26.7–54.0 | 2 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 81.7 ms | 52.1–111.2 | 2 |
| Globe | This library, worker | Turn: worst frame gap | 116 ms | 81–150 | 2 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 31.7 fps | 25.7–37.7 | 2 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 20.1 ms | 19.5–20.8 | 2 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 76.7 ms | 53.3–100.1 | 2 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 104 ms | 80–127 | 2 |
| Camera | MapLibre GL JS | Pan: frames per second | 26.9 fps | 18.1–35.6 | 2 |
| Camera | MapLibre GL JS | Pan: median frame gap | 35.2 ms | 22.4–48.0 | 2 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 87.8 ms | 60.0–115.6 | 2 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 112 ms | 83–141 | 2 |
| Camera | MapLibre GL JS | Rotation: frames per second | 29.0 fps | 19.4–38.6 | 2 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 33.3 ms | 21.9–44.6 | 2 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 79.6 ms | 52.3–106.9 | 2 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 100 ms | 75–124 | 2 |
| Camera | MapLibre GL JS | Zoom: frames per second | 30.6 fps | 20.8–40.3 | 2 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 31.9 ms | 21.4–42.5 | 2 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 72.5 ms | 52.4–92.7 | 2 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 145 ms | 133–157 | 2 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera | This library, main thread | Static repaint: frames per second | 30.9 fps | 23.7–38.0 | 2 |
| Camera | This library, main thread | Static repaint: median frame gap | 26.7 ms | 25.9–27.6 | 2 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 71.6 ms | 40.8–102.4 | 2 |
| Camera | This library, main thread | Static repaint: worst frame gap | 107 ms | 80–135 | 2 |
| Camera | This library, main thread | Pan: frames per second | 28.0 fps | 19.5–36.4 | 2 |
| Camera | This library, main thread | Pan: median frame gap | 32.1 ms | 26.7–37.5 | 2 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 78.9 ms | 46.3–111.5 | 2 |
| Camera | This library, main thread | Pan: worst frame gap | 101 ms | 80–122 | 2 |
| Camera | This library, main thread | Rotation: frames per second | 27.2 fps | 17.1–37.3 | 2 |
| Camera | This library, main thread | Rotation: median frame gap | 34.3 ms | 25.2–43.4 | 2 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 90.0 ms | 48.5–131.4 | 2 |
| Camera | This library, main thread | Rotation: worst frame gap | 120 ms | 83–156 | 2 |
| Camera | This library, main thread | Zoom: frames per second | 27.6 fps | 16.6–38.6 | 2 |
| Camera | This library, main thread | Zoom: median frame gap | 39.6 ms | 25.3–53.9 | 2 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 85.1 ms | 48.9–121.4 | 2 |
| Camera | This library, main thread | Zoom: worst frame gap | 109 ms | 83–135 | 2 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera | This library, worker | Static repaint: frames per second | 28.2 fps | 19.9–36.6 | 2 |
| Camera | This library, worker | Static repaint: median frame gap | 31.4 ms | 26.7–36.1 | 2 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 79.6 ms | 54.8–104.4 | 2 |
| Camera | This library, worker | Static repaint: worst frame gap | 115 ms | 73–158 | 2 |
| Camera | This library, worker | Pan: frames per second | 28.7 fps | 20.7–36.8 | 2 |
| Camera | This library, worker | Pan: median frame gap | 27.6 ms | 26.5–28.7 | 2 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 91.1 ms | 55.1–127.0 | 2 |
| Camera | This library, worker | Pan: worst frame gap | 116 ms | 81–150 | 2 |
| Camera | This library, worker | Rotation: frames per second | 24.2 fps | 15.7–32.6 | 2 |
| Camera | This library, worker | Rotation: median frame gap | 47.9 ms | 28.2–67.7 | 2 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 90.8 ms | 62.7–118.8 | 2 |
| Camera | This library, worker | Rotation: worst frame gap | 129 ms | 93–165 | 2 |
| Camera | This library, worker | Zoom: frames per second | 25.6 fps | 16.6–34.5 | 2 |
| Camera | This library, worker | Zoom: median frame gap | 43.1 ms | 26.7–59.6 | 2 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 94.2 ms | 63.1–125.3 | 2 |
| Camera | This library, worker | Zoom: worst frame gap | 114 ms | 86–141 | 2 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 27.3 fps | 21.6–33.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 30.1 ms | 27.8–32.4 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 85.0 ms | 61.3–108.6 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 115 ms | 78–152 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 28.1 fps | 20.2–35.9 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 35.3 ms | 25.6–45.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 80.1 ms | 55.1–105.2 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 111 ms | 67–156 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 27.5 fps | 19.2–35.8 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 35.7 ms | 25.3–46.1 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 81.1 ms | 54.0–108.2 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 112 ms | 79–145 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 31.5 fps | 24.7–38.3 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 23.6 ms | 21.3–26.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 72.9 ms | 45.8–99.9 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 114 ms | 79–150 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 24.2 fps | 14.5–34.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 51.9 ms | 26.8–77.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 90.4 ms | 53.3–127.5 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 113 ms | 83–143 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 28.0 fps | 17.2–38.9 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 36.0 ms | 25.4–46.6 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 79.7 ms | 47.6–111.7 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 119 ms | 77–161 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 27.8 fps | 21.6–33.9 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 34.4 ms | 25.5–43.3 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 80.3 ms | 62.6–98.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 106 ms | 88–125 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 28.7 fps | 19.7–37.8 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 28.3 ms | 24.1–32.4 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 82.1 ms | 55.1–109.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 116 ms | 86–147 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 26.1 fps | 19.2–33.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 36.5 ms | 27.7–45.2 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 80.1 ms | 61.2–98.9 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 117 ms | 82–153 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 20.9 fps | 18.4–23.3 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 39.5 ms | 27.1–51.9 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 92.4 ms | 61.9–122.9 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 404 ms | 152–656 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 25.0 fps | 24.0–26.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 30.4 ms | 22.5–38.2 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 87.8 ms | 73.2–102.5 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 123 ms | 97–150 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 28.2 fps | 17.5–38.9 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 40.9 ms | 25.6–56.2 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 76.5 ms | 48.0–105.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 100 ms | 69–132 | 2 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 26.8 fps | 19.8–33.8 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 31.4 ms | 25.6–37.2 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 80.5 ms | 57.8–103.1 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 107 ms | 78–137 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 27.7 fps | 17.5–37.9 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 33.2 ms | 24.9–41.5 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 94.8 ms | 53.5–136.1 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 109 ms | 75–143 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 30.2 fps | 28.9–31.6 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 23.0 ms | 18.5–27.5 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 75.0 ms | 62.9–87.1 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 105 ms | 88–122 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 27.4 fps | 26.8–28.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 26.8 ms | 26.5–27.1 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 76.6 ms | 73.6–79.6 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 132 ms | 128–137 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 26.4 fps | 25.4–27.4 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 26.1 ms | 20.4–31.7 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 90.6 ms | 82.5–98.8 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 132 ms | 120–143 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 23.3 fps | 21.4–25.3 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 25.6 ms | 18.9–32.3 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 101.1 ms | 99.9–102.2 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 136 ms | 136–137 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 21.1 fps | 18.9–23.3 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 29.9 ms | 23.2–36.6 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 105.5 ms | 100.9–110.2 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 148 ms | 135–161 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 21.0 fps | 17.8–24.3 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 32.8 ms | 20.5–45.2 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 112.1 ms | 105.1–119.2 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 142 ms | 137–147 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 19.4 fps | 15.9–22.8 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 52.9 ms | 32.0–73.7 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 105.4 ms | 104.1–106.7 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 139 ms | 126–151 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 18.3 fps | 16.0–20.6 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 49.5 ms | 34.4–64.7 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 120.5 ms | 117.9–123.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 155 ms | 142–168 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 18.5 fps | 15.8–21.1 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 53.2 ms | 36.1–70.3 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 115.6 ms | 112.3–118.8 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 131 ms | 129–133 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 22.7 fps | 18.6–26.9 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 37.0 ms | 23.7–50.2 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 93.8 ms | 81.8–105.8 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 146 ms | 136–156 | 2 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| 1,000 markers | MapLibre GL JS | Add the markers | 78 ms | 72–85 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 15.3 fps | 14.3–16.3 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 112.6 ms | 112.2–113.1 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 328 ms | 139–516 | 2 |
| 1,000 markers | This library, main thread | Add the markers | 3 ms | 2–3 | 2 |
| 1,000 markers | This library, main thread | Pan: frames per second | 25.1 fps | 19.6–30.7 | 2 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 95.2 ms | 73.4–117.0 | 2 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 138 ms | 123–154 | 2 |
| 1,000 markers | This library, worker | Add the markers | 1 ms | 1–1 | 2 |
| 1,000 markers | This library, worker | Pan: frames per second | 18.9 fps | 16.4–21.4 | 2 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 115.8 ms | 113.7–117.9 | 2 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 143 ms | 143–143 | 2 |
| 10,000 markers | MapLibre GL JS | Add the markers | 406 ms | 366–446 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 2.4 fps | 2.1–2.6 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 690.0 ms | 512.2–867.7 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 763 ms | 658–868 | 2 |
| 10,000 markers | This library, main thread | Add the markers | 8 ms | 4–12 | 2 |
| 10,000 markers | This library, main thread | Pan: frames per second | 18.9 fps | 16.5–21.3 | 2 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 112.3 ms | 102.5–122.1 | 2 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 155 ms | 149–162 | 2 |
| 10,000 markers | This library, worker | Add the markers | 1 ms | 1–1 | 2 |
| 10,000 markers | This library, worker | Pan: frames per second | 23.3 fps | 18.0–28.6 | 2 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 108.3 ms | 91.4–125.1 | 2 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 159 ms | 156–162 | 2 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 333 ms | 228–439 | 2 |
| GeoJSON setData | MapLibre GL JS | Frames per second during the updates | 19.5 fps | 16.0–23.0 | 2 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 25.8 /s | 20.8–30.8 | 2 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 152 ms | 152–152 | 2 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 88 ms | 38–138 | 2 |
| GeoJSON setData | This library, main thread | addSource to idle | 218 ms | 158–279 | 2 |
| GeoJSON setData | This library, main thread | Frames per second during the updates | 19.6 fps | 18.1–21.2 | 2 |
| GeoJSON setData | This library, main thread | setData calls per second | 21.5 /s | 20.8–22.1 | 2 |
| GeoJSON setData | This library, main thread | Worst frame gap | 133 ms | 132–133 | 2 |
| GeoJSON setData | This library, main thread | Last setData to idle | 110 ms | 67–153 | 2 |
| GeoJSON setData | This library, worker | addSource to idle | 192 ms | 187–197 | 2 |
| GeoJSON setData | This library, worker | Frames per second during the updates | 20.4 fps | 18.8–22.0 | 2 |
| GeoJSON setData | This library, worker | setData calls per second | 23.3 /s | 21.7–25.0 | 2 |
| GeoJSON setData | This library, worker | Worst frame gap | 153 ms | 152–155 | 2 |
| GeoJSON setData | This library, worker | Last setData to idle | 76 ms | 25–127 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 5540 ms | 5273–5808 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 1.4 ms | 1.2–1.6 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 373 ms | 323–424 | 2 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 1631 ms | 1379–1884 | 2 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 113 ms | 105–120 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 5678 ms | 5239–6118 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 0.4 ms | 0.2–0.6 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 325 ms | 313–336 | 2 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 1783 ms | 1712–1854 | 2 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 18 ms | 15–21 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 5185 ms | 4859–5511 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 0.6 ms | 0.4–0.7 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 385 ms | 378–392 | 2 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 1397 ms | 1314–1480 | 2 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 20 ms | 14–27 | 2 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 738 ms | 712–765 | 2 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 25514 ms | 24005–27022 | 2 |
| Images | MapLibre GL JS | Frames per second during the updates | 19.7 fps | 18.5–20.8 | 2 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 157 ms | 154–160 | 2 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 1.3 ms | 1.2–1.3 | 2 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 32 ms | 18–45 | 2 |
| Images | This library, main thread | addImage and the icon layer: to idle | 397 ms | 363–431 | 2 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 25438 ms | 24019–26856 | 2 |
| Images | This library, main thread | Frames per second during the updates | 19.7 fps | 18.6–20.8 | 2 |
| Images | This library, main thread | Worst frame gap during the updates | 154 ms | 153–156 | 2 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 1.3 ms | 1.0–1.6 | 2 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 70 ms | 54–86 | 2 |
| Images | This library, worker | addImage and the icon layer: to idle | 330 ms | 324–336 | 2 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 26434 ms | 25476–27392 | 2 |
| Images | This library, worker | Frames per second during the updates | 18.6 fps | 17.9–19.2 | 2 |
| Images | This library, worker | Worst frame gap during the updates | 271 ms | 261–281 | 2 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 2.0 ms | 1.0–3.0 | 2 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 25 ms | 18–33 | 2 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 571 ms | 545–597 | 2 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 40.0 ms | 29.2–50.8 | 2 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -1 | -1–-1 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 1023 ms | 978–1068 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 21.4 fps | 19.8–23.1 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 150 ms | 142–159 | 2 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 352 ms | 336–368 | 2 |
| Lifecycle | This library, main thread | remove(), median of 8 | 16.8 ms | 12.7–20.9 | 2 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 | 0–0 | 2 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 880 ms | 836–924 | 2 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 20.2 fps | 18.8–21.6 | 2 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 134 ms | 127–142 | 2 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 377 ms | 366–389 | 2 |
| Lifecycle | This library, worker | remove(), median of 8 | 0.3 ms | 0.2–0.3 | 2 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -1 | -1–-1 | 2 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 752 ms | 682–821 | 2 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 17.7 fps | 15.8–19.7 | 2 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 176 ms | 156–197 | 2 |
| Cold start | MapLibre GL JS | First tile request | 523 ms | 475–571 | 5 |
| Cold start | MapLibre GL JS | First frame | 383 ms | 372–418 | 5 |
| Cold start | MapLibre GL JS | Idle | 1178 ms | 1083–1324 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 7 | 7–7 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, main thread | First tile request | 509 ms | 482–567 | 5 |
| Cold start | This library, main thread | First frame | 523 ms | 496–580 | 5 |
| Cold start | This library, main thread | Idle | 1053 ms | 979–1163 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 30 | 30–30 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, worker | First tile request | 506 ms | 495–553 | 5 |
| Cold start | This library, worker | First frame | 519 ms | 511–564 | 5 |
| Cold start | This library, worker | Idle | 1063 ms | 979–1210 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 14 | 14–14 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
