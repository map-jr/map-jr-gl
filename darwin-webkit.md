### darwin-webkit (webkit 27.2)

darwin 25.6.0 arm64, Apple M1 (Virtual)

GPU: Apple GPU · secure context: yes · screen pixel ratio 1 · map-jr-gl 6.23.1, commit unknown · MapLibre GL JS 6.23.1 · AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Safari/605.1.15

Runs of the page: 2 in 14.9 min.

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 1641 ms | 992–2290 | 2 |
| Load to idle | MapLibre GL JS | First frame | 207 ms | 115–298 | 2 |
| Load to idle | MapLibre GL JS | load event | 1569 ms | 897–2241 | 2 |
| Load to idle | This library, main thread | Load to idle | 929 ms | 926–932 | 2 |
| Load to idle | This library, main thread | First frame | 144 ms | 134–154 | 2 |
| Load to idle | This library, main thread | load event | 929 ms | 926–932 | 2 |
| Load to idle | This library, worker | Load to idle | 647 ms | 635–658 | 2 |
| Load to idle | This library, worker | First frame | 154 ms | 144–164 | 2 |
| Load to idle | This library, worker | load event | 646 ms | 635–657 | 2 |
| 3D terrain | MapLibre GL JS | Load to idle | 2030 ms | 1561–2498 | 2 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 53.8 fps | 53.4–54.2 | 2 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 23.0 ms | 22.0–24.0 | 2 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 95 ms | 83–106 | 2 |
| 3D terrain | This library, main thread | Load to idle | 1421 ms | 1236–1605 | 2 |
| 3D terrain | This library, main thread | Pan: frames per second | 55.5 fps | 54.5–56.6 | 2 |
| 3D terrain | This library, main thread | Pan: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 21.5 ms | 21.0–22.0 | 2 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 136 ms | 58–213 | 2 |
| 3D terrain | This library, worker | Load to idle | 1593 ms | 1175–2011 | 2 |
| 3D terrain | This library, worker | Pan: frames per second | 52.9 fps | 52.7–53.1 | 2 |
| 3D terrain | This library, worker | Pan: median frame gap | 18.0 ms | 18.0–18.0 | 2 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 24.0 ms | 24.0–24.0 | 2 |
| 3D terrain | This library, worker | Pan: worst frame gap | 99 ms | 62–136 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 1283 ms | 1281–1285 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 49.6 fps | 49.3–50.0 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 30.5 ms | 30.0–31.0 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 107 ms | 61–152 | 2 |
| Pitch 85 with sky | This library, main thread | Load to idle | 1025 ms | 996–1054 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 56.7 fps | 56.3–57.0 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 21.0 ms | 21.0–21.0 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 90 ms | 78–101 | 2 |
| Pitch 85 with sky | This library, worker | Load to idle | 671 ms | 666–675 | 2 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 54.9 fps | 54.3–55.5 | 2 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 18.0 ms | 17.0–19.0 | 2 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 23.0 ms | 23.0–23.0 | 2 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 44 ms | 30–57 | 2 |
| Globe | MapLibre GL JS | Load to idle | 1815 ms | 1513–2116 | 2 |
| Globe | MapLibre GL JS | Turn: frames per second | 59.9 fps | 59.9–59.9 | 2 |
| Globe | MapLibre GL JS | Turn: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 35 ms | 31–38 | 2 |
| Globe | This library, main thread | Load to idle | 848 ms | 698–997 | 2 |
| Globe | This library, main thread | Turn: frames per second | 59.9 fps | 59.6–60.1 | 2 |
| Globe | This library, main thread | Turn: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 20.0 ms | 20.0–20.0 | 2 |
| Globe | This library, main thread | Turn: worst frame gap | 32 ms | 31–33 | 2 |
| Globe | This library, worker | Load to idle | 852 ms | 723–981 | 2 |
| Globe | This library, worker | Turn: frames per second | 52.0 fps | 51.1–52.9 | 2 |
| Globe | This library, worker | Turn: median frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 23.5 ms | 23.0–24.0 | 2 |
| Globe | This library, worker | Turn: worst frame gap | 29 ms | 27–31 | 2 |
| Dense labels | MapLibre GL JS | Cairo pan: frames per second | 54.3 fps | 53.4–55.3 | 2 |
| Dense labels | MapLibre GL JS | Cairo pan: 90th percentile frame gap | 23.0 ms | 23.0–23.0 | 2 |
| Dense labels | MapLibre GL JS | Cairo pan: worst frame gap | 112 ms | 56–167 | 2 |
| Dense labels | MapLibre GL JS | Cairo turn: frames per second | 53.0 fps | 51.3–54.8 | 2 |
| Dense labels | MapLibre GL JS | Cairo turn: 90th percentile frame gap | 26.0 ms | 25.0–27.0 | 2 |
| Dense labels | MapLibre GL JS | Cairo turn: worst frame gap | 57 ms | 47–66 | 2 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: frames per second | 42.6 fps | 42.5–42.7 | 2 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: 90th percentile frame gap | 42.5 ms | 42.0–43.0 | 2 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: worst frame gap | 152 ms | 124–179 | 2 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: frames per second | 51.0 fps | 50.8–51.2 | 2 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: 90th percentile frame gap | 26.5 ms | 25.0–28.0 | 2 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: worst frame gap | 110 ms | 109–111 | 2 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: frames per second | 41.0 fps | 38.4–43.5 | 2 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: 90th percentile frame gap | 45.5 ms | 43.0–48.0 | 2 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: worst frame gap | 160 ms | 92–228 | 2 |
| Dense labels | This library, main thread | Cairo pan: frames per second | 58.8 fps | 58.8–58.8 | 2 |
| Dense labels | This library, main thread | Cairo pan: 90th percentile frame gap | 20.0 ms | 20.0–20.0 | 2 |
| Dense labels | This library, main thread | Cairo pan: worst frame gap | 41 ms | 38–43 | 2 |
| Dense labels | This library, main thread | Cairo turn: frames per second | 56.8 fps | 56.6–57.0 | 2 |
| Dense labels | This library, main thread | Cairo turn: 90th percentile frame gap | 20.5 ms | 20.0–21.0 | 2 |
| Dense labels | This library, main thread | Cairo turn: worst frame gap | 106 ms | 91–121 | 2 |
| Dense labels | This library, main thread | Tokyo zoom in: frames per second | 54.1 fps | 52.7–55.5 | 2 |
| Dense labels | This library, main thread | Tokyo zoom in: 90th percentile frame gap | 22.0 ms | 21.0–23.0 | 2 |
| Dense labels | This library, main thread | Tokyo zoom in: worst frame gap | 111 ms | 94–128 | 2 |
| Dense labels | This library, main thread | Tokyo pitch sweep: frames per second | 58.9 fps | 58.7–59.1 | 2 |
| Dense labels | This library, main thread | Tokyo pitch sweep: 90th percentile frame gap | 21.0 ms | 21.0–21.0 | 2 |
| Dense labels | This library, main thread | Tokyo pitch sweep: worst frame gap | 37 ms | 35–39 | 2 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: frames per second | 56.3 fps | 54.0–58.6 | 2 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: 90th percentile frame gap | 24.0 ms | 21.0–27.0 | 2 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: worst frame gap | 57 ms | 49–64 | 2 |
| Dense labels | This library, worker | Cairo pan: frames per second | 57.1 fps | 56.9–57.3 | 2 |
| Dense labels | This library, worker | Cairo pan: 90th percentile frame gap | 22.5 ms | 22.0–23.0 | 2 |
| Dense labels | This library, worker | Cairo pan: worst frame gap | 65 ms | 58–71 | 2 |
| Dense labels | This library, worker | Cairo turn: frames per second | 56.1 fps | 55.1–57.1 | 2 |
| Dense labels | This library, worker | Cairo turn: 90th percentile frame gap | 23.0 ms | 22.0–24.0 | 2 |
| Dense labels | This library, worker | Cairo turn: worst frame gap | 46 ms | 44–48 | 2 |
| Dense labels | This library, worker | Tokyo zoom in: frames per second | 45.7 fps | 41.7–49.6 | 2 |
| Dense labels | This library, worker | Tokyo zoom in: 90th percentile frame gap | 32.0 ms | 27.0–37.0 | 2 |
| Dense labels | This library, worker | Tokyo zoom in: worst frame gap | 124 ms | 58–189 | 2 |
| Dense labels | This library, worker | Tokyo pitch sweep: frames per second | 47.3 fps | 42.7–51.9 | 2 |
| Dense labels | This library, worker | Tokyo pitch sweep: 90th percentile frame gap | 23.5 ms | 22.0–25.0 | 2 |
| Dense labels | This library, worker | Tokyo pitch sweep: worst frame gap | 304 ms | 68–539 | 2 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: frames per second | 52.8 fps | 52.7–52.9 | 2 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: 90th percentile frame gap | 23.5 ms | 23.0–24.0 | 2 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: worst frame gap | 78 ms | 63–92 | 2 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 59.4 fps | 59.2–59.7 | 2 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 16.5 ms | 16.0–17.0 | 2 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 20.0 ms | 20.0–20.0 | 2 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 39 ms | 36–42 | 2 |
| Camera | MapLibre GL JS | Pan: frames per second | 51.3 fps | 50.5–52.2 | 2 |
| Camera | MapLibre GL JS | Pan: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 26.5 ms | 26.0–27.0 | 2 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 122 ms | 94–149 | 2 |
| Camera | MapLibre GL JS | Rotation: frames per second | 60.0 fps | 59.9–60.0 | 2 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 20.5 ms | 20.0–21.0 | 2 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 25 ms | 23–26 | 2 |
| Camera | MapLibre GL JS | Zoom: frames per second | 51.7 fps | 50.4–53.0 | 2 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 21.0 ms | 20.0–22.0 | 2 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 165 ms | 148–181 | 2 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera | This library, main thread | Static repaint: frames per second | 59.8 fps | 59.7–59.8 | 2 |
| Camera | This library, main thread | Static repaint: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 19.0 ms | 19.0–19.0 | 2 |
| Camera | This library, main thread | Static repaint: worst frame gap | 41 ms | 26–55 | 2 |
| Camera | This library, main thread | Pan: frames per second | 56.5 fps | 56.3–56.7 | 2 |
| Camera | This library, main thread | Pan: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Camera | This library, main thread | Pan: worst frame gap | 84 ms | 79–89 | 2 |
| Camera | This library, main thread | Rotation: frames per second | 60.1 fps | 60.0–60.2 | 2 |
| Camera | This library, main thread | Rotation: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 20.0 ms | 19.0–21.0 | 2 |
| Camera | This library, main thread | Rotation: worst frame gap | 23 ms | 21–25 | 2 |
| Camera | This library, main thread | Zoom: frames per second | 57.7 fps | 57.1–58.4 | 2 |
| Camera | This library, main thread | Zoom: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 20.0 ms | 19.0–21.0 | 2 |
| Camera | This library, main thread | Zoom: worst frame gap | 72 ms | 67–76 | 2 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera | This library, worker | Static repaint: frames per second | 55.3 fps | 54.1–56.6 | 2 |
| Camera | This library, worker | Static repaint: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 20.0 ms | 20.0–20.0 | 2 |
| Camera | This library, worker | Static repaint: worst frame gap | 143 ms | 112–174 | 2 |
| Camera | This library, worker | Pan: frames per second | 56.4 fps | 54.6–58.3 | 2 |
| Camera | This library, worker | Pan: median frame gap | 17.5 ms | 17.0–18.0 | 2 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 23.0 ms | 22.0–24.0 | 2 |
| Camera | This library, worker | Pan: worst frame gap | 32 ms | 25–39 | 2 |
| Camera | This library, worker | Rotation: frames per second | 54.7 fps | 52.5–56.8 | 2 |
| Camera | This library, worker | Rotation: median frame gap | 18.5 ms | 18.0–19.0 | 2 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 23.0 ms | 22.0–24.0 | 2 |
| Camera | This library, worker | Rotation: worst frame gap | 30 ms | 26–33 | 2 |
| Camera | This library, worker | Zoom: frames per second | 53.6 fps | 51.4–55.9 | 2 |
| Camera | This library, worker | Zoom: median frame gap | 18.5 ms | 18.0–19.0 | 2 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 22.5 ms | 22.0–23.0 | 2 |
| Camera | This library, worker | Zoom: worst frame gap | 71 ms | 59–83 | 2 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 56.9 fps | 56.3–57.6 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 20.0 ms | 20.0–20.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 109 ms | 99–119 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 55.4 fps | 53.2–57.5 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 21.5 ms | 21.0–22.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 73 ms | 43–102 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 60.1 fps | 60.1–60.1 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 16.5 ms | 16.0–17.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 20.0 ms | 19.0–21.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 25 ms | 22–28 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 51.8 fps | 49.8–53.8 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 23.0 ms | 22.0–24.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 110 ms | 99–121 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 59.9 fps | 59.8–60.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 25 ms | 22–27 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 59.5 fps | 58.8–60.1 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 16.5 ms | 16.0–17.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 20.0 ms | 20.0–20.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 40 ms | 28–52 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 60.1 fps | 60.1–60.1 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 16.8 ms | 16.5–17.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 20.0 ms | 20.0–20.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 24 ms | 24–24 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 58.0 fps | 57.7–58.3 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 20.5 ms | 20.0–21.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 66 ms | 55–76 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 59.7 fps | 59.1–60.3 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 16.5 ms | 16.0–17.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 29 ms | 22–35 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 54.6 fps | 53.9–55.3 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 18.0 ms | 18.0–18.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 24.5 ms | 24.0–25.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 42 ms | 36–47 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 54.8 fps | 54.7–54.8 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 18.0 ms | 18.0–18.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 23.5 ms | 23.0–24.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 34 ms | 27–40 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 50.8 fps | 50.2–51.4 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 19.0 ms | 19.0–19.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 24.0 ms | 24.0–24.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 74 ms | 42–106 | 2 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 58.8 fps | 58.6–59.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 16.5 ms | 16.0–17.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 50 ms | 40–59 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 55.3 fps | 53.7–56.8 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 16.5 ms | 16.0–17.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 21.5 ms | 21.0–22.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 98 ms | 90–105 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 60.1 fps | 60.1–60.2 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 19.0 ms | 19.0–19.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 23 ms | 22–23 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 53.9 fps | 53.3–54.6 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 20.5 ms | 20.0–21.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 115 ms | 99–130 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 59.9 fps | 59.8–59.9 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 23 ms | 22–24 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 58.7 fps | 58.0–59.4 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 16.0 ms | 16.0–16.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 66 ms | 51–81 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 60.0 fps | 59.9–60.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 20.0 ms | 20.0–20.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 24 ms | 24–24 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 57.5 fps | 55.0–60.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 58 ms | 25–90 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 59.4 fps | 59.2–59.6 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 20.0 ms | 20.0–20.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 35 ms | 32–38 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 54.2 fps | 52.1–56.3 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 18.0 ms | 18.0–18.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 24.0 ms | 22.0–26.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 49 ms | 30–67 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 55.3 fps | 55.0–55.6 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 18.0 ms | 18.0–18.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 22.5 ms | 22.0–23.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 41 ms | 40–42 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 52.2 fps | 47.5–57.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 18.0 ms | 17.0–19.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 26.0 ms | 20.0–32.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 58 ms | 45–71 | 2 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| 1,000 markers | MapLibre GL JS | Add the markers | 89 ms | 66–111 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 41.2 fps | 40.4–42.0 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 32.0 ms | 32.0–32.0 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 173 ms | 168–177 | 2 |
| 1,000 markers | This library, main thread | Add the markers | 4 ms | 4–4 | 2 |
| 1,000 markers | This library, main thread | Pan: frames per second | 58.0 fps | 57.3–58.7 | 2 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 63 ms | 54–71 | 2 |
| 1,000 markers | This library, worker | Add the markers | 1 ms | 0–2 | 2 |
| 1,000 markers | This library, worker | Pan: frames per second | 54.8 fps | 53.9–55.7 | 2 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 22.5 ms | 22.0–23.0 | 2 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 42 ms | 37–47 | 2 |
| 10,000 markers | MapLibre GL JS | Add the markers | 593 ms | 561–624 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 4.6 fps | 3.6–5.5 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 375.5 ms | 230.0–521.0 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 473 ms | 339–607 | 2 |
| 10,000 markers | This library, main thread | Add the markers | 5 ms | 3–7 | 2 |
| 10,000 markers | This library, main thread | Pan: frames per second | 59.0 fps | 58.7–59.3 | 2 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 20.0 ms | 20.0–20.0 | 2 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 69 ms | 62–75 | 2 |
| 10,000 markers | This library, worker | Add the markers | 2 ms | 2–2 | 2 |
| 10,000 markers | This library, worker | Pan: frames per second | 56.7 fps | 55.5–57.8 | 2 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 22.5 ms | 22.0–23.0 | 2 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 34 ms | 30–37 | 2 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 281 ms | 181–380 | 2 |
| GeoJSON setData | MapLibre GL JS | Rate of updates: pictures with new data per second (not dropped frames) | 31.8 /s | 28.6–34.9 | 2 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 51.9 /s | 50.8–52.9 | 2 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 85 ms | 74–96 | 2 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 87 ms | 85–89 | 2 |
| GeoJSON setData | This library, main thread | addSource to idle | 225 ms | 138–311 | 2 |
| GeoJSON setData | This library, main thread | Rate of updates: pictures with new data per second (not dropped frames) | 51.5 /s | 49.5–53.4 | 2 |
| GeoJSON setData | This library, main thread | setData calls per second | 56.0 /s | 54.2–57.9 | 2 |
| GeoJSON setData | This library, main thread | Worst frame gap | 74 ms | 74–74 | 2 |
| GeoJSON setData | This library, main thread | Last setData to idle | 72 ms | 57–86 | 2 |
| GeoJSON setData | This library, worker | addSource to idle | 214 ms | 187–240 | 2 |
| GeoJSON setData | This library, worker | Rate of updates: pictures with new data per second (not dropped frames) | 56.2 /s | 55.9–56.5 | 2 |
| GeoJSON setData | This library, worker | setData calls per second | 55.8 /s | 55.0–56.7 | 2 |
| GeoJSON setData | This library, worker | Worst frame gap | 60 ms | 56–63 | 2 |
| GeoJSON setData | This library, worker | Last setData to idle | 75 ms | 72–78 | 2 |
| Live trails | This library, main thread | With trails: time of a frame (frameMs of the stats event) | 4.6 ms | 4.1–5.0 | 2 |
| Live trails | This library, main thread | With trails: worst frame gap in the 400 ms after a new position | 73 ms | 53–93 | 2 |
| Live trails | This library, main thread | Without trails: time of a frame (frameMs of the stats event) | 4.0 ms | 3.9–4.2 | 2 |
| Live trails | This library, main thread | Without trails: worst frame gap in the 400 ms after a new position | 36 ms | 32–40 | 2 |
| Live trails | This library, worker | With trails: time of a frame (frameMs of the stats event) | 5.1 ms | 4.4–5.8 | 2 |
| Live trails | This library, worker | With trails: worst frame gap in the 400 ms after a new position | 49 ms | 45–53 | 2 |
| Live trails | This library, worker | Without trails: time of a frame (frameMs of the stats event) | 2.6 ms |  | 1 |
| Live trails | This library, worker | Without trails: worst frame gap in the 400 ms after a new position | 31 ms | 29–32 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 1969 ms | 1969–1969 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 2.0 ms | 1.0–3.0 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 323 ms | 315–331 | 2 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 502 ms | 492–511 | 2 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 36 ms | 30–42 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 1982 ms | 1947–2016 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 0.5 ms | 0.0–1.0 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 315 ms | 315–315 | 2 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 492 ms | 480–503 | 2 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 13 ms | 11–14 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 1968 ms | 1963–1972 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 1.0 ms | 1.0–1.0 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 330 ms | 327–333 | 2 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 496 ms | 488–503 | 2 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 32 ms | 30–33 | 2 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 658 ms | 635–681 | 2 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 8386 ms | 8340–8432 | 2 |
| Images | MapLibre GL JS | Frames per second during the updates | 59.6 fps | 59.3–60.0 | 2 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 58 ms | 24–92 | 2 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 0.5 ms | 0.0–1.0 | 2 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 21 ms | 15–26 | 2 |
| Images | This library, main thread | addImage and the icon layer: to idle | 261 ms | 252–270 | 2 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 8357 ms | 8333–8380 | 2 |
| Images | This library, main thread | Frames per second during the updates | 59.8 fps | 59.7–60.0 | 2 |
| Images | This library, main thread | Worst frame gap during the updates | 43 ms | 24–62 | 2 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 1.5 ms | 1.0–2.0 | 2 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 17 ms | 15–18 | 2 |
| Images | This library, worker | addImage and the icon layer: to idle | 283 ms | 280–285 | 2 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 8332 ms | 8327–8337 | 2 |
| Images | This library, worker | Frames per second during the updates | 58.9 fps | 58.9–59.0 | 2 |
| Images | This library, worker | Worst frame gap during the updates | 40 ms | 39–40 | 2 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 1.5 ms | 1.0–2.0 | 2 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 16 ms | 12–19 | 2 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 900 ms | 836–965 | 2 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 7.8 ms | 6.5–9.0 | 2 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -2 | -2–-2 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 1404 ms | 1317–1491 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 57.0 fps | 56.2–57.8 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 94 ms | 60–127 | 2 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 517 ms | 510–524 | 2 |
| Lifecycle | This library, main thread | remove(), median of 8 | 8.0 ms | 7.5–8.5 | 2 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 | 0–0 | 2 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 1046 ms | 973–1118 | 2 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 58.4 fps | 58.0–58.8 | 2 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 93 ms | 92–93 | 2 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 524 ms | 522–527 | 2 |
| Lifecycle | This library, worker | remove(), median of 8 | 1.0 ms | 1.0–1.0 | 2 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -2 | -2–-2 | 2 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 1394 ms | 1345–1443 | 2 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 51.7 fps | 51.0–52.4 | 2 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 106 ms | 100–112 | 2 |
| Cold start | MapLibre GL JS | First tile request | 557 ms |  | 1 |
| Cold start | MapLibre GL JS | First frame | 414 ms |  | 1 |
| Cold start | MapLibre GL JS | Idle | 1536 ms |  | 1 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 9 |  | 1 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 0 |  | 1 |
| Cold start | This library, main thread | First tile request | 478 ms |  | 1 |
| Cold start | This library, main thread | First frame | 503 ms |  | 1 |
| Cold start | This library, main thread | Idle | 1345 ms |  | 1 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 26 |  | 1 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 0 |  | 1 |
| Cold start | This library, worker | First tile request | 500 ms |  | 1 |
| Cold start | This library, worker | First frame | 534 ms |  | 1 |
| Cold start | This library, worker | Idle | 1257 ms |  | 1 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 17 |  | 1 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 0 |  | 1 |

Errors: bench: the cold start stopped after 3 loads, at the deadline of 15 min
