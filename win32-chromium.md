### win32-chromium (chromium 159.0.8154.6)

win32 10.0.26100 x64, AMD EPYC 9V45 96-Core Processor                

GPU: ANGLE (Microsoft, Microsoft Basic Render Driver (0x0000008C) Direct3D11 vs_5_0 ps_5_0, D3D11) · secure context: yes · screen pixel ratio 1 · map-jr-gl 0.15.0, commit unknown · MapLibre GL JS 6.21.0 · AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/159.0.8154.6 Safari/537.36

Runs of the page: 1 in 9.2 min.

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 924 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 138 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 814 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 627 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 70 ms |  | 1 |
| Load to idle | This library, main thread | load event | 627 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 424 ms |  | 1 |
| Load to idle | This library, worker | First frame | 48 ms |  | 1 |
| Load to idle | This library, worker | load event | 421 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 2984 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 12.6 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 50.2 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 175.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 319 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 1480 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 16.2 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 38.8 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 97.2 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 594 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 6288 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 16.1 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 41.3 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 107.2 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 606 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 642 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 30.8 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 28.7 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 50.4 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 153 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 1127 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 23.7 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 34.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 71.1 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 298 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 1286 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 24.2 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 37.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 80.7 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 152 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 8574 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 28.6 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 34.8 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 51.6 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 98 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 1270 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 60.1 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 16.6 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 17.6 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 30 ms |  | 1 |
| Globe | This library, worker | Load to idle | 428 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 59.3 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 16.5 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 21.6 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 33 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: frames per second | 35.2 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: 90th percentile frame gap | 47.6 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: worst frame gap | 74 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: frames per second | 37.1 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: 90th percentile frame gap | 43.6 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: worst frame gap | 58 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: frames per second | 22.6 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: 90th percentile frame gap | 102.1 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: worst frame gap | 538 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: frames per second | 34.1 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: 90th percentile frame gap | 56.5 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: worst frame gap | 86 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: frames per second | 45.9 fps |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: 90th percentile frame gap | 31.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: worst frame gap | 175 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: frames per second | 30.0 fps |  | 1 |
| Dense labels | This library, main thread | Cairo pan: 90th percentile frame gap | 42.2 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: worst frame gap | 77 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: frames per second | 30.8 fps |  | 1 |
| Dense labels | This library, main thread | Cairo turn: 90th percentile frame gap | 36.5 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: worst frame gap | 65 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: frames per second | 40.3 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: 90th percentile frame gap | 35.7 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: worst frame gap | 176 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: frames per second | 33.6 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: 90th percentile frame gap | 48.9 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: worst frame gap | 77 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: frames per second | 37.7 fps |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: 90th percentile frame gap | 34.8 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: worst frame gap | 402 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: frames per second | 29.1 fps |  | 1 |
| Dense labels | This library, worker | Cairo pan: 90th percentile frame gap | 57.0 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: worst frame gap | 75 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: frames per second | 31.1 fps |  | 1 |
| Dense labels | This library, worker | Cairo turn: 90th percentile frame gap | 42.7 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: worst frame gap | 55 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: frames per second | 34.3 fps |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: 90th percentile frame gap | 48.5 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: worst frame gap | 66 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: frames per second | 33.8 fps |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: 90th percentile frame gap | 45.7 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: worst frame gap | 83 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: frames per second | 35.9 fps |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: 90th percentile frame gap | 43.1 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: worst frame gap | 395 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 26.9 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 36.1 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 53.3 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 75 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 31.7 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 29.4 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 48.6 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 91 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 25.8 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 36.9 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 61.2 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 83 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 45.9 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 17.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 30.6 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 138 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 275 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 23.3 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 38.6 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 67.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 114 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 23.9 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 37.0 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 54.8 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 183 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 21.3 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 40.5 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 70.6 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 127 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 40.6 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 18.2 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 35.6 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 218 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 280 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 23.4 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 42.7 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 55.6 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 74 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 20.6 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 41.6 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 82.0 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 123 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 20.5 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 48.0 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 73.2 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 122 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 40.5 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 19.3 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 40.3 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 116 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 19.2 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 46.9 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 89.7 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 153 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 19.9 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 44.6 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 87.9 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 146 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 15.1 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 56.5 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 92.9 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 265 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 28.6 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 30.3 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 64.8 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 160 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 1307 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 19.3 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 52.6 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 69.9 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 136 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 10.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 64.6 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 181.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 562 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 13.1 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 73.7 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 117.7 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 208 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 26.6 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 32.6 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 55.9 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 116 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 63 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 17.7 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 58.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 69.2 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 152 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 12.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 58.7 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 105.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 413 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 14.3 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 66.1 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 103.2 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 120 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 25.1 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 33.1 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 68.1 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 133 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 15.4 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 58.1 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 99.6 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 249 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 11.9 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 54.7 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 173.2 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 593 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 11.0 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 71.7 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 187.9 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 331 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 17.1 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 47.8 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 83.8 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 364 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 582 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 14.4 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 59.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 138.6 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 143 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 5.8 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 89.6 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 399.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 1072 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 11.1 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 96.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 119.3 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 243 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 11.3 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 54.4 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 100.2 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 815 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 541 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 13.9 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 76.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 96.7 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 135 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 6.2 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 101.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 527.1 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 618 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 9.7 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 96.4 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 183.6 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 215 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 17.8 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 52.2 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 100.8 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 128 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 64 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 53 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 22.0 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 61.8 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 96 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 18 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 39.2 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 43.4 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 74 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 0 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 35.1 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 48.7 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 88 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 249 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 3.4 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 418.8 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 529 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 14 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 45.0 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 37.4 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 101 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 1 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 42.1 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 42.4 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 83 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 554 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Frames per second during the updates | 20.4 fps |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 52.9 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 102 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 421 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 400 ms |  | 1 |
| GeoJSON setData | This library, main thread | Frames per second during the updates | 16.7 fps |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 53.8 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 151 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 994 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 554 ms |  | 1 |
| GeoJSON setData | This library, worker | Frames per second during the updates | 19.4 fps |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 57.1 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 101 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 1060 ms |  | 1 |
| Live trails | This library, main thread | With trails: time of a frame (frameMs of the stats event) | 19.9 ms |  | 1 |
| Live trails | This library, main thread | With trails: worst frame gap in the 400 ms after a new position | 103 ms |  | 1 |
| Live trails | This library, main thread | Without trails: time of a frame (frameMs of the stats event) | 19.7 ms |  | 1 |
| Live trails | This library, main thread | Without trails: worst frame gap in the 400 ms after a new position | 44 ms |  | 1 |
| Live trails | This library, worker | With trails: time of a frame (frameMs of the stats event) | 15.4 ms |  | 1 |
| Live trails | This library, worker | With trails: worst frame gap in the 400 ms after a new position | 57 ms |  | 1 |
| Live trails | This library, worker | Without trails: time of a frame (frameMs of the stats event) | 15.9 ms |  | 1 |
| Live trails | This library, worker | Without trails: worst frame gap in the 400 ms after a new position | 49 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 3982 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 0.5 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 374 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 1169 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 118 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 4989 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 0.2 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 420 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 1794 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 28 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 2166 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 5.0 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 410 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 1131 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 34 ms |  | 1 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 893 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 18316 ms |  | 1 |
| Images | MapLibre GL JS | Frames per second during the updates | 27.3 fps |  | 1 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 133 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 2.1 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 45 ms |  | 1 |
| Images | This library, main thread | addImage and the icon layer: to idle | 1235 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 21738 ms |  | 1 |
| Images | This library, main thread | Frames per second during the updates | 23.0 fps |  | 1 |
| Images | This library, main thread | Worst frame gap during the updates | 98 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 5.1 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 40 ms |  | 1 |
| Images | This library, worker | addImage and the icon layer: to idle | 450 ms |  | 1 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 10220 ms |  | 1 |
| Images | This library, worker | Frames per second during the updates | 22.9 fps |  | 1 |
| Images | This library, worker | Worst frame gap during the updates | 179 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 31.4 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 85 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 507 ms |  | 1 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 48.5 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 727 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 25.8 fps |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 89 ms |  | 1 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 334 ms |  | 1 |
| Lifecycle | This library, main thread | remove(), median of 8 | 37.1 ms |  | 1 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 |  | 1 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 848 ms |  | 1 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 18.7 fps |  | 1 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 96 ms |  | 1 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 405 ms |  | 1 |
| Lifecycle | This library, worker | remove(), median of 8 | 2.5 ms |  | 1 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 1400 ms |  | 1 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 18.5 fps |  | 1 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 266 ms |  | 1 |
| Cold start | MapLibre GL JS | First tile request | 455 ms | 440–468 | 5 |
| Cold start | MapLibre GL JS | First frame | 333 ms | 325–352 | 5 |
| Cold start | MapLibre GL JS | Idle | 1114 ms | 1076–1162 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 7 | 7–7 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, main thread | First tile request | 453 ms | 439–459 | 5 |
| Cold start | This library, main thread | First frame | 460 ms | 448–470 | 5 |
| Cold start | This library, main thread | Idle | 1096 ms | 961–1181 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 30 | 30–30 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, worker | First tile request | 444 ms | 431–458 | 5 |
| Cold start | This library, worker | First frame | 454 ms | 440–468 | 5 |
| Cold start | This library, worker | Idle | 1107 ms | 1046–1148 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 15 | 13–15 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
