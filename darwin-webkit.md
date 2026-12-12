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
