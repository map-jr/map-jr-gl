### win32-chromium (chromium 159.0.8154.6)

win32 10.0.26100 x64, AMD EPYC 9V45 96-Core Processor                

GPU: ANGLE (Microsoft, Microsoft Basic Render Driver (0x0000008C) Direct3D11 vs_5_0 ps_5_0, D3D11) · secure context: yes · screen pixel ratio 1 · map-jr-gl 6.23.1, commit unknown · MapLibre GL JS 6.23.1 · AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/159.0.8154.6 Safari/537.36

Runs of the page: 1 in 9.3 min.

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 755 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 146 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 738 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 669 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 86 ms |  | 1 |
| Load to idle | This library, main thread | load event | 669 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 570 ms |  | 1 |
| Load to idle | This library, worker | First frame | 62 ms |  | 1 |
| Load to idle | This library, worker | load event | 570 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 4431 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 7.6 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 72.7 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 221.6 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 645 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 1743 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 16.3 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 53.6 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 106.8 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 308 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 2455 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 14.5 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 59.3 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 126.2 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 230 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 1608 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 23.5 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 39.9 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 73.1 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 91 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 1492 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 23.1 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 37.5 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 73.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 208 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 1250 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 22.1 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 46.4 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 82.7 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 125 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 2440 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 25.7 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 39.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 51.8 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 79 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 939 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 60.2 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 16.7 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 17.9 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 21 ms |  | 1 |
| Globe | This library, worker | Load to idle | 752 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 59.7 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 16.6 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 22.6 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 45 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: frames per second | 30.6 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: 90th percentile frame gap | 55.2 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: worst frame gap | 79 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: frames per second | 32.4 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: 90th percentile frame gap | 48.2 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: worst frame gap | 54 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: frames per second | 32.1 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: 90th percentile frame gap | 39.3 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: worst frame gap | 472 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: frames per second | 30.3 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: 90th percentile frame gap | 47.6 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: worst frame gap | 83 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: frames per second | 36.9 fps |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: 90th percentile frame gap | 37.9 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: worst frame gap | 237 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: frames per second | 27.6 fps |  | 1 |
| Dense labels | This library, main thread | Cairo pan: 90th percentile frame gap | 52.1 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: worst frame gap | 72 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: frames per second | 28.6 fps |  | 1 |
| Dense labels | This library, main thread | Cairo turn: 90th percentile frame gap | 46.9 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: worst frame gap | 63 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: frames per second | 36.6 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: 90th percentile frame gap | 43.5 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: worst frame gap | 69 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: frames per second | 31.7 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: 90th percentile frame gap | 54.0 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: worst frame gap | 79 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: frames per second | 35.3 fps |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: 90th percentile frame gap | 40.2 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: worst frame gap | 298 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: frames per second | 28.3 fps |  | 1 |
| Dense labels | This library, worker | Cairo pan: 90th percentile frame gap | 65.9 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: worst frame gap | 75 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: frames per second | 29.3 fps |  | 1 |
| Dense labels | This library, worker | Cairo turn: 90th percentile frame gap | 54.6 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: worst frame gap | 67 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: frames per second | 36.5 fps |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: 90th percentile frame gap | 42.8 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: worst frame gap | 103 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: frames per second | 32.7 fps |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: 90th percentile frame gap | 54.1 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: worst frame gap | 145 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: frames per second | 35.1 fps |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: 90th percentile frame gap | 40.7 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: worst frame gap | 466 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 25.2 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 38.9 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 52.8 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 82 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 31.5 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 27.8 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 48.7 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 69 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 21.8 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 44.7 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 66.5 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 70 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 43.1 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 19.4 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 39.7 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 56 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 321 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 23.6 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 39.7 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 64.5 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 96 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 22.1 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 40.7 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 70.5 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 131 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 20.8 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 49.5 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 61.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 94 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 42.5 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 19.6 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 41.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 77 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 1144 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 21.1 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 45.6 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 69.4 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 117 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 23.3 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 37.2 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 63.6 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 204 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 19.5 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 52.0 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 78.3 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 157 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 42.1 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 19.8 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 45.8 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 69 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 16.5 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 56.9 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 97.4 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 147 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 20.0 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 42.4 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 83.3 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 117 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 14.1 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 66.8 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 108.9 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 331 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 26.6 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 32.4 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 55.7 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 117 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 1622 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 18.6 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 51.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 72.6 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 170 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 11.2 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 56.6 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 132.3 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 560 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 13.3 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 68.2 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 104.2 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 222 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 26.0 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 34.4 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 57.2 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 99 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 569 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 14.3 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 65.8 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 126.1 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 181 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 13.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 63.4 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 107.1 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 201 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 13.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 65.1 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 125.6 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 171 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 25.4 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 41.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 65.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 118 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 12.2 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 87.7 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 134.1 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 163 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 12.3 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 68.8 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 131.1 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 315 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 9.8 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 72.5 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 164.9 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 408 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 15.2 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 53.1 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 102.4 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 153 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 1728 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 14.4 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 67.7 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 106.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 147 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 5.2 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 108.4 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 228.8 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 1040 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 9.8 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 77.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 131.6 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 727 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 13.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 73.6 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 122.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 154 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 479 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 11.3 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 78.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 125.2 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 241 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 9.2 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 114.1 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 187.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 243 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 8.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 99.6 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 334.9 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 425 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 15.7 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 57.8 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 99.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 227 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 48 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 19.4 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 70.2 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 100 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 18 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 36.9 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 46.7 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 87 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 1 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 39.5 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 48.5 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 116 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 312 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 2.5 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 503.3 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 595 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 1 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 34.3 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 45.0 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 105 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 1 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 41.3 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 42.4 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 100 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 515 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Rate of updates: pictures with new data per second (not dropped frames) | 17.8 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 48.8 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 97 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 414 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 370 ms |  | 1 |
| GeoJSON setData | This library, main thread | Rate of updates: pictures with new data per second (not dropped frames) | 16.9 /s |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 56.7 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 112 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 718 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 604 ms |  | 1 |
| GeoJSON setData | This library, worker | Rate of updates: pictures with new data per second (not dropped frames) | 17.3 /s |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 60.0 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 97 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 964 ms |  | 1 |
| Live trails | This library, main thread | With trails: time of a frame (frameMs of the stats event) | 21.3 ms |  | 1 |
| Live trails | This library, main thread | With trails: worst frame gap in the 400 ms after a new position | 54 ms |  | 1 |
| Live trails | This library, main thread | Without trails: time of a frame (frameMs of the stats event) | 19.3 ms |  | 1 |
| Live trails | This library, main thread | Without trails: worst frame gap in the 400 ms after a new position | 49 ms |  | 1 |
| Live trails | This library, worker | With trails: time of a frame (frameMs of the stats event) | 17.6 ms |  | 1 |
| Live trails | This library, worker | With trails: worst frame gap in the 400 ms after a new position | 97 ms |  | 1 |
| Live trails | This library, worker | Without trails: time of a frame (frameMs of the stats event) | 18.7 ms |  | 1 |
| Live trails | This library, worker | Without trails: worst frame gap in the 400 ms after a new position | 73 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 4518 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 13.8 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 393 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 1316 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 76 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 5672 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 16.6 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 415 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 690 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 41 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 2142 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 1.8 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 498 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 1146 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 50 ms |  | 1 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 855 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 21857 ms |  | 1 |
| Images | MapLibre GL JS | Frames per second during the updates | 22.9 fps |  | 1 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 97 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 0.5 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 44 ms |  | 1 |
| Images | This library, main thread | addImage and the icon layer: to idle | 774 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 25211 ms |  | 1 |
| Images | This library, main thread | Frames per second during the updates | 19.8 fps |  | 1 |
| Images | This library, main thread | Worst frame gap during the updates | 100 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 3.3 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 43 ms |  | 1 |
| Images | This library, worker | addImage and the icon layer: to idle | 865 ms |  | 1 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 9741 ms |  | 1 |
| Images | This library, worker | Frames per second during the updates | 19.7 fps |  | 1 |
| Images | This library, worker | Worst frame gap during the updates | 158 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 19.2 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 65 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 618 ms |  | 1 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 53.8 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 885 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 20.5 fps |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 89 ms |  | 1 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 531 ms |  | 1 |
| Lifecycle | This library, main thread | remove(), median of 8 | 43.3 ms |  | 1 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 |  | 1 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 896 ms |  | 1 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 17.8 fps |  | 1 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 127 ms |  | 1 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 612 ms |  | 1 |
| Lifecycle | This library, worker | remove(), median of 8 | 1.8 ms |  | 1 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 1089 ms |  | 1 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 18.5 fps |  | 1 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 217 ms |  | 1 |
| Cold start | MapLibre GL JS | First tile request | 407 ms | 398–416 | 5 |
| Cold start | MapLibre GL JS | First frame | 299 ms | 292–305 | 5 |
| Cold start | MapLibre GL JS | Idle | 1048 ms | 992–1056 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 7 | 7–7 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, main thread | First tile request | 421 ms | 408–431 | 5 |
| Cold start | This library, main thread | First frame | 432 ms | 419–444 | 5 |
| Cold start | This library, main thread | Idle | 1044 ms | 984–1111 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 24 | 22–25 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, worker | First tile request | 421 ms | 418–433 | 5 |
| Cold start | This library, worker | First frame | 433 ms | 430–445 | 5 |
| Cold start | This library, worker | Idle | 1060 ms | 1050–1088 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 16 | 15–16 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
