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
