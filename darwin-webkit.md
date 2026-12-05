### darwin-webkit (webkit 27.2)

darwin 25.6.0 arm64, Apple M1 (Virtual)

GPU: Apple GPU · secure context: yes · screen pixel ratio 1 · map-jr-gl 0.12.0, commit unknown · MapLibre GL JS 6.20.0 · AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Safari/605.1.15

Runs of the page: 2 in 12.4 min.

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 2209 ms | 1459–2958 | 2 |
| Load to idle | MapLibre GL JS | First frame | 269 ms | 250–288 | 2 |
| Load to idle | MapLibre GL JS | load event | 2155 ms | 1406–2903 | 2 |
| Load to idle | This library, main thread | Load to idle | 1010 ms | 791–1229 | 2 |
| Load to idle | This library, main thread | First frame | 194 ms | 152–236 | 2 |
| Load to idle | This library, main thread | load event | 1010 ms | 791–1228 | 2 |
| Load to idle | This library, worker | Load to idle | 737 ms | 669–804 | 2 |
| Load to idle | This library, worker | First frame | 123 ms | 109–137 | 2 |
| Load to idle | This library, worker | load event | 735 ms | 668–802 | 2 |
| 3D terrain | MapLibre GL JS | Load to idle | 3007 ms | 1591–4423 | 2 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 50.5 fps | 44.4–56.6 | 2 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 28.0 ms | 21.0–35.0 | 2 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 120 ms | 75–164 | 2 |
| 3D terrain | This library, main thread | Load to idle | 1672 ms | 1301–2043 | 2 |
| 3D terrain | This library, main thread | Pan: frames per second | 57.1 fps | 54.8–59.4 | 2 |
| 3D terrain | This library, main thread | Pan: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 23.5 ms | 20.0–27.0 | 2 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 55 ms | 42–67 | 2 |
| 3D terrain | This library, worker | Load to idle | 972 ms | 728–1216 | 2 |
| 3D terrain | This library, worker | Pan: frames per second | 55.2 fps | 52.4–58.0 | 2 |
| 3D terrain | This library, worker | Pan: median frame gap | 18.0 ms | 17.0–19.0 | 2 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 22.5 ms | 21.0–24.0 | 2 |
| 3D terrain | This library, worker | Pan: worst frame gap | 47 ms | 35–58 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 1357 ms | 1178–1535 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 47.7 fps | 44.6–50.8 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 17.5 ms | 17.0–18.0 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 35.0 ms | 29.0–41.0 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 101 ms | 82–120 | 2 |
| Pitch 85 with sky | This library, main thread | Load to idle | 805 ms | 731–878 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 58.3 fps | 57.8–58.7 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 21.5 ms | 21.0–22.0 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 56 ms | 52–60 | 2 |
| Pitch 85 with sky | This library, worker | Load to idle | 844 ms | 819–868 | 2 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 55.7 fps | 53.1–58.2 | 2 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 17.5 ms | 17.0–18.0 | 2 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 22.5 ms | 22.0–23.0 | 2 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 63 ms | 51–74 | 2 |
| Globe | MapLibre GL JS | Load to idle | 2127 ms | 1633–2621 | 2 |
| Globe | MapLibre GL JS | Turn: frames per second | 59.3 fps | 59.2–59.4 | 2 |
| Globe | MapLibre GL JS | Turn: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 20.0 ms | 20.0–20.0 | 2 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 59 ms | 55–63 | 2 |
| Globe | This library, main thread | Load to idle | 944 ms | 921–967 | 2 |
| Globe | This library, main thread | Turn: frames per second | 59.2 fps | 58.8–59.7 | 2 |
| Globe | This library, main thread | Turn: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 20.5 ms | 20.0–21.0 | 2 |
| Globe | This library, main thread | Turn: worst frame gap | 41 ms | 38–44 | 2 |
| Globe | This library, worker | Load to idle | 775 ms | 699–851 | 2 |
| Globe | This library, worker | Turn: frames per second | 55.3 fps | 52.2–58.4 | 2 |
| Globe | This library, worker | Turn: median frame gap | 18.0 ms | 17.0–19.0 | 2 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 22.0 ms | 20.0–24.0 | 2 |
| Globe | This library, worker | Turn: worst frame gap | 36 ms | 35–36 | 2 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 53.9 fps | 50.5–57.3 | 2 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 20.5 ms | 20.0–21.0 | 2 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 209 ms | 107–310 | 2 |
| Camera | MapLibre GL JS | Pan: frames per second | 53.8 fps | 53.5–54.2 | 2 |
| Camera | MapLibre GL JS | Pan: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 22.5 ms | 22.0–23.0 | 2 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 87 ms | 68–106 | 2 |
| Camera | MapLibre GL JS | Rotation: frames per second | 57.9 fps | 55.8–60.1 | 2 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 16.5 ms | 16.0–17.0 | 2 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 20.5 ms | 20.0–21.0 | 2 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 38 ms | 23–52 | 2 |
| Camera | MapLibre GL JS | Zoom: frames per second | 54.0 fps | 48.7–59.2 | 2 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 21.0 ms | 20.0–22.0 | 2 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 114 ms | 46–181 | 2 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera | This library, main thread | Static repaint: frames per second | 57.5 fps | 55.1–60.0 | 2 |
| Camera | This library, main thread | Static repaint: median frame gap | 16.8 ms | 16.5–17.0 | 2 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 20.0 ms | 20.0–20.0 | 2 |
| Camera | This library, main thread | Static repaint: worst frame gap | 110 ms | 25–195 | 2 |
| Camera | This library, main thread | Pan: frames per second | 56.1 fps | 52.9–59.2 | 2 |
| Camera | This library, main thread | Pan: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 21.5 ms | 21.0–22.0 | 2 |
| Camera | This library, main thread | Pan: worst frame gap | 96 ms | 28–163 | 2 |
| Camera | This library, main thread | Rotation: frames per second | 59.8 fps | 59.5–60.1 | 2 |
| Camera | This library, main thread | Rotation: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 20.0 ms | 20.0–20.0 | 2 |
| Camera | This library, main thread | Rotation: worst frame gap | 27 ms | 22–31 | 2 |
| Camera | This library, main thread | Zoom: frames per second | 59.2 fps | 58.3–60.0 | 2 |
| Camera | This library, main thread | Zoom: median frame gap | 16.5 ms | 16.0–17.0 | 2 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Camera | This library, main thread | Zoom: worst frame gap | 34 ms | 25–42 | 2 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera | This library, worker | Static repaint: frames per second | 56.7 fps | 56.3–57.2 | 2 |
| Camera | This library, worker | Static repaint: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 21.0 ms | 20.0–22.0 | 2 |
| Camera | This library, worker | Static repaint: worst frame gap | 68 ms | 42–94 | 2 |
| Camera | This library, worker | Pan: frames per second | 57.1 fps | 54.5–59.7 | 2 |
| Camera | This library, worker | Pan: median frame gap | 17.5 ms | 17.0–18.0 | 2 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 21.5 ms | 20.0–23.0 | 2 |
| Camera | This library, worker | Pan: worst frame gap | 34 ms | 29–38 | 2 |
| Camera | This library, worker | Rotation: frames per second | 56.3 fps | 55.1–57.6 | 2 |
| Camera | This library, worker | Rotation: median frame gap | 17.5 ms | 17.0–18.0 | 2 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 21.5 ms | 21.0–22.0 | 2 |
| Camera | This library, worker | Rotation: worst frame gap | 35 ms | 24–46 | 2 |
| Camera | This library, worker | Zoom: frames per second | 55.7 fps | 52.5–58.9 | 2 |
| Camera | This library, worker | Zoom: median frame gap | 18.0 ms | 17.0–19.0 | 2 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 21.5 ms | 20.0–23.0 | 2 |
| Camera | This library, worker | Zoom: worst frame gap | 27 ms | 27–27 | 2 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 59.7 fps | 59.6–59.9 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 30 ms | 27–32 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 54.7 fps | 51.3–58.1 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 21.0 ms | 20.0–22.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 91 ms | 50–131 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 60.1 fps | 60.0–60.2 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 18.5 ms | 18.0–19.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 25 ms | 23–26 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 52.1 fps | 50.0–54.2 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 21.0 ms | 21.0–21.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 124 ms | 62–186 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 59.7 fps | 59.6–59.9 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 27 ms | 23–30 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 59.1 fps | 58.8–59.3 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 51 ms | 47–55 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 60.0 fps | 59.9–60.1 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 24 ms | 23–24 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 60.0 fps | 59.9–60.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 25 ms | 22–28 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 58.3 fps | 57.0–59.5 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 19.0 ms | 18.0–20.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 48 ms | 32–64 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 57.3 fps | 55.5–59.1 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 21.5 ms | 20.0–23.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 40 ms | 38–42 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 58.3 fps | 56.5–60.1 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 16.5 ms | 16.0–17.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 20.5 ms | 20.0–21.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 24 ms | 22–25 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 57.7 fps | 56.9–58.4 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 20.0 ms | 19.0–21.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 41 ms | 35–46 | 2 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 59.0 fps | 58.8–59.1 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 41 ms | 36–46 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 51.8 fps | 50.7–53.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 26.5 ms | 25.0–28.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 105 ms | 85–124 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 59.1 fps | 59.0–59.2 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 16.5 ms | 16.0–17.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 23.0 ms | 21.0–25.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 52 ms | 39–64 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 49.2 fps | 48.7–49.8 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 23.5 ms | 23.0–24.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 148 ms | 144–151 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 59.0 fps | 58.6–59.5 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 20.0 ms | 19.0–21.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 53 ms | 43–62 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 57.6 fps | 57.2–58.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 22.0 ms | 22.0–22.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 79 ms | 43–115 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 59.2 fps | 58.3–60.1 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 16.5 ms | 16.0–17.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 33 ms | 22–43 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 58.5 fps | 57.1–60.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 38 ms | 30–46 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 42.3 fps | 31.3–53.3 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 24.5 ms | 17.0–32.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 35.0 ms | 24.0–46.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 49 ms | 47–51 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 34.1 fps | 29.1–39.1 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 24.5 ms | 22.0–27.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 47.0 ms | 39.0–55.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 100 ms | 85–115 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 47.2 fps | 44.0–50.5 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 31.5 ms | 28.0–35.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 52 ms | 42–62 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 49.3 fps | 44.9–53.8 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 18.5 ms | 18.0–19.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 29.5 ms | 24.0–35.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 61 ms | 46–76 | 2 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| 1,000 markers | MapLibre GL JS | Add the markers | 103 ms | 99–106 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 31.8 fps | 31.1–32.5 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 44.0 ms | 42.0–46.0 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 410 ms | 395–425 | 2 |
| 1,000 markers | This library, main thread | Add the markers | 43 ms | 39–47 | 2 |
| 1,000 markers | This library, main thread | Pan: frames per second | 58.5 fps | 57.8–59.2 | 2 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 20.0 ms | 19.0–21.0 | 2 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 74 ms | 52–95 | 2 |
| 1,000 markers | This library, worker | Add the markers | 3 ms | 2–3 | 2 |
| 1,000 markers | This library, worker | Pan: frames per second | 54.7 fps | 54.0–55.3 | 2 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 22.0 ms | 22.0–22.0 | 2 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 122 ms | 113–131 | 2 |
| 10,000 markers | MapLibre GL JS | Add the markers | 1126 ms | 914–1337 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 2.3 fps | 2.1–2.6 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 793.5 ms | 688.0–899.0 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 794 ms | 688–899 | 2 |
| 10,000 markers | This library, main thread | Add the markers | 4 ms | 2–5 | 2 |
| 10,000 markers | This library, main thread | Pan: frames per second | 58.9 fps | 58.1–59.8 | 2 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 20.0 ms | 20.0–20.0 | 2 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 50 ms | 36–63 | 2 |
| 10,000 markers | This library, worker | Add the markers | 4 ms | 2–6 | 2 |
| 10,000 markers | This library, worker | Pan: frames per second | 55.0 fps | 53.5–56.5 | 2 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 22.5 ms | 22.0–23.0 | 2 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 32 ms | 26–38 | 2 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 415 ms | 269–560 | 2 |
| GeoJSON setData | MapLibre GL JS | Frames per second during the updates | 22.0 fps | 18.8–25.3 | 2 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 44.6 /s | 43.8–45.4 | 2 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 108 ms | 108–108 | 2 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 64 ms | 59–69 | 2 |
| GeoJSON setData | This library, main thread | addSource to idle | 250 ms | 141–359 | 2 |
| GeoJSON setData | This library, main thread | Frames per second during the updates | 49.9 fps | 49.6–50.2 | 2 |
| GeoJSON setData | This library, main thread | setData calls per second | 56.0 /s | 55.4–56.7 | 2 |
| GeoJSON setData | This library, main thread | Worst frame gap | 90 ms | 80–100 | 2 |
| GeoJSON setData | This library, main thread | Last setData to idle | 70 ms | 68–71 | 2 |
| GeoJSON setData | This library, worker | addSource to idle | 211 ms | 194–228 | 2 |
| GeoJSON setData | This library, worker | Frames per second during the updates | 51.8 fps | 50.7–52.9 | 2 |
| GeoJSON setData | This library, worker | setData calls per second | 54.8 /s | 53.3–56.3 | 2 |
| GeoJSON setData | This library, worker | Worst frame gap | 94 ms | 56–132 | 2 |
| GeoJSON setData | This library, worker | Last setData to idle | 164 ms | 151–176 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 1997 ms | 1989–2004 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 0.5 ms | 0.0–1.0 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 323 ms | 314–332 | 2 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 562 ms | 494–629 | 2 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 34 ms | 33–35 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 2034 ms | 1965–2103 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 0.5 ms | 0.0–1.0 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 315 ms | 312–317 | 2 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 541 ms | 533–548 | 2 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 11 ms | 10–11 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 2097 ms | 2087–2106 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 0.0 ms | 0.0–0.0 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 363 ms | 356–370 | 2 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 585 ms | 556–613 | 2 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 69 ms | 32–105 | 2 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 654 ms | 633–675 | 2 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 8432 ms | 8326–8537 | 2 |
| Images | MapLibre GL JS | Frames per second during the updates | 59.3 fps | 58.6–60.1 | 2 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 68 ms | 30–105 | 2 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 0.5 ms | 0.0–1.0 | 2 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 12 ms | 9–15 | 2 |
| Images | This library, main thread | addImage and the icon layer: to idle | 308 ms | 307–308 | 2 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 8370 ms | 8355–8385 | 2 |
| Images | This library, main thread | Frames per second during the updates | 59.7 fps | 59.6–59.9 | 2 |
| Images | This library, main thread | Worst frame gap during the updates | 50 ms | 47–52 | 2 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 1.0 ms | 1.0–1.0 | 2 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 15 ms | 13–16 | 2 |
| Images | This library, worker | addImage and the icon layer: to idle | 332 ms | 311–352 | 2 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 8371 ms | 8370–8372 | 2 |
| Images | This library, worker | Frames per second during the updates | 59.6 fps | 59.3–59.8 | 2 |
| Images | This library, worker | Worst frame gap during the updates | 46 ms | 39–52 | 2 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 1.0 ms | 1.0–1.0 | 2 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 58 ms | 58–58 | 2 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 916 ms | 873–958 | 2 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 8.8 ms | 7.0–10.5 | 2 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -2 | -2–-2 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 1763 ms | 1499–2027 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 53.1 fps | 49.9–56.2 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 159 ms | 74–243 | 2 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 487 ms | 481–493 | 2 |
| Lifecycle | This library, main thread | remove(), median of 8 | 14.3 ms | 12.5–16.0 | 2 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 | 0–0 | 2 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 1111 ms | 1039–1183 | 2 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 58.5 fps | 58.2–58.8 | 2 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 51 ms | 49–52 | 2 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 600 ms | 568–633 | 2 |
| Lifecycle | This library, worker | remove(), median of 8 | 0.8 ms | 0.5–1.0 | 2 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -2 | -2–-2 | 2 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 1288 ms | 1200–1376 | 2 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 52.7 fps | 52.2–53.2 | 2 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 96 ms | 91–101 | 2 |
| Cold start | MapLibre GL JS | First tile request | 561 ms | 550–658 | 5 |
| Cold start | MapLibre GL JS | First frame | 418 ms | 406–472 | 5 |
| Cold start | MapLibre GL JS | Idle | 1500 ms | 1465–1675 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 9 | 9–9 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, main thread | First tile request | 510 ms | 494–542 | 5 |
| Cold start | This library, main thread | First frame | 539 ms | 521–571 | 5 |
| Cold start | This library, main thread | Idle | 1343 ms | 1215–1470 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 31 | 31–31 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, worker | First tile request | 540 ms | 530–550 | 5 |
| Cold start | This library, worker | First frame | 572 ms | 558–583 | 5 |
| Cold start | This library, worker | Idle | 1300 ms | 1250–1452 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 16 | 16–16 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
