# Results in browsers

Commit ad1ff35bf71fe2c51ff051a6feaa80a01d5009da, 2026-12-06T16:46Z. The workflow "Browsers" writes this branch.

## Behaviour tests

| System and browser | Pass | Fail |
|---|---|---|
| darwin-chromium-interact | 849 | 8 |
| darwin-chromium-rest | 640 | 1 |
| darwin-firefox-interact | 779 | 15 |
| darwin-firefox-rest | 579 | 25 |
| darwin-webkit-interact | 791 | 4 |
| darwin-webkit-rest | 599 | 3 |
| linux-chromium-interact | 857 | 0 |
| linux-chromium-rest | 641 | 0 |
| linux-firefox-interact | 791 | 3 |
| linux-firefox-rest | 597 | 4 |
| linux-webkit-interact | 773 | 5 |
| linux-webkit-rest | 582 | 4 |
| win32-chromium-interact | 856 | 1 |
| win32-chromium-rest | 636 | 3 |
| win32-firefox-interact | 791 | 3 |
| win32-firefox-rest | 596 | 4 |
| win32-webkit-interact | 721 | 10 |
| win32-webkit-rest | 572 | 2 |

## Benchmarks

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
### darwin-firefox (firefox 159.0)

darwin 25.6.0 arm64, Apple M1 (Virtual)

GPU: Apple M1, or similar · secure context: yes · screen pixel ratio 1 · map-jr-gl 0.12.0, commit unknown · MapLibre GL JS 6.20.0 · Gecko/20100101 Firefox/159.0

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 7 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 11994 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 402 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 8540 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 3577 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 192 ms |  | 1 |
| Load to idle | This library, main thread | load event | 3576 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 1443 ms |  | 1 |
| Load to idle | This library, worker | First frame | 264 ms |  | 1 |
| Load to idle | This library, worker | load event | 1443 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 29613 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 0.2 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 582.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 18868.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 18868 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 11301 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 1.2 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 533.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 1922.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 1922 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 21291 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 0.8 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 1314.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 2021.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 2021 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 1693 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 2.7 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 431.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 612.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 712 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 1312 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 2.5 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 377.5 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 819.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 819 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 3929 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 102.0 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 11.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 18.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 18 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 19040 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 0.6 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 1476.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 2056.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 2056 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 4518 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 1.2 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 803.5 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 899.0 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 899 ms |  | 1 |
| Globe | This library, worker | Load to idle | 3368 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 57.0 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 17.0 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 22.0 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 136 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 2.0 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 523.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 695.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 695 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 2.2 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 428.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 938.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 938 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 1.7 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 615.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 644.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 644 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 0.6 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 1703.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 1703.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 1703 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 2.1 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 474.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 995.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 995 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 1.3 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 750.0 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 854.0 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 854 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 1.1 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 911.5 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 1221.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 1221 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 1.9 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 431.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 794.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 794 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 333.3 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 3.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 3.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 3 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 40.0 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 18.0 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 37.0 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 181 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 57.3 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 16.0 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 24.0 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 28 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 60.1 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 16.0 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 20.0 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 24 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 0.8 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 1311.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 1881.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 1881 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 1.5 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 639.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 855.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 855 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 1.8 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 622.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 1070.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 1070 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 2.2 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 585.5 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 612.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 612 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 1.6 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 604.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 1283.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 1283 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 0.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 1084.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 1482.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 1482 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 0.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 1130.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 1561.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 1561 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 1.1 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 889.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 963.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 963 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 59.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 22.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 31 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 60.3 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 15.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 29.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 32 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 63.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 16.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 19.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 19 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 60.2 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 16.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 22.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 29 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 0.4 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 2585.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 2585.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 2585 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 1.3 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 763.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 763.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 763 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 0.9 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 1158.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 1158.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 1158 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 1.0 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 1029.5 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 1696.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 1696 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 0.9 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 1027.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 2202.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 2202 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 0.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 1734.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 2277.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 2277 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 0.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 0.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 0.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 0.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 61.5 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 13.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 27.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 33 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 60.3 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 20.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 25 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 77 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 4.2 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 493.0 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 548 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 4 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 2.7 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 1046.0 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 1046 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 1 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 0.0 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | n/a ms |  | 0 |
| 1,000 markers | This library, worker | Pan: worst frame gap | n/a ms |  | 0 |
| 10,000 markers | MapLibre GL JS | Add the markers | 582 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 4.4 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 401.0 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 523 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 1 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 3.3 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 774.0 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 854 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 5 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 6.0 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 1117.0 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 1117 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 1427 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Frames per second during the updates | 2.8 fps |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 4.2 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 514 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 4 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 1171 ms |  | 1 |
| GeoJSON setData | This library, main thread | Frames per second during the updates | 2.5 fps |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 2.9 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 796 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 843 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 1660 ms |  | 1 |
| GeoJSON setData | This library, worker | Frames per second during the updates | 40.5 fps |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 60.0 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 65 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 2797 ms |  | 1 |

Errors: bench: run 1 of the page did not end within 15 min; the page says: Running 32 of 39, run 1 of 1: Run-time edits: This library, main thread
### darwin-webkit (webkit 27.2)

darwin 25.6.0 arm64, Apple M1 (Virtual)

GPU: Apple GPU · secure context: yes · screen pixel ratio 1 · map-jr-gl 0.12.0, commit unknown · MapLibre GL JS 6.20.0 · AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Safari/605.1.15

Runs of the page: 2 in 12.5 min.

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 1648 ms | 1015–2280 | 2 |
| Load to idle | MapLibre GL JS | First frame | 186 ms | 134–238 | 2 |
| Load to idle | MapLibre GL JS | load event | 1599 ms | 949–2249 | 2 |
| Load to idle | This library, main thread | Load to idle | 794 ms | 692–896 | 2 |
| Load to idle | This library, main thread | First frame | 171 ms | 145–196 | 2 |
| Load to idle | This library, main thread | load event | 794 ms | 692–896 | 2 |
| Load to idle | This library, worker | Load to idle | 680 ms | 636–723 | 2 |
| Load to idle | This library, worker | First frame | 142 ms | 114–170 | 2 |
| Load to idle | This library, worker | load event | 680 ms | 636–723 | 2 |
| 3D terrain | MapLibre GL JS | Load to idle | 2399 ms | 1716–3082 | 2 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 51.7 fps | 51.1–52.3 | 2 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 23.0 ms | 23.0–23.0 | 2 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 115 ms | 113–116 | 2 |
| 3D terrain | This library, main thread | Load to idle | 1200 ms | 1172–1228 | 2 |
| 3D terrain | This library, main thread | Pan: frames per second | 57.6 fps | 57.3–57.8 | 2 |
| 3D terrain | This library, main thread | Pan: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 20.5 ms | 20.0–21.0 | 2 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 76 ms | 67–84 | 2 |
| 3D terrain | This library, worker | Load to idle | 1326 ms | 1154–1497 | 2 |
| 3D terrain | This library, worker | Pan: frames per second | 54.6 fps | 52.7–56.6 | 2 |
| 3D terrain | This library, worker | Pan: median frame gap | 18.0 ms | 17.0–19.0 | 2 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 22.0 ms | 21.0–23.0 | 2 |
| 3D terrain | This library, worker | Pan: worst frame gap | 102 ms | 81–123 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 1335 ms | 1233–1437 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 46.6 fps | 45.1–48.0 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 17.5 ms | 17.0–18.0 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 35.5 ms | 32.0–39.0 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 107 ms | 106–107 | 2 |
| Pitch 85 with sky | This library, main thread | Load to idle | 931 ms | 928–933 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 57.0 fps | 54.7–59.3 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 22.0 ms | 21.0–23.0 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 92 ms | 34–150 | 2 |
| Pitch 85 with sky | This library, worker | Load to idle | 822 ms | 812–832 | 2 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 56.0 fps | 54.4–57.5 | 2 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 17.5 ms | 17.0–18.0 | 2 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 22.0 ms | 21.0–23.0 | 2 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 42 ms | 33–50 | 2 |
| Globe | MapLibre GL JS | Load to idle | 1987 ms | 1554–2420 | 2 |
| Globe | MapLibre GL JS | Turn: frames per second | 59.7 fps | 59.4–60.0 | 2 |
| Globe | MapLibre GL JS | Turn: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 38 ms | 31–44 | 2 |
| Globe | This library, main thread | Load to idle | 803 ms | 687–918 | 2 |
| Globe | This library, main thread | Turn: frames per second | 60.0 fps | 60.0–60.1 | 2 |
| Globe | This library, main thread | Turn: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 19.0 ms | 19.0–19.0 | 2 |
| Globe | This library, main thread | Turn: worst frame gap | 27 ms | 25–29 | 2 |
| Globe | This library, worker | Load to idle | 706 ms | 703–709 | 2 |
| Globe | This library, worker | Turn: frames per second | 54.6 fps | 51.3–57.9 | 2 |
| Globe | This library, worker | Turn: median frame gap | 18.5 ms | 17.0–20.0 | 2 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 22.0 ms | 20.0–24.0 | 2 |
| Globe | This library, worker | Turn: worst frame gap | 41 ms | 31–50 | 2 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 57.6 fps | 56.4–58.8 | 2 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 16.5 ms | 16.0–17.0 | 2 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 21.0 ms | 21.0–21.0 | 2 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 92 ms | 49–135 | 2 |
| Camera | MapLibre GL JS | Pan: frames per second | 46.5 fps | 44.2–48.8 | 2 |
| Camera | MapLibre GL JS | Pan: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 30.5 ms | 24.0–37.0 | 2 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 189 ms | 131–246 | 2 |
| Camera | MapLibre GL JS | Rotation: frames per second | 59.8 fps | 59.6–60.1 | 2 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 20.0 ms | 20.0–20.0 | 2 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 31 ms | 28–33 | 2 |
| Camera | MapLibre GL JS | Zoom: frames per second | 49.1 fps | 49.0–49.2 | 2 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 30.0 ms | 22.0–38.0 | 2 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 148 ms | 83–213 | 2 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera | This library, main thread | Static repaint: frames per second | 58.6 fps | 57.8–59.3 | 2 |
| Camera | This library, main thread | Static repaint: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Camera | This library, main thread | Static repaint: worst frame gap | 47 ms | 36–58 | 2 |
| Camera | This library, main thread | Pan: frames per second | 56.9 fps | 53.8–60.1 | 2 |
| Camera | This library, main thread | Pan: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 21.5 ms | 20.0–23.0 | 2 |
| Camera | This library, main thread | Pan: worst frame gap | 68 ms | 26–109 | 2 |
| Camera | This library, main thread | Rotation: frames per second | 59.0 fps | 57.9–60.1 | 2 |
| Camera | This library, main thread | Rotation: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 20.5 ms | 20.0–21.0 | 2 |
| Camera | This library, main thread | Rotation: worst frame gap | 37 ms | 25–49 | 2 |
| Camera | This library, main thread | Zoom: frames per second | 59.6 fps | 59.6–59.6 | 2 |
| Camera | This library, main thread | Zoom: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 20.0 ms | 20.0–20.0 | 2 |
| Camera | This library, main thread | Zoom: worst frame gap | 35 ms | 31–38 | 2 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera | This library, worker | Static repaint: frames per second | 56.5 fps | 56.2–56.8 | 2 |
| Camera | This library, worker | Static repaint: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 20.0 ms | 20.0–20.0 | 2 |
| Camera | This library, worker | Static repaint: worst frame gap | 96 ms | 57–134 | 2 |
| Camera | This library, worker | Pan: frames per second | 56.4 fps | 53.6–59.2 | 2 |
| Camera | This library, worker | Pan: median frame gap | 17.5 ms | 17.0–18.0 | 2 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 21.0 ms | 19.0–23.0 | 2 |
| Camera | This library, worker | Pan: worst frame gap | 28 ms | 25–31 | 2 |
| Camera | This library, worker | Rotation: frames per second | 56.5 fps | 53.9–59.2 | 2 |
| Camera | This library, worker | Rotation: median frame gap | 17.8 ms | 17.0–18.5 | 2 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 21.5 ms | 20.0–23.0 | 2 |
| Camera | This library, worker | Rotation: worst frame gap | 40 ms | 31–49 | 2 |
| Camera | This library, worker | Zoom: frames per second | 56.0 fps | 53.4–58.7 | 2 |
| Camera | This library, worker | Zoom: median frame gap | 18.0 ms | 17.0–19.0 | 2 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 21.0 ms | 19.0–23.0 | 2 |
| Camera | This library, worker | Zoom: worst frame gap | 32 ms | 29–35 | 2 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 57.7 fps | 56.8–58.6 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 90 ms | 49–130 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 54.0 fps | 53.0–55.1 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 22.0 ms | 20.0–24.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 97 ms | 70–124 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 60.1 fps | 60.1–60.1 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 20.0 ms | 20.0–20.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 27 ms | 26–28 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 52.7 fps | 52.5–52.9 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 21.5 ms | 21.0–22.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 144 ms | 134–154 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 59.9 fps | 59.8–60.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 27 ms | 26–28 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 57.9 fps | 57.3–58.5 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 20.5 ms | 20.0–21.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 52 ms | 32–71 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 59.9 fps | 59.9–60.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 24 ms | 23–24 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 58.8 fps | 57.5–60.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 19.0 ms | 19.0–19.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 35 ms | 22–47 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 58.8 fps | 58.8–58.9 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 33 ms | 32–33 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 56.4 fps | 55.4–57.4 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 17.3 ms | 17.0–17.5 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 21.0 ms | 20.0–22.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 44 ms | 43–45 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 55.8 fps | 55.5–56.2 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 17.5 ms | 17.0–18.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 21.0 ms | 20.0–22.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 45 ms | 38–51 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 56.8 fps | 53.9–59.6 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 17.5 ms | 16.0–19.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 21.0 ms | 19.0–23.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 40 ms | 29–51 | 2 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 57.9 fps | 57.4–58.4 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 16.5 ms | 16.0–17.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 20.5 ms | 20.0–21.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 61 ms | 42–80 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 52.9 fps | 52.5–53.3 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 22.5 ms | 21.0–24.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 97 ms | 93–100 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 60.1 fps | 60.1–60.1 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 26 ms | 24–27 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 47.6 fps | 45.8–49.3 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 24.0 ms | 22.0–26.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 147 ms | 127–166 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 59.6 fps | 59.4–59.8 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 20.0 ms | 19.0–21.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 32 ms | 29–35 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 59.4 fps | 59.2–59.6 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 21.5 ms | 21.0–22.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 50 ms | 40–59 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 59.2 fps | 58.7–59.6 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 36 ms | 33–39 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 59.6 fps | 59.1–60.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 16.5 ms | 16.0–17.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 31 ms | 22–39 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 46.0 fps | 44.5–47.5 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 20.5 ms | 20.0–21.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 31.0 ms | 29.0–33.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 49 ms | 46–51 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 42.7 fps | 40.1–45.4 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 20.5 ms | 19.0–22.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 37.0 ms | 34.0–40.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 79 ms | 77–80 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 45.0 fps | 40.6–49.5 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 20.5 ms | 19.0–22.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 34.0 ms | 28.0–40.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 62 ms | 50–73 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 49.3 fps | 44.8–53.9 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 18.3 ms | 18.0–18.5 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 27.5 ms | 22.0–33.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 70 ms | 52–87 | 2 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| 1,000 markers | MapLibre GL JS | Add the markers | 109 ms | 100–117 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 26.3 fps | 25.8–26.7 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 66.5 ms | 66.0–67.0 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 181 ms | 173–188 | 2 |
| 1,000 markers | This library, main thread | Add the markers | 7 ms | 4–9 | 2 |
| 1,000 markers | This library, main thread | Pan: frames per second | 58.4 fps | 57.0–59.8 | 2 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 20.0 ms | 20.0–20.0 | 2 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 61 ms | 36–86 | 2 |
| 1,000 markers | This library, worker | Add the markers | 1 ms | 0–1 | 2 |
| 1,000 markers | This library, worker | Pan: frames per second | 55.2 fps | 52.9–57.6 | 2 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 22.0 ms | 21.0–23.0 | 2 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 58 ms | 38–78 | 2 |
| 10,000 markers | MapLibre GL JS | Add the markers | 911 ms | 807–1014 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 3.0 fps | 2.8–3.1 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 562.0 ms | 554.0–570.0 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 752 ms | 680–823 | 2 |
| 10,000 markers | This library, main thread | Add the markers | 5 ms | 2–7 | 2 |
| 10,000 markers | This library, main thread | Pan: frames per second | 57.9 fps | 57.8–57.9 | 2 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 20.0 ms | 20.0–20.0 | 2 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 77 ms | 62–92 | 2 |
| 10,000 markers | This library, worker | Add the markers | 2 ms | 2–2 | 2 |
| 10,000 markers | This library, worker | Pan: frames per second | 55.4 fps | 54.2–56.5 | 2 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 21.5 ms | 21.0–22.0 | 2 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 45 ms | 28–61 | 2 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 314 ms | 249–379 | 2 |
| GeoJSON setData | MapLibre GL JS | Frames per second during the updates | 21.4 fps | 21.2–21.6 | 2 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 44.2 /s | 43.8–44.6 | 2 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 120 ms | 98–141 | 2 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 79 ms | 78–79 | 2 |
| GeoJSON setData | This library, main thread | addSource to idle | 519 ms | 279–759 | 2 |
| GeoJSON setData | This library, main thread | Frames per second during the updates | 48.8 fps | 43.6–54.1 | 2 |
| GeoJSON setData | This library, main thread | setData calls per second | 52.7 /s | 48.3–57.1 | 2 |
| GeoJSON setData | This library, main thread | Worst frame gap | 131 ms | 79–183 | 2 |
| GeoJSON setData | This library, main thread | Last setData to idle | 148 ms | 71–224 | 2 |
| GeoJSON setData | This library, worker | addSource to idle | 283 ms | 225–341 | 2 |
| GeoJSON setData | This library, worker | Frames per second during the updates | 51.1 fps | 50.0–52.3 | 2 |
| GeoJSON setData | This library, worker | setData calls per second | 39.2 /s | 28.8–49.6 | 2 |
| GeoJSON setData | This library, worker | Worst frame gap | 72 ms | 68–75 | 2 |
| GeoJSON setData | This library, worker | Last setData to idle | 96 ms | 11–180 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 1991 ms | 1982–2000 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 0.5 ms | 0.0–1.0 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 335 ms | 334–336 | 2 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 503 ms | 493–513 | 2 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 30 ms | 30–30 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 2213 ms | 2071–2355 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 0.0 ms | 0.0–0.0 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 317 ms | 315–318 | 2 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 579 ms | 527–630 | 2 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 24 ms | 22–25 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 2075 ms | 2048–2101 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 0.5 ms | 0.0–1.0 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 356 ms | 345–367 | 2 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 541 ms | 532–550 | 2 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 38 ms | 30–46 | 2 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 649 ms | 643–654 | 2 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 8362 ms | 8353–8371 | 2 |
| Images | MapLibre GL JS | Frames per second during the updates | 59.8 fps | 59.7–59.9 | 2 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 48 ms | 38–57 | 2 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 1.0 ms | 1.0–1.0 | 2 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 14 ms | 11–16 | 2 |
| Images | This library, main thread | addImage and the icon layer: to idle | 334 ms | 302–365 | 2 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 8446 ms | 8389–8502 | 2 |
| Images | This library, main thread | Frames per second during the updates | 59.2 fps | 58.8–59.6 | 2 |
| Images | This library, main thread | Worst frame gap during the updates | 81 ms | 80–81 | 2 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 1.5 ms | 1.0–2.0 | 2 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 16 ms | 14–18 | 2 |
| Images | This library, worker | addImage and the icon layer: to idle | 313 ms | 305–320 | 2 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 8679 ms | 8393–8964 | 2 |
| Images | This library, worker | Frames per second during the updates | 55.1 fps | 51.1–59.1 | 2 |
| Images | This library, worker | Worst frame gap during the updates | 202 ms | 61–343 | 2 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 2.0 ms | 1.0–3.0 | 2 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 54 ms | 51–57 | 2 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 1081 ms | 964–1198 | 2 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 8.5 ms | 6.0–11.0 | 2 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -2 | -2–-2 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 1826 ms | 1557–2094 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 57.0 fps | 56.8–57.2 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 78 ms | 68–87 | 2 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 480 ms | 470–490 | 2 |
| Lifecycle | This library, main thread | remove(), median of 8 | 15.5 ms | 15.5–15.5 | 2 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 | 0–0 | 2 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 1018 ms | 818–1217 | 2 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 58.3 fps | 57.5–59.0 | 2 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 64 ms | 47–80 | 2 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 479 ms | 474–484 | 2 |
| Lifecycle | This library, worker | remove(), median of 8 | 0.8 ms | 0.5–1.0 | 2 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -2 | -2–-2 | 2 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 1294 ms | 1083–1504 | 2 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 50.9 fps | 49.0–52.7 | 2 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 125 ms | 122–127 | 2 |
| Cold start | MapLibre GL JS | First tile request | 497 ms | 480–671 | 5 |
| Cold start | MapLibre GL JS | First frame | 392 ms | 346–459 | 5 |
| Cold start | MapLibre GL JS | Idle | 1811 ms | 1310–1955 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 9 | 9–9 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, main thread | First tile request | 446 ms | 419–468 | 5 |
| Cold start | This library, main thread | First frame | 484 ms | 442–501 | 5 |
| Cold start | This library, main thread | Idle | 1192 ms | 1020–1385 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 31 | 31–31 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, worker | First tile request | 456 ms | 440–489 | 5 |
| Cold start | This library, worker | First frame | 490 ms | 466–536 | 5 |
| Cold start | This library, worker | Idle | 1253 ms | 1153–1501 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 16 | 16–16 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
### linux-chromium (chromium 159.0.8154.6)

linux 7.0.0-1018-aws x64, Intel(R) Xeon(R) 6975P-C

GPU: ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver) · secure context: yes · screen pixel ratio 1 · map-jr-gl 0.12.0, commit unknown · MapLibre GL JS 6.20.0 · AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/159.0.8154.6 Safari/537.36

Runs of the page: 1 in 11.9 min.

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 590 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 66 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 580 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 435 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 69 ms |  | 1 |
| Load to idle | This library, main thread | load event | 435 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 336 ms |  | 1 |
| Load to idle | This library, worker | First frame | 54 ms |  | 1 |
| Load to idle | This library, worker | load event | 336 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 591 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 18.1 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 16.6 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 98.1 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 686 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 393 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 7.4 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 21.1 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 350.5 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 789 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 470 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 7.8 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 17.4 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 351.4 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 688 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 734 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 14.2 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 29.6 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 163.1 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 179 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 762 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 8.5 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 148.9 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 195.4 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 301 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 733 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 10.6 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 123.9 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 191.5 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 325 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 757 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 12.3 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 66.4 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 133.3 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 558 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 717 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 36.4 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 28.8 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 34.9 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 52 ms |  | 1 |
| Globe | This library, worker | Load to idle | 435 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 45.6 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 16.8 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 44.5 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 120 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 17.7 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 17.3 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 116.9 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 307 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 8.2 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 112.8 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 196.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 309 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 8.7 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 115.2 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 127.4 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 261 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 6.7 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 141.8 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 251.2 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 252 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 14.2 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 17.3 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 136.2 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 309 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 7.5 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 134.3 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 241.7 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 255 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 7.1 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 136.8 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 200.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 295 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 6.3 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 156.7 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 205.5 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 319 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 20.3 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 17.5 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 127.9 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 251 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 9.2 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 124.5 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 253.7 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 261 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 7.1 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 134.1 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 270.3 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 510 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 4.8 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 207.4 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 557.1 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 557 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 13.6 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 16.8 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 195.3 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 384 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 4.8 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 192.6 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 279.1 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 279 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 6.1 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 191.7 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 195.1 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 201 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 4.4 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 216.3 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 325.8 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 326 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 12.6 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 17.1 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 242.4 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 346 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 3.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 245.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 345.3 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 345 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 4.0 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 247.2 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 262.2 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 262 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 4.0 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 254.3 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 270.4 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 270 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 15.0 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 17.6 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 236.9 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 250 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 5.5 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 234.1 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 324.1 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 484 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 5.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 238.1 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 251.8 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 472 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 3.6 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 257.9 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 958.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 959 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 12.5 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 308.7 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 607 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 2.5 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 309.3 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 675.2 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 675 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 2.7 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 311.3 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 613.1 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 613 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 3.3 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 379.5 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 451.2 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 451 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 9.3 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 16.8 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 409.7 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 814 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 2.8 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 415.6 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 507.8 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 508 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 2.4 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 409.4 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 414.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 415 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 2.8 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 409.8 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 435.7 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 436 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 11.3 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 17.1 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 349.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 816 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 3.2 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 387.1 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 811.8 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 812 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 2.4 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 410.1 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 412.9 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 413 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 3.3 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 209.1 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 799.2 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 799 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 37 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 12.6 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 164.6 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 427 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 2 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 11.4 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 138.9 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 341 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 1 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 14.2 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 165.8 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 256 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 356 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 3.2 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 406.9 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 617 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 1 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 10.4 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 147.0 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 161 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 6 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 11.1 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 255.7 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 290 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 285 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Frames per second during the updates | 9.4 fps |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 12.5 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 293 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 2 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 132 ms |  | 1 |
| GeoJSON setData | This library, main thread | Frames per second during the updates | 13.4 fps |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 13.8 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 378 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 2 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 346 ms |  | 1 |
| GeoJSON setData | This library, worker | Frames per second during the updates | 14.4 fps |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 16.7 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 294 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 275 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 8938 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 0.4 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 566 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 3319 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 126 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 11098 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 0.2 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 394 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 4084 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 25 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 7383 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 0.2 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 435 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 3682 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 21 ms |  | 1 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 641 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 57049 ms |  | 1 |
| Images | MapLibre GL JS | Frames per second during the updates | 8.8 fps |  | 1 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 235 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 0.6 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 110 ms |  | 1 |
| Images | This library, main thread | addImage and the icon layer: to idle | 291 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 65104 ms |  | 1 |
| Images | This library, main thread | Frames per second during the updates | 7.7 fps |  | 1 |
| Images | This library, main thread | Worst frame gap during the updates | 263 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 1.5 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 130 ms |  | 1 |
| Images | This library, worker | addImage and the icon layer: to idle | 408 ms |  | 1 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 54197 ms |  | 1 |
| Images | This library, worker | Frames per second during the updates | 8.0 fps |  | 1 |
| Images | This library, worker | Worst frame gap during the updates | 636 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 6.0 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 366 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 485 ms |  | 1 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 482.1 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | 0 |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 802 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 7.9 fps |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 272 ms |  | 1 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 259 ms |  | 1 |
| Lifecycle | This library, main thread | remove(), median of 8 | 378.7 ms |  | 1 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 |  | 1 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 722 ms |  | 1 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 6.0 fps |  | 1 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 335 ms |  | 1 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 813 ms |  | 1 |
| Lifecycle | This library, worker | remove(), median of 8 | 0.3 ms |  | 1 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 785 ms |  | 1 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 7.0 fps |  | 1 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 551 ms |  | 1 |
| Cold start | MapLibre GL JS | First tile request | 523 ms | 495–535 | 5 |
| Cold start | MapLibre GL JS | First frame | 425 ms | 402–443 | 5 |
| Cold start | MapLibre GL JS | Idle | 1087 ms | 1057–1114 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 7 | 7–7 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, main thread | First tile request | 503 ms | 475–510 | 5 |
| Cold start | This library, main thread | First frame | 512 ms | 486–519 | 5 |
| Cold start | This library, main thread | Idle | 1018 ms | 966–1046 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 30 | 30–30 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, worker | First tile request | 500 ms | 496–529 | 5 |
| Cold start | This library, worker | First frame | 509 ms | 504–538 | 5 |
| Cold start | This library, worker | Idle | 1019 ms | 1003–1047 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 15 | 15–15 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
### linux-firefox (firefox 159.0)

linux 7.0.0-1020-azure x64, AMD EPYC 7763 64-Core Processor

GPU: llvmpipe, or similar · secure context: yes · screen pixel ratio 1 · map-jr-gl 0.12.0, commit unknown · MapLibre GL JS 6.20.0 · Gecko/20100101 Firefox/159.0

Runs of the page: 1 in 9.1 min.

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 1878 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 150 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 1742 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 983 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 158 ms |  | 1 |
| Load to idle | This library, main thread | load event | 983 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 565 ms |  | 1 |
| Load to idle | This library, worker | First frame | 144 ms |  | 1 |
| Load to idle | This library, worker | load event | 565 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 4242 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 7.5 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 60.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 432.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 626 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 1565 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 13.3 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 69.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 116.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 192 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 2294 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 11.9 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 17.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 32.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 2666 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 1628 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 11.8 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 75.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 148.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 200 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 945 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 9.5 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 102.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 175.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 216 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 1105 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 18.3 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 16.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 47.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 867 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 4018 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 18.3 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 52.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 70.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 93 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 1021 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 57.2 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 17.0 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 21.0 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 39 ms |  | 1 |
| Globe | This library, worker | Load to idle | 543 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 59.0 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 17.0 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 20.0 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 41 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 16.6 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 67.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 69.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 69 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 14.4 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 68.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 102.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 133 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 13.4 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 69.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 89.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 100 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 21.3 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 47.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 81.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 95 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 16.7 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 54.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 81.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 109 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 13.2 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 69.5 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 114.0 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 140 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 13.1 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 71.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 90.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 104 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 27.4 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 34.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 56.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 83 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 59.1 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 17.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 23.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 41 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 55.6 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 16.5 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 37.0 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 37 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 36.7 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 16.0 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 25.0 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 921 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 58.2 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 17.0 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 25.0 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 72 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 10.7 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 99.5 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 103.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 116 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 9.1 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 103.5 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 169.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 194 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 9.3 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 106.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 119.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 132 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 12.8 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 84.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 116.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 155 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 11.2 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 85.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 114.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 116 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 8.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 103.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 175.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 236 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 9.4 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 103.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 120.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 123 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 15.7 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 53.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 101.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 114 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 58.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 16.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 23.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 47 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 45.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 16.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 52.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 52 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 11.0 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 15.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 29.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 1943 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 58.3 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 23.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 66 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 6.9 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 148.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 175.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 182 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 5.8 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 154.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 267.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 327 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 6.3 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 155.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 189.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 278 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 7.2 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 142.5 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 193.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 238 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 7.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 138.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 175.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 263 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 6.2 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 155.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 298.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 316 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 6.5 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 153.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 167.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 173 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 9.8 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 87.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 136.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 169 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 50.4 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 35.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 44 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 53.3 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 19.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 31.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 31 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 55.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 18.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 26.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 35 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 57.8 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 22.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 85 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 110 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 19.1 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 88.0 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 104 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 2 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 22.1 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 71.0 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 128 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 1 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 44.0 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 24.0 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 448 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 958 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 5.1 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 230.0 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 262 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 2 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 21.0 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 70.0 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 163 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 6 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 48.2 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 24.0 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 299 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 347 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Frames per second during the updates | 11.7 fps |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 12.9 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 146 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 178 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 698 ms |  | 1 |
| GeoJSON setData | This library, main thread | Frames per second during the updates | 11.2 fps |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 13.8 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 189 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 154 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 802 ms |  | 1 |
| GeoJSON setData | This library, worker | Frames per second during the updates | 16.7 fps |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 58.8 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 1203 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 373 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 6430 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 0.0 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 423 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 1793 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 138 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 6470 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 0.0 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 324 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 2040 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 15 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 2117 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 362 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 564 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 38 ms |  | 1 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 753 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 31119 ms |  | 1 |
| Images | MapLibre GL JS | Frames per second during the updates | 16.1 fps |  | 1 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 90 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 0.0 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 67 ms |  | 1 |
| Images | This library, main thread | addImage and the icon layer: to idle | 409 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 29510 ms |  | 1 |
| Images | This library, main thread | Frames per second during the updates | 17.0 fps |  | 1 |
| Images | This library, main thread | Worst frame gap during the updates | 100 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 8.0 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 46 ms |  | 1 |
| Images | This library, worker | addImage and the icon layer: to idle | 542 ms |  | 1 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 8526 ms |  | 1 |
| Images | This library, worker | Frames per second during the updates | 58.8 fps |  | 1 |
| Images | This library, worker | Worst frame gap during the updates | 66 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 8.0 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 64 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 975 ms |  | 1 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 2.5 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 1626 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 10.7 fps |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 160 ms |  | 1 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 541 ms |  | 1 |
| Lifecycle | This library, main thread | remove(), median of 8 | 1.0 ms |  | 1 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 |  | 1 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 1245 ms |  | 1 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 9.9 fps |  | 1 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 223 ms |  | 1 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 671 ms |  | 1 |
| Lifecycle | This library, worker | remove(), median of 8 | 0.5 ms |  | 1 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 1378 ms |  | 1 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 21.7 fps |  | 1 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 678 ms |  | 1 |
| Cold start | MapLibre GL JS | First tile request | 490 ms | 469–491 | 5 |
| Cold start | MapLibre GL JS | First frame | 402 ms | 384–404 | 5 |
| Cold start | MapLibre GL JS | Idle | 1458 ms | 1381–1546 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 7 | 7–7 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 6 | 6–6 | 5 |
| Cold start | This library, main thread | First tile request | 454 ms | 449–465 | 5 |
| Cold start | This library, main thread | First frame | 504 ms | 497–512 | 5 |
| Cold start | This library, main thread | Idle | 1186 ms | 1101–1298 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 30 | 30–30 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 7 | 7–7 | 5 |
| Cold start | This library, worker | First tile request | 460 ms | 460–477 | 5 |
| Cold start | This library, worker | First frame | 506 ms | 501–516 | 5 |
| Cold start | This library, worker | Idle | 1173 ms | 1090–1243 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 15 | 15–15 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 2 | 2–2 | 5 |
### linux-webkit (webkit 27.2)

linux 7.0.0-1018-aws x64, Intel(R) Xeon(R) 6975P-C

GPU: Apple GPU · secure context: yes · screen pixel ratio 1 · map-jr-gl 0.12.0, commit unknown · MapLibre GL JS 6.20.0 · AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Safari/605.1.15

Runs of the page: 2 in 14.4 min.

- worker: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 1282 ms | 828–1735 | 2 |
| Load to idle | MapLibre GL JS | First frame | 163 ms | 89–236 | 2 |
| Load to idle | MapLibre GL JS | load event | 1220 ms | 762–1678 | 2 |
| Load to idle | This library, main thread | Load to idle | 704 ms | 661–747 | 2 |
| Load to idle | This library, main thread | First frame | 90 ms | 89–90 | 2 |
| Load to idle | This library, main thread | load event | 704 ms | 660–747 | 2 |
| Load to idle | This library, worker | Load to idle | 437 ms | 427–447 | 2 |
| Load to idle | This library, worker | First frame | 57 ms | 56–58 | 2 |
| Load to idle | This library, worker | load event | 437 ms | 427–447 | 2 |
| 3D terrain | MapLibre GL JS | Load to idle | 3212 ms | 2817–3606 | 2 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 6.3 fps | 5.8–6.8 | 2 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 87.5 ms | 58.0–117.0 | 2 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 348.5 ms | 319.0–378.0 | 2 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 568 ms | 555–581 | 2 |
| 3D terrain | This library, main thread | Load to idle | 1449 ms | 1430–1467 | 2 |
| 3D terrain | This library, main thread | Pan: frames per second | 15.6 fps | 15.5–15.8 | 2 |
| 3D terrain | This library, main thread | Pan: median frame gap | 58.8 ms | 57.5–60.0 | 2 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 87.5 ms | 86.0–89.0 | 2 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 159 ms | 148–170 | 2 |
| 3D terrain | This library, worker | Load to idle | 1333 ms | 1321–1345 | 2 |
| 3D terrain | This library, worker | Pan: frames per second | 15.8 fps | 15.5–16.1 | 2 |
| 3D terrain | This library, worker | Pan: median frame gap | 58.5 ms | 56.0–61.0 | 2 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 86.5 ms | 85.0–88.0 | 2 |
| 3D terrain | This library, worker | Pan: worst frame gap | 133 ms | 113–152 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 1206 ms | 1032–1380 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 10.7 fps | 10.4–11.1 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 77.3 ms | 76.5–78.0 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 146.0 ms | 144.0–148.0 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 210 ms | 166–254 | 2 |
| Pitch 85 with sky | This library, main thread | Load to idle | 852 ms | 840–864 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 11.8 fps | 11.7–11.9 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 79.8 ms | 79.0–80.5 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 102.0 ms | 99.0–105.0 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 134 ms | 132–136 | 2 |
| Pitch 85 with sky | This library, worker | Load to idle | 558 ms | 534–581 | 2 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 12.2 fps | 12.2–12.2 | 2 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 79.3 ms | 79.0–79.5 | 2 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 97.5 ms | 96.0–99.0 | 2 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 115 ms | 110–119 | 2 |
| Globe | MapLibre GL JS | Load to idle | 2136 ms | 1753–2519 | 2 |
| Globe | MapLibre GL JS | Turn: frames per second | 19.2 fps | 19.2–19.2 | 2 |
| Globe | MapLibre GL JS | Turn: median frame gap | 50.5 ms | 50.0–51.0 | 2 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 58.5 ms | 58.0–59.0 | 2 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 65 ms | 63–67 | 2 |
| Globe | This library, main thread | Load to idle | 753 ms | 578–928 | 2 |
| Globe | This library, main thread | Turn: frames per second | 61.5 fps | 61.1–61.9 | 2 |
| Globe | This library, main thread | Turn: median frame gap | 16.0 ms | 16.0–16.0 | 2 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 18.0 ms | 18.0–18.0 | 2 |
| Globe | This library, main thread | Turn: worst frame gap | 46 ms | 41–50 | 2 |
| Globe | This library, worker | Load to idle | 553 ms | 542–564 | 2 |
| Globe | This library, worker | Turn: frames per second | 61.8 fps | 61.5–62.0 | 2 |
| Globe | This library, worker | Turn: median frame gap | 16.0 ms | 16.0–16.0 | 2 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 18.0 ms | 18.0–18.0 | 2 |
| Globe | This library, worker | Turn: worst frame gap | 40 ms | 32–48 | 2 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 17.7 fps | 17.7–17.7 | 2 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 56.0 ms | 56.0–56.0 | 2 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 61.0 ms | 60.0–62.0 | 2 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 72 ms | 70–73 | 2 |
| Camera | MapLibre GL JS | Pan: frames per second | 15.8 fps | 15.7–15.9 | 2 |
| Camera | MapLibre GL JS | Pan: median frame gap | 58.3 ms | 57.5–59.0 | 2 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 85.5 ms | 85.0–86.0 | 2 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 106 ms | 104–107 | 2 |
| Camera | MapLibre GL JS | Rotation: frames per second | 14.7 fps | 14.4–15.0 | 2 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 67.5 ms | 66.0–69.0 | 2 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 72.0 ms | 70.0–74.0 | 2 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 80 ms | 79–81 | 2 |
| Camera | MapLibre GL JS | Zoom: frames per second | 22.2 fps | 21.5–23.0 | 2 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 34.0 ms | 32.0–36.0 | 2 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 74.0 ms | 73.0–75.0 | 2 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 101 ms | 87–114 | 2 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera | This library, main thread | Static repaint: frames per second | 19.2 fps | 18.9–19.5 | 2 |
| Camera | This library, main thread | Static repaint: median frame gap | 51.0 ms | 50.0–52.0 | 2 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 56.5 ms | 55.0–58.0 | 2 |
| Camera | This library, main thread | Static repaint: worst frame gap | 69 ms | 67–71 | 2 |
| Camera | This library, main thread | Pan: frames per second | 15.2 fps | 15.2–15.3 | 2 |
| Camera | This library, main thread | Pan: median frame gap | 64.0 ms | 64.0–64.0 | 2 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 82.0 ms | 82.0–82.0 | 2 |
| Camera | This library, main thread | Pan: worst frame gap | 94 ms | 92–95 | 2 |
| Camera | This library, main thread | Rotation: frames per second | 14.1 fps | 14.1–14.2 | 2 |
| Camera | This library, main thread | Rotation: median frame gap | 69.0 ms | 69.0–69.0 | 2 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 79.0 ms | 78.0–80.0 | 2 |
| Camera | This library, main thread | Rotation: worst frame gap | 87 ms | 84–89 | 2 |
| Camera | This library, main thread | Zoom: frames per second | 31.8 fps | 31.0–32.5 | 2 |
| Camera | This library, main thread | Zoom: median frame gap | 25.0 ms | 25.0–25.0 | 2 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 47.5 ms | 46.0–49.0 | 2 |
| Camera | This library, main thread | Zoom: worst frame gap | 86 ms | 73–98 | 2 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera | This library, worker | Static repaint: frames per second | 19.2 fps | 19.1–19.3 | 2 |
| Camera | This library, worker | Static repaint: median frame gap | 51.0 ms | 51.0–51.0 | 2 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 57.0 ms | 56.0–58.0 | 2 |
| Camera | This library, worker | Static repaint: worst frame gap | 65 ms | 62–67 | 2 |
| Camera | This library, worker | Pan: frames per second | 15.3 fps | 15.2–15.3 | 2 |
| Camera | This library, worker | Pan: median frame gap | 63.8 ms | 63.0–64.5 | 2 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 80.0 ms | 77.0–83.0 | 2 |
| Camera | This library, worker | Pan: worst frame gap | 98 ms | 87–108 | 2 |
| Camera | This library, worker | Rotation: frames per second | 14.2 fps | 14.1–14.2 | 2 |
| Camera | This library, worker | Rotation: median frame gap | 70.0 ms | 70.0–70.0 | 2 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 76.5 ms | 75.0–78.0 | 2 |
| Camera | This library, worker | Rotation: worst frame gap | 87 ms | 84–90 | 2 |
| Camera | This library, worker | Zoom: frames per second | 31.5 fps | 31.2–31.8 | 2 |
| Camera | This library, worker | Zoom: median frame gap | 25.5 ms | 25.0–26.0 | 2 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 47.0 ms | 47.0–47.0 | 2 |
| Camera | This library, worker | Zoom: worst frame gap | 72 ms | 69–75 | 2 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 10.9 fps | 10.8–11.1 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 90.8 ms | 89.5–92.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 98.0 ms | 97.0–99.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 113 ms | 105–120 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 9.4 fps | 9.4–9.4 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 98.0 ms | 97.5–98.5 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 144.5 ms | 143.0–146.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 163 ms | 153–173 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 9.8 fps | 9.6–9.9 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 102.0 ms | 101.0–103.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 121.0 ms | 115.0–127.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 133 ms | 129–137 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 13.5 fps | 13.5–13.6 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 57.0 ms | 57.0–57.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 119.5 ms | 117.0–122.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 161 ms | 148–174 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 13.5 fps | 13.1–13.9 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 71.0 ms | 70.0–72.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 81.5 ms | 80.0–83.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 105 ms | 84–126 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 10.9 fps | 10.7–11.2 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 86.0 ms | 84.0–88.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 127.0 ms | 119.0–135.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 142 ms | 134–149 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 10.9 fps | 10.9–10.9 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 90.5 ms | 90.0–91.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 107.0 ms | 105.0–109.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 120 ms | 116–123 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 20.8 fps | 20.5–21.2 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 40.5 ms | 40.0–41.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 72.0 ms | 71.0–73.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 92 ms | 87–97 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 13.9 fps | 13.7–14.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 70.0 ms | 70.0–70.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 81.5 ms | 81.0–82.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 91 ms | 90–92 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 11.8 fps | 11.8–11.8 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 81.8 ms | 79.5–84.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 113.5 ms | 105.0–122.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 146 ms | 131–160 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 11.3 fps | 11.1–11.5 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 87.3 ms | 86.0–88.5 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 103.0 ms | 99.0–107.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 111 ms | 108–114 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 21.4 fps | 21.1–21.7 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 40.3 ms | 39.5–41.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 72.0 ms | 71.0–73.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 87 ms | 85–88 | 2 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 7.5 fps | 7.5–7.6 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 131.8 ms | 130.0–133.5 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 144.0 ms | 139.0–149.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 150 ms | 144–156 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 6.5 fps | 6.5–6.6 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 140.5 ms | 137.0–144.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 195.0 ms | 193.0–197.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 239 ms | 211–267 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 6.8 fps | 6.6–7.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 145.5 ms | 143.0–148.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 183.0 ms | 177.0–189.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 192 ms | 177–206 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 8.2 fps | 8.1–8.3 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 115.8 ms | 107.5–124.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 207.0 ms | 197.0–217.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 225 ms | 204–245 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 9.6 fps | 9.5–9.6 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 103.8 ms | 103.0–104.5 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 128.0 ms | 127.0–129.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 133 ms | 132–133 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 8.2 fps | 8.1–8.2 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 112.5 ms | 111.0–114.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 191.5 ms | 186.0–197.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 206 ms | 202–209 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 8.3 fps | 8.2–8.5 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 118.5 ms | 118.0–119.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 154.0 ms | 152.0–156.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 172 ms | 153–190 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 14.4 fps | 14.4–14.4 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 60.0 ms | 59.0–61.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 104.0 ms | 99.0–109.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 116 ms | 115–117 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 9.4 fps | 9.3–9.6 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 104.5 ms | 103.0–106.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 120.0 ms | 110.0–130.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 128 ms | 112–144 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 8.3 fps | 8.3–8.4 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 111.0 ms | 110.0–112.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 173.5 ms | 169.0–178.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 177 ms | 173–180 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 8.4 fps | 8.4–8.5 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 117.0 ms | 115.0–119.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 147.0 ms | 143.0–151.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 165 ms | 161–168 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 14.2 fps | 13.8–14.5 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 61.5 ms | 60.0–63.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 100.0 ms | 99.0–101.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 116 ms | 113–118 | 2 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| 1,000 markers | MapLibre GL JS | Add the markers | 59 ms | 57–60 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 14.6 fps | 14.4–14.7 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 105.5 ms | 100.0–111.0 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 154 ms | 145–162 | 2 |
| 1,000 markers | This library, main thread | Add the markers | 3 ms | 2–3 | 2 |
| 1,000 markers | This library, main thread | Pan: frames per second | 25.2 fps | 24.5–25.9 | 2 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 59.5 ms | 57.0–62.0 | 2 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 88 ms | 83–93 | 2 |
| 1,000 markers | This library, worker | Add the markers | 1 ms | 1–1 | 2 |
| 1,000 markers | This library, worker | Pan: frames per second | 27.1 fps | 26.1–28.1 | 2 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 55.5 ms | 54.0–57.0 | 2 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 75 ms | 72–77 | 2 |
| 10,000 markers | MapLibre GL JS | Add the markers | 520 ms | 516–524 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 3.0 fps | 3.0–3.1 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 411.0 ms | 406.0–416.0 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 438 ms | 426–450 | 2 |
| 10,000 markers | This library, main thread | Add the markers | 7 ms | 2–11 | 2 |
| 10,000 markers | This library, main thread | Pan: frames per second | 24.9 fps | 24.9–24.9 | 2 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 62.0 ms | 60.0–64.0 | 2 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 101 ms | 94–107 | 2 |
| 10,000 markers | This library, worker | Add the markers | 2 ms | 1–3 | 2 |
| 10,000 markers | This library, worker | Pan: frames per second | 26.4 fps | 24.8–27.9 | 2 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 57.5 ms | 56.0–59.0 | 2 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 85 ms | 79–90 | 2 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 377 ms | 308–446 | 2 |
| GeoJSON setData | MapLibre GL JS | Frames per second during the updates | 10.9 fps | 10.7–11.1 | 2 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 11.9 /s | 11.7–12.1 | 2 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 123 ms | 118–128 | 2 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 189 ms | 187–191 | 2 |
| GeoJSON setData | This library, main thread | addSource to idle | 314 ms | 259–369 | 2 |
| GeoJSON setData | This library, main thread | Frames per second during the updates | 14.9 fps | 14.5–15.2 | 2 |
| GeoJSON setData | This library, main thread | setData calls per second | 16.7 /s | 15.8–17.5 | 2 |
| GeoJSON setData | This library, main thread | Worst frame gap | 121 ms | 105–136 | 2 |
| GeoJSON setData | This library, main thread | Last setData to idle | 171 ms | 157–185 | 2 |
| GeoJSON setData | This library, worker | addSource to idle | 198 ms | 190–206 | 2 |
| GeoJSON setData | This library, worker | Frames per second during the updates | 15.6 fps | 15.3–15.9 | 2 |
| GeoJSON setData | This library, worker | setData calls per second | 16.9 /s | 16.3–17.5 | 2 |
| GeoJSON setData | This library, worker | Worst frame gap | 97 ms | 95–99 | 2 |
| GeoJSON setData | This library, worker | Last setData to idle | 164 ms | 154–173 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 6306 ms | 6212–6399 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 0.5 ms | 0.0–1.0 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 386 ms | 366–405 | 2 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 1793 ms | 1710–1875 | 2 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 147 ms | 120–173 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 6229 ms | 6065–6392 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 0.0 ms | 0.0–0.0 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 371 ms | 366–376 | 2 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 1733 ms | 1729–1736 | 2 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 65 ms | 61–68 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 5962 ms | 5874–6049 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 0.0 ms | 0.0–0.0 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 359 ms | 353–365 | 2 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 1776 ms | 1684–1868 | 2 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 58 ms | 46–70 | 2 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 817 ms | 763–870 | 2 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 29032 ms | 28481–29582 | 2 |
| Images | MapLibre GL JS | Frames per second during the updates | 17.2 fps | 16.9–17.6 | 2 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 89 ms | 77–101 | 2 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 0.5 ms | 0.0–1.0 | 2 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 56 ms | 53–58 | 2 |
| Images | This library, main thread | addImage and the icon layer: to idle | 430 ms | 421–438 | 2 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 28038 ms | 27751–28324 | 2 |
| Images | This library, main thread | Frames per second during the updates | 17.8 fps | 17.7–18.0 | 2 |
| Images | This library, main thread | Worst frame gap during the updates | 74 ms | 71–77 | 2 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 1.0 ms | 1.0–1.0 | 2 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 59 ms | 53–64 | 2 |
| Images | This library, worker | addImage and the icon layer: to idle | 353 ms | 344–361 | 2 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 28319 ms | 28240–28397 | 2 |
| Images | This library, worker | Frames per second during the updates | 17.7 fps | 17.6–17.7 | 2 |
| Images | This library, worker | Worst frame gap during the updates | 76 ms | 74–77 | 2 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 0.5 ms | 0.0–1.0 | 2 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 65 ms | 64–65 | 2 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 723 ms | 719–728 | 2 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 5.5 ms | 5.0–6.0 | 2 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -2 | -2–-2 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 1171 ms | 1146–1195 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 10.8 fps | 10.7–10.9 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 122 ms | 121–123 | 2 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 371 ms | 367–376 | 2 |
| Lifecycle | This library, main thread | remove(), median of 8 | 0.5 ms | 0.0–1.0 | 2 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 | 0–0 | 2 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 891 ms | 856–925 | 2 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 12.6 fps | 12.4–12.7 | 2 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 136 ms | 127–145 | 2 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 345 ms | 338–353 | 2 |
| Lifecycle | This library, worker | remove(), median of 8 | 0.8 ms | 0.5–1.0 | 2 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -10 | -10–-10 | 2 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 975 ms | 927–1022 | 2 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 12.4 fps | 12.3–12.5 | 2 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 128 ms | 114–141 | 2 |
| Cold start | MapLibre GL JS | First tile request | 568 ms | 546–575 | 5 |
| Cold start | MapLibre GL JS | First frame | 458 ms | 434–461 | 5 |
| Cold start | MapLibre GL JS | Idle | 1374 ms | 1348–1403 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 9 | 9–9 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, main thread | First tile request | 542 ms | 521–560 | 5 |
| Cold start | This library, main thread | First frame | 575 ms | 554–593 | 5 |
| Cold start | This library, main thread | Idle | 1316 ms | 1250–1332 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 31 | 31–31 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, worker | First tile request | 746 ms | 739–760 | 5 |
| Cold start | This library, worker | First frame | 783 ms | 776–797 | 5 |
| Cold start | This library, worker | Idle | 1512 ms | 1488–1519 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 31 | 31–31 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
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
### win32-firefox (firefox 159.0)

win32 10.0.26100 x64, AMD EPYC 9V74 80-Core Processor                

GPU: ANGLE (Microsoft, Microsoft Basic Render Driver (0x0000008C) Direct3D11 vs_5_0 ps_5_0), or similar · secure context: yes · screen pixel ratio 1 · map-jr-gl 0.12.0, commit unknown · MapLibre GL JS 6.20.0 · Gecko/20100101 Firefox/159.0

Runs of the page: 2 in 15 min.

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 1270 ms | 1171–1368 | 2 |
| Load to idle | MapLibre GL JS | First frame | 106 ms | 103–109 | 2 |
| Load to idle | MapLibre GL JS | load event | 1212 ms | 1093–1331 | 2 |
| Load to idle | This library, main thread | Load to idle | 1062 ms | 1036–1087 | 2 |
| Load to idle | This library, main thread | First frame | 517 ms | 491–542 | 2 |
| Load to idle | This library, main thread | load event | 1055 ms | 1025–1085 | 2 |
| Load to idle | This library, worker | Load to idle | 847 ms | 805–889 | 2 |
| Load to idle | This library, worker | First frame | 553 ms | 520–586 | 2 |
| Load to idle | This library, worker | load event | 845 ms | 802–888 | 2 |
| 3D terrain | MapLibre GL JS | Load to idle | 6403 ms | 6209–6596 | 2 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 6.3 fps | 6.0–6.6 | 2 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 64.0 ms | 63.5–64.5 | 2 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 435.5 ms | 413.0–458.0 | 2 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 676 ms | 663–688 | 2 |
| 3D terrain | This library, main thread | Load to idle | 2369 ms | 1954–2784 | 2 |
| 3D terrain | This library, main thread | Pan: frames per second | 10.0 fps | 10.0–10.1 | 2 |
| 3D terrain | This library, main thread | Pan: median frame gap | 97.3 ms | 96.0–98.5 | 2 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 147.0 ms | 147.0–147.0 | 2 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 211 ms | 165–256 | 2 |
| 3D terrain | This library, worker | Load to idle | 2590 ms | 2443–2737 | 2 |
| 3D terrain | This library, worker | Pan: frames per second | 11.0 fps | 10.2–11.8 | 2 |
| 3D terrain | This library, worker | Pan: median frame gap | 77.0 ms | 74.0–80.0 | 2 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 167.5 ms | 148.0–187.0 | 2 |
| 3D terrain | This library, worker | Pan: worst frame gap | 311 ms | 236–386 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 1662 ms | 1501–1822 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 21.6 fps | 20.7–22.4 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 46.0 ms | 44.0–48.0 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 65.5 ms | 62.0–69.0 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 89 ms | 87–91 | 2 |
| Pitch 85 with sky | This library, main thread | Load to idle | 1502 ms | 1441–1562 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 16.1 fps | 16.1–16.1 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 62.3 ms | 61.5–63.0 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 89.0 ms | 86.0–92.0 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 116 ms | 110–122 | 2 |
| Pitch 85 with sky | This library, worker | Load to idle | 1126 ms | 1070–1181 | 2 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 16.7 fps | 16.6–16.9 | 2 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 53.5 ms | 52.0–55.0 | 2 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 98.5 ms | 95.0–102.0 | 2 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 301 ms | 258–344 | 2 |
| Globe | MapLibre GL JS | Load to idle | 2217 ms | 2115–2318 | 2 |
| Globe | MapLibre GL JS | Turn: frames per second | 22.3 fps | 22.3–22.4 | 2 |
| Globe | MapLibre GL JS | Turn: median frame gap | 45.0 ms | 45.0–45.0 | 2 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 48.0 ms | 48.0–48.0 | 2 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 63 ms | 51–75 | 2 |
| Globe | This library, main thread | Load to idle | 1054 ms | 1034–1073 | 2 |
| Globe | This library, main thread | Turn: frames per second | 58.2 fps | 57.4–59.0 | 2 |
| Globe | This library, main thread | Turn: median frame gap | 16.5 ms | 16.0–17.0 | 2 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 21.5 ms | 21.0–22.0 | 2 |
| Globe | This library, main thread | Turn: worst frame gap | 31 ms | 29–33 | 2 |
| Globe | This library, worker | Load to idle | 942 ms | 926–957 | 2 |
| Globe | This library, worker | Turn: frames per second | 58.3 fps | 56.5–60.2 | 2 |
| Globe | This library, worker | Turn: median frame gap | 17.0 ms | 16.0–18.0 | 2 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 23.5 ms | 23.0–24.0 | 2 |
| Globe | This library, worker | Turn: worst frame gap | 46 ms | 45–47 | 2 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 19.2 fps | 19.1–19.3 | 2 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 53.0 ms | 53.0–53.0 | 2 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 57.5 ms | 54.0–61.0 | 2 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 66 ms | 60–71 | 2 |
| Camera | MapLibre GL JS | Pan: frames per second | 22.2 fps | 22.1–22.4 | 2 |
| Camera | MapLibre GL JS | Pan: median frame gap | 41.3 ms | 40.5–42.0 | 2 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 56.0 ms | 56.0–56.0 | 2 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 79 ms | 77–81 | 2 |
| Camera | MapLibre GL JS | Rotation: frames per second | 17.6 fps | 17.4–17.8 | 2 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 57.0 ms | 57.0–57.0 | 2 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 75.0 ms | 73.0–77.0 | 2 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 80 ms | 79–81 | 2 |
| Camera | MapLibre GL JS | Zoom: frames per second | 33.6 fps | 33.4–33.8 | 2 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 25.5 ms | 25.0–26.0 | 2 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 43.5 ms | 43.0–44.0 | 2 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 62 ms | 60–63 | 2 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera | This library, main thread | Static repaint: frames per second | 17.4 fps | 17.3–17.5 | 2 |
| Camera | This library, main thread | Static repaint: median frame gap | 57.5 ms | 57.0–58.0 | 2 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 67.5 ms | 66.0–69.0 | 2 |
| Camera | This library, main thread | Static repaint: worst frame gap | 90 ms | 86–94 | 2 |
| Camera | This library, main thread | Pan: frames per second | 16.1 fps | 16.0–16.2 | 2 |
| Camera | This library, main thread | Pan: median frame gap | 62.0 ms | 60.5–63.5 | 2 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 78.5 ms | 77.0–80.0 | 2 |
| Camera | This library, main thread | Pan: worst frame gap | 121 ms | 102–139 | 2 |
| Camera | This library, main thread | Rotation: frames per second | 15.9 fps | 15.8–15.9 | 2 |
| Camera | This library, main thread | Rotation: median frame gap | 63.5 ms | 63.0–64.0 | 2 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 77.5 ms | 77.0–78.0 | 2 |
| Camera | This library, main thread | Rotation: worst frame gap | 94 ms | 82–105 | 2 |
| Camera | This library, main thread | Zoom: frames per second | 34.5 fps | 34.2–34.8 | 2 |
| Camera | This library, main thread | Zoom: median frame gap | 24.0 ms | 24.0–24.0 | 2 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 47.0 ms | 46.0–48.0 | 2 |
| Camera | This library, main thread | Zoom: worst frame gap | 78 ms | 70–86 | 2 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera | This library, worker | Static repaint: frames per second | 23.7 fps | 22.3–25.2 | 2 |
| Camera | This library, worker | Static repaint: median frame gap | 38.8 ms | 36.5–41.0 | 2 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 60.0 ms | 56.0–64.0 | 2 |
| Camera | This library, worker | Static repaint: worst frame gap | 97 ms | 80–113 | 2 |
| Camera | This library, worker | Pan: frames per second | 12.0 fps | 10.8–13.2 | 2 |
| Camera | This library, worker | Pan: median frame gap | 67.5 ms | 58.0–77.0 | 2 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 166.5 ms | 131.0–202.0 | 2 |
| Camera | This library, worker | Pan: worst frame gap | 267 ms | 228–305 | 2 |
| Camera | This library, worker | Rotation: frames per second | 18.2 fps | 17.6–18.7 | 2 |
| Camera | This library, worker | Rotation: median frame gap | 54.0 ms | 53.0–55.0 | 2 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 77.5 ms | 71.0–84.0 | 2 |
| Camera | This library, worker | Rotation: worst frame gap | 132 ms | 114–150 | 2 |
| Camera | This library, worker | Zoom: frames per second | 34.0 fps | 33.1–34.8 | 2 |
| Camera | This library, worker | Zoom: median frame gap | 22.5 ms | 22.0–23.0 | 2 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 48.5 ms | 48.0–49.0 | 2 |
| Camera | This library, worker | Zoom: worst frame gap | 221 ms | 120–322 | 2 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 12.9 fps | 12.7–13.1 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 79.5 ms | 78.0–81.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 99.5 ms | 97.0–102.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 107 ms | 104–109 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 14.8 fps | 14.6–15.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 61.5 ms | 61.0–62.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 94.0 ms | 86.0–102.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 108 ms | 100–116 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 12.2 fps | 11.9–12.5 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 82.3 ms | 79.0–85.5 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 111.0 ms | 111.0–111.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 138 ms | 131–145 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 20.9 fps | 20.1–21.6 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 41.5 ms | 40.0–43.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 65.5 ms | 65.0–66.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 96 ms | 87–105 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 11.7 fps | 11.5–11.9 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 88.0 ms | 87.0–89.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 108.0 ms | 108.0–108.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 128 ms | 121–134 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 10.8 fps | 10.8–10.9 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 94.5 ms | 94.0–95.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 122.0 ms | 116.0–128.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 157 ms | 140–173 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 11.1 fps | 10.9–11.2 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 93.0 ms | 92.0–94.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 132.5 ms | 126.0–139.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 146 ms | 133–159 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 21.1 fps | 20.9–21.3 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 40.0 ms | 40.0–40.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 72.0 ms | 71.0–73.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 131 ms | 127–134 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 20.6 fps | 20.3–20.8 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 44.8 ms | 44.5–45.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 80.0 ms | 77.0–83.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 148 ms | 130–165 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 6.7 fps | 5.6–7.8 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 79.3 ms | 74.5–84.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 196.5 ms | 116.0–277.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 872 ms | 637–1106 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 13.0 fps | 11.6–14.4 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 59.5 ms | 51.0–68.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 109.5 ms | 90.0–129.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 348 ms | 302–394 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 22.8 fps | 17.0–28.6 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 36.0 ms | 32.0–40.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 73.5 ms | 67.0–80.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 449 ms | 179–719 | 2 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 8.8 fps | 8.7–8.9 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 115.5 ms | 115.0–116.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 165.0 ms | 161.0–169.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 172 ms | 168–175 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 9.9 fps | 9.8–10.1 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 90.5 ms | 88.0–93.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 160.5 ms | 148.0–173.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 185 ms | 177–193 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 8.4 fps | 8.4–8.5 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 120.3 ms | 117.5–123.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 172.0 ms | 170.0–174.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 180 ms | 175–184 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 13.1 fps | 13.0–13.2 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 70.8 ms | 70.0–71.5 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 118.0 ms | 114.0–122.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 139 ms | 129–148 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 7.9 fps | 7.9–7.9 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 128.5 ms | 127.0–130.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 166.5 ms | 153.0–180.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 174 ms | 156–191 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 7.7 fps | 7.5–7.8 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 134.5 ms | 131.0–138.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 188.5 ms | 184.0–193.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 204 ms | 195–212 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 7.6 fps | 7.4–7.8 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 131.0 ms | 126.0–136.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 223.5 ms | 209.0–238.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 253 ms | 214–292 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 13.1 fps | 13.0–13.1 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 65.3 ms | 64.0–66.5 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 127.0 ms | 114.0–140.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 191 ms | 175–206 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 27.9 fps | 27.8–28.1 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 28.5 ms | 27.0–30.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 74.0 ms | 73.0–75.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 112 ms | 101–123 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 4.4 fps | 4.1–4.7 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 105.5 ms | 82.5–128.5 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 990.0 ms | 374.0–1606.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 1247 ms | 888–1606 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 10.9 fps | 6.6–15.3 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 76.0 ms | 58.0–94.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 249.5 ms | 125.0–374.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 277 ms | 147–407 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 21.3 fps | 16.5–26.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 40.8 ms | 35.5–46.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 98.5 ms | 77.0–120.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 272 ms | 127–416 | 2 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| 1,000 markers | MapLibre GL JS | Add the markers | 70 ms | 69–70 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 21.6 fps | 21.2–22.1 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 63.5 ms | 62.0–65.0 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 87 ms | 82–92 | 2 |
| 1,000 markers | This library, main thread | Add the markers | 11 ms | 9–13 | 2 |
| 1,000 markers | This library, main thread | Pan: frames per second | 28.8 fps | 28.7–28.8 | 2 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 57.5 ms | 56.0–59.0 | 2 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 79 ms | 79–79 | 2 |
| 1,000 markers | This library, worker | Add the markers | 16 ms | 1–31 | 2 |
| 1,000 markers | This library, worker | Pan: frames per second | 30.1 fps | 29.6–30.6 | 2 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 60.5 ms | 60.0–61.0 | 2 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 106 ms | 96–116 | 2 |
| 10,000 markers | MapLibre GL JS | Add the markers | 624 ms | 601–647 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 5.1 fps | 5.1–5.1 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 231.0 ms | 226.0–236.0 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 246 ms | 238–253 | 2 |
| 10,000 markers | This library, main thread | Add the markers | 9 ms | 6–12 | 2 |
| 10,000 markers | This library, main thread | Pan: frames per second | 27.2 fps | 27.1–27.2 | 2 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 61.5 ms | 60.0–63.0 | 2 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 110 ms | 102–117 | 2 |
| 10,000 markers | This library, worker | Add the markers | 33 ms | 19–47 | 2 |
| 10,000 markers | This library, worker | Pan: frames per second | 28.6 fps | 28.0–29.2 | 2 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 62.0 ms | 62.0–62.0 | 2 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 114 ms | 109–118 | 2 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 456 ms | 431–481 | 2 |
| GeoJSON setData | MapLibre GL JS | Frames per second during the updates | 14.3 fps | 14.0–14.6 | 2 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 46.3 /s | 43.8–48.8 | 2 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 115 ms | 110–119 | 2 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 718 ms | 613–822 | 2 |
| GeoJSON setData | This library, main thread | addSource to idle | 414 ms | 405–422 | 2 |
| GeoJSON setData | This library, main thread | Frames per second during the updates | 14.0 fps | 13.6–14.4 | 2 |
| GeoJSON setData | This library, main thread | setData calls per second | 30.4 /s | 29.6–31.3 | 2 |
| GeoJSON setData | This library, main thread | Worst frame gap | 141 ms | 129–153 | 2 |
| GeoJSON setData | This library, main thread | Last setData to idle | 1097 ms | 1097–1097 | 2 |
| GeoJSON setData | This library, worker | addSource to idle | 710 ms | 682–738 | 2 |
| GeoJSON setData | This library, worker | Frames per second during the updates | 14.0 fps | 13.8–14.2 | 2 |
| GeoJSON setData | This library, worker | setData calls per second | 45.2 /s | 42.5–47.9 | 2 |
| GeoJSON setData | This library, worker | Worst frame gap | 121 ms | 116–126 | 2 |
| GeoJSON setData | This library, worker | Last setData to idle | 1077 ms | 1059–1094 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 5618 ms | 5599–5637 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 0.5 ms | 0.0–1.0 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 364 ms | 358–370 | 2 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 1558 ms | 1534–1581 | 2 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 108 ms | 106–110 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 6596 ms | 6522–6670 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 14.5 ms | 14.0–15.0 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 411 ms | 406–416 | 2 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 1970 ms | 1947–1993 | 2 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 31 ms | 21–40 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 2596 ms | 2586–2605 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 3.0 ms | 1.0–5.0 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 444 ms | 441–447 | 2 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 1524 ms | 1523–1524 | 2 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 122 ms | 100–143 | 2 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 682 ms | 649–714 | 2 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 25751 ms | 25654–25848 | 2 |
| Images | MapLibre GL JS | Frames per second during the updates | 19.4 fps | 19.4–19.5 | 2 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 204 ms | 124–284 | 2 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 5.0 ms | 1.0–9.0 | 2 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 40 ms | 38–41 | 2 |
| Images | This library, main thread | addImage and the icon layer: to idle | 827 ms | 574–1079 | 2 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 28171 ms | 28057–28284 | 2 |
| Images | This library, main thread | Frames per second during the updates | 17.8 fps | 17.7–17.8 | 2 |
| Images | This library, main thread | Worst frame gap during the updates | 93 ms | 90–95 | 2 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 19.0 ms | 14.0–24.0 | 2 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 42 ms | 36–47 | 2 |
| Images | This library, worker | addImage and the icon layer: to idle | 459 ms | 428–489 | 2 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 11443 ms | 10967–11918 | 2 |
| Images | This library, worker | Frames per second during the updates | 32.2 fps | 30.2–34.2 | 2 |
| Images | This library, worker | Worst frame gap during the updates | 363 ms | 328–397 | 2 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 28.5 ms | 28.0–29.0 | 2 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 147 ms | 134–159 | 2 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 1071 ms | 1071–1071 | 2 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 9.0 ms | 7.5–10.5 | 2 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | 0 | 0–0 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 1804 ms | 1666–1942 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 17.7 fps | 17.2–18.2 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 122 ms | 111–133 | 2 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 951 ms | 941–961 | 2 |
| Lifecycle | This library, main thread | remove(), median of 8 | 13.8 ms | 10.5–17.0 | 2 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 | 0–0 | 2 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 1910 ms | 1900–1919 | 2 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 13.4 fps | 13.3–13.4 | 2 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 133 ms | 128–137 | 2 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 855 ms | 826–884 | 2 |
| Lifecycle | This library, worker | remove(), median of 8 | 9.3 ms | 1.0–17.5 | 2 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -2 | -2–-2 | 2 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 1603 ms | 1511–1695 | 2 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 13.4 fps | 13.1–13.7 | 2 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 341 ms | 188–493 | 2 |
| Cold start | MapLibre GL JS | First tile request | 465 ms | 453–480 | 3 |
| Cold start | MapLibre GL JS | First frame | 385 ms | 373–399 | 3 |
| Cold start | MapLibre GL JS | Idle | 1605 ms | 1574–1646 | 3 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 7 | 7–7 | 3 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 6 | 6–6 | 3 |
| Cold start | This library, main thread | First tile request | 455 ms | 453–456 | 2 |
| Cold start | This library, main thread | First frame | 855 ms | 847–863 | 2 |
| Cold start | This library, main thread | Idle | 1372 ms | 1368–1375 | 2 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 30 | 30–30 | 2 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 7 | 7–7 | 2 |
| Cold start | This library, worker | First tile request | 451 ms | 448–453 | 2 |
| Cold start | This library, worker | First frame | 956 ms | 947–964 | 2 |
| Cold start | This library, worker | Idle | 1234 ms | 1223–1244 | 2 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 14 | 14–14 | 2 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 2 | 2–2 | 2 |

Errors: bench: the cold start stopped after 7 loads, at the deadline of 15 min
### win32-webkit (webkit 27.2)

win32 10.0.26100 x64, AMD EPYC 7763 64-Core Processor                

GPU: Apple GPU · secure context: yes · screen pixel ratio 1 · map-jr-gl 0.12.0, commit unknown · MapLibre GL JS 6.20.0 · AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Safari/605.1.15

Runs of the page: 1 in 9.2 min.

- worker: loaded, renderer main, 4 features at the centre, terrain on (centre 0 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 0 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 1645 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 235 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 1569 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 1234 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 201 ms |  | 1 |
| Load to idle | This library, main thread | load event | 1233 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 759 ms |  | 1 |
| Load to idle | This library, worker | First frame | 79 ms |  | 1 |
| Load to idle | This library, worker | load event | 759 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 5385 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 2.1 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 163.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 1548.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 1548 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 1408 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 6.7 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 140.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 200.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 235 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 997 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 6.9 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 139.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 209.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 251 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 2190 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 8.6 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 88.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 192.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 251 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 1665 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 11.0 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 85.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 113.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 195 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 1018 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 11.2 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 83.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 114.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 168 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 3072 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 16.6 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 57.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 72.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 83 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 1260 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 45.8 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 20.0 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 26.0 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 69 ms |  | 1 |
| Globe | This library, worker | Load to idle | 1166 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 47.6 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 19.0 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 24.0 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 58 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 14.9 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 65.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 72.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 79 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 12.4 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 70.5 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 128.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 153 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 12.9 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 75.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 90.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 99 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 16.8 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 42.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 118.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 207 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 13.3 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 73.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 83.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 96 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 11.1 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 79.0 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 147.0 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 171 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 12.0 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 82.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 91.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 105 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 25.7 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 33.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 59.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 83 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 13.3 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 73.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 84.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 93 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 11.9 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 79.0 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 118.0 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 153 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 12.3 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 80.0 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 90.0 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 97 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 26.0 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 32.0 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 55.0 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 79 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 9.6 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 102.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 111.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 116 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 8.9 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 105.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 184.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 205 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 9.1 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 108.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 119.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 120 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 10.7 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 84.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 141.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 210 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 8.6 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 114.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 126.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 128 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 7.7 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 118.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 195.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 222 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 7.7 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 124.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 142.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 185 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 14.5 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 62.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 92.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 129 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 8.6 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 114.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 127.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 127 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 7.7 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 118.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 160.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 232 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 8.2 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 119.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 130.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 147 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 14.6 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 59.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 92.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 127 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 6.5 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 152.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 164.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 164 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 5.8 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 161.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 218.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 243 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 6.2 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 159.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 175.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 187 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 6.4 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 151.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 215.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 272 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 5.7 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 170.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 184.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 186 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 5.2 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 175.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 244.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 281 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 5.8 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 171.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 180.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 181 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 9.3 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 97.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 143.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 155 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 5.8 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 169.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 181.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 182 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 5.4 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 179.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 229.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 238 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 5.7 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 171.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 192.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 209 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 9.4 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 101.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 140.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 155 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 152 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 11.5 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 132.0 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 250 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 5 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 20.5 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 74.0 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 131 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 1 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 20.9 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 77.0 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 129 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 1141 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 2.5 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 554.0 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 554 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 3 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 20.0 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 79.0 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 158 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 2 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 19.9 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 78.0 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 136 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 429 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Frames per second during the updates | 7.7 fps |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 8.8 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 156 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 182 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 430 ms |  | 1 |
| GeoJSON setData | This library, main thread | Frames per second during the updates | 10.2 fps |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 10.4 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 136 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 302 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 331 ms |  | 1 |
| GeoJSON setData | This library, worker | Frames per second during the updates | 9.9 fps |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 10.0 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 142 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 181 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 7078 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 402 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 2046 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 143 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 8125 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 376 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 2661 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 54 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 8046 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 0.0 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 365 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 2641 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 21 ms |  | 1 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 757 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 35065 ms |  | 1 |
| Images | MapLibre GL JS | Frames per second during the updates | 14.3 fps |  | 1 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 115 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 1.0 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 69 ms |  | 1 |
| Images | This library, main thread | addImage and the icon layer: to idle | 814 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 51136 ms |  | 1 |
| Images | This library, main thread | Frames per second during the updates | 9.8 fps |  | 1 |
| Images | This library, main thread | Worst frame gap during the updates | 192 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 10.0 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 74 ms |  | 1 |
| Images | This library, worker | addImage and the icon layer: to idle | 367 ms |  | 1 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 37432 ms |  | 1 |
| Images | This library, worker | Frames per second during the updates | 13.4 fps |  | 1 |
| Images | This library, worker | Worst frame gap during the updates | 131 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 1.0 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 77 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 1528 ms |  | 1 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 26.5 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 2544 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 10.2 fps |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 244 ms |  | 1 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 801 ms |  | 1 |
| Lifecycle | This library, main thread | remove(), median of 8 | 19.5 ms |  | 1 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 |  | 1 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 1891 ms |  | 1 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 9.4 fps |  | 1 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 218 ms |  | 1 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 749 ms |  | 1 |
| Lifecycle | This library, worker | remove(), median of 8 | 26.0 ms |  | 1 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 1829 ms |  | 1 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 9.3 fps |  | 1 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 214 ms |  | 1 |
| Cold start | MapLibre GL JS | First tile request | 564 ms | 554–575 | 5 |
| Cold start | MapLibre GL JS | First frame | 508 ms | 481–510 | 5 |
| Cold start | MapLibre GL JS | Idle | 2097 ms | 2085–2141 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 9 | 9–9 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, main thread | First tile request | 469 ms | 463–479 | 5 |
| Cold start | This library, main thread | First frame | 503 ms | 498–515 | 5 |
| Cold start | This library, main thread | Idle | 1766 ms | 1750–1832 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 33 | 33–33 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, worker | First tile request | 466 ms | 459–483 | 5 |
| Cold start | This library, worker | First frame | 500 ms | 492–517 | 5 |
| Cold start | This library, worker | Idle | 1776 ms | 1727–1812 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 33 | 33–33 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
## Failed behaviour tests

### darwin-chromium-interact

```
FAIL  [main] a pinch released while it turns goes on turning in its direction, around the fingers, and one released after a pause does not (#2650) {"fast":{"gesture":[-56.00000155267037,-0.8152235933559382],"inertia":[0,0,0],"center":[-0.8152235933559382,1.0350766919543588],"slip":4.196415108092822e-13},"still":{"gesture":[-56.00000155267037,-0.8152235933559382],"inertia":[0,0,0],"center":[-0.8152235933559382,1.0350766919543588],"slip":4.196415108092822e-13}}
FAIL  [main] a pinch released while its center moves goes on moving in its direction, and one released after a pause does not (#2650) {"fast":{"gesture":[0,-4.394531250000625],"inertia":[0,0,0],"center":[-4.394531250000625,0],"slip":0},"still":{"gesture":[0,-4.394531250000625],"inertia":[0,0,0],"center":[-4.394531250000625,0],"slip":0}}
FAIL  [main] on the globe a large icon on the ground far from the center has the width and the height of MapLibre GL JS within 1.5 pixels, with both renderers (#2297) {"ml main -60,20":[38,56],"ml main -75,30":[44,82],"mjr main -60,20":[41,60],"mjr main -75,30":[44,82],"mjr worker -60,20":[41,60],"mjr worker -75,30":[44,82]}
FAIL  [main] maplibre-compat: the inertia of a fast and of a slow pan goes as far as in MapLibre GL JS (#479, #2151) {"ml16":10,"ml80":8,"compat16":15,"compat80":0}
FAIL  [worker] a pinch released while it turns goes on turning in its direction, around the fingers, and one released after a pause does not (#2650) {"fast":{"gesture":[-56.00000155267037,-0.8152235933559382],"inertia":[0,0,0],"center":[-0.8152235933559382,1.0350766919543588],"slip":4.196415108092822e-13},"still":{"gesture":[-56.00000155267037,-0.8152235933559382],"inertia":[0,0,0],"center":[-0.8152235933559382,1.0350766919543588],"slip":4.196415108092822e-13}}
FAIL  [worker] a pinch released while its center moves goes on moving in its direction, and one released after a pause does not (#2650) {"fast":{"gesture":[0,-4.394531250000625],"inertia":[0,0,0],"center":[-4.394531250000625,0],"slip":0},"still":{"gesture":[0,-4.394531250000625],"inertia":[0,0,0],"center":[-4.394531250000625,0],"slip":0}}
FAIL  [worker] compat: a drag that starts during an easeTo does not jump back (#38) {"renderer":"worker","steps":[0,20,10,10,10]}
FAIL  [worker] maplibre-compat: the inertia of a fast and of a slow pan goes as far as in MapLibre GL JS (#479, #2151) {"ml16":3,"ml80":5,"compat16":7,"compat80":5}
```

### darwin-chromium-rest

```
FAIL  a pool that waits to end ends at once for a map with another tileWorkers, and a pool that a map with another workerUrl replaced ends at its last removal (#2998) {"n":1,"loaded":[true,true,true,true,true],"first":{"started":1,"ended":0},"reused":{"started":1,"ended":0},"kept":{"started":1,"ended":0},"later":{"started":1,"ended":1},"recount":{"started":2,"ended":1},"replaced":{"started":3,"ended":2}}
```

### darwin-firefox-interact

```
FAIL  [main] the globe: a line north of 85.05° N or south of 85.05° S has the width of MapLibre GL JS within 2%, and Mercator clips it at the edge of the world (#2307) {"ours globe 88":784,"ml globe 88":745,"ours globe -88":814,"ml globe -88":737,"ours globe 84":768,"ml globe 84":756,"ours mercator 88":300,"ml mercator 88":300}
FAIL  [main] Equal Earth: a drag of 200 px in one pointer move moves the map, and the place under the pointer follows it as far as the world allows (#2819) {"zoom 4 to 341,59":[341,167],"zoom 4 to 200,400":[200,400],"zoom 0 to 341,341":[355.2,200],"zoom 0 to 59,59":[44.8,200]}
FAIL  [main] layer mouseleave fires when the pointer leaves the canvas enter,leave:0 / enter,leave:0,enter,leave:0,enter
FAIL  [main] touch double-tap: preventDefault() in a dblclick listener stops the zoom and sets defaultPrevented {"tPrevented":{"z":14,"seen":null},"tDouble":{"z":14,"seen":true}}
FAIL  [main] compat: on a pitched map the soft edge of a line is as wide on the screen whichever way the line runs, as in MapLibre GL JS (#2064) {"line":{"across":0,"toward":0,"y":-1},"gap":{"across":0,"toward":0,"y":-1}}
FAIL  [main] compat: on a pitched map a line across a tile edge has each pixel drawn once, with no hole and no pixel drawn twice (#2443) [{"pitch":60,"bearing":-40,"inside":67224,"holes":0,"twice":0},{"pitch":60,"bearing":200,"inside":60913,"holes":12,"twice":0},{"pitch":60,"bearing":250,"inside":78714,"holes":0,"twice":0},{"pitch":50,"bearing":300,"inside":74809,"holes":0,"twice":0}]
FAIL  [main] maplibre-compat: a custom layer between two style layers draws in its place, with the matrix of MapLibre GL JS (flat, and with bearing and pitch) {"flat":{"inside":"red","covered":"blue","outside":"white","edgeIn":"red","edgeOut":"white","fillOnly":"blue"},"tilted":{"inside":["red","red","red","red"],"outside":["red","red","red","red"],"covered":"red"},"matrix":2.842170943040401e-14,"close":0.000008173728397421397}
FAIL  [main] maplibre-compat and createMap: renderWorldCopies: false keeps the view and markers in one world as MapLibre does (setRenderWorldCopies moves the view only at the next camera change), and draws and covers no other copy (#1710) {"ml":[[74.5312,0,0],[-153.6328,10,2],[166.8164,-20,3],[30,0,3],["project",3982.2222],[-166.8164,0],false,true,["kept",190],["moved",127.2656]],"compat":[[74.5312,0,0],[-153.6328,10,2],[166.8164,-20,3],[30,0,3],["project",3982.2222],[-166.8164,0],false,true,["kept",190],["moved",127.2656]],"drawn":[[false,"0,1"],[false,"0"]],"main":[[74.5312,0],0,190]}
FAIL  [main] no page errors [JavaScript Error: "downloadable font: rejected by sanitizer (font-family: "F1675" style:normal weight:400 width:100 src index:0) source: (invalid URI)"] | [JavaScript Error: "downloadable font: font load failed (font-family: "F1675" style:normal weight:400 width:100 src index:0) source: (invalid URI)"]
FAIL  [worker] the globe: a line north of 85.05° N or south of 85.05° S has the width of MapLibre GL JS within 2%, and Mercator clips it at the edge of the world (#2307) {"ours globe 88":784,"ml globe 88":792,"ours globe -88":811,"ml globe -88":717,"ours globe 84":768,"ml globe 84":756,"ours mercator 88":300,"ml mercator 88":300}
FAIL  [worker] Equal Earth: a drag of 200 px in one pointer move moves the map, and the place under the pointer follows it as far as the world allows (#2819) {"zoom 4 to 341,59":[341,167],"zoom 4 to 200,400":[200,400],"zoom 0 to 341,341":[355.2,200],"zoom 0 to 59,59":[44.8,200]}
FAIL  [worker] layer mouseleave fires when the pointer leaves the canvas enter,leave:0 / enter,leave:0,enter,leave:0,enter
FAIL  [worker] a touch tap with no hover: a click listener reads the features of tiles at once {"ms":388,"found":0}
FAIL  [worker] click and contextmenu: a map listener runs within 300 ms of the pointer event {"clickRef":335983,"contextmenuRef":336030}
FAIL  [worker] 3D terrain: a drag moves the map over ground whose elevation has not arrived [0,0,0]
```

### darwin-firefox-rest

```
FAIL  [worker] a color and an opacity that read the zoom and the feature blend each along its own curve (#2791) {"line":[204,102,153],"fill":[255,255,255],"circle":[204,102,153]}
FAIL  [worker] 10,000 points set in each frame for 1 s: the map draws new data during that second (#856) {"frames":18,"updates":59,"gap":608,"newest":10,"used":"worker"}
FAIL  [worker] icons from the buffers of the tiles are drawn as icons that are placed with the labels: on a flat map, on a turned and tilted map and after a turn in one step, with a size, a turn and an opacity for each feature [{"different":473713,"red":34243},{"different":59,"red":29628},{"different":59,"red":29628}]
FAIL  [worker] a question for drawn features finds a feature of a symbol layer where its icon is drawn: for each anchor, for an icon from a buffer and a placed icon, and for a larger icon {"bottom":"1010","top":"0100","placed":"1010","large":"111","own":"3,1|3,1|||2|"}
FAIL  [worker] an SVG image without a viewBox has the size of its width and height: 40×40 is not cropped, and 9×9 after it is centred on its anchor {"big":"423,462,280,319","small":"438,446,296,304"}
FAIL  [worker] an SVG file from a URL with only a viewBox has the size of its viewBox in images and in metadata["map-jr:images"] (#2828) {"fromUrl":"423,462,280,319","fromStyle":"438,446,296,304"}
FAIL  [main] a color and an opacity that read the zoom and the feature blend each along its own curve (#2791) {"line":[204,102,153],"fill":[255,255,255],"circle":[204,102,153]}
FAIL  [main] a question for drawn features finds a feature of a symbol layer where its icon is drawn: for each anchor, for an icon from a buffer and a placed icon, and for a larger icon {"bottom":"1010","top":"0100","placed":"1010","large":"111","own":"3,1|3,1|||2|"}
FAIL  [main] an SVG image without a viewBox has the size of its width and height: 40×40 is not cropped, and 9×9 after it is centred on its anchor {"big":"423,462,280,319","small":"438,446,296,304"}
FAIL  [main] an SVG file from a URL with only a viewBox has the size of its viewBox in images and in metadata["map-jr:images"] (#2828) {"fromUrl":"423,462,280,319","fromStyle":"438,446,296,304"}
FAIL  no check finished within 120 s after "textures that are filled in parts have defined contents first (no texSubImage2D into a texture made with null), with the worker and the main renderer (#3059)"; the pages are closed and the suite moves on
FAIL  text of one view that needs more than the glyph atlas: the test run was completed page.evaluate: Target page, context or browser has been closed
FAIL  no check finished within 120 s after "text of one view that needs more than the glyph atlas: the test run was completed"; the pages are closed and the suite moves on
FAIL  a slow zoom over text that needs more than the glyph atlas: the test run was completed page.evaluate: Target page, context or browser has been closed
FAIL  a layer that takes over at a zoom: the background never shows on a zoom across it by easeTo (#3098) {"first":"0,0,255","samples":166,"last":13.5,"white":["13.38:255,255,255","13.42:255,255,255"]}
FAIL  [worker] a tile with max-age=2 is requested again while it is in view, and the map fires idle after reloads {"vector":6,"raster":6,"idles":1,"idle":true}
FAIL  a raster tile whose reload answers 404 loses its old image, and a tile of a lower zoom stands in (#2124) {"first":"0,0,255","last":"255,0,0"}
FAIL  a pool that waits to end ends at once for a map with another tileWorkers, and a pool that a map with another workerUrl replaced ends at its last removal (#2998) {"n":1,"loaded":[true,true,true,true,true],"first":{"started":1,"ended":0},"reused":{"started":1,"ended":0},"kept":{"started":1,"ended":0},"later":{"started":1,"ended":1},"recount":{"started":2,"ended":1},"replaced":{"started":3,"ended":2}}
FAIL  a circle behind the centre of a pitched map is smaller, and circle-pitch-scale: viewport keeps its size (#567) {"usual":[179,215],"viewport":[182,218]}
FAIL  circle-pitch-alignment: map draws the circle on the map, with either circle-pitch-scale (#567) {"flat":[179,205],"flatViewport":[183,206]}
FAIL  worker: the raster on the globe fills the cap of the pole at [0, 85], zoom 3, once (#2664) {"n":0,"at":[],"cap":1970,"gray":1966,"twice":0}
FAIL  worker: the raster 0.5 on the globe fills the cap of the pole at [0, 85], zoom 3, once (#2664) {"n":0,"at":[[250,19],[549,19]],"cap":1970,"gray":1966,"twice":0}
FAIL  main: the raster on the globe fills the cap of the pole at [0, 85], zoom 3, once (#2664) {"n":0,"at":[],"cap":1970,"gray":1966,"twice":0}
FAIL  main: the raster 0.5 on the globe fills the cap of the pole at [0, 85], zoom 3, once (#2664) {"n":0,"at":[[250,19],[549,19]],"cap":1970,"gray":1966,"twice":0}
FAIL  browser: the prop interactive takes an object of gestures: {scrollZoom: false} stops the wheel and keeps the drag, {dragPan: false} the reverse, and true turns both on (#2412) {"objectOff":{"wheel":false,"drag":true},"dragOff":{"wheel":false,"drag":false},"allOn":{"wheel":true,"drag":true}}
```

### darwin-webkit-interact

```
FAIL  [main] on the globe a large icon on the ground far from the center has the width and the height of MapLibre GL JS within 1.5 pixels, with both renderers (#2297) {"ml main -60,20":[38,56],"ml main -75,30":[44,82],"mjr main -60,20":[41,60],"mjr main -75,30":[44,82],"mjr worker -60,20":[41,60],"mjr worker -75,30":[44,82]}
FAIL  [main] compat: a video source draws its frames, and pause() keeps the frame that it shows; no idle while it plays (#1434) {"early":false,"whilePlaying":{"idles":0,"loaded":false,"moving":false},"afterPause":true,"loaded":false,"seen":["red","blue"],"isVideo":true,"wasPaused":true,"paused":[247,0,0,255],"still":[247,0,0,255],"stopped":true}
FAIL  [main] maplibre-compat: the inertia of a fast and of a slow pan goes as far as in MapLibre GL JS (#479, #2151) {"ml16":211,"ml80":14,"compat16":86,"compat80":10}
FAIL  [worker] maplibre-compat: the inertia of a fast and of a slow pan goes as far as in MapLibre GL JS (#479, #2151) {"ml16":198,"ml80":14,"compat16":86,"compat80":13}
```

### darwin-webkit-rest

```
FAIL  [worker] interactive: {scrollZoom: false} stops the wheel and keeps the drag, {dragPan: false} stops the drag and keeps the wheel, and {} turns every gesture on (#2412) {"noWheel":{"moved":true,"zoomed":false,"grab":true},"noDrag":{"moved":true,"zoomed":true},"allOn":{"moved":true,"zoomed":true}}
FAIL  [main] queryFeatures and querySource: a point, a position, a rectangle or the whole map, options in the place of at; watchFeatures and watchSource follow the map {"drawnInLayer":2,"drawnInLayerToo":2,"inLayer":true,"sourceFirst":3,"sourceMoved":2,"sourceAfter":2,"drawnAtPoint":2,"drawnAtPosition":2,"drawnAll":1431,"dataAtPosition":3,"dataInBox":36,"dataAll":957,"layer":"object","first":1,"moved":1,"after":1}
FAIL  text of one view that needs more than the glyph atlas: the map is idle, the labels that fit are drawn and are the same after a pan away and back, and one warning says why (#3046) {"first":true,"away":true,"back":true,"share":0.84,"changed":8334,"warnings":["[map-jr-gl] E3046 The text of the labels in this view needs more glyphs than the glyph atlas holds (2048 × 2048 pixels), so some labels are not shown. Show fewer labels at this zoom, with \"minzoom\" or a \"filter\" on the symbol layers, or zoom in."]}
```

### linux-chromium-interact

```
(none)
```

### linux-chromium-rest

```
(none)
```

### linux-firefox-interact

```
FAIL  [main] on the globe a large icon on the ground far from the center has the width and the height of MapLibre GL JS within 1.5 pixels, with both renderers (#2297) {"ml main -60,20":[38,56],"ml main -75,30":[44,82],"mjr main -60,20":[40,59],"mjr main -75,30":[44,82],"mjr worker -60,20":[40,59],"mjr worker -75,30":[44,82]}
FAIL  [main] maplibre-compat: the inertia of a fast and of a slow pan goes as far as in MapLibre GL JS (#479, #2151) {"ml16":50,"ml80":9,"compat16":22,"compat80":14}
FAIL  [main] no page errors [JavaScript Error: "downloadable font: rejected by sanitizer (font-family: "F1675" style:normal weight:400 width:100 src index:0) source: (invalid URI)"] | [JavaScript Error: "downloadable font: font load failed (font-family: "F1675" style:normal weight:400 width:100 src index:0) source: (invalid URI)"]
```

### linux-firefox-rest

```
FAIL  [main] a tile with max-age=2 is requested again while it is in view, and the map fires idle after reloads {"vector":2,"raster":2,"idles":0,"idle":false}
FAIL  no check finished within 120 s after "[compat] a failed reload of an expired tile fires one error for each tile, with its source, also after more failed reloads (#2072)"; the pages are closed and the suite moves on
FAIL  the test of elevation tiles that expire was completed page.evaluate: Target page, context or browser has been closed
FAIL  the globe shows no pinholes along the seam between tiles of zoom 2 and zoom 3 (#2558) {"n":2,"at":[[82,162],[717,162]],"gray":465235}
```

### linux-webkit-interact

```
FAIL  [main] on the globe a large icon on the ground far from the center has the width and the height of MapLibre GL JS within 1.5 pixels, with both renderers (#2297) {"ml main -60,20":[38,56],"ml main -75,30":[44,82],"mjr main -60,20":[40,59],"mjr main -75,30":[44,82],"mjr worker -60,20":[40,59],"mjr worker -75,30":[44,82]}
FAIL  [main] maplibre-compat: a context lost before the first frame after the move to the main thread for a custom layer restarts the map once more, and it draws (#1993) {"errors":[],"events":"","renderer":"main","renders":1}
FAIL  [worker] addProjection without a tile grid: Mollweide renders in the worker mode, draws its outline and a circle where project puts it, project gives the point of forward and unproject takes it back, also after setProjection in the compat entry (#2825) {"flat":{"renderer":"main","inside":[true,true,true],"outside":[false,false,false],"project":[0,0],"circle":[true,true,true,true,true],"back":[[0,0],[0,0],[0,0]],"compat":{"renderer":"main","events":["custom:mollweide"],"project":0},"moves":[["custom:no-definition","main",0],["custom:refused","main",0]],"broken":{"corner":true,"project":0}
FAIL  [worker] GeoJSON source: setData sends the bytes of its JSON to an engine worker, and data that JSON refuses gives an error (#2981) {"sent":[],"drawn":"bytes","errors":["[map-jr-gl] E242 https://map-jr.org/e/242 message=\"JSON.stri","[map-jr-gl] E242 https://map-jr.org/e/242 message=\"JSON.stri"],"after":"after"}
FAIL  [worker] maplibre-compat: setTransformCameraUpdate warns once when its function changes the camera, not when it returns an earlier camera, and the map goes to the camera that it returns when a movement ends (#1962) {"lagging":{"calls":3,"warnings":1},"zoomed":1,"limited":30,"warnings":1}
```

### linux-webkit-rest

```
FAIL  [worker] a fast drag from the compass never turns back: not in getBearing(), in the needle or in the drawn map (#548) {"mouse 100":[0,0,0],"mouse 25":[1,1,0],"mouse 5":[0,0,0]}
FAIL  [main] a fast drag from the compass never turns back: not in getBearing(), in the needle or in the drawn map (#548) {"mouse 100":[0,0,0],"mouse 25":[1,1,0],"mouse 5":[0,0,0]}
FAIL  the globe shows no pinholes along the seam between tiles of zoom 2 and zoom 3 (#2558) {"n":2,"at":[[82,162],[717,162]],"gray":465234}
FAIL  browser: useMapFeatures gives what the style layers draw, and useMapSource the data of the source that a ref names {"first":{"drawn":1,"layer":"pts","raw":0},"other":{"drawn":1,"layer":"pts","raw":0}}
```

### win32-chromium-interact

```
FAIL  [main] on the globe a large icon on the ground far from the center has the width and the height of MapLibre GL JS within 1.5 pixels, with both renderers (#2297) {"ml main -60,20":[38,56],"ml main -75,30":[44,82],"mjr main -60,20":[41,60],"mjr main -75,30":[44,82],"mjr worker -60,20":[41,60],"mjr worker -75,30":[44,82]}
```

### win32-chromium-rest

```
FAIL  examples, hover, back and fit examples (svelte): the test run was completed page.waitForFunction: Timeout 30000ms exceeded.
FAIL  examples, harness page: the svelte form of each example runs in the stage and reaches idle (#1115) basic:no reactive:no markers:no draggable:no images:no terrain:no globe:no query:no hover:no fit:no back:no pmtiles:no styles:no 
FAIL  the script time of a frame with 100,000 icons from buffers is less than 5 times that with 1,000 icons (main thread) {"few":3.7705882353269877,"many":23.323529411778402,"ratio":6.19}
```

### win32-firefox-interact

```
FAIL  [main] on the globe a large icon on the ground far from the center has the width and the height of MapLibre GL JS within 1.5 pixels, with both renderers (#2297) {"ml main -60,20":[38,56],"ml main -75,30":[44,82],"mjr main -60,20":[41,60],"mjr main -75,30":[44,82],"mjr worker -60,20":[41,60],"mjr worker -75,30":[44,82]}
FAIL  [main] no page errors [JavaScript Error: "downloadable font: rejected by sanitizer (font-family: "F1675" style:normal weight:400 width:100 src index:0) source: (invalid URI)"] | [JavaScript Error: "downloadable font: font load failed (font-family: "F1675" style:normal weight:400 width:100 src index:0) source: (invalid URI)"]
FAIL  [worker] maplibre-compat: the inertia of a fast and of a slow pan goes as far as in MapLibre GL JS (#479, #2151) {"ml16":11,"ml80":7,"compat16":20,"compat80":9}
```

### win32-firefox-rest

```
FAIL  [worker] the first idle of a map does not wait a fifth of a second for a camera that has just stopped (#436) [490,441,421]
FAIL  [main] the first idle of a map does not wait a fifth of a second for a camera that has just stopped (#436) [391,392,379]
FAIL  examples, hover, back and fit examples (svelte): the test run was completed page.waitForFunction: Timeout 30000ms exceeded.
FAIL  examples, harness page: the svelte form of each example runs in the stage and reaches idle (#1115) basic:no reactive:no markers:no draggable:no images:no terrain:no globe:no query:no hover:no fit:no back:no pmtiles:no styles:no 
```

### win32-webkit-interact

```
FAIL  [main] on the globe a large icon on the ground far from the center has the width and the height of MapLibre GL JS within 1.5 pixels, with both renderers (#2297) {"ml main -60,20":[38,56],"ml main -75,30":[44,82],"mjr main -60,20":[41,60],"mjr main -75,30":[44,82],"mjr worker -60,20":[41,60],"mjr worker -75,30":[44,82]}
FAIL  [main] maplibre-compat: a context lost before the first frame after the move to the main thread for a custom layer restarts the map once more, and it draws (#1993) {"errors":[],"events":"","renderer":"main","renders":2}
FAIL  [main] maplibre-compat: a drag ends at the camera that the function of setTransformCameraUpdate returns, no move event has a latitude past its limit, and the function runs as often as in MapLibre GL JS (#3154) {"limit":{"maxLat":0,"calls":0,"dragend":0,"callsAtEnd":3,"lat":0,"bearing":0,"drawn":[-0.5,-0.5]},"turn":{"maxLat":17.286968415533646,"calls":0,"dragend":17.286968415533646,"callsAtEnd":5,"lat":17.286968415533646,"bearing":5,"drawn":[-0.47,-0.44]},"ml":{"maxLat":17.30868788677128,"calls":26,"dragend":17.308687886770514,"callsAtEnd":1,"lat":17.30868788677128,"bearing":1.90977049737
FAIL  [main] no page errors Error: [map-jr-gl] E2106 https://map-jr.org/e/2106 source="dem" Elevation tiles need a browser or decodeImage (http://localhost:8080/dist/map-jr-gl-map-BD4XZy8Y.js) | Error: [map-jr-gl] E2106 https://map-jr.org/e/2106 source="dem" Elevation tiles need a browser or decodeImage (http://localhost:8080/dist/map-jr-gl-map-BD4XZy8Y.js) | Error: [map-jr-gl] E2106 https://map-jr.org/e/2106 source="dem" Elevation tiles need a browser or decodeImage (http://localhost:8080/dist/map-jr-gl-map-BD4XZy8Y.js)
FAIL  [worker] addProjection without a tile grid: Mollweide renders in the worker mode, draws its outline and a circle where project puts it, project gives the point of forward and unproject takes it back, also after setProjection in the compat entry (#2825) {"flat":{"renderer":"main","inside":[true,true,true],"outside":[false,false,false],"project":[0,0],"circle":[true,true,true,true,true],"back":[[0,0],[0,0],[0,0]],"compat":{"renderer":"main","events":["custom:mollweide"],"project":0},"moves":[["custom:no-definition","main",0],["custom:refused","main",0]],"broken":{"corner":true,"project":0}
FAIL  [worker] addProjection without a tile grid: a projection without definition, or one that the handler refuses, moves a map in a worker to the main thread with E798 (#2825) {"moves":[["custom:no-definition","main",0],["custom:refused","main",0]],"said":["[map-jr-gl] E11729 https://map-jr.org/e/11729 projection=\"\\\"custom:mollweide\\\"\"","[map-jr-gl] E798 https://map-jr.org/e/798 why=\"the projection \\\"custom:no-definition\\\" has no \\\"definition\\\", from which a worker can make it\"","[map-jr-gl] E42825 https://map-jr.org/e/42825 projection=\"custom:broken\" compilerLog=\"ERROR: 0:
FAIL  [worker] GeoJSON source: setData sends the bytes of its JSON to an engine worker, and data that JSON refuses gives an error (#2981) {"sent":[],"drawn":"bytes","errors":["[map-jr-gl] E242 https://map-jr.org/e/242 message=\"JSON.stri","[map-jr-gl] E242 https://map-jr.org/e/242 message=\"JSON.stri"],"after":"after"}
FAIL  [worker] queryRenderedFeatures: the reach of a circle whose size comes from the data follows setPaintProperty, larger and smaller (#2269) {"main":true,"small":[0,1],"large":[1,16],"smallAgain":[0,16],"newLarge":[1,16],"newSmall":[0,1]}
FAIL  [worker] the test run was completed (area queries) page.evaluate: Error: no idle within 30 s before the check "a pitched map: fill-translate"
FAIL  [worker] no page errors Can't find variable: OffscreenCanvas | Can't find variable: OffscreenCanvas | Error: [map-jr-gl] E2106 https://map-jr.org/e/2106 source="dem" Elevation tiles need a browser or decodeImage (http://localhost:8080/dist/map-jr-gl-map-BD4XZy8Y.js)
```

### win32-webkit-rest

```
FAIL  examples, hover, back and fit examples (svelte): the test run was completed page.waitForFunction: Timeout 30000ms exceeded.
FAIL  examples, harness page: the svelte form of each example runs in the stage and reaches idle (#1115) basic:no reactive:no markers:no draggable:no images:no terrain:no globe:no query:no hover:no fit:no back:no pmtiles:no styles:no 
```

