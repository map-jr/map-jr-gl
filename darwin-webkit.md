### darwin-webkit (webkit 27.2)

darwin 25.6.0 arm64, Apple M1 (Virtual)

GPU: Apple GPU · secure context: yes · screen pixel ratio 1 · map-jr-gl 0.15.0, commit unknown · MapLibre GL JS 6.21.0 · AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Safari/605.1.15

Runs of the page: 1 in 8.4 min.

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 2588 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 227 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 2489 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 880 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 189 ms |  | 1 |
| Load to idle | This library, main thread | load event | 880 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 585 ms |  | 1 |
| Load to idle | This library, worker | First frame | 173 ms |  | 1 |
| Load to idle | This library, worker | load event | 585 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 3179 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 53.9 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 17.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 25.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 61 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 1795 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 53.8 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 17.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 26.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 89 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 1419 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 48.4 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 18.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 35.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 59 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 1713 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 39.9 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 18.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 54.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 167 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 1321 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 56.4 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 17.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 23.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 78 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 943 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 48.9 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 18.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 31.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 106 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 4117 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 59.0 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 17.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 20.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 57 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 1288 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 59.7 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 17.0 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 20.0 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 45 ms |  | 1 |
| Globe | This library, worker | Load to idle | 727 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 59.2 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 17.0 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 22.0 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 36 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: frames per second | 43.7 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: 90th percentile frame gap | 30.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: worst frame gap | 226 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: frames per second | 55.8 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: 90th percentile frame gap | 24.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: worst frame gap | 54 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: frames per second | 34.7 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: 90th percentile frame gap | 50.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: worst frame gap | 297 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: frames per second | 52.2 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: 90th percentile frame gap | 29.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: worst frame gap | 63 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: frames per second | 36.4 fps |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: 90th percentile frame gap | 46.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: worst frame gap | 269 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: frames per second | 50.6 fps |  | 1 |
| Dense labels | This library, main thread | Cairo pan: 90th percentile frame gap | 23.0 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: worst frame gap | 296 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: frames per second | 56.7 fps |  | 1 |
| Dense labels | This library, main thread | Cairo turn: 90th percentile frame gap | 21.0 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: worst frame gap | 60 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: frames per second | 53.2 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: 90th percentile frame gap | 26.0 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: worst frame gap | 65 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: frames per second | 55.4 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: 90th percentile frame gap | 20.0 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: worst frame gap | 80 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: frames per second | 54.8 fps |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: 90th percentile frame gap | 25.0 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: worst frame gap | 90 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: frames per second | 54.3 fps |  | 1 |
| Dense labels | This library, worker | Cairo pan: 90th percentile frame gap | 25.0 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: worst frame gap | 61 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: frames per second | 32.5 fps |  | 1 |
| Dense labels | This library, worker | Cairo turn: 90th percentile frame gap | 23.0 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: worst frame gap | 1075 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: frames per second | 57.0 fps |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: 90th percentile frame gap | 21.0 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: worst frame gap | 65 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: frames per second | 54.3 fps |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: 90th percentile frame gap | 25.0 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: worst frame gap | 67 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: frames per second | 45.0 fps |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: 90th percentile frame gap | 41.0 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: worst frame gap | 105 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 59.4 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 17.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 19.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 39 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 54.6 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 17.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 21.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 70 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 57.1 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 17.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 20.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 60 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 47.4 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 17.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 21.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 192 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 59.8 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 17.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 19.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 48 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 60.0 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 17.0 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 19.0 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 27 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 60.0 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 17.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 20.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 24 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 50.8 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 17.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 20.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 180 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 54.5 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 17.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 28.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 41 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 52.8 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 17.0 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 25.0 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 74 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 54.8 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 17.0 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 25.0 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 53 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 53.5 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 17.0 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 25.0 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 98 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 48.2 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 16.5 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 27.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 169 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 55.7 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 19.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 100 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 59.9 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 20.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 29 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 48.7 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 26.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 154 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 59.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 19.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 25 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 57.1 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 20.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 60 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 58.7 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 20.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 62 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 56.2 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 19.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 96 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 57.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 23.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 35 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 54.7 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 18.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 23.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 34 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 57.1 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 22.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 33 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 55.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 24.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 69 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 57.8 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 19.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 102 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 50.4 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 25.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 129 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 60.0 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 20.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 26 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 47.1 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 20.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 196 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 59.9 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 19.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 22 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 54.2 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 22.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 92 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 60.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 19.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 24 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 56.7 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 20.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 95 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 57.7 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 16.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 23.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 39 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 43.3 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 21.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 35.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 77 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 40.8 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 23.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 38.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 99 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 47.1 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 20.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 33.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 71 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 88 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 47.4 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 30.0 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 125 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 9 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 57.8 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 18.0 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 68 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 0 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 55.0 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 22.0 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 33 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 841 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 2.7 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 707.0 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 707 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 2 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 58.2 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 19.0 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 93 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 2 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 54.6 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 23.0 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 68 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 554 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Frames per second during the updates | 20.9 fps |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 46.3 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 76 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 94 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 186 ms |  | 1 |
| GeoJSON setData | This library, main thread | Frames per second during the updates | 26.7 fps |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 29.2 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 492 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 133 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 220 ms |  | 1 |
| GeoJSON setData | This library, worker | Frames per second during the updates | 52.8 fps |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 51.7 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 117 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 112 ms |  | 1 |
| Live trails | This library, main thread | With trails: time of a frame (frameMs of the stats event) | 7.1 ms |  | 1 |
| Live trails | This library, main thread | With trails: worst frame gap in the 400 ms after a new position | 94 ms |  | 1 |
| Live trails | This library, main thread | Without trails: time of a frame (frameMs of the stats event) | 3.3 ms |  | 1 |
| Live trails | This library, main thread | Without trails: worst frame gap in the 400 ms after a new position | 35 ms |  | 1 |
| Live trails | This library, worker | With trails: time of a frame (frameMs of the stats event) | 5.7 ms |  | 1 |
| Live trails | This library, worker | With trails: worst frame gap in the 400 ms after a new position | 41 ms |  | 1 |
| Live trails | This library, worker | Without trails: time of a frame (frameMs of the stats event) | 2.9 ms |  | 1 |
| Live trails | This library, worker | Without trails: worst frame gap in the 400 ms after a new position | 29 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 1980 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 0.0 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 338 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 509 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 31 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 1973 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 0.0 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 303 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 510 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 8 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 1968 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 0.0 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 316 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 545 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 30 ms |  | 1 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 664 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 8367 ms |  | 1 |
| Images | MapLibre GL JS | Frames per second during the updates | 59.8 fps |  | 1 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 41 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 0.0 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 8 ms |  | 1 |
| Images | This library, main thread | addImage and the icon layer: to idle | 279 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 8352 ms |  | 1 |
| Images | This library, main thread | Frames per second during the updates | 59.9 fps |  | 1 |
| Images | This library, main thread | Worst frame gap during the updates | 45 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 1.0 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 17 ms |  | 1 |
| Images | This library, worker | addImage and the icon layer: to idle | 290 ms |  | 1 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 8351 ms |  | 1 |
| Images | This library, worker | Frames per second during the updates | 59.6 fps |  | 1 |
| Images | This library, worker | Worst frame gap during the updates | 37 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 2.0 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 18 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 760 ms |  | 1 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 5.0 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 1437 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 58.5 fps |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 49 ms |  | 1 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 481 ms |  | 1 |
| Lifecycle | This library, main thread | remove(), median of 8 | 10.0 ms |  | 1 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 |  | 1 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 833 ms |  | 1 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 59.0 fps |  | 1 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 85 ms |  | 1 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 387 ms |  | 1 |
| Lifecycle | This library, worker | remove(), median of 8 | 0.5 ms |  | 1 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 910 ms |  | 1 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 55.7 fps |  | 1 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 75 ms |  | 1 |
| Cold start | MapLibre GL JS | First tile request | 507 ms | 493–539 | 5 |
| Cold start | MapLibre GL JS | First frame | 364 ms | 347–382 | 5 |
| Cold start | MapLibre GL JS | Idle | 1470 ms | 1251–1554 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 9 | 9–9 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, main thread | First tile request | 475 ms | 442–498 | 5 |
| Cold start | This library, main thread | First frame | 495 ms | 459–520 | 5 |
| Cold start | This library, main thread | Idle | 1280 ms | 1140–1360 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 31 | 31–31 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, worker | First tile request | 500 ms | 447–516 | 5 |
| Cold start | This library, worker | First frame | 522 ms | 466–536 | 5 |
| Cold start | This library, worker | Idle | 1238 ms | 1120–1370 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 16 | 16–16 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
