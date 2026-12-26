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
