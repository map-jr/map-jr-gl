### darwin-webkit (webkit 27.2)

darwin 25.6.0 arm64, Apple M1 (Virtual)

GPU: Apple GPU · secure context: yes · screen pixel ratio 1 · map-jr-gl 6.23.1, commit unknown · MapLibre GL JS 6.23.1 · AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Safari/605.1.15

Runs of the page: 2 in 14.9 min.

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 1410 ms | 832–1988 | 2 |
| Load to idle | MapLibre GL JS | First frame | 141 ms | 76–206 | 2 |
| Load to idle | MapLibre GL JS | load event | 1366 ms | 803–1928 | 2 |
| Load to idle | This library, main thread | Load to idle | 949 ms | 763–1135 | 2 |
| Load to idle | This library, main thread | First frame | 122 ms | 99–144 | 2 |
| Load to idle | This library, main thread | load event | 949 ms | 763–1135 | 2 |
| Load to idle | This library, worker | Load to idle | 786 ms | 677–894 | 2 |
| Load to idle | This library, worker | First frame | 139 ms | 136–142 | 2 |
| Load to idle | This library, worker | load event | 786 ms | 677–894 | 2 |
| 3D terrain | MapLibre GL JS | Load to idle | 1969 ms | 1623–2314 | 2 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 56.7 fps | 55.5–57.9 | 2 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 20.0 ms | 19.0–21.0 | 2 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 78 ms | 75–80 | 2 |
| 3D terrain | This library, main thread | Load to idle | 1473 ms | 1145–1801 | 2 |
| 3D terrain | This library, main thread | Pan: frames per second | 57.2 fps | 57.2–57.2 | 2 |
| 3D terrain | This library, main thread | Pan: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 21.0 ms | 21.0–21.0 | 2 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 59 ms | 59–59 | 2 |
| 3D terrain | This library, worker | Load to idle | 1440 ms | 893–1987 | 2 |
| 3D terrain | This library, worker | Pan: frames per second | 51.5 fps | 51.1–51.9 | 2 |
| 3D terrain | This library, worker | Pan: median frame gap | 18.5 ms | 18.0–19.0 | 2 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 25.0 ms | 25.0–25.0 | 2 |
| 3D terrain | This library, worker | Pan: worst frame gap | 75 ms | 50–99 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 1196 ms | 1029–1362 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 51.2 fps | 50.2–52.2 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 26.0 ms | 24.0–28.0 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 99 ms | 64–134 | 2 |
| Pitch 85 with sky | This library, main thread | Load to idle | 833 ms | 641–1024 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 58.0 fps | 57.0–59.0 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 90 ms | 67–112 | 2 |
| Pitch 85 with sky | This library, worker | Load to idle | 499 ms | 452–545 | 2 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 54.7 fps | 52.1–57.3 | 2 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 18.5 ms | 18.0–19.0 | 2 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 23.0 ms | 22.0–24.0 | 2 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 41 ms | 37–44 | 2 |
| Globe | MapLibre GL JS | Load to idle | 1521 ms | 899–2142 | 2 |
| Globe | MapLibre GL JS | Turn: frames per second | 60.0 fps | 59.9–60.0 | 2 |
| Globe | MapLibre GL JS | Turn: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 19.0 ms | 19.0–19.0 | 2 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 28 ms | 27–28 | 2 |
| Globe | This library, main thread | Load to idle | 1022 ms | 554–1490 | 2 |
| Globe | This library, main thread | Turn: frames per second | 59.8 fps | 59.7–60.0 | 2 |
| Globe | This library, main thread | Turn: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Globe | This library, main thread | Turn: worst frame gap | 30 ms | 27–33 | 2 |
| Globe | This library, worker | Load to idle | 958 ms | 520–1396 | 2 |
| Globe | This library, worker | Turn: frames per second | 52.9 fps | 50.7–55.2 | 2 |
| Globe | This library, worker | Turn: median frame gap | 18.5 ms | 18.0–19.0 | 2 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 24.5 ms | 24.0–25.0 | 2 |
| Globe | This library, worker | Turn: worst frame gap | 34 ms | 32–35 | 2 |
| Dense labels | MapLibre GL JS | Cairo pan: frames per second | 49.9 fps | 41.8–58.1 | 2 |
| Dense labels | MapLibre GL JS | Cairo pan: 90th percentile frame gap | 28.0 ms | 21.0–35.0 | 2 |
| Dense labels | MapLibre GL JS | Cairo pan: worst frame gap | 157 ms | 46–268 | 2 |
| Dense labels | MapLibre GL JS | Cairo turn: frames per second | 52.5 fps | 49.9–55.1 | 2 |
| Dense labels | MapLibre GL JS | Cairo turn: 90th percentile frame gap | 26.0 ms | 23.0–29.0 | 2 |
| Dense labels | MapLibre GL JS | Cairo turn: worst frame gap | 75 ms | 72–77 | 2 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: frames per second | 42.9 fps | 37.6–48.1 | 2 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: 90th percentile frame gap | 39.0 ms | 34.0–44.0 | 2 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: worst frame gap | 154 ms | 107–200 | 2 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: frames per second | 50.5 fps | 43.5–57.5 | 2 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: 90th percentile frame gap | 26.5 ms | 21.0–32.0 | 2 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: worst frame gap | 101 ms | 54–148 | 2 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: frames per second | 42.5 fps | 37.1–47.9 | 2 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: 90th percentile frame gap | 50.5 ms | 35.0–66.0 | 2 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: worst frame gap | 127 ms | 95–159 | 2 |
| Dense labels | This library, main thread | Cairo pan: frames per second | 58.1 fps | 58.0–58.3 | 2 |
| Dense labels | This library, main thread | Cairo pan: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Dense labels | This library, main thread | Cairo pan: worst frame gap | 56 ms | 47–65 | 2 |
| Dense labels | This library, main thread | Cairo turn: frames per second | 59.4 fps | 58.8–60.0 | 2 |
| Dense labels | This library, main thread | Cairo turn: 90th percentile frame gap | 20.5 ms | 20.0–21.0 | 2 |
| Dense labels | This library, main thread | Cairo turn: worst frame gap | 41 ms | 25–56 | 2 |
| Dense labels | This library, main thread | Tokyo zoom in: frames per second | 54.5 fps | 52.8–56.1 | 2 |
| Dense labels | This library, main thread | Tokyo zoom in: 90th percentile frame gap | 23.0 ms | 21.0–25.0 | 2 |
| Dense labels | This library, main thread | Tokyo zoom in: worst frame gap | 106 ms | 93–118 | 2 |
| Dense labels | This library, main thread | Tokyo pitch sweep: frames per second | 59.0 fps | 58.8–59.2 | 2 |
| Dense labels | This library, main thread | Tokyo pitch sweep: 90th percentile frame gap | 20.5 ms | 20.0–21.0 | 2 |
| Dense labels | This library, main thread | Tokyo pitch sweep: worst frame gap | 57 ms | 52–61 | 2 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: frames per second | 57.7 fps | 56.3–59.0 | 2 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: 90th percentile frame gap | 21.0 ms | 21.0–21.0 | 2 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: worst frame gap | 51 ms | 37–64 | 2 |
| Dense labels | This library, worker | Cairo pan: frames per second | 54.7 fps | 51.9–57.5 | 2 |
| Dense labels | This library, worker | Cairo pan: 90th percentile frame gap | 22.5 ms | 22.0–23.0 | 2 |
| Dense labels | This library, worker | Cairo pan: worst frame gap | 34 ms | 27–40 | 2 |
| Dense labels | This library, worker | Cairo turn: frames per second | 54.0 fps | 53.2–54.9 | 2 |
| Dense labels | This library, worker | Cairo turn: 90th percentile frame gap | 23.0 ms | 23.0–23.0 | 2 |
| Dense labels | This library, worker | Cairo turn: worst frame gap | 33 ms | 28–37 | 2 |
| Dense labels | This library, worker | Tokyo zoom in: frames per second | 42.4 fps | 33.3–51.5 | 2 |
| Dense labels | This library, worker | Tokyo zoom in: 90th percentile frame gap | 31.0 ms | 25.0–37.0 | 2 |
| Dense labels | This library, worker | Tokyo zoom in: worst frame gap | 356 ms | 47–665 | 2 |
| Dense labels | This library, worker | Tokyo pitch sweep: frames per second | 45.4 fps | 42.3–48.4 | 2 |
| Dense labels | This library, worker | Tokyo pitch sweep: 90th percentile frame gap | 24.5 ms | 24.0–25.0 | 2 |
| Dense labels | This library, worker | Tokyo pitch sweep: worst frame gap | 330 ms | 174–486 | 2 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: frames per second | 54.0 fps | 50.8–57.2 | 2 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: 90th percentile frame gap | 24.0 ms | 24.0–24.0 | 2 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: worst frame gap | 52 ms | 50–54 | 2 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 60.0 fps | 60.0–60.0 | 2 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 20.0 ms | 20.0–20.0 | 2 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 27 ms | 25–28 | 2 |
| Camera | MapLibre GL JS | Pan: frames per second | 57.2 fps | 55.4–58.9 | 2 |
| Camera | MapLibre GL JS | Pan: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 20.5 ms | 20.0–21.0 | 2 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 67 ms | 50–83 | 2 |
| Camera | MapLibre GL JS | Rotation: frames per second | 60.1 fps | 60.1–60.1 | 2 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 20.0 ms | 20.0–20.0 | 2 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 23 ms | 22–23 | 2 |
| Camera | MapLibre GL JS | Zoom: frames per second | 55.6 fps | 55.0–56.3 | 2 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 21.0 ms | 21.0–21.0 | 2 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 74 ms | 65–83 | 2 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera | This library, main thread | Static repaint: frames per second | 59.6 fps | 59.3–59.9 | 2 |
| Camera | This library, main thread | Static repaint: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Camera | This library, main thread | Static repaint: worst frame gap | 41 ms | 30–51 | 2 |
| Camera | This library, main thread | Pan: frames per second | 52.0 fps | 44.8–59.2 | 2 |
| Camera | This library, main thread | Pan: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 21.5 ms | 20.0–23.0 | 2 |
| Camera | This library, main thread | Pan: worst frame gap | 123 ms | 37–208 | 2 |
| Camera | This library, main thread | Rotation: frames per second | 60.1 fps | 60.0–60.1 | 2 |
| Camera | This library, main thread | Rotation: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 20.0 ms | 20.0–20.0 | 2 |
| Camera | This library, main thread | Rotation: worst frame gap | 26 ms | 25–27 | 2 |
| Camera | This library, main thread | Zoom: frames per second | 52.9 fps | 48.2–57.6 | 2 |
| Camera | This library, main thread | Zoom: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 21.5 ms | 20.0–23.0 | 2 |
| Camera | This library, main thread | Zoom: worst frame gap | 135 ms | 96–173 | 2 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera | This library, worker | Static repaint: frames per second | 57.5 fps | 56.3–58.7 | 2 |
| Camera | This library, worker | Static repaint: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 21.5 ms | 19.0–24.0 | 2 |
| Camera | This library, worker | Static repaint: worst frame gap | 47 ms | 36–58 | 2 |
| Camera | This library, worker | Pan: frames per second | 54.6 fps | 51.5–57.7 | 2 |
| Camera | This library, worker | Pan: median frame gap | 18.3 ms | 17.0–19.5 | 2 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 23.5 ms | 23.0–24.0 | 2 |
| Camera | This library, worker | Pan: worst frame gap | 44 ms | 29–59 | 2 |
| Camera | This library, worker | Rotation: frames per second | 54.4 fps | 51.6–57.2 | 2 |
| Camera | This library, worker | Rotation: median frame gap | 18.0 ms | 17.0–19.0 | 2 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 23.5 ms | 23.0–24.0 | 2 |
| Camera | This library, worker | Rotation: worst frame gap | 30 ms | 29–30 | 2 |
| Camera | This library, worker | Zoom: frames per second | 53.8 fps | 53.3–54.2 | 2 |
| Camera | This library, worker | Zoom: median frame gap | 17.5 ms | 17.0–18.0 | 2 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 24.5 ms | 24.0–25.0 | 2 |
| Camera | This library, worker | Zoom: worst frame gap | 65 ms | 33–96 | 2 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 57.3 fps | 55.1–59.5 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 20.0 ms | 20.0–20.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 104 ms | 35–172 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 54.0 fps | 50.4–57.6 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 22.0 ms | 20.0–24.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 124 ms | 82–166 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 59.8 fps | 59.6–60.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 20.0 ms | 19.0–21.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 27 ms | 22–32 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 51.5 fps | 48.3–54.6 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 22.0 ms | 21.0–23.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 120 ms | 87–153 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 59.6 fps | 59.3–60.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 19.0 ms | 19.0–19.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 28 ms | 23–33 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 59.3 fps | 59.0–59.7 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 20.0 ms | 20.0–20.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 49 ms | 47–50 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 59.6 fps | 59.4–59.8 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 19.0 ms | 19.0–19.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 30 ms | 22–38 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 56.9 fps | 56.7–57.1 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 75 ms | 71–78 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 57.4 fps | 56.7–58.1 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 21.0 ms | 21.0–21.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 34 ms | 30–38 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 55.9 fps | 53.8–58.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 17.5 ms | 17.0–18.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 22.0 ms | 21.0–23.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 26 ms | 24–27 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 51.2 fps | 49.1–53.3 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 23.5 ms | 23.0–24.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 27 ms | 27–27 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 53.4 fps | 51.1–55.7 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 18.0 ms | 17.0–19.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 23.0 ms | 22.0–24.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 55 ms | 47–62 | 2 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 59.4 fps | 59.2–59.7 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 19.0 ms | 19.0–19.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 32 ms | 31–32 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 56.2 fps | 54.3–58.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 95 ms | 62–128 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 60.0 fps | 60.0–60.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 19.0 ms | 19.0–19.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 22 ms | 21–23 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 53.0 fps | 50.5–55.5 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 21.0 ms | 21.0–21.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 116 ms | 83–149 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 60.1 fps | 60.1–60.1 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 16.8 ms | 16.5–17.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 19.0 ms | 19.0–19.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 22 ms | 21–22 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 58.3 fps | 58.0–58.5 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 62 ms | 52–72 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 60.0 fps | 60.0–60.1 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 16.5 ms | 16.0–17.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 24 ms | 23–25 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 58.4 fps | 58.4–58.4 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 59 ms | 52–66 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 53.3 fps | 48.2–58.3 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 18.0 ms | 17.0–19.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 28.0 ms | 20.0–36.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 48 ms | 43–53 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 53.3 fps | 50.5–56.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 19.0 ms | 18.0–20.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 23.5 ms | 23.0–24.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 48 ms | 46–49 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 54.0 fps | 51.4–56.6 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 18.5 ms | 17.5–19.5 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 23.0 ms | 23.0–23.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 34 ms | 25–42 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 53.9 fps | 51.7–56.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 18.0 ms | 17.0–19.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 22.5 ms | 22.0–23.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 71 ms | 48–94 | 2 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| 1,000 markers | MapLibre GL JS | Add the markers | 70 ms | 56–83 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 44.8 fps | 43.2–46.4 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 32.5 ms | 32.0–33.0 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 106 ms | 99–113 | 2 |
| 1,000 markers | This library, main thread | Add the markers | 4 ms | 3–4 | 2 |
| 1,000 markers | This library, main thread | Pan: frames per second | 59.1 fps | 59.0–59.2 | 2 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 19.0 ms | 19.0–19.0 | 2 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 57 ms | 56–58 | 2 |
| 1,000 markers | This library, worker | Add the markers | 1 ms | 1–1 | 2 |
| 1,000 markers | This library, worker | Pan: frames per second | 53.6 fps | 53.5–53.8 | 2 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 23.0 ms | 23.0–23.0 | 2 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 36 ms | 28–43 | 2 |
| 10,000 markers | MapLibre GL JS | Add the markers | 694 ms | 569–819 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 5.6 fps | 3.8–7.4 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 350.0 ms | 182.0–518.0 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 459 ms | 280–637 | 2 |
| 10,000 markers | This library, main thread | Add the markers | 3 ms | 2–3 | 2 |
| 10,000 markers | This library, main thread | Pan: frames per second | 59.5 fps | 59.2–59.7 | 2 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 20.0 ms | 20.0–20.0 | 2 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 39 ms | 35–42 | 2 |
| 10,000 markers | This library, worker | Add the markers | 1 ms | 1–1 | 2 |
| 10,000 markers | This library, worker | Pan: frames per second | 52.5 fps | 52.4–52.6 | 2 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 23.5 ms | 23.0–24.0 | 2 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 41 ms | 41–41 | 2 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 284 ms | 283–284 | 2 |
| GeoJSON setData | MapLibre GL JS | Rate of updates: pictures with new data per second (not dropped frames) | 25.2 /s | 24.8–25.7 | 2 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 53.1 /s | 50.8–55.4 | 2 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 82 ms | 72–91 | 2 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 52 ms | 52–52 | 2 |
| GeoJSON setData | This library, main thread | addSource to idle | 247 ms | 243–251 | 2 |
| GeoJSON setData | This library, main thread | Rate of updates: pictures with new data per second (not dropped frames) | 54.3 /s | 50.9–57.7 | 2 |
| GeoJSON setData | This library, main thread | setData calls per second | 57.3 /s | 55.8–58.8 | 2 |
| GeoJSON setData | This library, main thread | Worst frame gap | 72 ms | 61–82 | 2 |
| GeoJSON setData | This library, main thread | Last setData to idle | 108 ms | 53–163 | 2 |
| GeoJSON setData | This library, worker | addSource to idle | 167 ms | 99–235 | 2 |
| GeoJSON setData | This library, worker | Rate of updates: pictures with new data per second (not dropped frames) | 57.0 /s | 52.0–62.0 | 2 |
| GeoJSON setData | This library, worker | setData calls per second | 56.3 /s | 52.9–59.6 | 2 |
| GeoJSON setData | This library, worker | Worst frame gap | 60 ms | 42–78 | 2 |
| GeoJSON setData | This library, worker | Last setData to idle | 77 ms | 43–110 | 2 |
| Live trails | This library, main thread | With trails: time of a frame (frameMs of the stats event) | 4.3 ms | 4.0–4.6 | 2 |
| Live trails | This library, main thread | With trails: worst frame gap in the 400 ms after a new position | 57 ms | 53–60 | 2 |
| Live trails | This library, main thread | Without trails: time of a frame (frameMs of the stats event) | 4.0 ms | 3.9–4.2 | 2 |
| Live trails | This library, main thread | Without trails: worst frame gap in the 400 ms after a new position | 43 ms | 37–48 | 2 |
| Live trails | This library, worker | With trails: time of a frame (frameMs of the stats event) | 3.7 ms | 3.6–3.7 | 2 |
| Live trails | This library, worker | With trails: worst frame gap in the 400 ms after a new position | 48 ms | 47–48 | 2 |
| Live trails | This library, worker | Without trails: time of a frame (frameMs of the stats event) | 2.5 ms | 2.5–2.6 | 2 |
| Live trails | This library, worker | Without trails: worst frame gap in the 400 ms after a new position | 30 ms | 30–30 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 1987 ms | 1979–1995 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 2.0 ms | 2.0–2.0 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 317 ms | 315–318 | 2 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 497 ms | 495–498 | 2 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 30 ms | 28–32 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 1999 ms | 1997–2001 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 0.5 ms | 0.0–1.0 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 321 ms | 320–321 | 2 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 488 ms | 483–492 | 2 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 23 ms | 19–26 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 1964 ms | 1963–1965 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 0.5 ms | 0.0–1.0 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 323 ms | 322–324 | 2 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 494 ms | 492–495 | 2 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 26 ms | 22–29 | 2 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 649 ms | 640–657 | 2 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 8382 ms | 8340–8424 | 2 |
| Images | MapLibre GL JS | Frames per second during the updates | 59.7 fps | 59.4–60.0 | 2 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 57 ms | 24–89 | 2 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 1.0 ms | 1.0–1.0 | 2 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 13 ms | 12–13 | 2 |
| Images | This library, main thread | addImage and the icon layer: to idle | 329 ms | 306–351 | 2 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 8343 ms | 8336–8349 | 2 |
| Images | This library, main thread | Frames per second during the updates | 59.9 fps | 59.9–60.0 | 2 |
| Images | This library, main thread | Worst frame gap during the updates | 33 ms | 30–35 | 2 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 1.0 ms | 1.0–1.0 | 2 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 15 ms | 14–15 | 2 |
| Images | This library, worker | addImage and the icon layer: to idle | 279 ms | 274–284 | 2 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 8338 ms | 8332–8343 | 2 |
| Images | This library, worker | Frames per second during the updates | 59.7 fps | 59.4–59.9 | 2 |
| Images | This library, worker | Worst frame gap during the updates | 35 ms | 29–41 | 2 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 1.0 ms | 1.0–1.0 | 2 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 25 ms | 25–25 | 2 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 715 ms | 592–838 | 2 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 5.3 ms | 5.0–5.5 | 2 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -2 | -2–-2 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 1187 ms | 999–1375 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 58.9 fps | 58.0–59.8 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 47 ms | 35–59 | 2 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 442 ms | 353–531 | 2 |
| Lifecycle | This library, main thread | remove(), median of 8 | 3.3 ms | 2.0–4.5 | 2 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 | 0–0 | 2 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 810 ms | 733–886 | 2 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 58.1 fps | 56.5–59.7 | 2 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 61 ms | 43–78 | 2 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 419 ms | 366–473 | 2 |
| Lifecycle | This library, worker | remove(), median of 8 | 0.5 ms | 0.0–1.0 | 2 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -2 | -2–-2 | 2 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 1127 ms | 1028–1225 | 2 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 53.0 fps | 52.6–53.4 | 2 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 64 ms | 53–74 | 2 |
| Cold start | MapLibre GL JS | First tile request | 469 ms | 448–480 | 4 |
| Cold start | MapLibre GL JS | First frame | 336 ms | 320–348 | 4 |
| Cold start | MapLibre GL JS | Idle | 1165 ms | 1071–1645 | 4 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 9 | 9–9 | 4 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 0 | 0–0 | 4 |
| Cold start | This library, main thread | First tile request | 435 ms | 423–447 | 4 |
| Cold start | This library, main thread | First frame | 458 ms | 444–469 | 4 |
| Cold start | This library, main thread | Idle | 1119 ms | 973–1171 | 4 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 27 | 26–27 | 4 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 0 | 0–0 | 4 |
| Cold start | This library, worker | First tile request | 419 ms | 394–465 | 3 |
| Cold start | This library, worker | First frame | 439 ms | 414–490 | 3 |
| Cold start | This library, worker | Idle | 1027 ms | 980–1072 | 3 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 16 | 16–16 | 3 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 0 | 0–0 | 3 |

Errors: bench: the cold start stopped after 11 loads, at the deadline of 15 min
