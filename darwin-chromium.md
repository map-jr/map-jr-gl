### darwin-chromium (chromium 159.0.8154.6)

darwin 25.6.0 arm64, Apple M2 Pro (Virtual)

GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version) · secure context: yes · screen pixel ratio 1 · map-jr-gl 6.23.1, commit unknown · MapLibre GL JS 6.23.1 · AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/159.0.8154.6 Safari/537.36

Runs of the page: 1 in 9 min.

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 1008 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 102 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 948 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 348 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 68 ms |  | 1 |
| Load to idle | This library, main thread | load event | 348 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 302 ms |  | 1 |
| Load to idle | This library, worker | First frame | 49 ms |  | 1 |
| Load to idle | This library, worker | load event | 302 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 1246 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 32.8 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 25.1 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 62.9 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 88 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 560 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 25.6 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 38.5 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 73.6 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 89 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 535 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 32.7 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 23.5 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 64.8 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 89 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 528 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 27.4 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 29.9 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 76.8 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 93 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 453 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 28.6 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 29.6 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 72.1 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 91 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 390 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 28.5 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 25.9 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 74.4 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 96 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 1208 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 28.0 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 31.4 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 72.8 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 95 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 528 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 36.6 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 23.7 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 53.4 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 84 ms |  | 1 |
| Globe | This library, worker | Load to idle | 536 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 28.0 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 33.0 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 69.1 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 91 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: frames per second | 32.5 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: 90th percentile frame gap | 67.7 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: worst frame gap | 90 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: frames per second | 30.3 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: 90th percentile frame gap | 61.1 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: worst frame gap | 90 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: frames per second | 28.8 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: 90th percentile frame gap | 69.5 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: worst frame gap | 100 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: frames per second | 31.2 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: 90th percentile frame gap | 77.9 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: worst frame gap | 93 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: frames per second | 30.2 fps |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: 90th percentile frame gap | 67.1 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: worst frame gap | 91 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: frames per second | 30.0 fps |  | 1 |
| Dense labels | This library, main thread | Cairo pan: 90th percentile frame gap | 63.2 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: worst frame gap | 79 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: frames per second | 34.2 fps |  | 1 |
| Dense labels | This library, main thread | Cairo turn: 90th percentile frame gap | 57.6 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: worst frame gap | 79 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: frames per second | 33.4 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: 90th percentile frame gap | 57.2 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: worst frame gap | 87 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: frames per second | 29.5 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: 90th percentile frame gap | 69.6 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: worst frame gap | 93 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: frames per second | 31.4 fps |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: 90th percentile frame gap | 67.7 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: worst frame gap | 85 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: frames per second | 20.2 fps |  | 1 |
| Dense labels | This library, worker | Cairo pan: 90th percentile frame gap | 117.3 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: worst frame gap | 156 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: frames per second | 16.4 fps |  | 1 |
| Dense labels | This library, worker | Cairo turn: 90th percentile frame gap | 117.8 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: worst frame gap | 139 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: frames per second | 14.2 fps |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: 90th percentile frame gap | 139.2 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: worst frame gap | 160 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: frames per second | 12.9 fps |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: 90th percentile frame gap | 140.7 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: worst frame gap | 155 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: frames per second | 22.6 fps |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: 90th percentile frame gap | 119.2 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: worst frame gap | 178 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 27.1 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 18.2 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 78.7 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 122 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 26.5 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 27.8 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 90.5 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 147 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 22.5 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 37.1 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 103.7 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 142 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 24.4 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 28.3 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 99.6 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 135 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 21.8 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 37.9 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 104.1 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 133 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 22.0 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 33.4 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 106.6 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 153 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 17.4 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 63.4 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 109.3 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 125 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 17.5 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 42.3 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 126.4 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 154 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 14.7 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 82.5 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 137.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 151 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 15.1 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 60.3 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 113.6 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 156 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 15.4 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 69.1 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 127.8 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 162 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 18.9 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 23.7 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 140.0 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 160 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 15.9 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 69.5 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 111.8 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 117 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 22.0 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 44.9 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 92.1 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 116 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 16.5 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 51.5 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 109.4 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 136 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 19.7 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 44.3 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 103.3 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 161 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 16.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 55.2 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 113.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 161 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 23.4 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 24.7 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 96.7 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 157 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 18.4 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 48.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 104.7 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 136 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 14.4 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 67.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 107.9 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 155 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 16.2 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 58.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 124.4 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 153 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 16.0 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 44.7 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 143.3 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 157 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 15.1 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 67.9 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 122.3 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 169 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 24.6 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 21.2 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 112.3 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 149 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 18.0 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 37.6 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 117.3 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 160 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 20.5 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 38.1 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 108.5 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 130 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 16.0 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 58.6 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 114.2 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 161 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 19.3 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 31.8 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 116.8 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 124 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 20.5 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 47.1 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 88.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 139 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 18.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 41.6 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 120.8 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 153 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 17.3 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 64.4 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 102.9 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 113 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 19.3 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 35.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 118.7 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 160 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 15.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 70.3 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 137.8 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 149 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 15.5 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 49.6 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 146.4 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 169 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 14.4 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 59.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 139.8 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 212 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 16.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 49.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 126.3 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 154 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 24 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 19.4 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 104.1 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 155 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 2 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 19.8 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 104.8 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 144 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 1 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 16.0 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 124.2 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 163 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 209 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 4.9 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 279.8 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 320 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 1 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 18.9 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 122.4 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 152 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 1 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 18.7 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 130.4 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 155 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 329 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Rate of updates: pictures with new data per second (not dropped frames) | 34.9 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 38.3 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 152 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 3 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 181 ms |  | 1 |
| GeoJSON setData | This library, main thread | Rate of updates: pictures with new data per second (not dropped frames) | 15.4 /s |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 17.1 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 158 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 1 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 107 ms |  | 1 |
| GeoJSON setData | This library, worker | Rate of updates: pictures with new data per second (not dropped frames) | 14.2 /s |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 15.8 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 134 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 61 ms |  | 1 |
| Live trails | This library, main thread | With trails: time of a frame (frameMs of the stats event) | 9.8 ms |  | 1 |
| Live trails | This library, main thread | With trails: worst frame gap in the 400 ms after a new position | 167 ms |  | 1 |
| Live trails | This library, main thread | Without trails: time of a frame (frameMs of the stats event) | 3.9 ms |  | 1 |
| Live trails | This library, main thread | Without trails: worst frame gap in the 400 ms after a new position | 155 ms |  | 1 |
| Live trails | This library, worker | With trails: time of a frame (frameMs of the stats event) | 5.0 ms |  | 1 |
| Live trails | This library, worker | With trails: worst frame gap in the 400 ms after a new position | 151 ms |  | 1 |
| Live trails | This library, worker | Without trails: time of a frame (frameMs of the stats event) | 1.6 ms |  | 1 |
| Live trails | This library, worker | Without trails: worst frame gap in the 400 ms after a new position | 153 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 4376 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 396 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 1730 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 185 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 4933 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 0.4 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 366 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 1569 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 28 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 5600 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 0.3 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 310 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 1706 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 13 ms |  | 1 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 755 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 25954 ms |  | 1 |
| Images | MapLibre GL JS | Frames per second during the updates | 19.3 fps |  | 1 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 165 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 0.9 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 33 ms |  | 1 |
| Images | This library, main thread | addImage and the icon layer: to idle | 363 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 24662 ms |  | 1 |
| Images | This library, main thread | Frames per second during the updates | 20.3 fps |  | 1 |
| Images | This library, main thread | Worst frame gap during the updates | 159 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 1.9 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 18 ms |  | 1 |
| Images | This library, worker | addImage and the icon layer: to idle | 468 ms |  | 1 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 30783 ms |  | 1 |
| Images | This library, worker | Frames per second during the updates | 16.0 fps |  | 1 |
| Images | This library, worker | Worst frame gap during the updates | 166 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 1.1 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 36 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 475 ms |  | 1 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 14.0 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -3 |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 845 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 20.0 fps |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 170 ms |  | 1 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 292 ms |  | 1 |
| Lifecycle | This library, main thread | remove(), median of 8 | 60.3 ms |  | 1 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 |  | 1 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 479 ms |  | 1 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 27.0 fps |  | 1 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 145 ms |  | 1 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 389 ms |  | 1 |
| Lifecycle | This library, worker | remove(), median of 8 | 0.3 ms |  | 1 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -3 |  | 1 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 538 ms |  | 1 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 17.3 fps |  | 1 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 158 ms |  | 1 |
| Cold start | MapLibre GL JS | First tile request | 473 ms | 452–525 | 5 |
| Cold start | MapLibre GL JS | First frame | 357 ms | 340–409 | 5 |
| Cold start | MapLibre GL JS | Idle | 1100 ms | 990–1126 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 7 | 7–7 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, main thread | First tile request | 491 ms | 471–502 | 5 |
| Cold start | This library, main thread | First frame | 505 ms | 483–513 | 5 |
| Cold start | This library, main thread | Idle | 941 ms | 923–1042 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 26 | 26–26 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, worker | First tile request | 479 ms | 445–494 | 5 |
| Cold start | This library, worker | First frame | 490 ms | 458–504 | 5 |
| Cold start | This library, worker | Idle | 929 ms | 864–949 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 17 | 17–17 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
