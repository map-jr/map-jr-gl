### darwin-chromium (chromium 159.0.8154.6)

darwin 25.6.0 arm64, Apple M1 (Virtual)

GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version) · secure context: yes · screen pixel ratio 1 · map-jr-gl 0.15.0, commit unknown · MapLibre GL JS 6.21.0 · AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/159.0.8154.6 Safari/537.36

Runs of the page: 1 in 9.3 min.

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 2052 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 488 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 2040 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 711 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 141 ms |  | 1 |
| Load to idle | This library, main thread | load event | 711 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 389 ms |  | 1 |
| Load to idle | This library, worker | First frame | 86 ms |  | 1 |
| Load to idle | This library, worker | load event | 389 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 2229 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 36.3 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 24.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 58.3 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 85 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 831 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 35.6 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 26.3 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 52.8 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 79 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 558 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 29.1 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 33.2 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 67.4 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 84 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 958 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 32.8 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 25.3 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 60.4 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 83 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 1113 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 33.9 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 24.6 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 59.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 82 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 659 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 25.8 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 35.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 76.2 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 97 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 2227 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 34.0 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 24.7 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 59.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 85 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 945 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 31.6 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 27.1 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 68.5 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 91 ms |  | 1 |
| Globe | This library, worker | Load to idle | 462 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 22.8 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 35.5 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 78.7 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 530 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: frames per second | 30.2 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: 90th percentile frame gap | 66.3 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: worst frame gap | 87 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: frames per second | 32.4 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: 90th percentile frame gap | 69.3 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: worst frame gap | 85 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: frames per second | 29.4 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: 90th percentile frame gap | 66.4 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: worst frame gap | 112 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: frames per second | 33.3 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: 90th percentile frame gap | 68.7 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: worst frame gap | 93 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: frames per second | 40.3 fps |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: 90th percentile frame gap | 54.7 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: worst frame gap | 74 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: frames per second | 28.5 fps |  | 1 |
| Dense labels | This library, main thread | Cairo pan: 90th percentile frame gap | 68.3 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: worst frame gap | 89 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: frames per second | 31.8 fps |  | 1 |
| Dense labels | This library, main thread | Cairo turn: 90th percentile frame gap | 65.4 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: worst frame gap | 118 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: frames per second | 34.8 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: 90th percentile frame gap | 59.9 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: worst frame gap | 110 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: frames per second | 35.8 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: 90th percentile frame gap | 62.6 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: worst frame gap | 79 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: frames per second | 40.9 fps |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: 90th percentile frame gap | 43.8 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: worst frame gap | 75 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: frames per second | 15.0 fps |  | 1 |
| Dense labels | This library, worker | Cairo pan: 90th percentile frame gap | 126.6 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: worst frame gap | 153 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: frames per second | 19.1 fps |  | 1 |
| Dense labels | This library, worker | Cairo turn: 90th percentile frame gap | 104.8 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: worst frame gap | 116 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: frames per second | 25.8 fps |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: 90th percentile frame gap | 87.7 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: worst frame gap | 145 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: frames per second | 19.3 fps |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: 90th percentile frame gap | 117.0 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: worst frame gap | 142 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: frames per second | 18.0 fps |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: 90th percentile frame gap | 124.1 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: worst frame gap | 159 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 23.1 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 27.3 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 112.5 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 144 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 24.1 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 25.7 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 102.1 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 117 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 25.4 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 21.4 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 97.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 136 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 22.0 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 26.5 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 109.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 151 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 16.9 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 52.2 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 119.3 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 143 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 20.0 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 46.3 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 108.2 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 162 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 17.3 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 55.6 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 110.7 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 136 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 16.0 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 57.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 138.9 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 149 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 15.6 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 57.4 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 127.7 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 149 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 18.0 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 48.0 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 122.8 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 144 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 13.3 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 97.4 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 128.5 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 152 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 28.7 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 20.9 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 94.8 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 149 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 29.4 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 23.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 98.3 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 120 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 25.0 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 36.3 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 88.4 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 138 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 23.3 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 28.4 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 102.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 122 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 21.6 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 44.6 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 85.8 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 156 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 21.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 25.6 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 123.4 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 159 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 16.7 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 51.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 116.7 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 135 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 17.6 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 47.1 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 110.3 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 156 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 21.7 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 25.8 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 108.6 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 129 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 15.6 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 40.9 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 141.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 171 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 21.5 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 30.3 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 109.7 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 151 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 15.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 57.6 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 140.4 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 154 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 16.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 48.2 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 134.9 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 157 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 19.1 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 40.8 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 118.9 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 144 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 18.9 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 43.8 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 111.9 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 131 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 18.5 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 36.3 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 114.6 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 128 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 29.0 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 21.1 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 84.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 142 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 15.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 55.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 123.4 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 159 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 20.2 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 45.1 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 100.9 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 118 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 20.4 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 38.1 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 108.2 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 138 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 29.5 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 21.6 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 85.9 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 112 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 17.3 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 59.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 106.6 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 159 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 20.8 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 29.1 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 120.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 174 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 15.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 55.1 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 135.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 155 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 15.5 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 54.1 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 136.9 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 158 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 43 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 10.4 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 139.7 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 408 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 4 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 19.2 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 111.1 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 131 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 1 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 21.2 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 117.8 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 190 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 614 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 0.8 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 1607.1 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 1607 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 3 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 24.9 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 102.5 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 128 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 1 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 18.6 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 136.4 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 160 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 363 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Frames per second during the updates | 20.0 fps |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 26.3 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 150 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 192 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 153 ms |  | 1 |
| GeoJSON setData | This library, main thread | Frames per second during the updates | 17.4 fps |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 18.8 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 133 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 5 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 274 ms |  | 1 |
| GeoJSON setData | This library, worker | Frames per second during the updates | 15.5 fps |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 21.7 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 204 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 180 ms |  | 1 |
| Live trails | This library, main thread | With trails: time of a frame (frameMs of the stats event) | 11.2 ms |  | 1 |
| Live trails | This library, main thread | With trails: worst frame gap in the 400 ms after a new position | 120 ms |  | 1 |
| Live trails | This library, main thread | Without trails: time of a frame (frameMs of the stats event) | 6.8 ms |  | 1 |
| Live trails | This library, main thread | Without trails: worst frame gap in the 400 ms after a new position | 131 ms |  | 1 |
| Live trails | This library, worker | With trails: time of a frame (frameMs of the stats event) | 13.0 ms |  | 1 |
| Live trails | This library, worker | With trails: worst frame gap in the 400 ms after a new position | 156 ms |  | 1 |
| Live trails | This library, worker | Without trails: time of a frame (frameMs of the stats event) | 6.1 ms |  | 1 |
| Live trails | This library, worker | Without trails: worst frame gap in the 400 ms after a new position | 148 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 4814 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 3.3 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 373 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 1458 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 119 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 5551 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 0.7 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 356 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 1595 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 29 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 5158 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 0.5 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 323 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 1150 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 88 ms |  | 1 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 714 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 21883 ms |  | 1 |
| Images | MapLibre GL JS | Frames per second during the updates | 22.8 fps |  | 1 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 158 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 1.1 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 15 ms |  | 1 |
| Images | This library, main thread | addImage and the icon layer: to idle | 331 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 12643 ms |  | 1 |
| Images | This library, main thread | Frames per second during the updates | 39.8 fps |  | 1 |
| Images | This library, main thread | Worst frame gap during the updates | 142 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 1.3 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 9 ms |  | 1 |
| Images | This library, worker | addImage and the icon layer: to idle | 330 ms |  | 1 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 29367 ms |  | 1 |
| Images | This library, worker | Frames per second during the updates | 15.7 fps |  | 1 |
| Images | This library, worker | Worst frame gap during the updates | 172 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 2.4 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 84 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 859 ms |  | 1 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 56.8 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -1 |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 1499 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 25.3 fps |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 147 ms |  | 1 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 474 ms |  | 1 |
| Lifecycle | This library, main thread | remove(), median of 8 | 25.7 ms |  | 1 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 |  | 1 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 1500 ms |  | 1 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 20.6 fps |  | 1 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 146 ms |  | 1 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 444 ms |  | 1 |
| Lifecycle | This library, worker | remove(), median of 8 | 0.3 ms |  | 1 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -1 |  | 1 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 1194 ms |  | 1 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 19.2 fps |  | 1 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 164 ms |  | 1 |
| Cold start | MapLibre GL JS | First tile request | 544 ms | 531–632 | 5 |
| Cold start | MapLibre GL JS | First frame | 415 ms | 403–524 | 5 |
| Cold start | MapLibre GL JS | Idle | 1452 ms | 1440–1486 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 7 | 7–7 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, main thread | First tile request | 528 ms | 511–562 | 5 |
| Cold start | This library, main thread | First frame | 551 ms | 528–599 | 5 |
| Cold start | This library, main thread | Idle | 1310 ms | 1124–1519 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 29 | 29–29 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, worker | First tile request | 543 ms | 521–579 | 5 |
| Cold start | This library, worker | First frame | 564 ms | 542–605 | 5 |
| Cold start | This library, worker | Idle | 1181 ms | 1103–1286 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 14 | 14–14 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
