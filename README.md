# Results in browsers

Commit b97379d7bd6a14d4e1ec84d0bacfcffa49f3db57, 2026-12-12T16:14Z. The workflow "Browsers" writes this branch.

## Behaviour tests

| System and browser | Pass | Fail |
|---|---|---|
| darwin-chromium-interact | 1054 | 3 |
| darwin-chromium-rest | 817 | 2 |
| darwin-firefox-interact | 954 | 11 |
| darwin-firefox-rest | 759 | 21 |
| darwin-webkit-interact | 982 | 1 |
| darwin-webkit-rest | 780 | 0 |
| linux-chromium-interact | 1056 | 0 |
| linux-chromium-rest | 819 | 0 |
| linux-firefox-interact | 964 | 1 |
| linux-firefox-rest | 777 | 3 |
| linux-webkit-interact | 941 | 0 |
| linux-webkit-rest | 757 | 1 |
| win32-chromium-interact | 1057 | 0 |
| win32-chromium-rest | 818 | 1 |
| win32-firefox-interact | 978 | 2 |
| win32-firefox-rest | 778 | 2 |
| win32-webkit-interact | 914 | 1 |
| win32-webkit-rest | 743 | 1 |

## Benchmarks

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
### darwin-firefox (firefox 159.0)

darwin 25.6.0 arm64, Apple M1 (Virtual)

GPU: Apple M1, or similar · secure context: yes · screen pixel ratio 1 · map-jr-gl 0.13.0, commit unknown · MapLibre GL JS 6.21.0 · Gecko/20100101 Firefox/159.0

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 5464 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 283 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 2805 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 4554 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 194 ms |  | 1 |
| Load to idle | This library, main thread | load event | 4553 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 3257 ms |  | 1 |
| Load to idle | This library, worker | First frame | 145 ms |  | 1 |
| Load to idle | This library, worker | load event | 3256 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 34603 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 0.4 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 363.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 9962.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 9962 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 9925 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 1.5 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 292.5 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 2013.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 2013 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 19814 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 1.8 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 557.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 1373.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 1373 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 2768 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 2.1 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 459.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 842.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 842 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 1594 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 2.7 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 323.5 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 790.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 790 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 1884 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 2.2 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 378.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 1131.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 1131 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 11982 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 0.5 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 1654.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 3235.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 3235 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 3393 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 2.2 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 250.0 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 1747.0 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 1747 ms |  | 1 |
| Globe | This library, worker | Load to idle | 2224 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 6.9 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 141.0 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 202.0 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 210 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 2.5 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 439.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 463.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 463 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 2.3 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 479.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 770.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 770 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 1.5 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 650.5 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 730.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 730 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 0.6 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 1731.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 1731.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 1731 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 1.7 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 590.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 1086.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 1086 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 1.4 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 736.0 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 950.0 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 950 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 1.1 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 942.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 1232.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 1232 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 2.3 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 565.5 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 615.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 615 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 2.3 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 457.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 773.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 773 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 1.3 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 769.5 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 980.0 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 980 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 1.9 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 496.0 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 1028.0 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 1028 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 2.4 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 536.0 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 588.0 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 588 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 0.7 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 1363.5 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 1867.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 1867 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 1.4 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 623.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 1039.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 1039 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 1.0 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 954.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 1181.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 1181 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 1.6 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 573.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 868.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 868 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 1.7 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 655.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 934.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 934 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 1.0 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 1001.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 1237.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 1237 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 0.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 1181.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 1625.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 1625 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 0.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 1119.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 1230.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 1230 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 1.4 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 868.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 1043.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 1043 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 0.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 1302.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 1745.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 1745 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 0.7 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 1381.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 1761.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 1761 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 1.0 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 1027.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 1137.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 1137 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 0.3 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 3197.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 3197.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 3197 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 1.2 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 837.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 837.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 837 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 1.0 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 995.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 995.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 995 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 0.5 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 2132.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 3461.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 3461 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 1.2 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 1039.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 1174.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 1174 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 0.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 1611.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 1935.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 1935 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 0.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 1591.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 2158.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 2158 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 0.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 1.3 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 968.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 1043.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 1043 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 0.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 1674.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 2260.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 2260 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 0.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 0.8 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 1252.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 1257.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 1257 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 118 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 4.4 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 483.0 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 557 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 5 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 3.1 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 597.0 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 958 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 2 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 3.1 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 643.0 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 810 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 758 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 2.7 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 626.0 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 656 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 4 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 2.6 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 675.0 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 675 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 6 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 3.1 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 733.0 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 936 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 2279 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Frames per second during the updates | 2.0 fps |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 6.3 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 675 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 4 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 1430 ms |  | 1 |
| GeoJSON setData | This library, main thread | Frames per second during the updates | 1.4 fps |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 2.1 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 1306 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 1108 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 1471 ms |  | 1 |
| GeoJSON setData | This library, worker | Frames per second during the updates | 1.8 fps |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 2.9 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 890 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 591 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 36998 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 3.0 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 736 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 10538 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 667 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 41133 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 0.0 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 378 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 13427 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 111 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 39988 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 3.0 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 403 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 11892 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 118 ms |  | 1 |

Errors: bench: run 1 of the page did not end within 15 min; the page says: Running 35 of 39, run 1 of 1: Images: This library, main thread
### darwin-webkit (webkit 27.2)

darwin 25.6.0 arm64, Apple M1 (Virtual)

GPU: Apple GPU · secure context: yes · screen pixel ratio 1 · map-jr-gl 0.13.0, commit unknown · MapLibre GL JS 6.21.0 · AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Safari/605.1.15

Runs of the page: 2 in 12.2 min.

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 1812 ms | 864–2759 | 2 |
| Load to idle | MapLibre GL JS | First frame | 243 ms | 88–397 | 2 |
| Load to idle | MapLibre GL JS | load event | 1754 ms | 826–2682 | 2 |
| Load to idle | This library, main thread | Load to idle | 735 ms | 632–838 | 2 |
| Load to idle | This library, main thread | First frame | 135 ms | 92–177 | 2 |
| Load to idle | This library, main thread | load event | 735 ms | 632–838 | 2 |
| Load to idle | This library, worker | Load to idle | 498 ms | 390–605 | 2 |
| Load to idle | This library, worker | First frame | 111 ms | 110–112 | 2 |
| Load to idle | This library, worker | load event | 498 ms | 390–605 | 2 |
| 3D terrain | MapLibre GL JS | Load to idle | 1986 ms | 1499–2473 | 2 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 54.9 fps | 54.2–55.5 | 2 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 20.5 ms | 20.0–21.0 | 2 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 86 ms | 83–89 | 2 |
| 3D terrain | This library, main thread | Load to idle | 1056 ms | 692–1419 | 2 |
| 3D terrain | This library, main thread | Pan: frames per second | 58.1 fps | 56.4–59.8 | 2 |
| 3D terrain | This library, main thread | Pan: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 20.5 ms | 20.0–21.0 | 2 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 42 ms | 28–56 | 2 |
| 3D terrain | This library, worker | Load to idle | 1056 ms | 897–1214 | 2 |
| 3D terrain | This library, worker | Pan: frames per second | 56.7 fps | 55.7–57.7 | 2 |
| 3D terrain | This library, worker | Pan: median frame gap | 17.5 ms | 17.0–18.0 | 2 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 20.5 ms | 19.0–22.0 | 2 |
| 3D terrain | This library, worker | Pan: worst frame gap | 94 ms | 70–118 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 1365 ms | 1197–1532 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 46.7 fps | 42.3–51.0 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 17.5 ms | 17.0–18.0 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 33.5 ms | 28.0–39.0 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 114 ms | 95–133 | 2 |
| Pitch 85 with sky | This library, main thread | Load to idle | 1290 ms | 1134–1446 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 55.7 fps | 52.8–58.6 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 20.5 ms | 19.0–22.0 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 94 ms | 47–141 | 2 |
| Pitch 85 with sky | This library, worker | Load to idle | 953 ms | 686–1219 | 2 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 55.5 fps | 52.3–58.8 | 2 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 17.5 ms | 17.0–18.0 | 2 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 23.5 ms | 20.0–27.0 | 2 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 54 ms | 53–55 | 2 |
| Globe | MapLibre GL JS | Load to idle | 2417 ms | 2399–2435 | 2 |
| Globe | MapLibre GL JS | Turn: frames per second | 58.7 fps | 57.8–59.6 | 2 |
| Globe | MapLibre GL JS | Turn: median frame gap | 16.5 ms | 16.0–17.0 | 2 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 21.0 ms | 21.0–21.0 | 2 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 51 ms | 32–69 | 2 |
| Globe | This library, main thread | Load to idle | 914 ms | 904–923 | 2 |
| Globe | This library, main thread | Turn: frames per second | 59.8 fps | 59.7–60.0 | 2 |
| Globe | This library, main thread | Turn: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Globe | This library, main thread | Turn: worst frame gap | 36 ms | 36–36 | 2 |
| Globe | This library, worker | Load to idle | 639 ms | 592–686 | 2 |
| Globe | This library, worker | Turn: frames per second | 54.8 fps | 52.2–57.4 | 2 |
| Globe | This library, worker | Turn: median frame gap | 18.0 ms | 17.0–19.0 | 2 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 21.0 ms | 19.0–23.0 | 2 |
| Globe | This library, worker | Turn: worst frame gap | 27 ms | 25–29 | 2 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 54.8 fps | 52.5–57.1 | 2 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 20.0 ms | 20.0–20.0 | 2 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 184 ms | 129–238 | 2 |
| Camera | MapLibre GL JS | Pan: frames per second | 54.9 fps | 54.5–55.3 | 2 |
| Camera | MapLibre GL JS | Pan: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 22.0 ms | 21.0–23.0 | 2 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 81 ms | 79–83 | 2 |
| Camera | MapLibre GL JS | Rotation: frames per second | 59.3 fps | 58.4–60.1 | 2 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 20.0 ms | 20.0–20.0 | 2 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 52 ms | 23–80 | 2 |
| Camera | MapLibre GL JS | Zoom: frames per second | 50.4 fps | 49.1–51.6 | 2 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 21.5 ms | 21.0–22.0 | 2 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 132 ms | 83–181 | 2 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera | This library, main thread | Static repaint: frames per second | 59.6 fps | 59.2–60.0 | 2 |
| Camera | This library, main thread | Static repaint: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Camera | This library, main thread | Static repaint: worst frame gap | 37 ms | 27–46 | 2 |
| Camera | This library, main thread | Pan: frames per second | 58.8 fps | 57.6–60.1 | 2 |
| Camera | This library, main thread | Pan: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 20.0 ms | 20.0–20.0 | 2 |
| Camera | This library, main thread | Pan: worst frame gap | 48 ms | 30–66 | 2 |
| Camera | This library, main thread | Rotation: frames per second | 60.1 fps | 60.0–60.1 | 2 |
| Camera | This library, main thread | Rotation: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Camera | This library, main thread | Rotation: worst frame gap | 27 ms | 24–29 | 2 |
| Camera | This library, main thread | Zoom: frames per second | 56.0 fps | 54.5–57.5 | 2 |
| Camera | This library, main thread | Zoom: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 20.0 ms | 20.0–20.0 | 2 |
| Camera | This library, main thread | Zoom: worst frame gap | 114 ms | 92–135 | 2 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera | This library, worker | Static repaint: frames per second | 59.5 fps | 59.4–59.5 | 2 |
| Camera | This library, worker | Static repaint: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 18.5 ms | 18.0–19.0 | 2 |
| Camera | This library, worker | Static repaint: worst frame gap | 30 ms | 25–34 | 2 |
| Camera | This library, worker | Pan: frames per second | 57.2 fps | 56.6–57.7 | 2 |
| Camera | This library, worker | Pan: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 21.0 ms | 20.0–22.0 | 2 |
| Camera | This library, worker | Pan: worst frame gap | 30 ms | 27–33 | 2 |
| Camera | This library, worker | Rotation: frames per second | 55.7 fps | 52.7–58.8 | 2 |
| Camera | This library, worker | Rotation: median frame gap | 18.0 ms | 17.0–19.0 | 2 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 21.0 ms | 18.0–24.0 | 2 |
| Camera | This library, worker | Rotation: worst frame gap | 25 ms | 22–27 | 2 |
| Camera | This library, worker | Zoom: frames per second | 55.3 fps | 52.3–58.3 | 2 |
| Camera | This library, worker | Zoom: median frame gap | 18.0 ms | 17.0–19.0 | 2 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 21.0 ms | 19.0–23.0 | 2 |
| Camera | This library, worker | Zoom: worst frame gap | 24 ms | 21–27 | 2 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 56.7 fps | 55.7–57.7 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 105 ms | 92–117 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 55.4 fps | 55.4–55.5 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 20.0 ms | 20.0–20.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 80 ms | 79–81 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 60.0 fps | 60.0–60.1 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 16.5 ms | 16.0–17.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 24 ms | 22–26 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 54.8 fps | 54.5–55.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 21.0 ms | 19.0–23.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 94 ms | 78–109 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 59.3 fps | 58.6–60.1 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 19.0 ms | 18.0–20.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 41 ms | 22–60 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 57.9 fps | 56.6–59.2 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 79 ms | 47–110 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 60.0 fps | 59.9–60.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 23 ms | 22–23 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 59.4 fps | 59.2–59.5 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 19.0 ms | 18.0–20.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 45 ms | 43–46 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 57.3 fps | 55.9–58.7 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 21.0 ms | 19.0–23.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 48 ms | 37–59 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 54.9 fps | 53.3–56.5 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 18.0 ms | 18.0–18.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 21.0 ms | 20.0–22.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 43 ms | 32–54 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 54.5 fps | 52.9–56.1 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 18.5 ms | 18.0–19.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 21.0 ms | 20.0–22.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 41 ms | 26–56 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 55.1 fps | 52.7–57.5 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 18.0 ms | 17.0–19.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 21.0 ms | 19.0–23.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 41 ms | 36–45 | 2 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 60.2 fps | 59.7–60.7 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 19.0 ms | 19.0–19.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 40 ms | 29–50 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 56.9 fps | 56.7–57.2 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 16.8 ms | 16.5–17.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 20.0 ms | 19.0–21.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 77 ms | 74–79 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 60.1 fps | 60.1–60.1 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 16.5 ms | 16.0–17.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 22 ms | 21–23 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 53.1 fps | 51.7–54.6 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 20.5 ms | 20.0–21.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 96 ms | 67–125 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 60.4 fps | 59.9–61.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 44 ms | 35–52 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 58.8 fps | 58.3–59.3 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 59 ms | 54–63 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 60.0 fps | 59.9–60.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 19.0 ms | 18.0–20.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 21 ms | 20–22 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 60.1 fps | 60.0–60.1 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 33 ms | 30–36 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 51.1 fps | 47.7–54.4 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 18.0 ms | 18.0–18.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 29.5 ms | 25.0–34.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 57 ms | 35–78 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 50.0 fps | 46.3–53.7 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 18.5 ms | 18.0–19.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 26.0 ms | 22.0–30.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 59 ms | 53–65 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 47.6 fps | 44.1–51.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 27.0 ms | 24.0–30.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 63 ms | 56–70 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 48.2 fps | 48.0–48.4 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 18.5 ms | 18.0–19.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 29.5 ms | 29.0–30.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 61 ms | 51–71 | 2 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| 1,000 markers | MapLibre GL JS | Add the markers | 121 ms | 107–134 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 31.6 fps | 24.6–38.7 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 54.0 ms | 34.0–74.0 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 183 ms | 137–229 | 2 |
| 1,000 markers | This library, main thread | Add the markers | 7 ms | 6–7 | 2 |
| 1,000 markers | This library, main thread | Pan: frames per second | 57.5 fps | 56.7–58.2 | 2 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 20.0 ms | 19.0–21.0 | 2 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 101 ms | 75–127 | 2 |
| 1,000 markers | This library, worker | Add the markers | 4 ms | 1–6 | 2 |
| 1,000 markers | This library, worker | Pan: frames per second | 55.8 fps | 54.2–57.3 | 2 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 22.0 ms | 21.0–23.0 | 2 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 50 ms | 42–57 | 2 |
| 10,000 markers | MapLibre GL JS | Add the markers | 880 ms | 867–893 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 3.2 fps | 2.6–3.8 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 575.5 ms | 486.0–665.0 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 656 ms | 647–665 | 2 |
| 10,000 markers | This library, main thread | Add the markers | 4 ms | 3–4 | 2 |
| 10,000 markers | This library, main thread | Pan: frames per second | 55.0 fps | 53.7–56.3 | 2 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 22.0 ms | 20.0–24.0 | 2 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 111 ms | 96–125 | 2 |
| 10,000 markers | This library, worker | Add the markers | 2 ms | 1–2 | 2 |
| 10,000 markers | This library, worker | Pan: frames per second | 52.4 fps | 52.1–52.7 | 2 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 23.5 ms | 23.0–24.0 | 2 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 44 ms | 41–46 | 2 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 272 ms | 271–272 | 2 |
| GeoJSON setData | MapLibre GL JS | Frames per second during the updates | 20.8 fps | 20.2–21.3 | 2 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 47.1 /s | 45.8–48.3 | 2 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 128 ms | 121–134 | 2 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 73 ms | 63–82 | 2 |
| GeoJSON setData | This library, main thread | addSource to idle | 221 ms | 207–234 | 2 |
| GeoJSON setData | This library, main thread | Frames per second during the updates | 53.7 fps | 50.5–56.8 | 2 |
| GeoJSON setData | This library, main thread | setData calls per second | 57.5 /s | 55.8–59.2 | 2 |
| GeoJSON setData | This library, main thread | Worst frame gap | 78 ms | 53–103 | 2 |
| GeoJSON setData | This library, main thread | Last setData to idle | 76 ms | 51–100 | 2 |
| GeoJSON setData | This library, worker | addSource to idle | 148 ms | 126–170 | 2 |
| GeoJSON setData | This library, worker | Frames per second during the updates | 56.2 fps | 55.6–56.9 | 2 |
| GeoJSON setData | This library, worker | setData calls per second | 55.0 /s | 51.3–58.8 | 2 |
| GeoJSON setData | This library, worker | Worst frame gap | 74 ms | 69–78 | 2 |
| GeoJSON setData | This library, worker | Last setData to idle | 124 ms | 123–124 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 1979 ms | 1971–1986 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 1.0 ms | 1.0–1.0 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 322 ms | 315–329 | 2 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 493 ms | 492–494 | 2 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 31 ms | 29–33 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 2010 ms | 1981–2039 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 0.0 ms | 0.0–0.0 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 317 ms | 316–318 | 2 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 532 ms | 531–533 | 2 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 11 ms | 10–11 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 1990 ms | 1987–1993 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 0.5 ms | 0.0–1.0 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 319 ms | 312–325 | 2 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 522 ms | 507–537 | 2 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 32 ms | 26–38 | 2 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 661 ms | 656–665 | 2 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 8520 ms | 8502–8538 | 2 |
| Images | MapLibre GL JS | Frames per second during the updates | 58.7 fps | 58.6–58.8 | 2 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 92 ms | 82–102 | 2 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 1.0 ms | 1.0–1.0 | 2 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 13 ms | 10–15 | 2 |
| Images | This library, main thread | addImage and the icon layer: to idle | 289 ms | 289–289 | 2 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 8377 ms | 8336–8417 | 2 |
| Images | This library, main thread | Frames per second during the updates | 59.7 fps | 59.4–60.0 | 2 |
| Images | This library, main thread | Worst frame gap during the updates | 56 ms | 37–74 | 2 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 0.5 ms | 0.0–1.0 | 2 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 15 ms | 14–16 | 2 |
| Images | This library, worker | addImage and the icon layer: to idle | 272 ms | 271–272 | 2 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 8521 ms | 8325–8717 | 2 |
| Images | This library, worker | Frames per second during the updates | 56.6 fps | 53.5–59.7 | 2 |
| Images | This library, worker | Worst frame gap during the updates | 163 ms | 32–293 | 2 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 1.0 ms | 1.0–1.0 | 2 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 8 ms | 7–9 | 2 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 851 ms | 707–996 | 2 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 7.8 ms | 4.0–11.5 | 2 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -2 | -2–-2 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 1418 ms | 1206–1629 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 58.4 fps | 57.8–59.0 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 51 ms | 44–58 | 2 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 505 ms | 472–537 | 2 |
| Lifecycle | This library, main thread | remove(), median of 8 | 12.0 ms | 12.0–12.0 | 2 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 | 0–0 | 2 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 1053 ms | 976–1130 | 2 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 59.2 fps | 58.9–59.4 | 2 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 49 ms | 43–54 | 2 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 510 ms | 495–525 | 2 |
| Lifecycle | This library, worker | remove(), median of 8 | 0.8 ms | 0.5–1.0 | 2 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -2 | -2–-2 | 2 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 1004 ms | 942–1066 | 2 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 52.4 fps | 51.0–53.9 | 2 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 113 ms | 101–124 | 2 |
| Cold start | MapLibre GL JS | First tile request | 576 ms | 519–646 | 5 |
| Cold start | MapLibre GL JS | First frame | 424 ms | 416–480 | 5 |
| Cold start | MapLibre GL JS | Idle | 1608 ms | 1398–1913 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 9 | 9–9 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, main thread | First tile request | 492 ms | 473–528 | 5 |
| Cold start | This library, main thread | First frame | 511 ms | 491–555 | 5 |
| Cold start | This library, main thread | Idle | 1302 ms | 1243–1572 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 32 | 32–32 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, worker | First tile request | 544 ms | 538–564 | 5 |
| Cold start | This library, worker | First frame | 573 ms | 562–592 | 5 |
| Cold start | This library, worker | Idle | 1336 ms | 1199–1568 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 16 | 16–16 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
### linux-chromium (chromium 159.0.8154.6)

linux 7.0.0-1020-azure x64, AMD EPYC 9V45 96-Core Processor

GPU: ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver) · secure context: yes · screen pixel ratio 1 · map-jr-gl 0.13.0, commit unknown · MapLibre GL JS 6.21.0 · AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/159.0.8154.6 Safari/537.36

Runs of the page: 1 in 11.8 min.

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 589 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 69 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 581 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 566 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 154 ms |  | 1 |
| Load to idle | This library, main thread | load event | 566 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 351 ms |  | 1 |
| Load to idle | This library, worker | First frame | 51 ms |  | 1 |
| Load to idle | This library, worker | load event | 351 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 567 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 14.5 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 19.9 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 183.7 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 461 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 473 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 7.3 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 120.4 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 330.9 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 435 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 478 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 9.8 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 23.5 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 296.3 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 497 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 9081 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 14.9 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 80.4 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 142.1 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 196 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 796 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 9.1 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 122.4 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 207.4 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 319 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 762 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 12.4 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 29.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 207.5 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 309 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 4904 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 9.5 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 116.1 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 123.6 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 415 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 735 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 36.5 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 27.7 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 38.1 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 67 ms |  | 1 |
| Globe | This library, worker | Load to idle | 455 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 45.5 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 17.0 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 44.8 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 84 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 20.2 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 18.1 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 95.9 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 182 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 10.3 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 93.4 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 96.8 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 303 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 10.3 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 106.9 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 119.8 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 166 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 7.5 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 118.6 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 182.9 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 420 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 15.0 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 17.9 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 149.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 252 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 8.1 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 120.1 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 165.7 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 249 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 7.6 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 124.5 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 234.2 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 277 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 5.9 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 155.7 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 285.8 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 386 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 17.0 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 19.1 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 164.1 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 240 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 9.9 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 118.7 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 235.3 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 247 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 8.5 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 123.9 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 254.8 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 275 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 7.5 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 21.4 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 325.5 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 676 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 14.5 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 181.4 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 350 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 4.8 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 177.4 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 419.4 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 419 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 6.9 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 171.8 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 188.5 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 214 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 5.0 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 183.6 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 333.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 356 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 10.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 361.7 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 450 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 4.1 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 229.8 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 347.1 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 347 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 5.2 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 225.9 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 354.2 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 354 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 3.3 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 246.4 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 528.2 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 528 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 15.2 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 17.8 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 229.1 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 457 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 4.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 224.6 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 462.4 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 462 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 5.2 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 138.9 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 478.9 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 678 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 5.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 215.1 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 398.8 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 562 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 11.9 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 16.7 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 287.5 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 579 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 3.3 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 278.4 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 375.6 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 376 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 4.6 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 272.8 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 282.5 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 283 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 3.2 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 275.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 516.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 516 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 11.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 16.8 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 365.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 737 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 2.1 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 418.7 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 737.6 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 738 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 2.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 379.8 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 434.9 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 435 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 2.8 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 386.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 618.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 618 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 13.5 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 17.6 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 339.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 483 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 3.1 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 331.4 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 770.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 771 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 3.2 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 359.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 725.7 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 726 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 2.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 539.8 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 952.7 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 953 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 36 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 13.3 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 166.7 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 255 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 4 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 12.8 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 144.4 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 268 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 1 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 13.8 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 220.5 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 278 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 320 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 3.0 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 449.5 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 465 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 1 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 10.9 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 231.7 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 278 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 11 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 10.5 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 225.7 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 623 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 258 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Frames per second during the updates | 11.3 fps |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 16.3 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 290 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 5 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 162 ms |  | 1 |
| GeoJSON setData | This library, main thread | Frames per second during the updates | 12.3 fps |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 15.0 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 298 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 3 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 354 ms |  | 1 |
| GeoJSON setData | This library, worker | Frames per second during the updates | 14.0 fps |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 16.7 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 278 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 143 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 7709 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 0.6 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 476 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 2749 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 196 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 11062 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 0.4 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 420 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 4312 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 16 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 6575 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 0.2 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 493 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 2790 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 1089 ms |  | 1 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 712 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 49011 ms |  | 1 |
| Images | MapLibre GL JS | Frames per second during the updates | 10.2 fps |  | 1 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 200 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 0.5 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 96 ms |  | 1 |
| Images | This library, main thread | addImage and the icon layer: to idle | 274 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 58777 ms |  | 1 |
| Images | This library, main thread | Frames per second during the updates | 8.5 fps |  | 1 |
| Images | This library, main thread | Worst frame gap during the updates | 345 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 0.5 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 119 ms |  | 1 |
| Images | This library, worker | addImage and the icon layer: to idle | 317 ms |  | 1 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 60480 ms |  | 1 |
| Images | This library, worker | Frames per second during the updates | 8.3 fps |  | 1 |
| Images | This library, worker | Worst frame gap during the updates | 254 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 2.5 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 120 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 499 ms |  | 1 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 473.0 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | 0 |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 767 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 8.6 fps |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 271 ms |  | 1 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 258 ms |  | 1 |
| Lifecycle | This library, main thread | remove(), median of 8 | 373.7 ms |  | 1 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 |  | 1 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 835 ms |  | 1 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 6.5 fps |  | 1 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 282 ms |  | 1 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 250 ms |  | 1 |
| Lifecycle | This library, worker | remove(), median of 8 | 380.0 ms |  | 1 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 729 ms |  | 1 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 5.9 fps |  | 1 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 334 ms |  | 1 |
| Cold start | MapLibre GL JS | First tile request | 478 ms | 466–513 | 5 |
| Cold start | MapLibre GL JS | First frame | 381 ms | 369–413 | 5 |
| Cold start | MapLibre GL JS | Idle | 1068 ms | 1047–1095 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 7 | 7–7 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, main thread | First tile request | 467 ms | 456–477 | 5 |
| Cold start | This library, main thread | First frame | 474 ms | 463–485 | 5 |
| Cold start | This library, main thread | Idle | 1020 ms | 1008–1064 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 31 | 31–31 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, worker | First tile request | 472 ms | 466–522 | 5 |
| Cold start | This library, worker | First frame | 481 ms | 474–531 | 5 |
| Cold start | This library, worker | Idle | 1036 ms | 1014–1082 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 15 | 15–15 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
### linux-firefox (firefox 159.0)

linux 7.0.0-1020-azure x64, AMD EPYC 9V45 96-Core Processor

GPU: llvmpipe, or similar · secure context: yes · screen pixel ratio 1 · map-jr-gl 0.13.0, commit unknown · MapLibre GL JS 6.21.0 · Gecko/20100101 Firefox/159.0

Runs of the page: 2 in 13.4 min.

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 843 ms | 633–1053 | 2 |
| Load to idle | MapLibre GL JS | First frame | 69 ms | 54–83 | 2 |
| Load to idle | MapLibre GL JS | load event | 786 ms | 569–1002 | 2 |
| Load to idle | This library, main thread | Load to idle | 736 ms | 472–999 | 2 |
| Load to idle | This library, main thread | First frame | 122 ms | 109–135 | 2 |
| Load to idle | This library, main thread | load event | 735 ms | 472–998 | 2 |
| Load to idle | This library, worker | Load to idle | 379 ms | 372–385 | 2 |
| Load to idle | This library, worker | First frame | 95 ms | 94–96 | 2 |
| Load to idle | This library, worker | load event | 378 ms | 372–384 | 2 |
| 3D terrain | MapLibre GL JS | Load to idle | 2218 ms | 2175–2261 | 2 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 17.2 fps | 17.1–17.3 | 2 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 34.0 ms | 34.0–34.0 | 2 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 128.5 ms | 128.0–129.0 | 2 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 307 ms | 305–308 | 2 |
| 3D terrain | This library, main thread | Load to idle | 907 ms | 873–940 | 2 |
| 3D terrain | This library, main thread | Pan: frames per second | 23.0 fps | 21.3–24.8 | 2 |
| 3D terrain | This library, main thread | Pan: median frame gap | 35.0 ms | 35.0–35.0 | 2 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 71.0 ms | 59.0–83.0 | 2 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 130 ms | 91–168 | 2 |
| 3D terrain | This library, worker | Load to idle | 1060 ms | 1009–1110 | 2 |
| 3D terrain | This library, worker | Pan: frames per second | 35.0 fps | 32.9–37.1 | 2 |
| 3D terrain | This library, worker | Pan: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 24.0 ms | 24.0–24.0 | 2 |
| 3D terrain | This library, worker | Pan: worst frame gap | 758 ms | 734–782 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 2098 ms | 1848–2347 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 19.9 fps | 19.4–20.4 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 52.5 ms | 52.0–53.0 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 84.0 ms | 78.0–90.0 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 121 ms | 107–134 | 2 |
| Pitch 85 with sky | This library, main thread | Load to idle | 574 ms | 572–575 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 16.5 fps | 16.4–16.6 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 54.0 ms | 54.0–54.0 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 104.5 ms | 102.0–107.0 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 135 ms | 121–148 | 2 |
| Pitch 85 with sky | This library, worker | Load to idle | 701 ms | 621–780 | 2 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 26.6 fps | 21.4–31.8 | 2 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 33.5 ms | 27.0–40.0 | 2 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 703 ms | 341–1064 | 2 |
| Globe | MapLibre GL JS | Load to idle | 2557 ms | 1209–3905 | 2 |
| Globe | MapLibre GL JS | Turn: frames per second | 29.8 fps | 29.1–30.5 | 2 |
| Globe | MapLibre GL JS | Turn: median frame gap | 34.0 ms | 34.0–34.0 | 2 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 37.0 ms | 37.0–37.0 | 2 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 54 ms | 52–55 | 2 |
| Globe | This library, main thread | Load to idle | 637 ms | 527–747 | 2 |
| Globe | This library, main thread | Turn: frames per second | 59.2 fps | 59.2–59.2 | 2 |
| Globe | This library, main thread | Turn: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 18.0 ms | 18.0–18.0 | 2 |
| Globe | This library, main thread | Turn: worst frame gap | 22 ms | 21–22 | 2 |
| Globe | This library, worker | Load to idle | 452 ms | 443–460 | 2 |
| Globe | This library, worker | Turn: frames per second | 59.0 fps | 59.0–59.0 | 2 |
| Globe | This library, worker | Turn: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 18.0 ms | 18.0–18.0 | 2 |
| Globe | This library, worker | Turn: worst frame gap | 25 ms | 21–28 | 2 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 27.1 fps | 27.0–27.2 | 2 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 34.0 ms | 34.0–34.0 | 2 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 51.0 ms | 51.0–51.0 | 2 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 53 ms | 52–54 | 2 |
| Camera | MapLibre GL JS | Pan: frames per second | 24.7 fps | 24.6–24.8 | 2 |
| Camera | MapLibre GL JS | Pan: median frame gap | 34.5 ms | 34.0–35.0 | 2 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 59.0 ms | 57.0–61.0 | 2 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 81 ms | 80–81 | 2 |
| Camera | MapLibre GL JS | Rotation: frames per second | 22.9 fps | 22.6–23.3 | 2 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 47.5 ms | 46.0–49.0 | 2 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 52.5 ms | 52.0–53.0 | 2 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 63 ms | 58–67 | 2 |
| Camera | MapLibre GL JS | Zoom: frames per second | 39.4 fps | 39.1–39.6 | 2 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 19.0 ms | 19.0–19.0 | 2 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 45.0 ms | 44.0–46.0 | 2 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 65 ms | 54–75 | 2 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera | This library, main thread | Static repaint: frames per second | 27.4 fps | 27.2–27.7 | 2 |
| Camera | This library, main thread | Static repaint: median frame gap | 34.0 ms | 34.0–34.0 | 2 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 55.5 ms | 55.0–56.0 | 2 |
| Camera | This library, main thread | Static repaint: worst frame gap | 67 ms | 60–73 | 2 |
| Camera | This library, main thread | Pan: frames per second | 22.2 fps | 22.1–22.3 | 2 |
| Camera | This library, main thread | Pan: median frame gap | 47.0 ms | 45.5–48.5 | 2 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 64.0 ms | 63.0–65.0 | 2 |
| Camera | This library, main thread | Pan: worst frame gap | 93 ms | 88–98 | 2 |
| Camera | This library, main thread | Rotation: frames per second | 21.3 fps | 21.2–21.4 | 2 |
| Camera | This library, main thread | Rotation: median frame gap | 51.0 ms | 51.0–51.0 | 2 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 59.0 ms | 59.0–59.0 | 2 |
| Camera | This library, main thread | Rotation: worst frame gap | 75 ms | 63–86 | 2 |
| Camera | This library, main thread | Zoom: frames per second | 42.8 fps | 42.3–43.3 | 2 |
| Camera | This library, main thread | Zoom: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 41.0 ms | 39.0–43.0 | 2 |
| Camera | This library, main thread | Zoom: worst frame gap | 65 ms | 64–66 | 2 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera | This library, worker | Static repaint: frames per second | 54.8 fps | 53.9–55.6 | 2 |
| Camera | This library, worker | Static repaint: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 25.0 ms | 24.0–26.0 | 2 |
| Camera | This library, worker | Static repaint: worst frame gap | 41 ms | 39–43 | 2 |
| Camera | This library, worker | Pan: frames per second | 53.9 fps | 52.1–55.8 | 2 |
| Camera | This library, worker | Pan: median frame gap | 17.5 ms | 17.0–18.0 | 2 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 26.0 ms | 24.0–28.0 | 2 |
| Camera | This library, worker | Pan: worst frame gap | 27 ms | 26–28 | 2 |
| Camera | This library, worker | Rotation: frames per second | 49.1 fps | 48.0–50.2 | 2 |
| Camera | This library, worker | Rotation: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 24.0 ms | 24.0–24.0 | 2 |
| Camera | This library, worker | Rotation: worst frame gap | 416 ms | 374–457 | 2 |
| Camera | This library, worker | Zoom: frames per second | 58.3 fps | 58.0–58.7 | 2 |
| Camera | This library, worker | Zoom: median frame gap | 17.8 ms | 17.5–18.0 | 2 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 23.0 ms | 23.0–23.0 | 2 |
| Camera | This library, worker | Zoom: worst frame gap | 28 ms | 25–31 | 2 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 17.6 fps | 17.5–17.7 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 52.5 ms | 52.0–53.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 68.0 ms | 68.0–68.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 73 ms | 69–76 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 15.3 fps | 15.3–15.3 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 66.0 ms | 66.0–66.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 98.5 ms | 88.0–109.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 117 ms | 115–119 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 15.5 fps | 15.5–15.5 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 67.0 ms | 67.0–67.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 69.0 ms | 69.0–69.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 84 ms | 82–85 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 22.8 fps | 22.5–23.1 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 38.3 ms | 36.5–40.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 68.5 ms | 67.0–70.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 109 ms | 100–117 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 18.5 fps | 18.4–18.6 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 51.0 ms | 51.0–51.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 76.5 ms | 76.0–77.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 90 ms | 86–94 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 15.4 fps | 15.3–15.4 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 68.5 ms | 68.0–69.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 102.0 ms | 94.0–110.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 123 ms | 121–124 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 15.6 fps | 15.4–15.7 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 68.0 ms | 68.0–68.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 80.0 ms | 78.0–82.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 90 ms | 86–93 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 25.9 fps | 25.8–26.1 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 36.0 ms | 36.0–36.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 67.0 ms | 67.0–67.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 108 ms | 97–118 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 50.3 fps | 48.9–51.8 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 18.0 ms | 18.0–18.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 34.0 ms | 33.0–35.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 45 ms | 38–52 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 52.4 fps | 50.4–54.3 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 18.0 ms | 18.0–18.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 23.0 ms | 21.0–25.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 47 ms | 35–59 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 35.7 fps | 31.6–39.8 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 16.5 ms | 16.0–17.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 25.0 ms | 25.0–25.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 957 ms | 797–1117 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 57.1 fps | 56.5–57.7 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 16.5 ms | 16.0–17.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 23.0 ms | 23.0–23.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 47 ms | 34–60 | 2 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 11.9 fps | 11.8–12.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 85.5 ms | 85.0–86.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 98.0 ms | 97.0–99.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 103 ms | 100–106 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 10.6 fps | 10.5–10.7 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 90.3 ms | 86.5–94.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 136.0 ms | 133.0–139.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 175 ms | 174–176 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 10.6 fps | 10.5–10.8 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 92.8 ms | 92.5–93.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 103.5 ms | 103.0–104.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 127 ms | 105–149 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 14.1 fps | 14.0–14.1 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 56.3 ms | 52.5–60.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 108.0 ms | 100.0–116.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 180 ms | 164–196 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 12.6 fps | 12.4–12.8 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 85.0 ms | 85.0–85.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 102.5 ms | 98.0–107.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 116 ms | 115–117 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 10.6 fps | 10.5–10.6 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 91.3 ms | 90.5–92.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 144.0 ms | 143.0–145.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 183 ms | 173–193 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 11.0 fps | 10.9–11.1 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 87.5 ms | 86.0–89.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 113.0 ms | 108.0–118.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 127 ms | 121–133 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 16.3 fps | 16.1–16.6 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 52.5 ms | 52.0–53.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 87.5 ms | 87.0–88.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 129 ms | 126–131 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 49.4 fps | 48.6–50.2 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 17.3 ms | 17.0–17.5 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 36.0 ms | 35.0–37.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 43 ms | 42–44 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 55.3 fps | 52.6–58.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 16.5 ms | 16.0–17.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 26.0 ms | 23.0–29.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 29 ms | 24–34 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 16.0 fps | 14.4–17.7 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 15.8 ms | 15.5–16.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 27.5 ms | 27.0–28.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 1751 ms | 1679–1822 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 56.8 fps | 56.4–57.2 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 24.5 ms | 24.0–25.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 49 ms | 41–56 | 2 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| 1,000 markers | MapLibre GL JS | Add the markers | 40 ms | 39–41 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 31.0 fps | 30.2–31.8 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 52.0 ms | 52.0–52.0 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 76 ms | 73–79 | 2 |
| 1,000 markers | This library, main thread | Add the markers | 3 ms | 2–3 | 2 |
| 1,000 markers | This library, main thread | Pan: frames per second | 34.5 fps | 33.4–35.7 | 2 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 47.5 ms | 46.0–49.0 | 2 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 117 ms | 114–119 | 2 |
| 1,000 markers | This library, worker | Add the markers | 0 ms | 0–0 | 2 |
| 1,000 markers | This library, worker | Pan: frames per second | 35.3 fps | 34.4–36.2 | 2 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 24.0 ms | 24.0–24.0 | 2 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 668 ms | 657–679 | 2 |
| 10,000 markers | MapLibre GL JS | Add the markers | 414 ms | 388–440 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 7.3 fps | 7.1–7.5 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 161.0 ms | 160.0–162.0 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 171 ms | 168–173 | 2 |
| 10,000 markers | This library, main thread | Add the markers | 2 ms | 1–2 | 2 |
| 10,000 markers | This library, main thread | Pan: frames per second | 33.5 fps | 32.5–34.4 | 2 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 53.0 ms | 51.0–55.0 | 2 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 107 ms | 103–111 | 2 |
| 10,000 markers | This library, worker | Add the markers | 4 ms | 1–7 | 2 |
| 10,000 markers | This library, worker | Pan: frames per second | 26.9 fps | 25.4–28.4 | 2 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 26.0 ms | 25.0–27.0 | 2 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 1588 ms | 1397–1779 | 2 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 253 ms | 227–278 | 2 |
| GeoJSON setData | MapLibre GL JS | Frames per second during the updates | 18.7 fps | 18.4–19.0 | 2 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 19.0 /s | 18.8–19.2 | 2 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 105 ms | 89–120 | 2 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 140 ms | 139–141 | 2 |
| GeoJSON setData | This library, main thread | addSource to idle | 362 ms | 336–388 | 2 |
| GeoJSON setData | This library, main thread | Frames per second during the updates | 17.2 fps | 16.7–17.7 | 2 |
| GeoJSON setData | This library, main thread | setData calls per second | 20.4 /s | 19.2–21.7 | 2 |
| GeoJSON setData | This library, main thread | Worst frame gap | 127 ms | 120–134 | 2 |
| GeoJSON setData | This library, main thread | Last setData to idle | 117 ms | 112–122 | 2 |
| GeoJSON setData | This library, worker | addSource to idle | 411 ms | 339–482 | 2 |
| GeoJSON setData | This library, worker | Frames per second during the updates | 19.0 fps | 18.8–19.2 | 2 |
| GeoJSON setData | This library, worker | setData calls per second | 59.6 /s | 59.6–59.6 | 2 |
| GeoJSON setData | This library, worker | Worst frame gap | 192 ms | 149–234 | 2 |
| GeoJSON setData | This library, worker | Last setData to idle | 198 ms | 174–222 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 4090 ms | 4020–4159 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 1.0 ms | 1.0–1.0 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 356 ms | 353–358 | 2 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 1100 ms | 1080–1119 | 2 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 84 ms | 84–84 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 4494 ms | 4133–4855 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 0.5 ms | 0.0–1.0 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 330 ms | 308–352 | 2 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 1264 ms | 1254–1273 | 2 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 10 ms | 9–11 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 1966 ms | 1966–1966 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 0.5 ms | 0.0–1.0 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 314 ms | 313–315 | 2 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 508 ms | 502–513 | 2 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 26 ms | 24–28 | 2 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 765 ms | 665–865 | 2 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 18757 ms | 18664–18849 | 2 |
| Images | MapLibre GL JS | Frames per second during the updates | 26.6 fps | 26.5–26.7 | 2 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 143 ms | 73–212 | 2 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 0.5 ms | 0.0–1.0 | 2 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 42 ms | 33–51 | 2 |
| Images | This library, main thread | addImage and the icon layer: to idle | 287 ms | 285–288 | 2 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 18207 ms | 18151–18262 | 2 |
| Images | This library, main thread | Frames per second during the updates | 27.5 fps | 27.4–27.5 | 2 |
| Images | This library, main thread | Worst frame gap during the updates | 78 ms | 68–88 | 2 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 3.0 ms | 1.0–5.0 | 2 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 33 ms | 31–34 | 2 |
| Images | This library, worker | addImage and the icon layer: to idle | 239 ms | 238–239 | 2 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 8457 ms | 8456–8457 | 2 |
| Images | This library, worker | Frames per second during the updates | 58.9 fps | 58.9–58.9 | 2 |
| Images | This library, worker | Worst frame gap during the updates | 52 ms | 49–55 | 2 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 2.0 ms | 1.0–3.0 | 2 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 15 ms | 14–15 | 2 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 556 ms | 549–562 | 2 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 2.0 ms | 2.0–2.0 | 2 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -2 | -2–-2 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 904 ms | 885–923 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 17.9 fps | 17.8–17.9 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 105 ms | 104–106 | 2 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 377 ms | 370–385 | 2 |
| Lifecycle | This library, main thread | remove(), median of 8 | 0.8 ms | 0.5–1.0 | 2 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 | 0–0 | 2 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 819 ms | 802–835 | 2 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 17.9 fps | 17.7–18.1 | 2 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 137 ms | 118–156 | 2 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 422 ms | 416–428 | 2 |
| Lifecycle | This library, worker | remove(), median of 8 | 0.8 ms | 0.5–1.0 | 2 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -2 | -2–-2 | 2 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 784 ms | 783–784 | 2 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 46.0 fps | 45.1–46.8 | 2 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 586 ms | 485–687 | 2 |
| Cold start | MapLibre GL JS | First tile request | 469 ms | 460–496 | 5 |
| Cold start | MapLibre GL JS | First frame | 361 ms | 358–375 | 5 |
| Cold start | MapLibre GL JS | Idle | 1072 ms | 1055–1130 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 7 | 7–7 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 6 | 6–6 | 5 |
| Cold start | This library, main thread | First tile request | 468 ms | 452–471 | 5 |
| Cold start | This library, main thread | First frame | 491 ms | 475–497 | 5 |
| Cold start | This library, main thread | Idle | 959 ms | 936–973 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 31 | 31–31 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 7 | 7–7 | 5 |
| Cold start | This library, worker | First tile request | 476 ms | 460–495 | 5 |
| Cold start | This library, worker | First frame | 497 ms | 485–516 | 5 |
| Cold start | This library, worker | Idle | 932 ms | 920–1022 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 15 | 15–15 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 2 | 2–2 | 5 |
### linux-webkit (webkit 27.2)

linux 7.0.0-1020-azure x64, Intel(R) Xeon(R) 6973P-C

GPU: Apple GPU · secure context: yes · screen pixel ratio 1 · map-jr-gl 0.13.0, commit unknown · MapLibre GL JS 6.21.0 · AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Safari/605.1.15

Runs of the page: 2 in 14.3 min.

- worker: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 1286 ms | 790–1781 | 2 |
| Load to idle | MapLibre GL JS | First frame | 146 ms | 84–207 | 2 |
| Load to idle | MapLibre GL JS | load event | 1228 ms | 739–1717 | 2 |
| Load to idle | This library, main thread | Load to idle | 722 ms | 648–796 | 2 |
| Load to idle | This library, main thread | First frame | 109 ms | 105–112 | 2 |
| Load to idle | This library, main thread | load event | 722 ms | 648–795 | 2 |
| Load to idle | This library, worker | Load to idle | 422 ms | 405–439 | 2 |
| Load to idle | This library, worker | First frame | 67 ms | 64–69 | 2 |
| Load to idle | This library, worker | load event | 422 ms | 405–439 | 2 |
| 3D terrain | MapLibre GL JS | Load to idle | 3214 ms | 3020–3408 | 2 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 7.8 fps | 7.1–8.6 | 2 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 48.3 ms | 48.0–48.5 | 2 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 348.0 ms | 285.0–411.0 | 2 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 610 ms | 563–656 | 2 |
| 3D terrain | This library, main thread | Load to idle | 1407 ms | 1372–1441 | 2 |
| 3D terrain | This library, main thread | Pan: frames per second | 19.0 fps | 18.7–19.4 | 2 |
| 3D terrain | This library, main thread | Pan: median frame gap | 48.5 ms | 47.5–49.5 | 2 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 74.0 ms | 73.0–75.0 | 2 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 101 ms | 94–108 | 2 |
| 3D terrain | This library, worker | Load to idle | 1161 ms | 1116–1205 | 2 |
| 3D terrain | This library, worker | Pan: frames per second | 18.3 fps | 17.0–19.5 | 2 |
| 3D terrain | This library, worker | Pan: median frame gap | 52.5 ms | 48.0–57.0 | 2 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 74.5 ms | 68.0–81.0 | 2 |
| 3D terrain | This library, worker | Pan: worst frame gap | 123 ms | 100–145 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 1135 ms | 1101–1168 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 11.5 fps | 10.6–12.4 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 74.0 ms | 72.0–76.0 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 135.5 ms | 121.0–150.0 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 190 ms | 176–203 | 2 |
| Pitch 85 with sky | This library, main thread | Load to idle | 882 ms | 861–902 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 12.4 fps | 11.9–12.9 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 77.5 ms | 73.0–82.0 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 92.5 ms | 87.0–98.0 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 124 ms | 122–125 | 2 |
| Pitch 85 with sky | This library, worker | Load to idle | 584 ms | 572–596 | 2 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 12.4 fps | 11.8–13.0 | 2 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 79.5 ms | 76.0–83.0 | 2 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 95.0 ms | 87.0–103.0 | 2 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 118 ms | 115–120 | 2 |
| Globe | MapLibre GL JS | Load to idle | 2105 ms | 1775–2435 | 2 |
| Globe | MapLibre GL JS | Turn: frames per second | 22.1 fps | 22.0–22.2 | 2 |
| Globe | MapLibre GL JS | Turn: median frame gap | 43.5 ms | 43.0–44.0 | 2 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 52.5 ms | 51.0–54.0 | 2 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 67 ms | 66–67 | 2 |
| Globe | This library, main thread | Load to idle | 786 ms | 609–962 | 2 |
| Globe | This library, main thread | Turn: frames per second | 61.3 fps | 61.1–61.6 | 2 |
| Globe | This library, main thread | Turn: median frame gap | 16.0 ms | 16.0–16.0 | 2 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 18.0 ms | 18.0–18.0 | 2 |
| Globe | This library, main thread | Turn: worst frame gap | 52 ms | 48–56 | 2 |
| Globe | This library, worker | Load to idle | 566 ms | 529–603 | 2 |
| Globe | This library, worker | Turn: frames per second | 61.0 fps | 60.7–61.3 | 2 |
| Globe | This library, worker | Turn: median frame gap | 16.0 ms | 16.0–16.0 | 2 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 18.5 ms | 18.0–19.0 | 2 |
| Globe | This library, worker | Turn: worst frame gap | 54 ms | 48–60 | 2 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 19.6 fps | 19.1–20.0 | 2 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 50.0 ms | 49.0–51.0 | 2 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 54.5 ms | 53.0–56.0 | 2 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 63 ms | 56–69 | 2 |
| Camera | MapLibre GL JS | Pan: frames per second | 17.0 fps | 16.9–17.1 | 2 |
| Camera | MapLibre GL JS | Pan: median frame gap | 54.3 ms | 54.0–54.5 | 2 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 80.0 ms | 79.0–81.0 | 2 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 104 ms | 91–116 | 2 |
| Camera | MapLibre GL JS | Rotation: frames per second | 16.6 fps | 16.5–16.6 | 2 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 59.5 ms | 59.0–60.0 | 2 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 69.0 ms | 68.0–70.0 | 2 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 70 ms | 70–70 | 2 |
| Camera | MapLibre GL JS | Zoom: frames per second | 26.6 fps | 26.5–26.7 | 2 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 28.3 ms | 28.0–28.5 | 2 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 64.0 ms | 64.0–64.0 | 2 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 109 ms | 95–122 | 2 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera | This library, main thread | Static repaint: frames per second | 19.3 fps | 18.4–20.1 | 2 |
| Camera | This library, main thread | Static repaint: median frame gap | 51.0 ms | 49.0–53.0 | 2 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 56.5 ms | 54.0–59.0 | 2 |
| Camera | This library, main thread | Static repaint: worst frame gap | 65 ms | 65–65 | 2 |
| Camera | This library, main thread | Pan: frames per second | 16.4 fps | 16.1–16.8 | 2 |
| Camera | This library, main thread | Pan: median frame gap | 59.0 ms | 57.5–60.5 | 2 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 75.5 ms | 73.0–78.0 | 2 |
| Camera | This library, main thread | Pan: worst frame gap | 93 ms | 92–93 | 2 |
| Camera | This library, main thread | Rotation: frames per second | 15.3 fps | 15.2–15.4 | 2 |
| Camera | This library, main thread | Rotation: median frame gap | 64.0 ms | 63.5–64.5 | 2 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 71.0 ms | 70.0–72.0 | 2 |
| Camera | This library, main thread | Rotation: worst frame gap | 82 ms | 80–84 | 2 |
| Camera | This library, main thread | Zoom: frames per second | 33.9 fps | 32.6–35.1 | 2 |
| Camera | This library, main thread | Zoom: median frame gap | 22.3 ms | 22.0–22.5 | 2 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 52.5 ms | 51.0–54.0 | 2 |
| Camera | This library, main thread | Zoom: worst frame gap | 81 ms | 67–94 | 2 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera | This library, worker | Static repaint: frames per second | 20.7 fps | 19.4–21.9 | 2 |
| Camera | This library, worker | Static repaint: median frame gap | 48.5 ms | 45.0–52.0 | 2 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 53.5 ms | 50.0–57.0 | 2 |
| Camera | This library, worker | Static repaint: worst frame gap | 58 ms | 53–62 | 2 |
| Camera | This library, worker | Pan: frames per second | 15.7 fps | 14.9–16.5 | 2 |
| Camera | This library, worker | Pan: median frame gap | 62.5 ms | 59.0–66.0 | 2 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 76.5 ms | 74.0–79.0 | 2 |
| Camera | This library, worker | Pan: worst frame gap | 96 ms | 95–97 | 2 |
| Camera | This library, worker | Rotation: frames per second | 15.0 fps | 14.7–15.2 | 2 |
| Camera | This library, worker | Rotation: median frame gap | 66.0 ms | 65.0–67.0 | 2 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 73.0 ms | 71.0–75.0 | 2 |
| Camera | This library, worker | Rotation: worst frame gap | 83 ms | 80–85 | 2 |
| Camera | This library, worker | Zoom: frames per second | 35.6 fps | 35.5–35.7 | 2 |
| Camera | This library, worker | Zoom: median frame gap | 22.0 ms | 22.0–22.0 | 2 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 46.5 ms | 46.0–47.0 | 2 |
| Camera | This library, worker | Zoom: worst frame gap | 72 ms | 66–77 | 2 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 11.1 fps | 10.6–11.6 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 89.5 ms | 86.0–93.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 100.0 ms | 98.0–102.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 114 ms | 107–120 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 9.6 fps | 9.2–10.1 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 101.0 ms | 97.0–105.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 145.5 ms | 135.0–156.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 166 ms | 152–180 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 10.6 fps | 10.4–10.9 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 92.0 ms | 90.0–94.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 106.0 ms | 102.0–110.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 112 ms | 107–117 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 14.8 fps | 14.4–15.1 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 52.0 ms | 50.0–54.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 107.0 ms | 104.0–110.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 135 ms | 133–137 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 14.7 fps | 14.5–15.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 66.5 ms | 66.0–67.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 73.5 ms | 71.0–76.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 88 ms | 79–97 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 11.8 fps | 11.5–12.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 81.5 ms | 81.0–82.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 107.0 ms | 102.0–112.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 125 ms | 122–128 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 11.2 fps | 11.1–11.3 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 87.3 ms | 86.0–88.5 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 107.0 ms | 101.0–113.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 114 ms | 106–122 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 22.1 fps | 21.7–22.4 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 35.3 ms | 35.0–35.5 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 73.0 ms | 71.0–75.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 88 ms | 85–91 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 15.1 fps | 15.1–15.2 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 65.3 ms | 65.0–65.5 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 70.5 ms | 68.0–73.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 77 ms | 77–77 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 12.0 fps | 11.4–12.5 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 83.0 ms | 79.0–87.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 103.5 ms | 96.0–111.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 125 ms | 111–139 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 12.1 fps | 12.0–12.1 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 82.3 ms | 81.5–83.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 91.5 ms | 88.0–95.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 104 ms | 104–104 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 22.8 fps | 22.8–22.8 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 35.5 ms | 35.0–36.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 70.5 ms | 70.0–71.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 87 ms | 85–88 | 2 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 7.4 fps | 7.1–7.7 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 134.8 ms | 133.5–136.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 150.5 ms | 141.0–160.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 153 ms | 144–161 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 6.5 fps | 6.3–6.7 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 146.5 ms | 144.0–149.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 201.5 ms | 196.0–207.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 219 ms | 214–224 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 7.5 fps | 7.4–7.6 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 132.5 ms | 131.0–134.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 142.5 ms | 141.0–144.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 166 ms | 158–173 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 9.4 fps | 9.4–9.4 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 93.5 ms | 87.0–100.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 166.5 ms | 155.0–178.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 194 ms | 192–195 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 10.0 fps | 10.0–10.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 98.3 ms | 97.5–99.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 106.5 ms | 103.0–110.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 117 ms | 111–122 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 8.5 fps | 8.5–8.6 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 110.0 ms | 109.0–111.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 170.5 ms | 158.0–183.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 184 ms | 180–187 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 8.5 fps | 8.4–8.7 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 112.5 ms | 111.0–114.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 152.5 ms | 148.0–157.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 170 ms | 161–179 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 14.8 fps | 14.4–15.2 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 56.5 ms | 54.0–59.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 105.0 ms | 100.0–110.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 114 ms | 114–114 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 9.8 fps | 9.6–10.1 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 100.0 ms | 98.0–102.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 117.5 ms | 114.0–121.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 129 ms | 122–136 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 8.4 fps | 8.1–8.6 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 116.3 ms | 112.5–120.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 167.0 ms | 164.0–170.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 183 ms | 175–191 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 8.6 fps | 8.6–8.6 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 111.8 ms | 111.5–112.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 150.5 ms | 149.0–152.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 157 ms | 156–158 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 14.0 fps | 13.6–14.5 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 63.0 ms | 63.0–63.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 109.0 ms | 100.0–118.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 127 ms | 126–128 | 2 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| 1,000 markers | MapLibre GL JS | Add the markers | 57 ms | 57–57 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 15.4 fps | 15.3–15.5 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 98.5 ms | 96.0–101.0 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 143 ms | 138–148 | 2 |
| 1,000 markers | This library, main thread | Add the markers | 4 ms | 3–4 | 2 |
| 1,000 markers | This library, main thread | Pan: frames per second | 27.0 fps | 26.7–27.2 | 2 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 59.5 ms | 58.0–61.0 | 2 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 86 ms | 82–89 | 2 |
| 1,000 markers | This library, worker | Add the markers | 1 ms | 1–1 | 2 |
| 1,000 markers | This library, worker | Pan: frames per second | 27.8 fps | 26.4–29.2 | 2 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 55.0 ms | 54.0–56.0 | 2 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 83 ms | 80–85 | 2 |
| 10,000 markers | MapLibre GL JS | Add the markers | 497 ms | 492–501 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 3.0 fps | 3.0–3.1 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 420.5 ms | 412.0–429.0 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 449 ms | 435–463 | 2 |
| 10,000 markers | This library, main thread | Add the markers | 3 ms | 2–3 | 2 |
| 10,000 markers | This library, main thread | Pan: frames per second | 25.0 fps | 25.0–25.1 | 2 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 66.5 ms | 63.0–70.0 | 2 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 109 ms | 107–110 | 2 |
| 10,000 markers | This library, worker | Add the markers | 2 ms | 1–3 | 2 |
| 10,000 markers | This library, worker | Pan: frames per second | 28.2 fps | 27.5–28.9 | 2 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 58.5 ms | 57.0–60.0 | 2 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 85 ms | 81–88 | 2 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 388 ms | 378–397 | 2 |
| GeoJSON setData | MapLibre GL JS | Frames per second during the updates | 11.6 fps | 11.6–11.6 | 2 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 12.3 /s | 12.1–12.5 | 2 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 101 ms | 97–104 | 2 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 171 ms | 168–173 | 2 |
| GeoJSON setData | This library, main thread | addSource to idle | 292 ms | 256–328 | 2 |
| GeoJSON setData | This library, main thread | Frames per second during the updates | 15.3 fps | 15.0–15.5 | 2 |
| GeoJSON setData | This library, main thread | setData calls per second | 15.8 /s | 15.4–16.3 | 2 |
| GeoJSON setData | This library, main thread | Worst frame gap | 102 ms | 91–112 | 2 |
| GeoJSON setData | This library, main thread | Last setData to idle | 211 ms | 182–240 | 2 |
| GeoJSON setData | This library, worker | addSource to idle | 201 ms | 191–210 | 2 |
| GeoJSON setData | This library, worker | Frames per second during the updates | 15.3 fps | 14.6–16.0 | 2 |
| GeoJSON setData | This library, worker | setData calls per second | 16.0 /s | 15.0–17.1 | 2 |
| GeoJSON setData | This library, worker | Worst frame gap | 103 ms | 102–104 | 2 |
| GeoJSON setData | This library, worker | Last setData to idle | 240 ms | 163–317 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 5959 ms | 5744–6173 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 0.5 ms | 0.0–1.0 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 397 ms | 387–406 | 2 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 1856 ms | 1844–1868 | 2 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 133 ms | 130–135 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 6012 ms | 5855–6169 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 1.0 ms | 1.0–1.0 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 383 ms | 358–408 | 2 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 1765 ms | 1709–1820 | 2 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 63 ms | 61–64 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 5770 ms | 5769–5770 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 0.5 ms | 0.0–1.0 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 378 ms | 374–382 | 2 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 1662 ms | 1618–1705 | 2 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 69 ms | 63–75 | 2 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 780 ms | 779–781 | 2 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 26961 ms | 26276–27645 | 2 |
| Images | MapLibre GL JS | Frames per second during the updates | 18.6 fps | 18.1–19.0 | 2 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 76 ms | 71–80 | 2 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 1.0 ms | 1.0–1.0 | 2 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 51 ms | 49–53 | 2 |
| Images | This library, main thread | addImage and the icon layer: to idle | 466 ms | 463–468 | 2 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 26636 ms | 26353–26918 | 2 |
| Images | This library, main thread | Frames per second during the updates | 18.8 fps | 18.6–19.0 | 2 |
| Images | This library, main thread | Worst frame gap during the updates | 80 ms | 76–83 | 2 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 0.0 ms | 0.0–0.0 | 2 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 52 ms | 51–53 | 2 |
| Images | This library, worker | addImage and the icon layer: to idle | 405 ms | 336–474 | 2 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 27285 ms | 26570–27999 | 2 |
| Images | This library, worker | Frames per second during the updates | 18.3 fps | 17.9–18.8 | 2 |
| Images | This library, worker | Worst frame gap during the updates | 78 ms | 74–82 | 2 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 1.0 ms | 1.0–1.0 | 2 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 61 ms | 57–64 | 2 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 738 ms | 723–753 | 2 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 5.5 ms | 5.0–6.0 | 2 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -2 | -2–-2 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 1193 ms | 1152–1233 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 11.4 fps | 11.4–11.4 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 121 ms | 114–128 | 2 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 390 ms | 389–392 | 2 |
| Lifecycle | This library, main thread | remove(), median of 8 | 0.5 ms | 0.5–0.5 | 2 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 | 0–0 | 2 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 955 ms | 946–963 | 2 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 12.8 fps | 12.8–12.9 | 2 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 132 ms | 131–132 | 2 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 404 ms | 376–432 | 2 |
| Lifecycle | This library, worker | remove(), median of 8 | 1.0 ms | 1.0–1.0 | 2 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -10 | -10–-10 | 2 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 1072 ms | 1050–1094 | 2 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 12.7 fps | 12.7–12.8 | 2 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 122 ms | 120–124 | 2 |
| Cold start | MapLibre GL JS | First tile request | 507 ms | 497–641 | 5 |
| Cold start | MapLibre GL JS | First frame | 391 ms | 386–529 | 5 |
| Cold start | MapLibre GL JS | Idle | 1357 ms | 1306–1517 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 9 | 9–9 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, main thread | First tile request | 452 ms | 441–482 | 5 |
| Cold start | This library, main thread | First frame | 489 ms | 479–516 | 5 |
| Cold start | This library, main thread | Idle | 1288 ms | 1221–1368 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 32 | 32–32 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, worker | First tile request | 686 ms | 663–699 | 5 |
| Cold start | This library, worker | First frame | 725 ms | 704–738 | 5 |
| Cold start | This library, worker | Idle | 1481 ms | 1438–1514 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 32 | 32–32 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
### win32-chromium (chromium 159.0.8154.6)

win32 10.0.26100 x64, AMD EPYC 7763 64-Core Processor                

GPU: ANGLE (Microsoft, Microsoft Basic Render Driver (0x0000008C) Direct3D11 vs_5_0 ps_5_0, D3D11) · secure context: yes · screen pixel ratio 1 · map-jr-gl 0.13.0, commit unknown · MapLibre GL JS 6.21.0 · AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/159.0.8154.6 Safari/537.36

Runs of the page: 1 in 8.7 min.

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 1358 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 249 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 1324 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 888 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 114 ms |  | 1 |
| Load to idle | This library, main thread | load event | 887 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 702 ms |  | 1 |
| Load to idle | This library, worker | First frame | 82 ms |  | 1 |
| Load to idle | This library, worker | load event | 702 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 4576 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 8.2 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 87.9 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 335.8 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 511 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 3472 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 9.4 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 70.3 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 185.3 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 685 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 3816 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 11.4 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 55.9 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 159.5 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 523 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 1036 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 19.9 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 45.1 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 80.7 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 254 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 1642 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 16.4 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 52.7 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 80.2 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 412 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 1491 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 17.1 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 45.9 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 120.4 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 231 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 2992 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 19.3 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 50.5 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 66.6 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 96 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 925 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 57.7 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 17.0 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 22.2 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 36 ms |  | 1 |
| Globe | This library, worker | Load to idle | 469 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 57.4 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 17.1 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 21.3 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 32 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 16.4 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 60.5 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 81.9 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 125 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 19.8 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 45.9 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 72.8 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 124 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 13.2 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 65.5 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 124.2 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 196 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 30.0 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 28.7 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 53.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 76 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 1504 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 14.4 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 72.8 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 95.5 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 116 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 17.3 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 49.0 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 98.1 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 113 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 12.6 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 72.9 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 118.9 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 242 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 27.7 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 30.3 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 62.5 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 87 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 1664 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 14.5 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 64.5 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 104.5 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 161 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 15.0 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 59.0 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 108.1 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 144 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 12.7 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 80.5 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 123.4 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 138 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 27.1 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 31.8 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 66.1 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 104 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 11.1 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 95.5 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 130.5 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 184 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 13.5 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 64.1 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 112.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 294 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 9.8 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 88.1 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 126.8 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 559 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 18.3 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 50.7 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 89.5 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 127 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 1909 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 13.5 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 81.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 105.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 117 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 9.5 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 104.1 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 142.3 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 154 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 10.2 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 95.3 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 116.8 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 250 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 17.5 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 49.7 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 83.1 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 180 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 916 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 11.1 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 85.3 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 137.7 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 150 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 10.5 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 83.8 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 142.2 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 277 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 8.7 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 93.7 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 167.3 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 425 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 10.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 47.2 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 184.3 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 417 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 11.1 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 83.1 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 149.3 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 163 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 6.6 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 124.6 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 291.8 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 543 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 7.6 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 136.6 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 181.7 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 185 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 7.2 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 92.1 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 473.9 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 690 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 384 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 11.4 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 76.3 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 152.2 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 163 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 2.8 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 280.8 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 885.9 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 886 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 9.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 102.2 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 185.1 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 228 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 8.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 104.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 185.8 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 684 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 779 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 9.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 98.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 209.3 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 241 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 4.7 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 184.3 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 358.8 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 490 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 4.3 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 161.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 446.1 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 897 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 10.5 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 72.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 179.4 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 292 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 166 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 13.9 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 95.1 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 142 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 37 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 31.6 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 50.6 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 173 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 12 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 39.6 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 54.2 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 121 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 574 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 1.8 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 937.0 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 937 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 7 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 34.6 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 53.1 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 147 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 1 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 31.3 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 61.4 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 179 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 850 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Frames per second during the updates | 9.9 fps |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 46.7 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 155 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 1209 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 1243 ms |  | 1 |
| GeoJSON setData | This library, main thread | Frames per second during the updates | 10.5 fps |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 41.7 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 219 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 1661 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 1008 ms |  | 1 |
| GeoJSON setData | This library, worker | Frames per second during the updates | 11.0 fps |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 37.5 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 181 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 1616 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 6909 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 0.7 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 419 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 1957 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 198 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 8251 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 23.4 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 415 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 2572 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 19 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 2531 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 0.3 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 575 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 1131 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 190 ms |  | 1 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 1228 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 31351 ms |  | 1 |
| Images | MapLibre GL JS | Frames per second during the updates | 16.0 fps |  | 1 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 200 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 0.7 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 12 ms |  | 1 |
| Images | This library, main thread | addImage and the icon layer: to idle | 1078 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 34767 ms |  | 1 |
| Images | This library, main thread | Frames per second during the updates | 14.4 fps |  | 1 |
| Images | This library, main thread | Worst frame gap during the updates | 195 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 8.8 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 73 ms |  | 1 |
| Images | This library, worker | addImage and the icon layer: to idle | 1427 ms |  | 1 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 10980 ms |  | 1 |
| Images | This library, worker | Frames per second during the updates | 14.2 fps |  | 1 |
| Images | This library, worker | Worst frame gap during the updates | 234 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 15.7 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 191 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 1073 ms |  | 1 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 140.4 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 1712 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 15.2 fps |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 143 ms |  | 1 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 714 ms |  | 1 |
| Lifecycle | This library, main thread | remove(), median of 8 | 52.1 ms |  | 1 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 |  | 1 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 1398 ms |  | 1 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 12.7 fps |  | 1 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 160 ms |  | 1 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 745 ms |  | 1 |
| Lifecycle | This library, worker | remove(), median of 8 | 0.5 ms |  | 1 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 1530 ms |  | 1 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 11.1 fps |  | 1 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 604 ms |  | 1 |
| Cold start | MapLibre GL JS | First tile request | 499 ms | 497–563 | 5 |
| Cold start | MapLibre GL JS | First frame | 394 ms | 393–450 | 5 |
| Cold start | MapLibre GL JS | Idle | 1463 ms | 1423–1571 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 7 | 7–7 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, main thread | First tile request | 499 ms | 490–506 | 5 |
| Cold start | This library, main thread | First frame | 513 ms | 504–520 | 5 |
| Cold start | This library, main thread | Idle | 1409 ms | 1338–1424 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 31 | 31–31 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, worker | First tile request | 506 ms | 499–508 | 5 |
| Cold start | This library, worker | First frame | 520 ms | 515–522 | 5 |
| Cold start | This library, worker | Idle | 1409 ms | 1401–1465 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 15 | 15–15 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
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
### win32-webkit (webkit 27.2)

win32 10.0.26100 x64, AMD EPYC 7763 64-Core Processor                

GPU: Apple GPU · secure context: yes · screen pixel ratio 1 · map-jr-gl 0.13.0, commit unknown · MapLibre GL JS 6.21.0 · AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Safari/605.1.15

Runs of the page: 1 in 9.4 min.

- worker: loaded, renderer main, 4 features at the centre, terrain on (centre 0 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 0 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 1682 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 226 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 1589 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 1523 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 336 ms |  | 1 |
| Load to idle | This library, main thread | load event | 1523 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 1021 ms |  | 1 |
| Load to idle | This library, worker | First frame | 76 ms |  | 1 |
| Load to idle | This library, worker | load event | 1021 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 6997 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 2.5 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 198.5 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 946.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 946 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 1235 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 7.0 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 131.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 197.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 224 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 888 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 6.6 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 134.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 223.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 268 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 2039 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 9.1 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 90.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 175.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 211 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 1880 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 11.8 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 77.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 108.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 179 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 1099 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 11.4 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 80.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 111.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 164 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 3121 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 16.6 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 57.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 72.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 83 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 1561 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 45.7 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 20.0 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 26.0 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 57 ms |  | 1 |
| Globe | This library, worker | Load to idle | 1122 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 46.8 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 20.0 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 24.0 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 58 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 14.9 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 66.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 72.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 80 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 12.7 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 70.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 120.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 168 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 13.1 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 74.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 87.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 116 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 16.5 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 49.5 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 104.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 244 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 13.1 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 74.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 83.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 96 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 11.2 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 81.0 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 141.0 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 177 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 11.6 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 84.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 95.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 108 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 23.0 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 32.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 78.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 194 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 13.3 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 73.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 85.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 90 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 11.9 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 78.0 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 99.0 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 170 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 11.9 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 83.0 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 94.0 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 98 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 24.0 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 33.0 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 69.0 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 100 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 9.6 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 102.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 114.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 119 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 8.5 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 106.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 178.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 205 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 9.1 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 107.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 124.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 124 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 10.2 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 89.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 152.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 223 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 8.6 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 113.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 128.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 130 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 7.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 120.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 176.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 238 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 7.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 124.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 155.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 160 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 13.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 59.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 96.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 192 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 8.7 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 113.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 125.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 126 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 8.0 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 118.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 182.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 218 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 7.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 124.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 150.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 157 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 14.0 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 58.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 92.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 168 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 6.5 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 151.5 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 165.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 167 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 5.7 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 163.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 249.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 289 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 6.2 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 158.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 171.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 198 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 6.7 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 127.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 242.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 288 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 5.8 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 168.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 183.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 183 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 5.3 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 179.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 210.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 326 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 5.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 179.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 187.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 187 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 8.3 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 98.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 192.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 267 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 5.8 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 171.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 182.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 194 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 5.5 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 168.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 228.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 252 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 5.7 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 172.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 183.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 184 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 9.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 99.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 167.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 195 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 148 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 11.7 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 138.0 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 220 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 5 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 19.4 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 84.0 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 161 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 2 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 19.5 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 79.0 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 139 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 1166 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 2.5 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 601.0 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 601 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 2 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 18.7 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 83.0 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 162 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 2 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 18.8 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 80.0 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 169 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 382 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Frames per second during the updates | 7.8 fps |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 9.2 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 152 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 174 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 722 ms |  | 1 |
| GeoJSON setData | This library, main thread | Frames per second during the updates | 9.9 fps |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 10.0 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 124 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 204 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 288 ms |  | 1 |
| GeoJSON setData | This library, worker | Frames per second during the updates | 10.3 fps |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 10.4 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 122 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 289 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 6966 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 408 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 2082 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 140 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 8161 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 316 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 2659 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 46 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 8273 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 306 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 2762 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 23 ms |  | 1 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 722 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 35172 ms |  | 1 |
| Images | MapLibre GL JS | Frames per second during the updates | 14.2 fps |  | 1 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 98 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 1.0 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 67 ms |  | 1 |
| Images | This library, main thread | addImage and the icon layer: to idle | 577 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 39022 ms |  | 1 |
| Images | This library, main thread | Frames per second during the updates | 12.8 fps |  | 1 |
| Images | This library, main thread | Worst frame gap during the updates | 108 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 6.0 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 77 ms |  | 1 |
| Images | This library, worker | addImage and the icon layer: to idle | 386 ms |  | 1 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 41799 ms |  | 1 |
| Images | This library, worker | Frames per second during the updates | 12.0 fps |  | 1 |
| Images | This library, worker | Worst frame gap during the updates | 141 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 1.0 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 87 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 2010 ms |  | 1 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 28.0 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 3285 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 6.7 fps |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 279 ms |  | 1 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 1144 ms |  | 1 |
| Lifecycle | This library, main thread | remove(), median of 8 | 51.0 ms |  | 1 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 |  | 1 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 2965 ms |  | 1 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 5.4 fps |  | 1 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 344 ms |  | 1 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 1110 ms |  | 1 |
| Lifecycle | This library, worker | remove(), median of 8 | 17.5 ms |  | 1 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 2863 ms |  | 1 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 6.3 fps |  | 1 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 398 ms |  | 1 |
| Cold start | MapLibre GL JS | First tile request | 633 ms | 597–961 | 5 |
| Cold start | MapLibre GL JS | First frame | 570 ms | 543–813 | 5 |
| Cold start | MapLibre GL JS | Idle | 2193 ms | 2157–2955 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 9 | 9–9 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, main thread | First tile request | 541 ms | 532–543 | 5 |
| Cold start | This library, main thread | First frame | 590 ms | 564–596 | 5 |
| Cold start | This library, main thread | Idle | 1860 ms | 1826–1909 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 34 | 34–34 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, worker | First tile request | 547 ms | 537–575 | 5 |
| Cold start | This library, worker | First frame | 617 ms | 590–633 | 5 |
| Cold start | This library, worker | Idle | 1885 ms | 1874–1937 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 34 | 34–34 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
## Failed behaviour tests

### darwin-chromium-interact

```
FAIL  [main] a pinch released while it turns goes on turning in its direction, around the fingers, and one released after a pause does not (#2650) {"fast":{"gesture":[-60,-0.8789062500000284],"inertia":[0,0,0],"center":[-0.8789062500000284,1.0663254086245288],"slip":5.995566172523748e-13},"still":{"gesture":[-60,-0.8789062500000284],"inertia":[0,0,0],"center":[-0.8789062500000284,1.0663254086245288],"slip":5.995566172523748e-13}}
FAIL  [main] maplibre-compat: cooperativeGestures: a two-finger flick whose fingers lift 100 ms apart glides, about as far as a one-finger flick of the same speed and not farther (#4001) one finger 3.5 px, two fingers 100 ms apart 0.7 px
FAIL  maplibre-compat (worker): while the page repaints in each frame, the worker engine asks for no animation frame at once to send idle (#3172) {"frames":39,"renders":40,"renderer":"worker","atOnce":8}
```

### darwin-chromium-rest

```
FAIL  maps destroyed at once leave no worker 1 workers
FAIL  a pool that waits to end ends at once for a map with another tileWorkers, and a pool that a map with another workerUrl replaced ends at its last removal (#2998) {"n":1,"loaded":[true,true,true,true,true],"first":{"started":1,"ended":0},"reused":{"started":1,"ended":0},"kept":{"started":1,"ended":0},"later":{"started":1,"ended":1},"recount":{"started":2,"ended":1},"replaced":{"started":3,"ended":2}}
```

### darwin-firefox-interact

```
FAIL  [main] the globe: a line north of 85.05° N or south of 85.05° S has the width of MapLibre GL JS within 2%, and Mercator clips it at the edge of the world (#2307) {"ours globe 88":790,"ml globe 88":745,"ours globe -88":821,"ml globe -88":737,"ours globe 84":760,"ml globe 84":756,"ours mercator 88":300,"ml mercator 88":300}
FAIL  [main] on the globe a large icon on the ground far from the center is drawn on the pixels of MapLibre GL JS, also edge on, with both renderers (#2297, #2575) {"mjr main -60,20":[71,10],"mjr main -75,30":[334,8],"mjr worker -60,20":[71,10],"mjr worker -75,30":[334,8]}
FAIL  [main] compat: on a pitched map the soft edge of a line is as wide on the screen whichever way the line runs, as in MapLibre GL JS (#2064) {"line":{"across":0,"toward":0,"y":-1},"gap":{"across":0,"toward":0,"y":-1}}
FAIL  [main] compat: on a pitched map a line across a tile edge has each pixel drawn once, with no hole and no pixel drawn twice (#2443) [{"pitch":60,"bearing":-40,"inside":67224,"holes":0,"twice":0},{"pitch":60,"bearing":200,"inside":60913,"holes":12,"twice":0},{"pitch":60,"bearing":250,"inside":78714,"holes":0,"twice":0},{"pitch":50,"bearing":300,"inside":74809,"holes":0,"twice":0}]
FAIL  [main] maplibre-compat: a custom layer between two style layers draws in its place, with the matrix of MapLibre GL JS (flat, and with bearing and pitch) {"flat":{"inside":"red","covered":"blue","outside":"white","edgeIn":"red","edgeOut":"white","fillOnly":"blue"},"tilted":{"inside":["red","red","red","red"],"outside":["red","red","red","red"],"covered":"red"},"matrix":2.842170943040401e-14,"close":0.000008173728397421397}
FAIL  [main] maplibre-compat and createMap: renderWorldCopies: false keeps the view and markers in one world as MapLibre does (setRenderWorldCopies moves the view only at the next camera change), and draws and covers no other copy (#1710) {"ml":[[74.5312,0,0],[-153.6328,10,2],[166.8164,-20,3],[30,0,3],["project",3982.2222],[-166.8164,0],false,true,["kept",190],["moved",127.2656]],"compat":[[74.5312,0,0],[-153.6328,10,2],[166.8164,-20,3],[30,0,3],["project",3982.2222],[-166.8164,0],false,true,["kept",190],["moved",127.2656]],"drawn":[[false,"0,1"],[false,"0"]],"main":[[74.5312,0],0,190]}
FAIL  [worker] the globe: a line north of 85.05° N or south of 85.05° S has the width of MapLibre GL JS within 2%, and Mercator clips it at the edge of the world (#2307) {"ours globe 88":790,"ml globe 88":792,"ours globe -88":819,"ml globe -88":717,"ours globe 84":760,"ml globe 84":756,"ours mercator 88":300,"ml mercator 88":300}
FAIL  [worker] touch: pinch zooms without rotating on a slight twist [{"zoom":14,"bearing":0,"pitch":0},{"zoom":14,"bearing":0,"pitch":0}]
FAIL  [worker] touch: a deliberate twist rotates, two fingers moving up tilts [{"zoom":14,"bearing":0,"pitch":0},{"zoom":14,"bearing":0,"pitch":0}]
FAIL  [worker] touch: double-tap zooms in, two-finger tap zooms out, tap-and-drag zooms [14,14,14]
FAIL  [worker] GeoJSON source: setData sends the bytes of its JSON to an engine worker, and data that JSON refuses gives an error (#2981) {"sent":[],"drawn":"bytes","errors":["[map-jr-gl] E242 https://map-jr.org/e/242 message=\"cyclic ob","[map-jr-gl] E242 https://map-jr.org/e/242 message=\"BigInt va"],"after":"after"}
```

### darwin-firefox-rest

```
FAIL  [worker] createMap: the map loads, and the state says so {"before":false,"loaded":true,"renderer":"main","zoom":14.3,"seen":["loaded:true","load:idle=false","idle"],"canvas":true,"fellBack":["[map-jr-gl] E798 Worker rendering unavailable, using the main thread: the worker did not draw or answer within 5 seconds"]}
FAIL  [worker] queryElevation without a raster-dem source rejects with a [map-jr-gl] message that says to add one (#1214) [map-jr-gl] E11214 queryElevation(): the style has no "raster-dem" source. Add a source of type "raster-dem" to the style.
FAIL  [worker] queryElevation reads the raster-dem source that the option source names, and rejects for an unknown one (#1213) [1000,2000,"[map-jr-gl] E1214 queryElevation(): the style has no \"raster-dem\" source \"none\". Name a source of type \"raster-dem\"."]
FAIL  [worker] sky: space-color reaches under the edge of the globe, and no pixel along the edge is transparent or brighter than both its neighbors (#4305) {"1":{"transparent":0,"dots":0},"2.5":{"transparent":51,"dots":1}}
FAIL  [worker] a color and an opacity that read the zoom and the feature blend each along its own curve (#2791) {"line":[204,102,153],"fill":[255,255,255],"circle":[204,102,153]}
FAIL  [worker] after a new style, the canvas at state.idle shows the new style: no pixel differs from the canvas 1 s later (#555) {"used":"main","out":[135000,135000,135000,135000,135000,135000]}
FAIL  [worker] the first drawImage of the canvas of a new map gives the map, at state.idle and 300 ms later (#965) ["255,0,255,255","renderer main","255,0,255,255","renderer main","0,0,0,0","renderer main","0,0,0,0","renderer main"]
FAIL  [worker] null in every optional field draws the same map as a description without those keys, and warns nothing {"same":true,"a":{"style":"{\"version\":8,\"sources\":{\"omt\":{\"type\":\"vector\",\"tiles\":[\"http://localhost:8080/tiles/{z}/{x}/{y}.pbf\"],\"minzoom\":0,\"maxzoom\":14,\"attribution\":\"<a href=\\\"https://openfreemap.org\\\" target=\\\"_blank\\\">OpenFreeMap</a> <a href=\\\"https://www.openmaptiles.org/\\\" target=\\\"_blank\\\">&copy; OpenMapTiles</a> Data from <a href=\\\"https://www.openstreetmap.org/copyright\\\" target=\\\"_blank\\\">OpenStreetMap</a>\"},\"dem\":{\"type\":\"raster-dem\",\"tiles\":[\"https://tiles.mapterhorn.com/{z}/{x}/{y}.webp\"],\"encoding\":\"terrarium\",\"tileSize\":512,\"maxzoom\":12}},\"layers\":[{\"id\":\"background\",\"type\":\"background\",\"paint\":{\"background-color\":\"#f4f1ea\"}},{\"id\":\"landcover\",\"type\":\"fill\",\"source\":\"omt\",\"source-layer\":\"landcover\",\"metadata\":{\"map-jr:ssr\":{\"minSize\":4,\"simplify\":1.5}},\"paint\":{\"fill-color\":[\"match\",[\"get\",\"class\"],\"wood\",\"#cfe3c2\",\"grass\",\"#dcebcf\",\"sand\",\"#f3e9c6\",\"ice\",\"#fff\",\"wetland\",\"#d5e6dc\",\"#e6eedd\"],\"fill-opacity\":0.7}},{\"id\":\"landuse\",\"type\":\"fill\",\"source\":\"omt\",\"source-layer\":\"landuse\",\"paint\":{\"fill-color\":[\"match\",[\"get\",\"class\"],[\"hospital\",\"school\",\"university\",\"college\"],\"#efe6da\",[\"industrial\",\"railway\"],\"#e9e5e1\",\"cemetery\",\"#d9e6d0\",[\"commercial\",\"retail\"],\"#f3e9e4\",\"#eeeae2\"]}},{\"id\":\"park\",\"type\":\"fill\",\"source\":\"omt\",\"source-layer\":\"park\",\"paint\":{\"fill-color\":\"#cfe6c3\",\"fill-opacity\":0.8}},{\"id\":\"water\",\"type\":\"fill\",\"source\":\"omt\",\"source-layer\":\"water\",\"paint\":{\"fill-color\":\"#a9cfe8\"}},{\"id\":\"waterway\",\"type\":\"line\",\"source\":\"omt\",\"source-layer\":\"waterway\",\"paint\":{\"line-color\":\"#a9cfe8\",\"line-width\":[\"interpolate\",[\"linear\"],[\"zoom\"],8,0.5,14,2,18,8]}},{\"id\":\"aeroway\",\"type\":\"line\",\"source\":\"omt\",\"source-layer\":\"aeroway\",\"minzoom\":11,\"filter\":[\"==\",[\"ge
FAIL  [worker] a part of the worker that failed to load once loads again, so that a later query finds features (#2950) {"queryPartTries":[],"afterFailedPart":[1,1]}
FAIL  [main] sky: space-color reaches under the edge of the globe, and no pixel along the edge is transparent or brighter than both its neighbors (#4305) {"1":{"transparent":0,"dots":0},"2.5":{"transparent":51,"dots":1}}
FAIL  [main] a color and an opacity that read the zoom and the feature blend each along its own curve (#2791) {"line":[204,102,153],"fill":[255,255,255],"circle":[204,102,153]}
FAIL  no check finished within 120 s after "textures that are filled in parts have defined contents first (no texSubImage2D into a texture made with null), with the worker and the main renderer (#3059)"; the pages are closed and the suite moves on
FAIL  text of one view that needs more than the glyph atlas: the test run was completed page.evaluate: Target page, context or browser has been closed
FAIL  [main] a failed reload of an expired tile fires one error for each tile, with its source, also after more failed reloads (#2072) {"tiles":5,"requests":[3,3,3,3,3],"errors":5,"first":{"sourceId":"s","source":true}}
FAIL  [worker] 3D terrain switched on with a flight while the elevation tiles are slow: the flight draws from its start (#3943) {"differ":[true,false]}
FAIL  a raster tile whose reload answers 404 loses its old image, and a tile of a lower zoom stands in (#2124) {"first":"0,0,255","last":"255,0,0"}
FAIL  a pool that waits to end ends at once for a map with another tileWorkers, and a pool that a map with another workerUrl replaced ends at its last removal (#2998) {"n":1,"loaded":[true,true,true,true,true],"first":{"started":1,"ended":0},"reused":{"started":1,"ended":0},"kept":{"started":1,"ended":0},"later":{"started":1,"ended":1},"recount":{"started":2,"ended":1},"replaced":{"started":3,"ended":2}}
FAIL  a circle behind the centre of a pitched map is smaller, and circle-pitch-scale: viewport keeps its size (#567) {"usual":[179,215],"viewport":[182,218]}
FAIL  circle-pitch-alignment: map draws the circle on the map, with either circle-pitch-scale (#567) {"flat":[179,205],"flatViewport":[183,206]}
FAIL  [worker] text-letter-spacing spaces the graphemes of Thai, Devanagari and Hebrew, as in MapLibre GL JS (#4322, #4379) {"thai":{"plain":133,"spaced":199,"want":110,"ok":false},"devanagari":{"plain":42,"spaced":62,"want":20,"ok":true},"hebrew":{"plain":58,"spaced":118,"want":60,"ok":true}}
FAIL  [main] text-letter-spacing spaces the graphemes of Thai, Devanagari and Hebrew, as in MapLibre GL JS (#4322, #4379) {"thai":{"plain":133,"spaced":199,"want":110,"ok":false},"devanagari":{"plain":42,"spaced":62,"want":20,"ok":true},"hebrew":{"plain":58,"spaced":118,"want":60,"ok":true}}
```

### darwin-webkit-interact

```
FAIL  [worker] text along a line on a pitched map stays along its line in each frame while the map rotates, as in MapLibre GL JS (#3981) {"frames":20,"most":1.76,"errors":[1.76,-0.02,-0.05,-0.04,-0.03,0,0.02,-0.02,0.02,-0.06,-0.03,-0.01,-0.03,-0.06,-0.11,-0.11,-0.07,-0.07,-0.14,-0.14]}
```

### darwin-webkit-rest

```
(none)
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
FAIL  [main] maplibre-compat: while setNow freezes the time, a raster tile that arrives shows at once as in MapLibre GL JS, and a tile that fades in keeps its opacity until the time moves, on both renderers (#3513) {"ml new":{"frozen":255,"still":255,"later":255,"stillLater":255},"main new":{"frozen":255,"still":255,"later":255,"stillLater":255},"worker new":{"frozen":255,"still":255,"later":255,"stillLater":255},"main fading":{"seen":21,"frozen":21,"still":21,"later":34,"stillLater":34},"worker fading":{"seen":251,"frozen":0,"still":0,"later":12,"stillLater":12}}
```

### linux-firefox-rest

```
FAIL  the globe shows no pinholes along the seam between tiles of zoom 2 and zoom 3 (#2558) {"n":2,"at":[[82,162],[717,162]],"gray":465235}
FAIL  [worker] text-letter-spacing spaces the graphemes of Thai, Devanagari and Hebrew, as in MapLibre GL JS (#4322, #4379) {"thai":{"plain":139,"spaced":205,"want":110,"ok":false},"devanagari":{"plain":44,"spaced":64,"want":20,"ok":true},"hebrew":{"plain":61,"spaced":121,"want":60,"ok":true}}
FAIL  [main] text-letter-spacing spaces the graphemes of Thai, Devanagari and Hebrew, as in MapLibre GL JS (#4322, #4379) {"thai":{"plain":139,"spaced":205,"want":110,"ok":false},"devanagari":{"plain":44,"spaced":64,"want":20,"ok":true},"hebrew":{"plain":61,"spaced":121,"want":60,"ok":true}}
```

### linux-webkit-interact

```
(none)
```

### linux-webkit-rest

```
FAIL  the globe shows no pinholes along the seam between tiles of zoom 2 and zoom 3 (#2558) {"n":2,"at":[[82,162],[717,162]],"gray":465234}
```

### win32-chromium-interact

```
(none)
```

### win32-chromium-rest

```
FAIL  the script time of a frame with 100,000 icons from buffers is less than 5 times that with 1,000 icons (main thread) {"few":5.0057142856796935,"many":27.844444444454794,"ratio":5.56}
```

### win32-firefox-interact

```
FAIL  [main] maplibre-compat: while setNow freezes the time, a raster tile that arrives shows at once as in MapLibre GL JS, and a tile that fades in keeps its opacity until the time moves, on both renderers (#3513) {"ml new":{"frozen":255,"still":255,"later":255,"stillLater":255},"main new":{"frozen":255,"still":255,"later":255,"stillLater":255},"worker new":{"frozen":255,"still":255,"later":255,"stillLater":255},"main fading":{"seen":21,"frozen":21,"still":21,"later":34,"stillLater":34},"worker fading":{"seen":249,"frozen":255,"still":255,"later":255,"stillLater":255}}
FAIL  [worker] on a page whose render listener is busy for 40 ms, project() puts a circle within 2 px of where the canvas shows it in the frames of a wheel zoom (#4063) {"frames":18,"over2px":2,"worst":2.17}
```

### win32-firefox-rest

```
FAIL  [worker] text-letter-spacing spaces the graphemes of Thai, Devanagari and Hebrew, as in MapLibre GL JS (#4322, #4379) {"thai":{"plain":131,"spaced":201,"want":110,"ok":false},"devanagari":{"plain":47,"spaced":68,"want":20,"ok":true},"hebrew":{"plain":58,"spaced":117,"want":60,"ok":true}}
FAIL  [main] text-letter-spacing spaces the graphemes of Thai, Devanagari and Hebrew, as in MapLibre GL JS (#4322, #4379) {"thai":{"plain":131,"spaced":201,"want":110,"ok":false},"devanagari":{"plain":47,"spaced":68,"want":20,"ok":true},"hebrew":{"plain":58,"spaced":117,"want":60,"ok":true}}
```

### win32-webkit-interact

```
FAIL  [main] no page errors WebGL: context lost. | WebGL: context lost. (http://localhost:8080/dist/map-jr-gl-gl-DHc0pSk0.js)
```

### win32-webkit-rest

```
FAIL  examples, harness page (#720): the Vue and React forms of "first-map" run, reach idle and draw the image of the plain form vue: ok | locator.screenshot: Timeout 29975.67100000009ms exceeded.
```

