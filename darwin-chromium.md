### darwin-chromium (chromium 159.0.8154.6)

darwin 25.6.0 arm64, Apple M1 (Virtual)

GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version) · secure context: yes · screen pixel ratio 1 · map-jr-gl 0.12.0, commit unknown · MapLibre GL JS 6.20.0 · AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/159.0.8154.6 Safari/537.36

Runs of the page: 2 in 14.2 min.

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 1568 ms | 1400–1736 | 2 |
| Load to idle | MapLibre GL JS | First frame | 166 ms | 134–198 | 2 |
| Load to idle | MapLibre GL JS | load event | 1548 ms | 1373–1723 | 2 |
| Load to idle | This library, main thread | Load to idle | 544 ms | 489–600 | 2 |
| Load to idle | This library, main thread | First frame | 129 ms | 100–158 | 2 |
| Load to idle | This library, main thread | load event | 544 ms | 489–599 | 2 |
| Load to idle | This library, worker | Load to idle | 561 ms | 517–604 | 2 |
| Load to idle | This library, worker | First frame | 111 ms | 91–132 | 2 |
| Load to idle | This library, worker | load event | 561 ms | 517–604 | 2 |
| 3D terrain | MapLibre GL JS | Load to idle | 1847 ms | 1362–2333 | 2 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 23.0 fps | 19.9–26.2 | 2 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 35.6 ms | 34.4–36.8 | 2 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 89.3 ms | 70.0–108.7 | 2 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 127 ms | 90–163 | 2 |
| 3D terrain | This library, main thread | Load to idle | 957 ms | 935–979 | 2 |
| 3D terrain | This library, main thread | Pan: frames per second | 29.2 fps | 19.1–39.2 | 2 |
| 3D terrain | This library, main thread | Pan: median frame gap | 30.6 ms | 18.3–42.8 | 2 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 85.4 ms | 58.1–112.7 | 2 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 110 ms | 91–129 | 2 |
| 3D terrain | This library, worker | Load to idle | 923 ms | 804–1043 | 2 |
| 3D terrain | This library, worker | Pan: frames per second | 27.7 fps | 18.1–37.3 | 2 |
| 3D terrain | This library, worker | Pan: median frame gap | 33.9 ms | 18.8–49.1 | 2 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 89.8 ms | 64.1–115.6 | 2 |
| 3D terrain | This library, worker | Pan: worst frame gap | 112 ms | 86–138 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 1172 ms | 1044–1300 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 30.1 fps | 26.1–34.1 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 22.8 ms | 22.0–23.6 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 78.8 ms | 65.0–92.6 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 117 ms | 96–137 | 2 |
| Pitch 85 with sky | This library, main thread | Load to idle | 961 ms | 870–1053 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 28.9 fps | 24.6–33.3 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 21.4 ms | 20.8–21.9 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 86.3 ms | 63.9–108.7 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 116 ms | 86–146 | 2 |
| Pitch 85 with sky | This library, worker | Load to idle | 844 ms | 800–889 | 2 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 22.8 fps | 16.9–28.6 | 2 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 43.2 ms | 29.2–57.2 | 2 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 97.8 ms | 70.2–125.3 | 2 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 128 ms | 96–160 | 2 |
| Globe | MapLibre GL JS | Load to idle | 1871 ms | 1314–2427 | 2 |
| Globe | MapLibre GL JS | Turn: frames per second | 30.0 fps | 23.8–36.3 | 2 |
| Globe | MapLibre GL JS | Turn: median frame gap | 27.9 ms | 23.8–32.1 | 2 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 70.6 ms | 52.0–89.2 | 2 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 110 ms | 81–138 | 2 |
| Globe | This library, main thread | Load to idle | 884 ms | 781–987 | 2 |
| Globe | This library, main thread | Turn: frames per second | 25.4 fps | 16.5–34.2 | 2 |
| Globe | This library, main thread | Turn: median frame gap | 37.9 ms | 25.9–49.8 | 2 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 90.0 ms | 54.3–125.8 | 2 |
| Globe | This library, main thread | Turn: worst frame gap | 140 ms | 88–192 | 2 |
| Globe | This library, worker | Load to idle | 577 ms | 572–582 | 2 |
| Globe | This library, worker | Turn: frames per second | 27.3 fps | 17.5–37.2 | 2 |
| Globe | This library, worker | Turn: median frame gap | 37.4 ms | 25.0–49.7 | 2 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 87.7 ms | 53.0–122.3 | 2 |
| Globe | This library, worker | Turn: worst frame gap | 124 ms | 90–158 | 2 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 27.8 fps | 22.5–33.1 | 2 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 27.5 ms | 27.5–27.6 | 2 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 82.9 ms | 58.8–106.9 | 2 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 105 ms | 76–134 | 2 |
| Camera | MapLibre GL JS | Pan: frames per second | 29.5 fps | 22.5–36.5 | 2 |
| Camera | MapLibre GL JS | Pan: median frame gap | 23.6 ms | 23.4–23.7 | 2 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 77.8 ms | 54.5–101.1 | 2 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 112 ms | 72–152 | 2 |
| Camera | MapLibre GL JS | Rotation: frames per second | 31.9 fps | 26.5–37.3 | 2 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 22.6 ms | 20.8–24.4 | 2 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 77.6 ms | 59.7–95.4 | 2 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 93 ms | 75–110 | 2 |
| Camera | MapLibre GL JS | Zoom: frames per second | 31.8 fps | 28.9–34.7 | 2 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 23.1 ms | 22.8–23.4 | 2 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 75.0 ms | 63.4–86.6 | 2 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 139 ms | 114–164 | 2 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera | This library, main thread | Static repaint: frames per second | 37.1 fps | 35.3–38.8 | 2 |
| Camera | This library, main thread | Static repaint: median frame gap | 20.3 ms | 14.3–26.2 | 2 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 60.3 ms | 54.9–65.8 | 2 |
| Camera | This library, main thread | Static repaint: worst frame gap | 109 ms | 97–121 | 2 |
| Camera | This library, main thread | Pan: frames per second | 35.5 fps | 31.7–39.3 | 2 |
| Camera | This library, main thread | Pan: median frame gap | 21.1 ms | 14.8–27.3 | 2 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 60.9 ms | 56.5–65.3 | 2 |
| Camera | This library, main thread | Pan: worst frame gap | 111 ms | 93–129 | 2 |
| Camera | This library, main thread | Rotation: frames per second | 33.2 fps | 32.3–34.1 | 2 |
| Camera | This library, main thread | Rotation: median frame gap | 21.3 ms | 16.6–26.1 | 2 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 79.5 ms | 63.1–95.8 | 2 |
| Camera | This library, main thread | Rotation: worst frame gap | 111 ms | 75–147 | 2 |
| Camera | This library, main thread | Zoom: frames per second | 39.2 fps | 33.6–44.7 | 2 |
| Camera | This library, main thread | Zoom: median frame gap | 21.4 ms | 15.6–27.1 | 2 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 43.1 ms | 28.5–57.7 | 2 |
| Camera | This library, main thread | Zoom: worst frame gap | 96 ms | 83–109 | 2 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera | This library, worker | Static repaint: frames per second | 25.3 fps | 13.8–36.8 | 2 |
| Camera | This library, worker | Static repaint: median frame gap | 51.1 ms | 23.9–78.3 | 2 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 106.1 ms | 64.2–148.1 | 2 |
| Camera | This library, worker | Static repaint: worst frame gap | 147 ms | 83–212 | 2 |
| Camera | This library, worker | Pan: frames per second | 26.0 fps | 19.3–32.6 | 2 |
| Camera | This library, worker | Pan: median frame gap | 34.1 ms | 25.4–42.9 | 2 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 96.5 ms | 64.5–128.6 | 2 |
| Camera | This library, worker | Pan: worst frame gap | 111 ms | 82–140 | 2 |
| Camera | This library, worker | Rotation: frames per second | 23.6 fps | 19.4–27.8 | 2 |
| Camera | This library, worker | Rotation: median frame gap | 35.0 ms | 27.8–42.3 | 2 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 94.5 ms | 77.6–111.3 | 2 |
| Camera | This library, worker | Rotation: worst frame gap | 114 ms | 91–137 | 2 |
| Camera | This library, worker | Zoom: frames per second | 26.8 fps | 17.9–35.7 | 2 |
| Camera | This library, worker | Zoom: median frame gap | 37.5 ms | 25.1–50.0 | 2 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 87.0 ms | 55.7–118.3 | 2 |
| Camera | This library, worker | Zoom: worst frame gap | 108 ms | 85–131 | 2 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 26.8 fps | 19.2–34.4 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 33.4 ms | 27.0–39.8 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 91.7 ms | 60.0–123.4 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 116 ms | 85–148 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 29.3 fps | 21.9–36.7 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 21.7 ms | 20.2–23.3 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 81.8 ms | 52.0–111.7 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 113 ms | 74–151 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 23.4 fps | 16.5–30.2 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 41.8 ms | 28.6–55.1 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 94.1 ms | 65.5–122.8 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 109 ms | 81–137 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 27.2 fps | 16.3–38.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 40.7 ms | 22.5–58.8 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 93.7 ms | 64.6–122.7 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 110 ms | 82–138 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 28.8 fps | 21.0–36.6 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 25.9 ms | 20.6–31.1 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 82.3 ms | 56.9–107.7 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 114 ms | 72–156 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 31.3 fps | 24.8–37.7 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 23.8 ms | 22.5–25.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 74.8 ms | 52.0–97.5 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 97 ms | 78–115 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 30.3 fps | 24.1–36.5 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 25.7 ms | 25.0–26.4 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 75.8 ms | 50.4–101.1 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 109 ms | 78–141 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 35.6 fps | 34.0–37.2 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 24.3 ms | 24.2–24.5 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 52.8 ms | 48.9–56.6 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 101 ms | 87–116 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 25.1 fps | 17.2–33.1 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 42.8 ms | 26.9–58.6 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 100.1 ms | 58.7–141.5 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 114 ms | 71–156 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 27.1 fps | 23.3–30.9 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 27.3 ms | 24.1–30.4 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 84.6 ms | 59.2–109.9 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 113 ms | 96–131 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 23.3 fps | 16.3–30.3 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 46.3 ms | 28.8–63.7 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 86.1 ms | 61.2–110.9 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 122 ms | 98–146 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 26.7 fps | 18.5–34.9 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 36.7 ms | 27.4–46.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 90.4 ms | 57.1–123.6 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 111 ms | 73–148 | 2 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 28.8 fps | 20.9–36.7 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 28.1 ms | 25.7–30.4 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 88.0 ms | 58.7–117.3 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 111 ms | 90–133 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 27.6 fps | 20.9–34.3 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 30.6 ms | 27.0–34.3 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 84.7 ms | 58.3–111.1 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 114 ms | 86–142 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 27.9 fps | 20.5–35.2 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 33.7 ms | 27.5–39.9 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 82.3 ms | 56.1–108.4 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 115 ms | 82–149 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 29.3 fps | 19.1–39.6 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 27.4 ms | 18.9–36.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 81.5 ms | 53.5–109.4 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 115 ms | 75–155 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 27.5 fps | 22.8–32.1 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 24.3 ms | 23.4–25.2 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 83.9 ms | 68.2–99.7 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 152 ms | 139–166 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 20.4 fps | 20.0–20.9 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 36.0 ms | 34.1–37.9 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 116.8 ms | 112.4–121.2 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 144 ms | 138–150 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 17.3 fps | 16.9–17.8 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 49.9 ms | 44.1–55.8 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 115.9 ms | 103.1–128.8 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 163 ms | 119–207 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 19.3 fps | 19.3–19.3 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 42.3 ms | 39.9–44.6 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 109.6 ms | 107.0–112.2 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 135 ms | 131–140 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 24.8 fps | 16.4–33.3 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 41.8 ms | 19.4–64.1 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 103.0 ms | 70.0–136.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 144 ms | 138–151 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 21.4 fps | 17.4–25.3 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 34.7 ms | 23.4–45.9 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 113.9 ms | 111.7–116.1 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 165 ms | 156–174 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 19.6 fps | 17.5–21.8 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 49.0 ms | 34.6–63.4 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 105.5 ms | 101.5–109.5 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 142 ms | 140–144 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 24.1 fps | 18.4–29.7 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 36.9 ms | 29.4–44.5 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 94.1 ms | 67.3–121.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 128 ms | 110–146 | 2 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| 1,000 markers | MapLibre GL JS | Add the markers | 45 ms | 32–58 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 18.8 fps | 18.6–19.1 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 105.9 ms | 103.7–108.0 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 135 ms | 129–141 | 2 |
| 1,000 markers | This library, main thread | Add the markers | 3 ms | 2–3 | 2 |
| 1,000 markers | This library, main thread | Pan: frames per second | 22.9 fps | 21.5–24.3 | 2 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 107.8 ms | 102.9–112.6 | 2 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 170 ms | 145–195 | 2 |
| 1,000 markers | This library, worker | Add the markers | 2 ms | 2–3 | 2 |
| 1,000 markers | This library, worker | Pan: frames per second | 21.3 fps | 16.3–26.2 | 2 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 111.5 ms | 95.1–127.9 | 2 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 162 ms | 158–165 | 2 |
| 10,000 markers | MapLibre GL JS | Add the markers | 489 ms | 433–545 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 2.4 fps | 1.8–3.0 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 684.0 ms | 490.8–877.2 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 704 ms | 530–877 | 2 |
| 10,000 markers | This library, main thread | Add the markers | 1 ms | 1–2 | 2 |
| 10,000 markers | This library, main thread | Pan: frames per second | 19.6 fps | 17.3–21.8 | 2 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 118.3 ms | 117.5–119.1 | 2 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 161 ms | 147–175 | 2 |
| 10,000 markers | This library, worker | Add the markers | 1 ms | 1–1 | 2 |
| 10,000 markers | This library, worker | Pan: frames per second | 18.0 fps | 15.8–20.3 | 2 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 113.7 ms | 102.6–124.8 | 2 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 178 ms | 175–182 | 2 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 353 ms | 348–358 | 2 |
| GeoJSON setData | MapLibre GL JS | Frames per second during the updates | 21.4 fps | 21.4–21.5 | 2 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 25.2 /s | 23.8–26.7 | 2 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 144 ms | 139–149 | 2 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 197 ms | 92–302 | 2 |
| GeoJSON setData | This library, main thread | addSource to idle | 82 ms | 82–83 | 2 |
| GeoJSON setData | This library, main thread | Frames per second during the updates | 21.6 fps | 17.6–25.5 | 2 |
| GeoJSON setData | This library, main thread | setData calls per second | 23.3 /s | 18.3–28.3 | 2 |
| GeoJSON setData | This library, main thread | Worst frame gap | 131 ms | 115–147 | 2 |
| GeoJSON setData | This library, main thread | Last setData to idle | 125 ms | 2–249 | 2 |
| GeoJSON setData | This library, worker | addSource to idle | 335 ms | 305–366 | 2 |
| GeoJSON setData | This library, worker | Frames per second during the updates | 23.7 fps | 20.5–26.9 | 2 |
| GeoJSON setData | This library, worker | setData calls per second | 25.2 /s | 21.7–28.8 | 2 |
| GeoJSON setData | This library, worker | Worst frame gap | 134 ms | 118–149 | 2 |
| GeoJSON setData | This library, worker | Last setData to idle | 121 ms | 52–189 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 4967 ms | 4060–5874 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 0.5 ms | 0.2–0.7 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 474 ms | 424–523 | 2 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 1869 ms | 1836–1902 | 2 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 118 ms | 66–171 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 5997 ms | 5459–6536 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 0.4 ms | 0.2–0.5 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 358 ms | 329–388 | 2 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 1220 ms | 1048–1392 | 2 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 53 ms | 11–95 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 4559 ms | 3818–5300 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 0.4 ms | 0.1–0.7 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 449 ms | 397–502 | 2 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 2033 ms | 2030–2037 | 2 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 103 ms | 101–105 | 2 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 816 ms | 751–882 | 2 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 27757 ms | 26989–28524 | 2 |
| Images | MapLibre GL JS | Frames per second during the updates | 18.0 fps | 17.5–18.5 | 2 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 258 ms | 155–360 | 2 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 1.8 ms | 1.8–1.8 | 2 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 100 ms | 55–145 | 2 |
| Images | This library, main thread | addImage and the icon layer: to idle | 304 ms | 284–324 | 2 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 27792 ms | 25260–30323 | 2 |
| Images | This library, main thread | Frames per second during the updates | 18.2 fps | 16.5–19.8 | 2 |
| Images | This library, main thread | Worst frame gap during the updates | 156 ms | 155–157 | 2 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 1.2 ms | 0.9–1.5 | 2 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 50 ms | 17–83 | 2 |
| Images | This library, worker | addImage and the icon layer: to idle | 401 ms | 351–450 | 2 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 25336 ms | 24556–26117 | 2 |
| Images | This library, worker | Frames per second during the updates | 19.8 fps | 19.2–20.4 | 2 |
| Images | This library, worker | Worst frame gap during the updates | 153 ms | 151–155 | 2 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 2.4 ms | 2.3–2.5 | 2 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 139 ms | 94–183 | 2 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 658 ms | 604–712 | 2 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 49.3 ms | 38.2–60.4 | 2 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -1 | -1–-1 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 1036 ms | 985–1087 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 20.0 fps | 19.5–20.6 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 155 ms | 155–155 | 2 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 346 ms | 332–361 | 2 |
| Lifecycle | This library, main thread | remove(), median of 8 | 13.7 ms | 11.1–16.4 | 2 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 | 0–0 | 2 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 917 ms | 714–1121 | 2 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 19.8 fps | 17.5–22.2 | 2 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 145 ms | 145–146 | 2 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 495 ms | 482–509 | 2 |
| Lifecycle | This library, worker | remove(), median of 8 | 0.3 ms | 0.2–0.3 | 2 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -1 | -1–-1 | 2 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 867 ms | 747–988 | 2 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 18.1 fps | 17.2–19.1 | 2 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 152 ms | 139–165 | 2 |
| Cold start | MapLibre GL JS | First tile request | 503 ms | 491–509 | 5 |
| Cold start | MapLibre GL JS | First frame | 388 ms | 377–395 | 5 |
| Cold start | MapLibre GL JS | Idle | 1213 ms | 1207–1313 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 7 | 7–7 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, main thread | First tile request | 491 ms | 470–521 | 5 |
| Cold start | This library, main thread | First frame | 507 ms | 487–538 | 5 |
| Cold start | This library, main thread | Idle | 1059 ms | 957–1132 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 29 | 29–29 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, worker | First tile request | 492 ms | 474–503 | 5 |
| Cold start | This library, worker | First frame | 511 ms | 491–523 | 5 |
| Cold start | This library, worker | Idle | 1161 ms | 990–1235 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 14 | 14–14 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
