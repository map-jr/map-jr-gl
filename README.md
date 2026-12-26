# Results in browsers

Commit a1cfb14e4696b3a24f9d7454664143380bd6435e, 2026-12-26T16:06Z. The workflow "Browsers" writes this branch.

## Behaviour tests

| System and browser | Pass | Fail |
|---|---|---|
| darwin-chromium-interact | 1434 | 4 |
| darwin-chromium-rest | 1377 | 2 |
| darwin-firefox-rest | 1270 | 16 |
| linux-chromium-interact | 1439 | 1 |
| linux-chromium-rest | 1379 | 0 |
| linux-firefox-interact | 1349 | 0 |
| linux-firefox-rest | 1284 | 2 |
| linux-webkit-interact | 1279 | 4 |
| linux-webkit-rest | 1248 | 3 |
| win32-chromium-interact | 1439 | 1 |
| win32-chromium-rest | 1374 | 5 |
| win32-firefox-interact | 1349 | 0 |
| win32-firefox-rest | 1283 | 3 |
| win32-webkit-interact | 1087 | 55 |
| win32-webkit-rest | 587 | 14 |

## Benchmarks

### darwin-chromium (chromium 159.0.8154.6)

darwin 25.6.0 arm64, Apple M1 (Virtual)

GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version) · secure context: yes · screen pixel ratio 1 · map-jr-gl 6.23.1, commit unknown · MapLibre GL JS 6.23.1 · AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/159.0.8154.6 Safari/537.36

Runs of the page: 1 in 9.5 min.

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 1882 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 445 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 1859 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 1746 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 324 ms |  | 1 |
| Load to idle | This library, main thread | load event | 1746 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 601 ms |  | 1 |
| Load to idle | This library, worker | First frame | 136 ms |  | 1 |
| Load to idle | This library, worker | load event | 601 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 2094 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 22.0 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 26.9 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 102.7 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 146 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 1031 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 23.2 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 27.2 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 100.1 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 144 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 759 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 20.1 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 49.1 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 102.9 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 131 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 962 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 20.9 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 37.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 104.4 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 149 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 678 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 22.5 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 30.1 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 102.4 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 146 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 634 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 19.0 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 41.3 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 106.4 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 149 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 2274 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 24.2 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 31.5 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 89.8 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 139 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 1193 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 20.6 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 34.8 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 109.2 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 143 ms |  | 1 |
| Globe | This library, worker | Load to idle | 810 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 15.6 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 67.3 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 115.7 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 139 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: frames per second | 27.4 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: 90th percentile frame gap | 98.5 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: worst frame gap | 151 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: frames per second | 24.8 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: 90th percentile frame gap | 105.9 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: worst frame gap | 132 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: frames per second | 9.2 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: 90th percentile frame gap | 361.3 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: worst frame gap | 519 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: frames per second | 32.9 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: 90th percentile frame gap | 61.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: worst frame gap | 159 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: frames per second | 21.3 fps |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: 90th percentile frame gap | 104.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: worst frame gap | 177 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: frames per second | 27.7 fps |  | 1 |
| Dense labels | This library, main thread | Cairo pan: 90th percentile frame gap | 95.5 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: worst frame gap | 141 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: frames per second | 25.9 fps |  | 1 |
| Dense labels | This library, main thread | Cairo turn: 90th percentile frame gap | 98.3 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: worst frame gap | 111 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: frames per second | 22.2 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: 90th percentile frame gap | 105.2 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: worst frame gap | 129 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: frames per second | 23.0 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: 90th percentile frame gap | 104.9 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: worst frame gap | 202 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: frames per second | 20.9 fps |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: 90th percentile frame gap | 112.1 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: worst frame gap | 147 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: frames per second | 17.3 fps |  | 1 |
| Dense labels | This library, worker | Cairo pan: 90th percentile frame gap | 119.6 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: worst frame gap | 152 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: frames per second | 15.0 fps |  | 1 |
| Dense labels | This library, worker | Cairo turn: 90th percentile frame gap | 115.8 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: worst frame gap | 134 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: frames per second | 18.2 fps |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: 90th percentile frame gap | 107.6 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: worst frame gap | 188 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: frames per second | 20.0 fps |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: 90th percentile frame gap | 121.4 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: worst frame gap | 159 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: frames per second | 17.2 fps |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: 90th percentile frame gap | 141.3 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: worst frame gap | 152 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 16.2 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 60.6 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 115.2 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 158 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 23.4 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 26.5 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 105.3 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 151 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 25.9 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 22.1 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 100.9 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 146 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 22.5 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 25.4 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 98.2 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 144 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 30.2 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 19.7 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 92.4 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 135 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 25.0 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 18.9 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 104.7 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 165 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 16.7 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 32.3 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 133.1 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 323 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 13.9 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 64.6 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 117.2 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 153 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 17.9 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 43.8 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 119.5 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 154 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 16.3 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 49.2 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 140.4 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 161 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 17.0 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 36.7 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 127.5 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 148 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 29.8 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 21.3 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 92.7 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 134 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 33.2 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 19.2 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 65.3 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 132 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 19.2 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 36.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 106.2 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 152 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 24.2 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 26.7 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 94.1 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 126 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 21.9 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 34.1 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 102.3 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 135 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 22.6 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 39.9 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 101.7 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 128 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 20.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 31.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 114.9 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 146 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 19.3 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 47.8 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 102.8 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 143 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 25.5 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 20.3 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 102.6 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 138 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 28.4 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 21.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 82.6 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 136 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 23.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 22.6 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 112.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 155 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 21.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 26.4 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 104.1 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 111 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 31.0 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 20.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 89.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 121 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 40.0 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 14.3 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 75.7 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 133 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 26.6 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 19.4 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 99.1 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 125 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 39.9 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 16.6 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 64.4 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 110 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 38.2 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 15.6 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 52.3 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 141 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 23.3 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 23.4 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 117.2 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 141 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 16.9 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 45.2 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 131.3 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 164 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 24.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 25.2 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 91.9 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 107 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 19.4 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 42.9 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 107.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 146 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 17.3 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 48.3 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 117.9 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 148 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 15.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 71.3 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 120.6 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 155 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 16.1 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 70.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 110.2 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 114 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 18.1 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 56.7 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 108.3 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 129 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 29 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 17.8 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 108.4 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 142 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 6 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 15.7 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 109.8 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 146 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 1 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 16.2 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 119.4 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 148 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 459 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 2.2 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 778.0 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 778 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 1 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 31.0 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 43.6 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 142 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 1 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 15.1 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 128.7 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 149 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 423 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Rate of updates: pictures with new data per second (not dropped frames) | 19.6 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 25.0 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 169 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 97 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 150 ms |  | 1 |
| GeoJSON setData | This library, main thread | Rate of updates: pictures with new data per second (not dropped frames) | 15.7 /s |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 20.0 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 154 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 3 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 223 ms |  | 1 |
| GeoJSON setData | This library, worker | Rate of updates: pictures with new data per second (not dropped frames) | 14.5 /s |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 18.8 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 150 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 37 ms |  | 1 |
| Live trails | This library, main thread | With trails: time of a frame (frameMs of the stats event) | 7.4 ms |  | 1 |
| Live trails | This library, main thread | With trails: worst frame gap in the 400 ms after a new position | 155 ms |  | 1 |
| Live trails | This library, main thread | Without trails: time of a frame (frameMs of the stats event) | 3.2 ms |  | 1 |
| Live trails | This library, main thread | Without trails: worst frame gap in the 400 ms after a new position | 145 ms |  | 1 |
| Live trails | This library, worker | With trails: time of a frame (frameMs of the stats event) | 7.2 ms |  | 1 |
| Live trails | This library, worker | With trails: worst frame gap in the 400 ms after a new position | 157 ms |  | 1 |
| Live trails | This library, worker | Without trails: time of a frame (frameMs of the stats event) | 3.8 ms |  | 1 |
| Live trails | This library, worker | Without trails: worst frame gap in the 400 ms after a new position | 151 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 4572 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 1.1 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 426 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 1429 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 129 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 5640 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 0.7 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 364 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 1454 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 7 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 4481 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 0.2 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 348 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 1459 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 25 ms |  | 1 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 676 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 27426 ms |  | 1 |
| Images | MapLibre GL JS | Frames per second during the updates | 18.3 fps |  | 1 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 159 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 0.4 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 26 ms |  | 1 |
| Images | This library, main thread | addImage and the icon layer: to idle | 233 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 28975 ms |  | 1 |
| Images | This library, main thread | Frames per second during the updates | 17.3 fps |  | 1 |
| Images | This library, main thread | Worst frame gap during the updates | 155 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 1.0 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 28 ms |  | 1 |
| Images | This library, worker | addImage and the icon layer: to idle | 325 ms |  | 1 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 29777 ms |  | 1 |
| Images | This library, worker | Frames per second during the updates | 16.1 fps |  | 1 |
| Images | This library, worker | Worst frame gap during the updates | 159 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 2.6 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 110 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 550 ms |  | 1 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 17.3 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -1 |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 961 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 20.2 fps |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 155 ms |  | 1 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 424 ms |  | 1 |
| Lifecycle | This library, main thread | remove(), median of 8 | 25.8 ms |  | 1 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 |  | 1 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 1055 ms |  | 1 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 23.6 fps |  | 1 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 120 ms |  | 1 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 520 ms |  | 1 |
| Lifecycle | This library, worker | remove(), median of 8 | 0.3 ms |  | 1 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -1 |  | 1 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 1059 ms |  | 1 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 17.9 fps |  | 1 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 153 ms |  | 1 |
| Cold start | MapLibre GL JS | First tile request | 474 ms | 470–509 | 5 |
| Cold start | MapLibre GL JS | First frame | 364 ms | 361–403 | 5 |
| Cold start | MapLibre GL JS | Idle | 1150 ms | 1076–1313 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 7 | 7–7 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, main thread | First tile request | 492 ms | 473–509 | 5 |
| Cold start | This library, main thread | First frame | 509 ms | 486–526 | 5 |
| Cold start | This library, main thread | Idle | 1061 ms | 928–1164 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 25 | 25–25 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, worker | First tile request | 486 ms | 471–492 | 5 |
| Cold start | This library, worker | First frame | 504 ms | 492–511 | 5 |
| Cold start | This library, worker | Idle | 1139 ms | 866–1302 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 14 | 14–14 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
### darwin-firefox (firefox 159.0)

darwin 25.6.0 arm64, Apple M1 (Virtual)

GPU: Apple M1, or similar · secure context: yes · screen pixel ratio 1 · map-jr-gl 6.23.1, commit unknown · MapLibre GL JS 6.23.1 · Gecko/20100101 Firefox/159.0

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 7726 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 259 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 3375 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 4736 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 184 ms |  | 1 |
| Load to idle | This library, main thread | load event | 4736 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 5619 ms |  | 1 |
| Load to idle | This library, worker | First frame | 1462 ms |  | 1 |
| Load to idle | This library, worker | load event | 5619 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 35172 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 0.3 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 589.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 14596.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 14596 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 17424 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 0.9 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 785.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 2414.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 2414 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 21068 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 0.0 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | n/a ms |  | 0 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | n/a ms |  | 0 |
| 3D terrain | This library, worker | Pan: worst frame gap | n/a ms |  | 0 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 4585 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 2.2 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 397.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 1313.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 1313 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 4548 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 2.2 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 483.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 1253.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 1253 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 4660 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 2.9 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 205.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 932.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 932 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 13010 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 0.9 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 1300.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 1698.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 1698 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 5718 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 1.4 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 588.5 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 1331.0 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 1331 ms |  | 1 |
| Globe | This library, worker | Load to idle | 4334 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 2.8 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 402.0 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 688.0 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 688 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: frames per second | 3.9 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: 90th percentile frame gap | 613.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: worst frame gap | 613 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: frames per second | 3.7 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: 90th percentile frame gap | 516.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: worst frame gap | 516 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: frames per second | 8.6 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: 90th percentile frame gap | 184.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: worst frame gap | 253 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: frames per second | 3.0 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: 90th percentile frame gap | 645.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: worst frame gap | 645 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: frames per second | 10.6 fps |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: 90th percentile frame gap | 222.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: worst frame gap | 417 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: frames per second | 1.2 fps |  | 1 |
| Dense labels | This library, main thread | Cairo pan: 90th percentile frame gap | 866.0 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: worst frame gap | 866 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: frames per second | 3.6 fps |  | 1 |
| Dense labels | This library, main thread | Cairo turn: 90th percentile frame gap | 504.0 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: worst frame gap | 504 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: frames per second | 4.4 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: 90th percentile frame gap | 463.0 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: worst frame gap | 463 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: frames per second | 2.0 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: 90th percentile frame gap | 933.0 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: worst frame gap | 933 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: frames per second | 9.5 fps |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: 90th percentile frame gap | 311.0 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: worst frame gap | 311 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: frames per second | 1.6 fps |  | 1 |
| Dense labels | This library, worker | Cairo pan: 90th percentile frame gap | 1382.0 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: worst frame gap | 1382 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: frames per second | 3.8 fps |  | 1 |
| Dense labels | This library, worker | Cairo turn: 90th percentile frame gap | 590.0 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: worst frame gap | 590 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: frames per second | 3.1 fps |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: 90th percentile frame gap | 626.0 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: worst frame gap | 626 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: frames per second | 3.2 fps |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: 90th percentile frame gap | 913.0 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: worst frame gap | 913 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: frames per second | 6.9 fps |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: 90th percentile frame gap | 318.0 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: worst frame gap | 363 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 1.4 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 669.5 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 925.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 925 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 1.5 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 583.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 898.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 898 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 1.7 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 613.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 1112.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 1112 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 3.1 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 389.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 570.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 570 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 2.0 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 502.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 1047.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 1047 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 1.3 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 792.5 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 1030.0 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 1030 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 0.9 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 1070.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 1485.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 1485 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 2.0 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 739.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 758.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 758 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 2.3 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 16.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 1267.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 1267 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 1.8 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 539.0 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 1068.0 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 1068 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 0.0 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | n/a ms |  | 0 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | n/a ms |  | 0 |
| Camera | This library, worker | Rotation: worst frame gap | n/a ms |  | 0 |
| Camera | This library, worker | Zoom: frames per second | 3.1 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 249.0 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 696.0 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 696 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 1.1 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 647.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 1630.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 1630 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 1.6 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 561.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 878.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 878 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 1.5 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 645.5 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 656.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 656 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 1.0 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 1013.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 1552.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 1552 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 0.6 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 1598.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 1598.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 1598 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 1.3 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 867.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 1429.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 1429 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 0.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 1294.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 1680.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 1680 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 1.1 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 875.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 913.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 913 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 0.0 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 0.0 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 0.0 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 2.1 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 367.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 1038.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 1038 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 0.8 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 1318.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 1770.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 1770 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 1.3 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 764.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 764.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 764 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 1.1 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 873.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 873.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 873 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 0.8 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 1333.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 1989.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 1989 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 1.2 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 1109.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 1417.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 1417 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 0.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 1553.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 2000.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 2000 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 0.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 0.8 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 1202.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 1231.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 1231 ms |  | 1 |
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
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 0.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 0.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 60 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 3.5 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 525.0 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 592 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 4 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 2.6 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 1000.0 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 1000 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 1 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 1.4 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 1064.0 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 1064 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 492 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 3.6 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 477.0 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 643 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 4 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 1.7 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 1708.0 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 1708 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 1 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 2.9 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 681.0 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 681 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 1697 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Rate of updates: pictures with new data per second (not dropped frames) | 2.5 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 3.8 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 552 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 4 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 3104 ms |  | 1 |
| GeoJSON setData | This library, main thread | Rate of updates: pictures with new data per second (not dropped frames) | 1.9 /s |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 4.2 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 920 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 7 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 901 ms |  | 1 |
| GeoJSON setData | This library, worker | Rate of updates: pictures with new data per second (not dropped frames) | 2.9 /s |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 60.8 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 939 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 1444 ms |  | 1 |
| Live trails | This library, main thread | With trails: time of a frame (frameMs of the stats event) | 8.2 ms |  | 1 |
| Live trails | This library, main thread | With trails: worst frame gap in the 400 ms after a new position | 203 ms |  | 1 |
| Live trails | This library, main thread | Without trails: time of a frame (frameMs of the stats event) | 4.4 ms |  | 1 |
| Live trails | This library, main thread | Without trails: worst frame gap in the 400 ms after a new position | 175 ms |  | 1 |
| Live trails | This library, worker | With trails: time of a frame (frameMs of the stats event) | 10.8 ms |  | 1 |
| Live trails | This library, worker | With trails: worst frame gap in the 400 ms after a new position | 151 ms |  | 1 |
| Live trails | This library, worker | Without trails: time of a frame (frameMs of the stats event) | 4.4 ms |  | 1 |
| Live trails | This library, worker | Without trails: worst frame gap in the 400 ms after a new position | 334 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 38186 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 859 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 11586 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 821 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 43059 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 500 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 14116 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 253 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 2329 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 434 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 941 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 159 ms |  | 1 |

Errors: bench: run 1 of the page did not end within 15 min; the page says: Running 39 of 44, run 1 of 1: Images: MapLibre GL JS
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
### linux-chromium (chromium 159.0.8154.6)

linux 7.0.0-1024-azure x64, AMD EPYC 9V45 96-Core Processor

GPU: ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver) · secure context: yes · screen pixel ratio 1 · map-jr-gl 6.23.1, commit unknown · MapLibre GL JS 6.23.1 · AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/159.0.8154.6 Safari/537.36

Runs of the page: 1 in 12.4 min.

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 536 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 65 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 524 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 421 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 87 ms |  | 1 |
| Load to idle | This library, main thread | load event | 421 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 389 ms |  | 1 |
| Load to idle | This library, worker | First frame | 64 ms |  | 1 |
| Load to idle | This library, worker | load event | 389 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 551 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 14.7 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 17.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 329.3 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 633 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 453 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 7.8 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 87.9 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 273.5 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 840 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 486 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 8.6 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 85.4 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 302.8 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 487 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 619 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 16.7 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 73.4 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 98.7 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 298 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 598 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 9.4 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 123.3 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 201.4 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 337 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 671 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 11.6 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 80.1 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 163.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 223 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 662 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 14.6 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 93.8 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 101.4 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 309 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 684 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 35.2 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 29.2 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 35.8 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 68 ms |  | 1 |
| Globe | This library, worker | Load to idle | 436 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 43.1 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 16.6 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 51.5 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 83 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: frames per second | 22.8 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: 90th percentile frame gap | 88.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: worst frame gap | 126 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: frames per second | 14.1 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: 90th percentile frame gap | 93.2 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: worst frame gap | 125 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: frames per second | 18.4 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: 90th percentile frame gap | 91.5 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: worst frame gap | 141 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: frames per second | 16.3 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: 90th percentile frame gap | 80.7 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: worst frame gap | 133 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: frames per second | 25.0 fps |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: 90th percentile frame gap | 71.1 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: worst frame gap | 121 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: frames per second | 19.8 fps |  | 1 |
| Dense labels | This library, main thread | Cairo pan: 90th percentile frame gap | 105.2 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: worst frame gap | 187 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: frames per second | 10.9 fps |  | 1 |
| Dense labels | This library, main thread | Cairo turn: 90th percentile frame gap | 136.4 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: worst frame gap | 180 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: frames per second | 9.8 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: 90th percentile frame gap | 182.8 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: worst frame gap | 224 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: frames per second | 9.2 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: 90th percentile frame gap | 186.6 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: worst frame gap | 314 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: frames per second | 13.4 fps |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: 90th percentile frame gap | 139.6 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: worst frame gap | 147 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: frames per second | 24.2 fps |  | 1 |
| Dense labels | This library, worker | Cairo pan: 90th percentile frame gap | 92.6 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: worst frame gap | 171 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: frames per second | 13.0 fps |  | 1 |
| Dense labels | This library, worker | Cairo turn: 90th percentile frame gap | 185.8 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: worst frame gap | 254 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: frames per second | 10.7 fps |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: 90th percentile frame gap | 198.2 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: worst frame gap | 246 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: frames per second | 7.6 fps |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: 90th percentile frame gap | 234.2 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: worst frame gap | 318 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: frames per second | 16.0 fps |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: 90th percentile frame gap | 134.5 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: worst frame gap | 269 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 22.1 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 17.9 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 87.2 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 165 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 10.9 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 84.7 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 140.5 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 241 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 11.4 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 91.3 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 108.1 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 112 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 8.0 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 105.6 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 211.7 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 234 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 16.6 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 17.6 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 114.8 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 323 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 8.3 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 107.5 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 202.7 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 222 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 8.6 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 116.5 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 134.8 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 147 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 7.3 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 133.8 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 157.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 263 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 18.2 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 19.6 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 118.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 208 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 11.7 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 103.4 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 161.7 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 213 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 10.2 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 107.0 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 212.0 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 231 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 7.4 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 154.4 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 246.2 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 288 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 16.5 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 17.8 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 146.6 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 285 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 6.3 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 148.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 210.8 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 368 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 6.8 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 145.9 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 260.4 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 284 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 5.3 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 167.4 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 262.2 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 308 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 11.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 17.1 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 206.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 442 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 4.6 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 199.3 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 325.2 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 325 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 5.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 192.6 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 203.7 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 206 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 4.7 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 207.8 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 309.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 310 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 16.2 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 17.9 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 201.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 268 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 5.5 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 202.3 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 214.7 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 297 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 6.1 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 186.6 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 379.1 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 393 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 6.3 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 171.2 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 304.8 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 394 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 12.8 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 16.9 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 242.5 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 474 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 3.9 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 239.5 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 317.2 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 317 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 5.1 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 241.4 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 261.4 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 261 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 3.8 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 247.6 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 363.3 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 363 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 9.9 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 17.2 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 361.1 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 635 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 2.9 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 325.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 457.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 457 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 2.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 322.7 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 640.2 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 640 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 3.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 317.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 346.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 346 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 12.9 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 17.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 314.2 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 354 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 4.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 309.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 400.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 400 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 3.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 308.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 633.6 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 634 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 2.1 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 308.8 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 1234.1 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 1234 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 46 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 14.6 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 125.9 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 230 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 3 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 8.4 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 153.3 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 250 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 1 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 13.7 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 182.1 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 394 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 350 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 3.2 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 405.8 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 426 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 1 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 9.9 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 157.2 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 264 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 1 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 13.4 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 234.0 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 262 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 282 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Rate of updates: pictures with new data per second (not dropped frames) | 15.0 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 22.1 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 221 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 6 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 125 ms |  | 1 |
| GeoJSON setData | This library, main thread | Rate of updates: pictures with new data per second (not dropped frames) | 13.3 /s |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 24.6 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 238 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 228 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 261 ms |  | 1 |
| GeoJSON setData | This library, worker | Rate of updates: pictures with new data per second (not dropped frames) | 14.6 /s |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 18.8 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 215 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 134 ms |  | 1 |
| Live trails | This library, main thread | With trails: time of a frame (frameMs of the stats event) | 8.9 ms |  | 1 |
| Live trails | This library, main thread | With trails: worst frame gap in the 400 ms after a new position | 170 ms |  | 1 |
| Live trails | This library, main thread | Without trails: time of a frame (frameMs of the stats event) | 3.6 ms |  | 1 |
| Live trails | This library, main thread | Without trails: worst frame gap in the 400 ms after a new position | 123 ms |  | 1 |
| Live trails | This library, worker | With trails: time of a frame (frameMs of the stats event) | 7.3 ms |  | 1 |
| Live trails | This library, worker | With trails: worst frame gap in the 400 ms after a new position | 134 ms |  | 1 |
| Live trails | This library, worker | Without trails: time of a frame (frameMs of the stats event) | 2.8 ms |  | 1 |
| Live trails | This library, worker | Without trails: worst frame gap in the 400 ms after a new position | 232 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 6912 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 0.5 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 427 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 2606 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 107 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 9437 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 0.2 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 338 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 2572 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 10 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 5980 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 0.1 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 429 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 2600 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 27 ms |  | 1 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 671 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 43032 ms |  | 1 |
| Images | MapLibre GL JS | Frames per second during the updates | 11.6 fps |  | 1 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 165 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 0.4 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 86 ms |  | 1 |
| Images | This library, main thread | addImage and the icon layer: to idle | 270 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 53661 ms |  | 1 |
| Images | This library, main thread | Frames per second during the updates | 9.3 fps |  | 1 |
| Images | This library, main thread | Worst frame gap during the updates | 245 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 0.4 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 110 ms |  | 1 |
| Images | This library, worker | addImage and the icon layer: to idle | 317 ms |  | 1 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 39412 ms |  | 1 |
| Images | This library, worker | Frames per second during the updates | 9.7 fps |  | 1 |
| Images | This library, worker | Worst frame gap during the updates | 429 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 1.2 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 314 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 423 ms |  | 1 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 390.3 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | 0 |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 680 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 9.6 fps |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 260 ms |  | 1 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 283 ms |  | 1 |
| Lifecycle | This library, main thread | remove(), median of 8 | 464.4 ms |  | 1 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 |  | 1 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 585 ms |  | 1 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 6.6 fps |  | 1 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 238 ms |  | 1 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 764 ms |  | 1 |
| Lifecycle | This library, worker | remove(), median of 8 | 0.3 ms |  | 1 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 734 ms |  | 1 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 7.6 fps |  | 1 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 574 ms |  | 1 |
| Cold start | MapLibre GL JS | First tile request | 401 ms | 382–417 | 5 |
| Cold start | MapLibre GL JS | First frame | 300 ms | 282–303 | 5 |
| Cold start | MapLibre GL JS | Idle | 910 ms | 882–931 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 7 | 7–7 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, main thread | First tile request | 398 ms | 394–400 | 5 |
| Cold start | This library, main thread | First frame | 405 ms | 402–408 | 5 |
| Cold start | This library, main thread | Idle | 894 ms | 880–928 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 26 | 26–26 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, worker | First tile request | 398 ms | 390–403 | 5 |
| Cold start | This library, worker | First frame | 405 ms | 398–412 | 5 |
| Cold start | This library, worker | Idle | 895 ms | 889–903 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 15 | 15–15 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
### linux-firefox (firefox 159.0)

linux 7.0.0-1024-azure x64, INTEL(R) XEON(R) PLATINUM 8573C

GPU: llvmpipe, or similar · secure context: yes · screen pixel ratio 1 · map-jr-gl 6.23.1, commit unknown · MapLibre GL JS 6.23.1 · Gecko/20100101 Firefox/159.0

Runs of the page: 1 in 9.3 min.

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 1604 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 140 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 1499 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 1354 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 221 ms |  | 1 |
| Load to idle | This library, main thread | load event | 1354 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 961 ms |  | 1 |
| Load to idle | This library, worker | First frame | 194 ms |  | 1 |
| Load to idle | This library, worker | load event | 961 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 3049 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 7.0 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 64.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 552.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 700 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 2326 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 12.9 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 70.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 135.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 167 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 2238 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 12.1 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 72.5 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 119.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 304 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 1425 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 11.5 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 87.5 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 143.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 192 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 1163 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 9.8 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 99.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 181.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 217 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 1019 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 8.7 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 102.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 219.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 317 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 1567 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 18.0 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 53.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 70.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 74 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 2316 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 56.1 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 17.0 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 21.0 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 40 ms |  | 1 |
| Globe | This library, worker | Load to idle | 1195 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 51.7 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 18.0 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 27.0 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 50 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: frames per second | 18.5 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: 90th percentile frame gap | 83.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: worst frame gap | 114 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: frames per second | 16.8 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: 90th percentile frame gap | 93.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: worst frame gap | 101 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: frames per second | 34.8 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: 90th percentile frame gap | 49.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: worst frame gap | 68 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: frames per second | 19.5 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: 90th percentile frame gap | 89.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: worst frame gap | 136 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: frames per second | 26.8 fps |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: 90th percentile frame gap | 71.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: worst frame gap | 87 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: frames per second | 17.7 fps |  | 1 |
| Dense labels | This library, main thread | Cairo pan: 90th percentile frame gap | 78.0 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: worst frame gap | 149 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: frames per second | 18.1 fps |  | 1 |
| Dense labels | This library, main thread | Cairo turn: 90th percentile frame gap | 75.0 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: worst frame gap | 209 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: frames per second | 21.4 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: 90th percentile frame gap | 68.0 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: worst frame gap | 141 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: frames per second | 17.7 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: 90th percentile frame gap | 89.0 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: worst frame gap | 137 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: frames per second | 28.4 fps |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: 90th percentile frame gap | 74.0 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: worst frame gap | 166 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: frames per second | 15.9 fps |  | 1 |
| Dense labels | This library, worker | Cairo pan: 90th percentile frame gap | 87.0 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: worst frame gap | 263 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: frames per second | 17.1 fps |  | 1 |
| Dense labels | This library, worker | Cairo turn: 90th percentile frame gap | 68.0 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: worst frame gap | 135 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: frames per second | 20.6 fps |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: 90th percentile frame gap | 70.0 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: worst frame gap | 167 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: frames per second | 16.3 fps |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: 90th percentile frame gap | 115.0 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: worst frame gap | 205 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: frames per second | 28.5 fps |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: 90th percentile frame gap | 84.0 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: worst frame gap | 122 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 16.2 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 67.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 70.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 82 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 14.7 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 68.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 97.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 112 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 13.8 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 68.5 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 85.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 91 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 22.1 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 38.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 69.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 85 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 16.4 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 67.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 78.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 85 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 12.5 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 71.0 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 136.0 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 162 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 12.2 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 84.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 107.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 124 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 25.0 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 34.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 79.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 128 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 15.5 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 65.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 70.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 99 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 12.1 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 76.5 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 106.0 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 267 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 12.2 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 80.5 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 98.0 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 178 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 24.0 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 33.0 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 80.0 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 128 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 10.1 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 102.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 117.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 133 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 8.8 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 102.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 207.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 213 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 9.2 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 107.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 118.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 123 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 12.7 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 83.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 119.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 133 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 10.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 100.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 110.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 116 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 8.3 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 115.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 190.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 273 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 8.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 113.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 156.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 195 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 13.5 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 51.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 139.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 184 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 10.2 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 100.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 108.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 133 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 7.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 112.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 155.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 391 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 8.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 114.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 143.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 245 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 13.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 55.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 125.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 197 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 6.9 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 152.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 165.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 169 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 5.7 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 162.5 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 220.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 345 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 6.1 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 165.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 199.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 288 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 7.3 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 148.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 210.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 219 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 7.1 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 151.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 165.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 167 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 5.7 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 163.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 299.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 381 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 6.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 167.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 219.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 292 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 8.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 88.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 190.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 232 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 6.9 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 151.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 182.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 191 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 5.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 142.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 319.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 606 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 6.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 151.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 206.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 417 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 9.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 86.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 220.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 375 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 70 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 18.8 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 86.0 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 141 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 3 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 21.1 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 68.0 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 139 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 1 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 19.1 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 80.0 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 198 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 710 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 5.8 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 216.0 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 245 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 3 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 20.1 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 85.0 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 172 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 3 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 17.9 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 89.0 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 205 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 383 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Rate of updates: pictures with new data per second (not dropped frames) | 12.7 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 15.4 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 147 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 307 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 467 ms |  | 1 |
| GeoJSON setData | This library, main thread | Rate of updates: pictures with new data per second (not dropped frames) | 9.8 /s |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 16.3 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 190 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 181 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 393 ms |  | 1 |
| GeoJSON setData | This library, worker | Rate of updates: pictures with new data per second (not dropped frames) | 10.9 /s |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 59.6 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 179 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 388 ms |  | 1 |
| Live trails | This library, main thread | With trails: time of a frame (frameMs of the stats event) | 7.6 ms |  | 1 |
| Live trails | This library, main thread | With trails: worst frame gap in the 400 ms after a new position | 66 ms |  | 1 |
| Live trails | This library, main thread | Without trails: time of a frame (frameMs of the stats event) | 4.3 ms |  | 1 |
| Live trails | This library, main thread | Without trails: worst frame gap in the 400 ms after a new position | 70 ms |  | 1 |
| Live trails | This library, worker | With trails: time of a frame (frameMs of the stats event) | 10.2 ms |  | 1 |
| Live trails | This library, worker | With trails: worst frame gap in the 400 ms after a new position | 69 ms |  | 1 |
| Live trails | This library, worker | Without trails: time of a frame (frameMs of the stats event) | 5.7 ms |  | 1 |
| Live trails | This library, worker | Without trails: worst frame gap in the 400 ms after a new position | 258 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 6342 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 373 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 1780 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 121 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 6517 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 0.0 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 316 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 1652 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 13 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 2049 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 325 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 606 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 84 ms |  | 1 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 681 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 30746 ms |  | 1 |
| Images | MapLibre GL JS | Frames per second during the updates | 16.3 fps |  | 1 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 85 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 1.0 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 51 ms |  | 1 |
| Images | This library, main thread | addImage and the icon layer: to idle | 363 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 30490 ms |  | 1 |
| Images | This library, main thread | Frames per second during the updates | 16.4 fps |  | 1 |
| Images | This library, main thread | Worst frame gap during the updates | 87 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 1.0 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 68 ms |  | 1 |
| Images | This library, worker | addImage and the icon layer: to idle | 362 ms |  | 1 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 8522 ms |  | 1 |
| Images | This library, worker | Frames per second during the updates | 15.3 fps |  | 1 |
| Images | This library, worker | Worst frame gap during the updates | 148 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 3.0 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 59 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 886 ms |  | 1 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 2.5 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 1601 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 10.8 fps |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 164 ms |  | 1 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 569 ms |  | 1 |
| Lifecycle | This library, main thread | remove(), median of 8 | 1.0 ms |  | 1 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 |  | 1 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 1032 ms |  | 1 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 10.2 fps |  | 1 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 318 ms |  | 1 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 577 ms |  | 1 |
| Lifecycle | This library, worker | remove(), median of 8 | 1.0 ms |  | 1 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 1086 ms |  | 1 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 9.4 fps |  | 1 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 271 ms |  | 1 |
| Cold start | MapLibre GL JS | First tile request | 472 ms | 468–489 | 5 |
| Cold start | MapLibre GL JS | First frame | 373 ms | 370–380 | 5 |
| Cold start | MapLibre GL JS | Idle | 1361 ms | 1327–1378 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 7 | 7–7 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 6 | 6–6 | 5 |
| Cold start | This library, main thread | First tile request | 474 ms | 448–482 | 5 |
| Cold start | This library, main thread | First frame | 523 ms | 491–527 | 5 |
| Cold start | This library, main thread | Idle | 1188 ms | 1080–1264 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 26 | 26–26 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 7 | 7–7 | 5 |
| Cold start | This library, worker | First tile request | 461 ms | 453–467 | 5 |
| Cold start | This library, worker | First frame | 505 ms | 496–512 | 5 |
| Cold start | This library, worker | Idle | 1100 ms | 1087–1110 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 15 | 15–15 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 2 | 2–2 | 5 |
### linux-webkit (webkit 27.2)

linux 7.0.0-1024-azure x64, AMD EPYC 7763 64-Core Processor

GPU: Apple GPU · secure context: yes · screen pixel ratio 1 · map-jr-gl 6.23.1, commit unknown · MapLibre GL JS 6.23.1 · AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Safari/605.1.15

Runs of the page: 1 in 10.8 min.

- worker: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 2593 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 337 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 2515 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 1487 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 178 ms |  | 1 |
| Load to idle | This library, main thread | load event | 1487 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 757 ms |  | 1 |
| Load to idle | This library, worker | First frame | 96 ms |  | 1 |
| Load to idle | This library, worker | load event | 757 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 6433 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 2.8 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 220.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 1076.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 1285 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 3210 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 11.5 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 79.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 125.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 211 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 2322 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 11.7 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 76.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 119.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 145 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 1848 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 8.4 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 113.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 161.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 186 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 1418 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 9.0 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 105.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 125.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 204 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 780 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 9.4 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 103.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 129.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 155 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 3765 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 13.9 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 70.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 81.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 95 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 1555 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 49.8 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 19.0 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 27.0 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 59 ms |  | 1 |
| Globe | This library, worker | Load to idle | 822 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 52.4 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 18.0 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 23.0 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 54 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: frames per second | 13.1 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: 90th percentile frame gap | 97.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: worst frame gap | 131 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: frames per second | 11.6 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: 90th percentile frame gap | 115.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: worst frame gap | 130 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: frames per second | 15.9 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: 90th percentile frame gap | 83.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: worst frame gap | 168 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: frames per second | 12.2 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: 90th percentile frame gap | 132.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: worst frame gap | 191 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: frames per second | 18.3 fps |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: 90th percentile frame gap | 106.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: worst frame gap | 145 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: frames per second | 14.7 fps |  | 1 |
| Dense labels | This library, main thread | Cairo pan: 90th percentile frame gap | 92.0 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: worst frame gap | 110 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: frames per second | 14.9 fps |  | 1 |
| Dense labels | This library, main thread | Cairo turn: 90th percentile frame gap | 76.0 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: worst frame gap | 103 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: frames per second | 18.9 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: 90th percentile frame gap | 68.0 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: worst frame gap | 124 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: frames per second | 15.0 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: 90th percentile frame gap | 106.0 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: worst frame gap | 120 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: frames per second | 24.9 fps |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: 90th percentile frame gap | 83.0 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: worst frame gap | 113 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: frames per second | 14.8 fps |  | 1 |
| Dense labels | This library, worker | Cairo pan: 90th percentile frame gap | 85.0 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: worst frame gap | 105 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: frames per second | 15.6 fps |  | 1 |
| Dense labels | This library, worker | Cairo turn: 90th percentile frame gap | 74.0 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: worst frame gap | 96 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: frames per second | 18.8 fps |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: 90th percentile frame gap | 70.0 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: worst frame gap | 115 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: frames per second | 15.7 fps |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: 90th percentile frame gap | 98.0 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: worst frame gap | 114 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: frames per second | 27.9 fps |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: 90th percentile frame gap | 58.0 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: worst frame gap | 84 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 12.2 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 81.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 88.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 92 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 10.8 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 86.5 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 118.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 138 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 9.9 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 99.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 107.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 151 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 13.5 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 72.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 112.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 139 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 14.1 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 69.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 77.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 97 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 11.7 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 83.0 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 98.0 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 152 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 11.2 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 88.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 95.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 102 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 23.4 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 33.5 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 70.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 85 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 14.7 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 66.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 74.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 97 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 12.4 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 80.0 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 102.0 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 113 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 11.6 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 86.0 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 91.0 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 107 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 23.8 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 33.0 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 71.0 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 83 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 7.7 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 129.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 139.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 141 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 6.6 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 139.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 201.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 204 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 7.0 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 140.5 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 164.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 180 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 8.6 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 110.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 180.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 202 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 9.4 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 102.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 121.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 151 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 7.1 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 125.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 189.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 222 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 8.5 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 115.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 129.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 150 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 14.2 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 58.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 110.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 134 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 9.4 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 102.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 119.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 136 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 8.2 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 116.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 145.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 175 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 8.4 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 118.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 131.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 134 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 14.4 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 60.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 97.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 126 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 5.2 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 188.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 202.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 218 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 4.3 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 213.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 309.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 309 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 4.8 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 205.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 222.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 262 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 5.6 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 182.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 273.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 302 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 6.5 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 151.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 159.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 192 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 5.4 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 160.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 256.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 280 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 5.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 169.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 202.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 265 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 8.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 92.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 190.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 203 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 6.5 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 153.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 157.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 180 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 5.4 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 169.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 263.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 295 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 5.9 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 168.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 194.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 200 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 8.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 126.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 160.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 165 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 117 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 9.7 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 154.0 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 191 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 5 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 15.7 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 90.0 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 336 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 0 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 17.8 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 79.0 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 116 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 989 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 1.9 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 823.0 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 823 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 1 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 16.1 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 87.0 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 156 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 3 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 16.5 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 81.0 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 139 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 566 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Rate of updates: pictures with new data per second (not dropped frames) | 7.7 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 8.8 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 166 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 253 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 581 ms |  | 1 |
| GeoJSON setData | This library, main thread | Rate of updates: pictures with new data per second (not dropped frames) | 9.9 /s |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 11.3 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 149 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 284 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 276 ms |  | 1 |
| GeoJSON setData | This library, worker | Rate of updates: pictures with new data per second (not dropped frames) | 11.1 /s |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 12.9 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 127 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 305 ms |  | 1 |
| Live trails | This library, main thread | With trails: time of a frame (frameMs of the stats event) | 39.4 ms |  | 1 |
| Live trails | This library, main thread | With trails: worst frame gap in the 400 ms after a new position | 121 ms |  | 1 |
| Live trails | This library, main thread | Without trails: time of a frame (frameMs of the stats event) | 32.0 ms |  | 1 |
| Live trails | This library, main thread | Without trails: worst frame gap in the 400 ms after a new position | 63 ms |  | 1 |
| Live trails | This library, worker | With trails: time of a frame (frameMs of the stats event) | 38.6 ms |  | 1 |
| Live trails | This library, worker | With trails: worst frame gap in the 400 ms after a new position | 83 ms |  | 1 |
| Live trails | This library, worker | Without trails: time of a frame (frameMs of the stats event) | 34.0 ms |  | 1 |
| Live trails | This library, worker | Without trails: worst frame gap in the 400 ms after a new position | 53 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 8877 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 450 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 2460 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 170 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 8257 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 360 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 1464 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 83 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 7910 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 418 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 1401 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 67 ms |  | 1 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 878 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 40976 ms |  | 1 |
| Images | MapLibre GL JS | Frames per second during the updates | 12.2 fps |  | 1 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 109 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 0.0 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 81 ms |  | 1 |
| Images | This library, main thread | addImage and the icon layer: to idle | 505 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 37456 ms |  | 1 |
| Images | This library, main thread | Frames per second during the updates | 13.3 fps |  | 1 |
| Images | This library, main thread | Worst frame gap during the updates | 111 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 1.0 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 88 ms |  | 1 |
| Images | This library, worker | addImage and the icon layer: to idle | 399 ms |  | 1 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 37143 ms |  | 1 |
| Images | This library, worker | Frames per second during the updates | 13.5 fps |  | 1 |
| Images | This library, worker | Worst frame gap during the updates | 106 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 0.0 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 68 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 1051 ms |  | 1 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 5.0 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 1794 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 7.8 fps |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 169 ms |  | 1 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 531 ms |  | 1 |
| Lifecycle | This library, main thread | remove(), median of 8 | 0.5 ms |  | 1 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 |  | 1 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 1410 ms |  | 1 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 8.9 fps |  | 1 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 188 ms |  | 1 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 491 ms |  | 1 |
| Lifecycle | This library, worker | remove(), median of 8 | 1.0 ms |  | 1 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -10 |  | 1 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 1792 ms |  | 1 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 9.0 fps |  | 1 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 198 ms |  | 1 |
| Cold start | MapLibre GL JS | First tile request | 494 ms | 438–535 | 5 |
| Cold start | MapLibre GL JS | First frame | 391 ms | 373–463 | 5 |
| Cold start | MapLibre GL JS | Idle | 1503 ms | 1479–1564 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 9 | 9–9 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, main thread | First tile request | 430 ms | 422–440 | 5 |
| Cold start | This library, main thread | First frame | 491 ms | 478–495 | 5 |
| Cold start | This library, main thread | Idle | 1553 ms | 1514–1600 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 27 | 27–27 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, worker | First tile request | 659 ms | 644–664 | 5 |
| Cold start | This library, worker | First frame | 720 ms | 706–728 | 5 |
| Cold start | This library, worker | Idle | 1761 ms | 1686–1792 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 27 | 27–27 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
### win32-chromium (chromium 159.0.8154.6)

win32 10.0.26100 x64, AMD EPYC 9V74 80-Core Processor                

GPU: ANGLE (Microsoft, Microsoft Basic Render Driver (0x0000008C) Direct3D11 vs_5_0 ps_5_0, D3D11) · secure context: yes · screen pixel ratio 1 · map-jr-gl 6.23.1, commit unknown · MapLibre GL JS 6.23.1 · AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/159.0.8154.6 Safari/537.36

Runs of the page: 1 in 10 min.

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 1135 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 186 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 1028 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 886 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 88 ms |  | 1 |
| Load to idle | This library, main thread | load event | 885 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 672 ms |  | 1 |
| Load to idle | This library, worker | First frame | 71 ms |  | 1 |
| Load to idle | This library, worker | load event | 672 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 4186 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 7.4 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 79.2 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 362.9 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 583 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 1338 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 15.0 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 59.7 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 121.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 267 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 4199 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 14.9 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 51.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 114.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 386 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 835 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 26.7 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 33.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 50.7 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 332 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 1303 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 19.5 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 41.4 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 71.6 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 375 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 1172 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 20.7 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 41.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 66.6 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 363 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 2076 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 24.8 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 39.5 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 53.2 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 66 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 966 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 60.1 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 16.4 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 17.6 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 24 ms |  | 1 |
| Globe | This library, worker | Load to idle | 727 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 59.0 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 16.8 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 19.5 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 36 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: frames per second | 29.5 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: 90th percentile frame gap | 56.6 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: worst frame gap | 74 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: frames per second | 30.6 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: 90th percentile frame gap | 52.1 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: worst frame gap | 59 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: frames per second | 37.7 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: 90th percentile frame gap | 35.6 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: worst frame gap | 306 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: frames per second | 15.6 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: 90th percentile frame gap | 86.3 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: worst frame gap | 556 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: frames per second | 35.3 fps |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: 90th percentile frame gap | 48.8 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: worst frame gap | 213 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: frames per second | 20.9 fps |  | 1 |
| Dense labels | This library, main thread | Cairo pan: 90th percentile frame gap | 74.4 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: worst frame gap | 100 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: frames per second | 23.1 fps |  | 1 |
| Dense labels | This library, main thread | Cairo turn: 90th percentile frame gap | 76.1 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: worst frame gap | 96 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: frames per second | 32.3 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: 90th percentile frame gap | 59.7 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: worst frame gap | 90 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: frames per second | 25.7 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: 90th percentile frame gap | 63.1 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: worst frame gap | 123 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: frames per second | 31.4 fps |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: 90th percentile frame gap | 57.0 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: worst frame gap | 409 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: frames per second | 17.8 fps |  | 1 |
| Dense labels | This library, worker | Cairo pan: 90th percentile frame gap | 93.0 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: worst frame gap | 107 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: frames per second | 22.3 fps |  | 1 |
| Dense labels | This library, worker | Cairo turn: 90th percentile frame gap | 72.9 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: worst frame gap | 85 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: frames per second | 29.4 fps |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: 90th percentile frame gap | 69.2 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: worst frame gap | 122 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: frames per second | 25.6 fps |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: 90th percentile frame gap | 63.2 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: worst frame gap | 108 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: frames per second | 29.9 fps |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: 90th percentile frame gap | 57.8 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: worst frame gap | 439 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 20.1 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 48.8 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 76.5 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 118 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 24.1 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 37.4 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 72.3 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 184 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 18.1 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 48.6 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 98.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 130 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 37.1 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 23.3 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 40.1 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 91 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 688 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 17.4 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 45.6 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 97.7 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 253 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 20.5 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 46.4 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 81.3 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 120 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 15.3 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 63.7 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 118.4 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 139 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 34.0 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 23.2 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 44.6 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 187 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 1585 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 17.4 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 56.9 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 89.9 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 136 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 16.4 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 58.8 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 117.7 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 154 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 16.0 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 67.0 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 97.2 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 130 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 31.1 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 24.7 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 59.5 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 125 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 13.6 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 71.3 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 100.2 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 238 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 16.0 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 58.1 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 116.2 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 155 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 13.8 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 71.5 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 125.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 178 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 20.6 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 47.4 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 69.7 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 161 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 1434 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 11.5 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 54.7 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 259.4 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 345 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 14.3 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 67.7 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 115.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 128 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 10.4 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 79.3 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 166.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 359 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 21.4 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 39.2 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 80.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 174 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 1149 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 11.6 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 70.6 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 142.7 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 249 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 11.4 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 85.3 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 135.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 268 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 11.1 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 78.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 172.7 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 179 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 20.5 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 44.7 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 83.9 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 161 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 9.5 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 86.3 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 263.8 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 322 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 10.8 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 86.3 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 146.9 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 239 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 8.9 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 78.3 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 212.1 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 422 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 13.0 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 63.1 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 149.3 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 354 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 1194 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 10.2 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 97.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 205.4 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 326 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 6.9 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 92.8 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 201.8 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 793 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 8.9 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 112.2 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 155.1 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 238 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 12.9 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 64.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 122.9 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 446 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 326 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 10.1 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 91.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 188.3 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 291 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 7.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 126.8 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 183.3 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 432 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 7.3 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 114.9 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 269.7 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 282 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 13.8 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 59.6 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 133.2 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 241 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 48 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 17.9 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 70.6 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 104 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 38 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 33.8 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 49.4 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 137 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 1 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 35.8 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 49.5 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 121 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 368 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 2.9 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 464.3 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 479 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 1 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 40.5 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 46.5 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 95 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 1 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 38.1 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 48.0 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 179 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 681 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Rate of updates: pictures with new data per second (not dropped frames) | 16.3 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 56.7 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 130 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 699 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 583 ms |  | 1 |
| GeoJSON setData | This library, main thread | Rate of updates: pictures with new data per second (not dropped frames) | 15.1 /s |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 58.3 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 119 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 887 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 679 ms |  | 1 |
| GeoJSON setData | This library, worker | Rate of updates: pictures with new data per second (not dropped frames) | 15.8 /s |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 59.2 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 104 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 1036 ms |  | 1 |
| Live trails | This library, main thread | With trails: time of a frame (frameMs of the stats event) | 24.4 ms |  | 1 |
| Live trails | This library, main thread | With trails: worst frame gap in the 400 ms after a new position | 59 ms |  | 1 |
| Live trails | This library, main thread | Without trails: time of a frame (frameMs of the stats event) | 23.3 ms |  | 1 |
| Live trails | This library, main thread | Without trails: worst frame gap in the 400 ms after a new position | 55 ms |  | 1 |
| Live trails | This library, worker | With trails: time of a frame (frameMs of the stats event) | 18.1 ms |  | 1 |
| Live trails | This library, worker | With trails: worst frame gap in the 400 ms after a new position | 64 ms |  | 1 |
| Live trails | This library, worker | Without trails: time of a frame (frameMs of the stats event) | 17.8 ms |  | 1 |
| Live trails | This library, worker | Without trails: worst frame gap in the 400 ms after a new position | 59 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 5085 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 14.9 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 407 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 1563 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 54 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 6560 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 0.3 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 378 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 1024 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 11 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 2194 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 21.6 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 411 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 696 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 65 ms |  | 1 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 1028 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 23841 ms |  | 1 |
| Images | MapLibre GL JS | Frames per second during the updates | 21.0 fps |  | 1 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 154 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 9.1 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 49 ms |  | 1 |
| Images | This library, main thread | addImage and the icon layer: to idle | 808 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 28068 ms |  | 1 |
| Images | This library, main thread | Frames per second during the updates | 17.8 fps |  | 1 |
| Images | This library, main thread | Worst frame gap during the updates | 128 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 6.6 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 52 ms |  | 1 |
| Images | This library, worker | addImage and the icon layer: to idle | 686 ms |  | 1 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 13458 ms |  | 1 |
| Images | This library, worker | Frames per second during the updates | 17.8 fps |  | 1 |
| Images | This library, worker | Worst frame gap during the updates | 150 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 31.5 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 114 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 668 ms |  | 1 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 67.7 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 1029 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 18.8 fps |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 122 ms |  | 1 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 538 ms |  | 1 |
| Lifecycle | This library, main thread | remove(), median of 8 | 39.8 ms |  | 1 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 |  | 1 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 1105 ms |  | 1 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 15.6 fps |  | 1 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 123 ms |  | 1 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 570 ms |  | 1 |
| Lifecycle | This library, worker | remove(), median of 8 | 0.3 ms |  | 1 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 1164 ms |  | 1 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 16.0 fps |  | 1 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 332 ms |  | 1 |
| Cold start | MapLibre GL JS | First tile request | 1298 ms | 921–1872 | 5 |
| Cold start | MapLibre GL JS | First frame | 1176 ms | 807–1760 | 5 |
| Cold start | MapLibre GL JS | Idle | 2112 ms | 1646–2611 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 7 | 7–7 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, main thread | First tile request | 1315 ms | 916–1533 | 5 |
| Cold start | This library, main thread | First frame | 1331 ms | 927–1545 | 5 |
| Cold start | This library, main thread | Idle | 1992 ms | 1603–2210 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 26 | 26–26 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, worker | First tile request | 1387 ms | 1208–2354 | 5 |
| Cold start | This library, worker | First frame | 1401 ms | 1219–2368 | 5 |
| Cold start | This library, worker | Idle | 2144 ms | 2001–3081 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 15 | 15–15 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
### win32-firefox (firefox 159.0)

win32 10.0.26100 x64, Intel(R) Xeon(R) 6973P-C

GPU: ANGLE (Microsoft, Microsoft Basic Render Driver (0x0000008C) Direct3D11 vs_5_0 ps_5_0), or similar · secure context: yes · screen pixel ratio 1 · map-jr-gl 6.23.1, commit unknown · MapLibre GL JS 6.23.1 · Gecko/20100101 Firefox/159.0

Runs of the page: 1 in 9.5 min.

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 1013 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 103 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 954 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 830 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 474 ms |  | 1 |
| Load to idle | This library, main thread | load event | 829 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 700 ms |  | 1 |
| Load to idle | This library, worker | First frame | 440 ms |  | 1 |
| Load to idle | This library, worker | load event | 700 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 6819 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 4.0 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 119.5 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 722.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 793 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 1906 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 11.8 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 80.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 131.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 151 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 1740 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 11.7 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 70.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 149.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 189 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 1388 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 21.6 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 46.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 64.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 86 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 830 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 16.5 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 62.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 91.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 125 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 810 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 14.0 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 67.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 120.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 159 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 1858 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 22.1 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 45.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 49.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 56 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 1282 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 58.3 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 16.0 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 20.0 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 35 ms |  | 1 |
| Globe | This library, worker | Load to idle | 945 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 57.2 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 17.0 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 21.0 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 49 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: frames per second | 23.9 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: 90th percentile frame gap | 46.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: worst frame gap | 57 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: frames per second | 25.8 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: 90th percentile frame gap | 45.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: worst frame gap | 52 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: frames per second | 39.4 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: 90th percentile frame gap | 38.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: worst frame gap | 91 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: frames per second | 24.9 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: 90th percentile frame gap | 73.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: worst frame gap | 86 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: frames per second | 33.9 fps |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: 90th percentile frame gap | 44.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: worst frame gap | 54 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: frames per second | 22.2 fps |  | 1 |
| Dense labels | This library, main thread | Cairo pan: 90th percentile frame gap | 57.0 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: worst frame gap | 173 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: frames per second | 22.3 fps |  | 1 |
| Dense labels | This library, main thread | Cairo turn: 90th percentile frame gap | 58.0 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: worst frame gap | 71 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: frames per second | 25.9 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: 90th percentile frame gap | 55.0 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: worst frame gap | 64 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: frames per second | 21.5 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: 90th percentile frame gap | 84.0 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: worst frame gap | 124 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: frames per second | 32.8 fps |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: 90th percentile frame gap | 59.0 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: worst frame gap | 103 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: frames per second | 22.7 fps |  | 1 |
| Dense labels | This library, worker | Cairo pan: 90th percentile frame gap | 58.0 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: worst frame gap | 95 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: frames per second | 23.5 fps |  | 1 |
| Dense labels | This library, worker | Cairo turn: 90th percentile frame gap | 43.0 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: worst frame gap | 114 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: frames per second | 27.5 fps |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: 90th percentile frame gap | 56.0 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: worst frame gap | 111 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: frames per second | 19.3 fps |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: 90th percentile frame gap | 79.0 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: worst frame gap | 101 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: frames per second | 30.4 fps |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: 90th percentile frame gap | 60.0 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: worst frame gap | 116 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 19.6 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 52.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 58.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 66 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 21.1 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 45.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 65.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 84 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 17.1 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 58.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 73.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 86 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 32.7 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 28.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 46.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 57 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 17.7 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 55.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 77.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 90 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 16.6 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 58.0 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 87.0 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 128 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 16.2 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 61.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 83.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 121 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 31.7 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 27.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 54.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 90 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 17.5 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 57.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 63.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 67 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 14.3 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 68.0 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 93.0 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 170 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 15.1 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 67.0 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 73.0 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 128 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 32.9 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 25.0 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 52.0 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 88 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 12.8 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 77.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 88.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 119 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 15.3 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 60.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 86.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 127 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 12.1 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 81.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 113.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 142 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 21.1 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 42.5 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 67.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 83 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 11.3 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 91.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 112.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 125 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 11.2 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 83.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 124.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 172 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 11.4 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 93.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 115.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 126 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 19.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 42.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 91.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 163 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 11.6 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 86.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 99.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 103 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 10.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 89.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 120.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 187 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 11.7 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 85.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 93.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 169 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 20.5 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 38.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 82.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 113 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 8.8 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 117.5 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 155.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 179 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 9.9 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 94.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 142.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 190 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 8.5 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 123.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 170.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 195 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 12.3 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 72.5 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 111.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 169 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 7.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 133.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 163.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 225 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 7.9 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 140.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 173.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 217 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 8.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 117.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 175.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 177 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 12.5 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 65.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 127.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 173 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 8.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 130.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 158.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 182 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 7.1 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 137.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 286.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 315 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 7.9 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 127.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 162.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 246 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 12.2 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 67.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 121.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 172 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 73 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 18.7 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 73.0 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 112 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 30 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 24.5 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 67.0 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 153 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 22 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 23.2 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 79.0 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 143 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 670 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 4.9 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 257.0 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 261 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 1 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 24.5 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 67.0 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 108 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 14 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 23.1 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 74.0 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 164 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 478 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Rate of updates: pictures with new data per second (not dropped frames) | 13.7 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 35.0 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 118 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 858 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 591 ms |  | 1 |
| GeoJSON setData | This library, main thread | Rate of updates: pictures with new data per second (not dropped frames) | 13.6 /s |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 31.3 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 151 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 668 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 890 ms |  | 1 |
| GeoJSON setData | This library, worker | Rate of updates: pictures with new data per second (not dropped frames) | 12.1 /s |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 33.8 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 155 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 1391 ms |  | 1 |
| Live trails | This library, main thread | With trails: time of a frame (frameMs of the stats event) | 22.8 ms |  | 1 |
| Live trails | This library, main thread | With trails: worst frame gap in the 400 ms after a new position | 69 ms |  | 1 |
| Live trails | This library, main thread | Without trails: time of a frame (frameMs of the stats event) | 26.3 ms |  | 1 |
| Live trails | This library, main thread | Without trails: worst frame gap in the 400 ms after a new position | 329 ms |  | 1 |
| Live trails | This library, worker | With trails: time of a frame (frameMs of the stats event) | 15.6 ms |  | 1 |
| Live trails | This library, worker | With trails: worst frame gap in the 400 ms after a new position | 98 ms |  | 1 |
| Live trails | This library, worker | Without trails: time of a frame (frameMs of the stats event) | 12.0 ms |  | 1 |
| Live trails | This library, worker | Without trails: worst frame gap in the 400 ms after a new position | 67 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 5797 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 0.0 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 372 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 1517 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 104 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 6618 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 5.0 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 370 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 1273 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 41 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 2424 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 365 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 838 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 115 ms |  | 1 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 714 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 25460 ms |  | 1 |
| Images | MapLibre GL JS | Frames per second during the updates | 19.7 fps |  | 1 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 82 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 0.0 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 38 ms |  | 1 |
| Images | This library, main thread | addImage and the icon layer: to idle | 538 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 29323 ms |  | 1 |
| Images | This library, main thread | Frames per second during the updates | 17.1 fps |  | 1 |
| Images | This library, main thread | Worst frame gap during the updates | 100 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 12.0 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 26 ms |  | 1 |
| Images | This library, worker | addImage and the icon layer: to idle | 432 ms |  | 1 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 9394 ms |  | 1 |
| Images | This library, worker | Frames per second during the updates | 15.1 fps |  | 1 |
| Images | This library, worker | Worst frame gap during the updates | 116 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 3.0 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 59 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 1021 ms |  | 1 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 8.0 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 1602 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 17.2 fps |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 123 ms |  | 1 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 660 ms |  | 1 |
| Lifecycle | This library, main thread | remove(), median of 8 | 14.0 ms |  | 1 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 |  | 1 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 1151 ms |  | 1 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 13.1 fps |  | 1 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 152 ms |  | 1 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 696 ms |  | 1 |
| Lifecycle | This library, worker | remove(), median of 8 | 1.0 ms |  | 1 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 1233 ms |  | 1 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 12.8 fps |  | 1 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 170 ms |  | 1 |
| Cold start | MapLibre GL JS | First tile request | 414 ms | 400–436 | 5 |
| Cold start | MapLibre GL JS | First frame | 329 ms | 322–343 | 5 |
| Cold start | MapLibre GL JS | Idle | 1419 ms | 1410–1498 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 7 | 7–7 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 6 | 6–6 | 5 |
| Cold start | This library, main thread | First tile request | 423 ms | 407–443 | 5 |
| Cold start | This library, main thread | First frame | 706 ms | 691–724 | 5 |
| Cold start | This library, main thread | Idle | 1186 ms | 1130–1296 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 24 | 24–26 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 7 | 7–7 | 5 |
| Cold start | This library, worker | First tile request | 423 ms | 405–429 | 5 |
| Cold start | This library, worker | First frame | 715 ms | 686–733 | 5 |
| Cold start | This library, worker | Idle | 1118 ms | 953–1197 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 15 | 15–15 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 2 | 2–2 | 5 |
### win32-webkit (webkit 27.2)

win32 10.0.26100 x64, INTEL(R) XEON(R) PLATINUM 8573C



- worker: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

(no benchmark results)

Errors: bench: run 1 of the page did not end within 15 min; the page says: ? | bench: page.$$eval: Target crashed 
## Failed behaviour tests

### darwin-chromium-interact

```
FAIL  [main] compat: line-offset keeps sharp corners, even dashes and the ends of a ring, from the data, after setPaintProperty and on the globe, as MapLibre GL JS (#5214) {"data":{"dark":5068,"off":0},"zero":{"dark":4796,"off":0},"set":{"dark":4247,"off":0},"back":{"dark":4796,"off":0},"globe":{"dark":4719,"off":2.199}}
FAIL  [worker] with a light render listener, a frame whose report goes after the next animation frame of the worker does not cost a vsync (#4621) {"renderer":"worker","renders":20,"perSecond":10.3,"over2px":0,"over05":0,"worst":0.06}
FAIL  [worker] follow: the keys + and - and Shift with an arrow, a drag of the compass and a double click keep the follow around the point, and an arrow key pans and ends it (#4698) {"steps":{"zoomIn":{"most":0.1,"reports":21,"late":0.1,"zoom":17,"bearing":0,"ended":0},"zoomOut":{"most":0.1,"reports":19,"late":0,"zoom":16,"bearing":0,"ended":0},"shiftLeft":{"most":0.1,"reports":21,"late":0,"zoom":16,"bearing":-15,"ended":0},"compass":{"most":0.1,"reports":19,"late":0.1,"zoom":16,"bearing":0,"ended":0},"plus":{"most":0.1,"reports":22,"late":0.1,"zoom":17,"bearing":0,"ended":0},"minus":{"most":0.1,"reports":23,"late":0,"zoom":16,"bearing":0,"ended":0},"compassDrag":{"most":27.4,"reports":25,"late":0.1,"zoom":16,"bearing":20,"ended":0},"dblclick":{"most":0.1,"reports":22,"late":0,"zoom":17,"bearing":20,"ended":0},"arrow":{"most":29.1,"reports":3,"ended":1}},"renderer":"worker"}
FAIL  [worker] compat: line-offset keeps sharp corners, even dashes and the ends of a ring, from the data, after setPaintProperty and on the globe, as MapLibre GL JS (#5214) {"data":{"dark":5068,"off":0},"zero":{"dark":4796,"off":0},"set":{"dark":4247,"off":0},"back":{"dark":4796,"off":0},"globe":{"dark":4719,"off":2.199}}
```

### darwin-chromium-rest

```
FAIL  [worker] a map that follows a live point with a loop stays idle while new positions come (#1870) {"notIdle":1,"moved":0.0012889799999982188}
FAIL  [main] a failed reload of an expired tile fires one error for each tile, with its source, also after more failed reloads (#2072) {"tiles":5,"requests":[2,2,2,2,2],"errors":5,"first":{"sourceId":"s","source":true}}
```

### darwin-firefox-rest

```
FAIL  [worker] loadingGrid: a map without tiles draws the grid by default, darker on a light background and lighter on a dark one; false turns it off, a color sets it, and a map with its tiles or without sources draws none (#3945) {"light":false,"off":0,"red":true,"dark":true,"tiles":0,"none":0}
FAIL  [worker] a color and an opacity that read the zoom and the feature blend each along its own curve (#2791) {"line":[204,102,153],"fill":[255,255,255],"circle":[204,102,153]}
FAIL  [worker] a tilted map draws buildings close in front of the camera, and of two far walls that nearly touch the nearer one (#5494) {"mercator 12":"red","mercator 24":"red","mercator 48":"none","vertical-perspective 12":"red","vertical-perspective 24":"red","vertical-perspective 48":"red","far":"red"}
FAIL  [main] a color and an opacity that read the zoom and the feature blend each along its own curve (#2791) {"line":[204,102,153],"fill":[255,255,255],"circle":[204,102,153]}
FAIL  [main] a tilted map draws buildings close in front of the camera, and of two far walls that nearly touch the nearer one (#5494) {"mercator 12":"red","mercator 24":"red","mercator 48":"none","vertical-perspective 12":"red","vertical-perspective 24":"red","vertical-perspective 48":"red","far":"red"}
FAIL  [worker] pixelRatio with a first view from the server: the map starts at the view of the image and stays there when the ratio changes (#5511) {"before":[147.93333435058594,475.8500213623047,31.63336181640625],"during":[147.93333435058594,475.8500213623047,31.63336181640625],"after":[157.4316515907708,465.54100904553775,31.389328734049855],"views":["2.500000,-1.542633,3.437224"],"image":[2188,1313]}
FAIL  [main] pixelRatio with a first view from the server: the map starts at the view of the image and stays there when the ratio changes (#5511) {"before":[147.93333435058594,475.8500213623047,31.63336181640625],"during":[147.93333435058594,475.8500213623047,31.63336181640625],"after":[157.4316515907708,465.54100904553775,31.389328734049855],"views":["2.500000,-1.542633,3.437224"],"image":[2188,1313]}
FAIL  a layer that takes over at a zoom: the background never shows on a zoom across it by easeTo (#3098) {"first":"0,0,255","samples":199,"last":13.5,"white":["13.16:255,255,255","13.31:255,255,255"]}
FAIL  [main] a tile with max-age=2 is requested again while it is in view, and the map fires idle after reloads {"vector":4,"raster":4,"idles":1,"idle":true}
FAIL  [worker] a tile with max-age=2 is requested again while it is in view, and the map fires idle after reloads {"vector":5,"raster":5,"idles":1,"idle":true}
FAIL  a raster tile whose reload answers 404 loses its old image, and a tile of a lower zoom stands in (#2124) {"first":"0,0,255","last":"255,0,0"}
FAIL  a circle behind the centre of a pitched map is smaller, and circle-pitch-scale: viewport keeps its size (#567) {"usual":[179,215],"viewport":[182,218]}
FAIL  circle-pitch-alignment: map draws the circle on the map, with either circle-pitch-scale (#567) {"flat":[179,205],"flatViewport":[183,206]}
FAIL  worker: the raster 0.5 on the globe fills the cap of the pole at [0, 85], zoom 3, once (#2664) {"n":0,"at":[],"cap":1970,"gray":1956,"twice":0}
FAIL  main: the raster on the globe fills the cap of the pole at [0, 85], zoom 3, once (#2664) {"n":0,"at":[],"cap":1970,"gray":1956,"twice":0}
FAIL  main: the raster 0.5 on the globe fills the cap of the pole at [0, 85], zoom 3, once (#2664) {"n":0,"at":[],"cap":1970,"gray":1956,"twice":0}
```

### linux-chromium-interact

```
FAIL  [worker] maplibre-compat: load and idle fire while the page calls jumpTo in each frame from the start (#4477) {"still":{"load":34,"idle":34},"moving":{"load":5431,"idle":5431}}
```

### linux-chromium-rest

```
(none)
```

### linux-firefox-interact

```
(none)
```

### linux-firefox-rest

```
FAIL  [worker] pixelRatio with a first view from the server: the map starts at the view of the image and stays there when the ratio changes (#5511) {"before":[147.93333435058594,475.8500213623047,31.63336181640625],"during":[147.93333435058594,475.8500213623047,31.63336181640625],"after":[157.4316515907708,465.54100904553775,31.389328734049855],"views":["2.500000,-1.542633,3.437224"],"image":[2188,1313]}
FAIL  [main] pixelRatio with a first view from the server: the map starts at the view of the image and stays there when the ratio changes (#5511) {"before":[147.93333435058594,475.8500213623047,31.63336181640625],"during":[147.93333435058594,475.8500213623047,31.63336181640625],"after":[157.4316515907708,465.54100904553775,31.389328734049855],"views":["2.500000,-1.542633,3.437224"],"image":[2188,1313]}
```

### linux-webkit-interact

```
FAIL  [main] vertical-perspective: 3D terrain below sea level and far above it is drawn at zoom 16 to 18, as in MapLibre GL JS (#5301) [{"mjr":87928,"ml":87904,"missing":824,"off":1912},{"mjr":85905,"ml":83880,"missing":975,"off":4328},{"mjr":87928,"ml":87844,"missing":2072,"off":4232},{"mjr":87927,"ml":87932,"missing":5,"off":307}]
FAIL  [main] a hillshade over a plane has one color, also at the borders of elevation tiles that arrive one after the other, with and without 3D terrain (#5394) {"flat":{"idle":true,"lo":189,"hi":220,"most":1,"pictures":0},"terrain":{"idle":true,"lo":200,"hi":212,"most":1,"pictures":6},"pictures":{"idle":true,"lo":216,"hi":230,"most":1,"pictures":7}}
FAIL  [worker] vertical-perspective: 3D terrain below sea level and far above it is drawn at zoom 16 to 18, as in MapLibre GL JS (#5301) [{"mjr":87928,"ml":87904,"missing":824,"off":1912},{"mjr":85905,"ml":83880,"missing":975,"off":4328},{"mjr":87928,"ml":87844,"missing":2072,"off":4232},{"mjr":87927,"ml":87932,"missing":5,"off":307}]
FAIL  [worker] a hillshade over a plane has one color, also at the borders of elevation tiles that arrive one after the other, with and without 3D terrain (#5394) {"flat":{"idle":true,"lo":189,"hi":220,"most":1,"pictures":0},"terrain":{"idle":true,"lo":200,"hi":212,"most":1,"pictures":5},"pictures":{"idle":true,"lo":216,"hi":230,"most":1,"pictures":6}}
```

### linux-webkit-rest

```
FAIL  [worker] a new map fires no resize and no move event when its container keeps its size, and takes a size that changes before the first call of the observer (#5332) {"200":{"log":"movestart,move,moveend,load,resize","width":200,"want":200,"degrees":8.79},"300":{"log":"movestart,move,moveend,load","width":300,"want":300,"degrees":13.18}}
FAIL  [worker] pixelRatio above the largest canvas of the device draws at the largest ratio that fits, with one warning, and a value that is not a number above 0 warns and follows the screen (#5511) {"most":16384,"first":[16384,164],"small":[900,180],"count":0,"wrong":[300,60],"said":["[map-jr-gl] E1621 The option pixelRatio is x. Give a number above 0, or leave it out to follow devicePixelRatio."],"screen":1}
FAIL  browser: a trail that is sent before a map with startOnVisible starts is drawn (#5349) {"waits":true,"red":0}
```

### win32-chromium-interact

```
FAIL  [worker] while a worker map eases for 6 s, the GPU stays within 8 frames of its engine, so a new worker of the page gets its WebGL context (#4931, #4350, #4999) {"ready":true,"renders":162,"trips":53,"behind":9,"asked":60,"context":142,"moveend":6067,"lastTrip":[6015,6068]}
```

### win32-chromium-rest

```
FAIL  [worker] 3D terrain that goes a few frames after a jump: the map is idle and draws no more frames (#5124) [{"after":2,"drawn":2,"first":true,"again":true,"frames":4},{"after":3,"drawn":3,"first":true,"again":true,"frames":4},{"after":4,"drawn":4,"first":true,"again":true,"frames":3},{"after":5,"drawn":5,"first":true,"again":true,"frames":3},{"after":6,"drawn":6,"first":true,"again":true,"frames":5},{"after":7,"drawn":7,"first":true,"again":true,"frames":3}]
FAIL  preload (main): a jump with preload starts when the tiles of its end view have arrived, and requests no tile after it (#4114) {"moved":10055,"ahead":2,"lastArrived":4660,"after":6}
FAIL  preload (worker): a jump with preload starts when the tiles of its end view have arrived, and requests no tile after it (#4114) {"moved":10046,"ahead":4,"lastArrived":1216,"after":4}
FAIL  [worker] corners of an image source whose GeoJSON takes long to build do not wait for its end (#5472) [{"edge":277,"handle":517},{"edge":277,"handle":517},{"edge":277,"handle":517},{"edge":277,"handle":517},{"edge":457,"handle":517}]
FAIL  [main] corners of an image source whose GeoJSON takes long to build do not wait for its end (#5472) [{"edge":277,"handle":517},{"edge":277,"handle":517},{"edge":277,"handle":517},{"edge":277,"handle":517},{"edge":457,"handle":517}]
```

### win32-firefox-interact

```
(none)
```

### win32-firefox-rest

```
FAIL  [worker] initialView, moveTo and view take roll, state.view.roll follows it, and the map turns with it (#1708) {"first":30,"east":{"x":198.5344459416958,"y":18.11111111111132},"eased":30,"viewed":30,"up":{"x":100,"y":-38.777777777777374},"easeEvents":""}
FAIL  [worker] pixelRatio with a first view from the server: the map starts at the view of the image and stays there when the ratio changes (#5511) {"before":[147.93333435058594,475.8500213623047,31.63336181640625],"during":[147.93333435058594,475.8500213623047,31.63336181640625],"after":[157.4316515907708,465.54100904553775,31.389328734049855],"views":["2.500000,-1.542633,3.437224"],"image":[2188,1313]}
FAIL  [main] pixelRatio with a first view from the server: the map starts at the view of the image and stays there when the ratio changes (#5511) {"before":[147.93333435058594,475.8500213623047,31.63336181640625],"during":[147.93333435058594,475.8500213623047,31.63336181640625],"after":[157.4316515907708,465.54100904553775,31.389328734049855],"views":["2.500000,-1.542633,3.437224"],"image":[2188,1313]}
```

### win32-webkit-interact

```
FAIL  [main] compat: icons and images in text follow their point within 0.25 px in the frames of a zoom with a turn, and icons are on whole device pixels at rest (#4078) {"error":"Error: page.evaluate: Target page, context or browser has been closed"}
FAIL  [main] compat: a turned image of the sprite in text at a point samples only its rectangle of the sheet (#3998) {"error":"Error: page.evaluate: Target crashed "}
FAIL  [main] compat: an image in text with a size for each feature, constant over the zoom, reads single texels while the map pans (#4038) {"error":"Error: page.evaluate: Target crashed "}
FAIL  [main] paint transitions: setPaintProperty and setStyle with diff move a colour over its transition, idle waits, diff: false is at once (#960) {"error":"Error: page.evaluate: Target crashed "}
FAIL  [main] paint transitions: text-color and fill-extrusion-height move over their transition (#972) {"error":"Error: page.evaluate: Target crashed "}
FAIL  [main] light: ambient-color and ambient-intensity color the roof and the walls of a building as in MapLibre GL JS (#5191) {"error":"Error: page.evaluate: Target crashed "}
FAIL  [main] fill-extrusion: a building with a base above its height has walls, as in MapLibre GL JS (#5257) {"error":"Error: page.evaluate: Target crashed "}
FAIL  [main] light: a color with alpha is multiplied by its alpha, as in MapLibre GL JS (#5273) {"error":"Error: page.evaluate: Target crashed "}
FAIL  [main] fill-extrusion-ambient-occlusion-wall-*: the foot of a wall is darker, and its top and the roof are not, as in MapLibre GL JS (#5192) {"error":"Error: page.evaluate: Target crashed "}
FAIL  [main] a change of the light goes over the transition of the style, as in MapLibre GL JS (#5272) {"error":"page.evaluate: Target crashed "}
FAIL  [main] a building height from the zoom and a property is that of the zoom of the map between two levels, also for a query (#5259) {"error":"page.evaluate: Target crashed ","found":[null,null]}
FAIL  [main] the gradient of the sky at zoom 17 and pitch 80 starts where it does in MapLibre GL JS (#5211) {"error":"page.evaluate: Target crashed "}
FAIL  [main] paint transitions: text-translate and icon-translate move a label over their transition with no camera move (#2478) {"error":"Error: page.evaluate: Target crashed "}
FAIL  [main] text-translate moves text along a line as it moves text at a point (#2519) {"error":"Error: page.evaluate: Target crashed "}
FAIL  [main] text along a line on the ground at pitch 85 has the soft glyph edges of MapLibre GL JS (#2668) {"error":"Error: page.evaluate: Target crashed "}
FAIL  [main] the halo of a format section with font-scale 2 is twice as wide as at scale 1, as in MapLibre GL JS (#4028) {"error":"Error: page.evaluate: Target crashed "}
FAIL  [main] text along a line on a pitched map stays along its line in each frame while the map rotates, as in MapLibre GL JS (#3981) {"error":"Error: page.evaluate: Target crashed "}
FAIL  [main] compat: the array of queryRenderedFeatures keeps its features after setPaintProperty and setStyle with a diff, and after setData of another source (#817) {"error":"Error: page.evaluate: Target crashed "}
FAIL  [main] compat: queryRenderedFeatures after setLayoutProperty visibility and setFilter answers with the old values until idle (#2364) {"error":"Error: page.evaluate: Target crashed "}
FAIL  [main] the test run was completed (area drawing) page.evaluate: Target crashed 
FAIL  [main] the test run was completed (area globe) page.evaluate: Target page, context or browser has been closed
FAIL  [main] compat: a source has on, once, off and fire, and gets its own dataloading, data and error events, as in MapLibre GL JS (#1720) {"ours":{"methods":true,"seen":["data","dataloading"],"removed":0,"same":true,"errors":{"r":true,"u":true}},"maplibre":{"methods":true,"seen":["data","dataloading"],"removed":0,"same":true,"errors":{"r":false,"u":true}}}
FAIL  [worker] compat: icons and images in text follow their point within 0.25 px in the frames of a zoom with a turn, and icons are on whole device pixels at rest (#4078) {"error":"Error: page.evaluate: Target page, context or browser has been closed"}
FAIL  [worker] compat: a turned image of the sprite in text at a point samples only its rectangle of the sheet (#3998) {"error":"Error: page.evaluate: Target crashed "}
FAIL  [worker] compat: an image in text with a size for each feature, constant over the zoom, reads single texels while the map pans (#4038) {"error":"Error: page.evaluate: Target crashed "}
FAIL  [worker] paint transitions: setPaintProperty and setStyle with diff move a colour over its transition, idle waits, diff: false is at once (#960) {"error":"Error: page.evaluate: Target crashed "}
FAIL  [worker] paint transitions: text-color and fill-extrusion-height move over their transition (#972) {"error":"Error: page.evaluate: Target crashed "}
FAIL  [worker] light: ambient-color and ambient-intensity color the roof and the walls of a building as in MapLibre GL JS (#5191) {"error":"Error: page.evaluate: Target crashed "}
FAIL  [worker] fill-extrusion: a building with a base above its height has walls, as in MapLibre GL JS (#5257) {"error":"Error: page.evaluate: Target crashed "}
FAIL  [worker] light: a color with alpha is multiplied by its alpha, as in MapLibre GL JS (#5273) {"error":"Error: page.evaluate: Target crashed "}
FAIL  [worker] fill-extrusion-ambient-occlusion-wall-*: the foot of a wall is darker, and its top and the roof are not, as in MapLibre GL JS (#5192) {"error":"Error: page.evaluate: Target crashed "}
FAIL  [worker] a change of the light goes over the transition of the style, as in MapLibre GL JS (#5272) {"error":"page.evaluate: Target crashed "}
FAIL  [worker] a building height from the zoom and a property is that of the zoom of the map between two levels, also for a query (#5259) {"error":"page.evaluate: Target crashed ","found":[null,null]}
FAIL  [worker] the gradient of the sky at zoom 17 and pitch 80 starts where it does in MapLibre GL JS (#5211) {"error":"page.evaluate: Target crashed "}
FAIL  [worker] paint transitions: text-translate and icon-translate move a label over their transition with no camera move (#2478) {"error":"Error: page.evaluate: Target crashed "}
FAIL  [worker] text-translate moves text along a line as it moves text at a point (#2519) {"error":"Error: page.evaluate: Target crashed "}
FAIL  [worker] text along a line on the ground at pitch 85 has the soft glyph edges of MapLibre GL JS (#2668) {"error":"Error: page.evaluate: Target crashed "}
FAIL  [worker] the halo of a format section with font-scale 2 is twice as wide as at scale 1, as in MapLibre GL JS (#4028) {"error":"Error: page.evaluate: Target crashed "}
FAIL  [worker] text along a line on a pitched map stays along its line in each frame while the map rotates, as in MapLibre GL JS (#3981) {"error":"Error: page.evaluate: Target crashed "}
FAIL  [worker] compat: the array of queryRenderedFeatures keeps its features after setPaintProperty and setStyle with a diff, and after setData of another source (#817) {"error":"Error: page.evaluate: Target crashed "}
FAIL  [worker] compat: queryRenderedFeatures after setLayoutProperty visibility and setFilter answers with the old values until idle (#2364) {"error":"Error: page.evaluate: Target crashed "}
FAIL  [worker] the test run was completed (area drawing) page.evaluate: Target crashed 
FAIL  [worker] the globe: queryRenderedFeatures of a rectangle finds the circles, lines and fills that are drawn in it and no other, and a point in a circle finds it near the horizon (#5501) {"circle 3":{"drawn":64,"missed":0,"wrong":0,"now":0,"beside":232,"of":232},"line 3":{"drawn":65,"missed":0,"wrong":0,"now":0,"beside":0,"of":0},"fill 3":{"drawn":70,"missed":0,"wrong":0,"now":0,"beside":0,"of":0},"circle 1.5":{"drawn":529,"missed":0,"wrong":0,"now":0,"beside":32,"of":1808},"line 1.5":{"drawn":533,"missed":0,"wrong":0,"now":0,"beside":0,"of":0},"fill 1.5":{"drawn":546,"missed":0,"wrong":0,"now":0,"beside":0,"of":0},"circle 2":{"drawn":236,"missed":0,"wrong":0,"now":0,"beside":788,"of":788},"line 2":{"drawn":245,"missed":0,"wrong":0,"now":0,"beside":0,"of":0},"fill 2":{"drawn":251,"missed":0,"wrong":0,"now":0,"beside":0,"of":0},"circle 2.9":{"drawn":6,"missed":0,"wrong":67,"now":0,"beside":320,"of":320},"line 2.9":{"drawn":12,"missed":0,"wrong":70,"now":0,"beside":0,"of":0},"fill 2.9":{"drawn":20,"missed":0,"wrong":78,"now":0,"beside":0,"of":0}}
FAIL  no check finished within 120 s after "[worker] easeTo reaches target"; the pages are closed and the suite moves on
FAIL  [worker] the test run was completed (area demo-map) page.evaluate: Target page, context or browser has been closed
FAIL  [worker] the test run was completed (area gestures) page.waitForFunction: Target page, context or browser has been closed
FAIL  [worker] the test run was completed (area events) page.evaluate: Target page, context or browser has been closed
FAIL  [worker] the test run was completed (area requests) page.evaluate: Target page, context or browser has been closed
FAIL  [worker] the test run was completed (area queries) page.evaluate: Target page, context or browser has been closed
FAIL  [worker] the test run was completed (area terrain) page.evaluate: Target page, context or browser has been closed
FAIL  [worker] the test run was completed (area style-and-errors) page.evaluate: Target page, context or browser has been closed
FAIL  [worker] the test run was completed (area raster) page.waitForTimeout: Page crashed
FAIL  [worker] the test run was completed (area terrain-queries) page.evaluate: Target page, context or browser has been closed
FAIL  [worker] the test run was completed (area elevation-and-hash) page.evaluate: Target page, context or browser has been closed
FAIL  [worker] the test run was completed (area beside-maplibre) page.evaluate: Target page, context or browser has been closed
```

### win32-webkit-rest

```
FAIL  [worker] the test run was completed page.evaluate: Target page, context or browser has been closed
FAIL  no check finished within 120 s after "[main] a new map fires no resize and no move event when its container keeps its size, and takes a size that changes before the first call of the observer (#5332)"; the pages are closed and the suite moves on
FAIL  [main] raster-fade-duration: in the main entry a raster layer that gives none shows a tile at once, and one that sets it fades the tile in (#1694) {"error":"Error: page.evaluate: Target page, context or browser has been closed"}
FAIL  [main] the test run was completed page.route: Target page, context or browser has been closed
FAIL  glyph files: the test run was completed page.evaluate: Target page, context or browser has been closed
FAIL  a composite fill-extrusion-color and the labels: the test run was completed page.evaluate: Target page, context or browser has been closed
FAIL  examples, query example (core): the test run was completed page.waitForTimeout: Page crashed
FAIL  examples, query example (compat): each of 10 clicks gets an answer within 6 seconds, also after a jump {"withoutAnswer":["6 (after a jump)"],"slowestMs":1199}
FAIL  examples, query example (compat): the test run was completed page.waitForTimeout: Page crashed
FAIL  examples, harness page: the element form of each example runs in the stage and reaches idle (#1115) basic:ok markers:ok places:ok/1 draggable:ok images:ok terrain:ok globe:ok/3 query:ok hover:ok fit:ok/1 back:ok/1 pmtiles:ok page.evaluate: Target crashed  
FAIL  the test of the background requests of failed tiles was completed page.waitForTimeout: Page crashed
FAIL  the test run was completed page.evaluate: Target page, context or browser has been closed
FAIL  browser: each map-hover pairs its features with the position where the map finds them, also when the pointer leaves the point (#5006) [{"x":300,"sent":"dot","there":"dot"}]
FAIL  browser: a click calls onClick, with the features there {"clicks":0,"features":false}
```

