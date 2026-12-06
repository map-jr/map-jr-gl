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
