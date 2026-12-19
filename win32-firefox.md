### win32-firefox (firefox 159.0)

win32 10.0.26100 x64, AMD EPYC 9V45 96-Core Processor                

GPU: ANGLE (Microsoft, Microsoft Basic Render Driver (0x0000008C) Direct3D11 vs_5_0 ps_5_0), or similar · secure context: yes · screen pixel ratio 1 · map-jr-gl 0.15.0, commit unknown · MapLibre GL JS 6.21.0 · Gecko/20100101 Firefox/159.0

Runs of the page: 1 in 9.1 min.

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 1048 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 88 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 956 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 650 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 310 ms |  | 1 |
| Load to idle | This library, main thread | load event | 639 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 482 ms |  | 1 |
| Load to idle | This library, worker | First frame | 284 ms |  | 1 |
| Load to idle | This library, worker | load event | 482 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 5715 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 6.3 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 155.5 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 361.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 379 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 1785 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 13.1 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 71.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 114.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 149 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 1993 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 17.6 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 40.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 126.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 319 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 1201 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 23.4 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 41.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 62.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 72 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 754 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 19.7 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 49.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 70.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 92 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 881 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 21.6 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 41.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 79.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 158 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 1693 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 27.3 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 37.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 39.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 42 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 1008 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 54.3 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 17.0 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 27.0 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 36 ms |  | 1 |
| Globe | This library, worker | Load to idle | 675 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 56.6 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 16.0 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 27.0 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 39 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: frames per second | 27.9 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: 90th percentile frame gap | 42.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: worst frame gap | 50 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: frames per second | 29.8 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: 90th percentile frame gap | 39.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: worst frame gap | 58 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: frames per second | 41.4 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: 90th percentile frame gap | 29.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: worst frame gap | 102 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: frames per second | 28.7 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: 90th percentile frame gap | 58.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: worst frame gap | 90 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: frames per second | 44.5 fps |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: 90th percentile frame gap | 32.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: worst frame gap | 61 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: frames per second | 26.2 fps |  | 1 |
| Dense labels | This library, main thread | Cairo pan: 90th percentile frame gap | 47.0 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: worst frame gap | 83 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: frames per second | 27.5 fps |  | 1 |
| Dense labels | This library, main thread | Cairo turn: 90th percentile frame gap | 47.0 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: worst frame gap | 69 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: frames per second | 29.7 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: 90th percentile frame gap | 52.0 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: worst frame gap | 71 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: frames per second | 28.1 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: 90th percentile frame gap | 55.0 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: worst frame gap | 69 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: frames per second | 36.6 fps |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: 90th percentile frame gap | 50.0 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: worst frame gap | 91 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: frames per second | 25.8 fps |  | 1 |
| Dense labels | This library, worker | Cairo pan: 90th percentile frame gap | 50.0 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: worst frame gap | 91 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: frames per second | 26.7 fps |  | 1 |
| Dense labels | This library, worker | Cairo turn: 90th percentile frame gap | 50.0 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: worst frame gap | 124 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: frames per second | 32.2 fps |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: 90th percentile frame gap | 48.0 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: worst frame gap | 102 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: frames per second | 26.5 fps |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: 90th percentile frame gap | 58.0 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: worst frame gap | 83 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: frames per second | 36.2 fps |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: 90th percentile frame gap | 42.0 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: worst frame gap | 87 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 23.2 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 43.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 45.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 69 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 26.7 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 35.5 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 46.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 70 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 21.5 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 46.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 57.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 64 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 41.3 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 21.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 36.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 48 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 19.9 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 51.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 53.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 93 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 17.5 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 55.0 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 73.0 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 108 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 19.0 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 52.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 68.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 107 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 38.4 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 21.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 47.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 76 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 21.1 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 44.5 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 87.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 113 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 18.1 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 54.0 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 81.0 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 108 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 19.4 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 50.0 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 72.0 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 97 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 35.3 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 23.0 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 48.0 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 131 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 14.4 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 69.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 78.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 109 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 17.9 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 50.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 72.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 100 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 14.2 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 70.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 89.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 96 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 23.3 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 36.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 59.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 93 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 13.2 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 76.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 108.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 133 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 11.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 89.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 116.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 122 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 12.0 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 82.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 113.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 138 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 21.4 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 38.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 85.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 99 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 13.6 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 75.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 111.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 173 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 12.1 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 78.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 140.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 174 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 13.4 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 71.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 121.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 160 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 21.3 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 42.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 90.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 100 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 10.4 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 99.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 137.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 151 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 11.1 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 86.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 107.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 146 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 10.0 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 95.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 131.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 162 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 15.1 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 60.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 78.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 136 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 8.9 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 116.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 160.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 179 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 8.4 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 114.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 164.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 169 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 8.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 113.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 176.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 188 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 13.7 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 73.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 102.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 122 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 19.3 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 47.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 95.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 218 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 5.8 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 162.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 324.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 324 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 12.9 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 60.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 185.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 306 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 7.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 71.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 420.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 526 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 60 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 21.2 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 61.0 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 83 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 12 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 30.6 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 51.0 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 107 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 1 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 30.3 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 60.0 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 84 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 547 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 4.8 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 244.0 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 259 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 13 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 28.4 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 62.0 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 104 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 1 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 28.9 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 56.0 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 173 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 423 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Frames per second during the updates | 17.7 fps |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 37.9 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 125 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 515 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 490 ms |  | 1 |
| GeoJSON setData | This library, main thread | Frames per second during the updates | 15.8 fps |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 35.0 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 126 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 941 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 412 ms |  | 1 |
| GeoJSON setData | This library, worker | Frames per second during the updates | 15.2 fps |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 42.9 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 131 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 676 ms |  | 1 |
| Live trails | This library, main thread | With trails: time of a frame (frameMs of the stats event) | 24.4 ms |  | 1 |
| Live trails | This library, main thread | With trails: worst frame gap in the 400 ms after a new position | 58 ms |  | 1 |
| Live trails | This library, main thread | Without trails: time of a frame (frameMs of the stats event) | 25.4 ms |  | 1 |
| Live trails | This library, main thread | Without trails: worst frame gap in the 400 ms after a new position | 53 ms |  | 1 |
| Live trails | This library, worker | With trails: time of a frame (frameMs of the stats event) | 26.7 ms |  | 1 |
| Live trails | This library, worker | With trails: worst frame gap in the 400 ms after a new position | 129 ms |  | 1 |
| Live trails | This library, worker | Without trails: time of a frame (frameMs of the stats event) | 24.6 ms |  | 1 |
| Live trails | This library, worker | Without trails: worst frame gap in the 400 ms after a new position | 58 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 4324 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 0.0 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 329 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 1174 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 81 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 6187 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 3.0 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 374 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 1611 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 16 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 2705 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 0.0 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 399 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 1643 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 73 ms |  | 1 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 851 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 19900 ms |  | 1 |
| Images | MapLibre GL JS | Frames per second during the updates | 25.2 fps |  | 1 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 65 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 1.0 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 29 ms |  | 1 |
| Images | This library, main thread | addImage and the icon layer: to idle | 465 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 23891 ms |  | 1 |
| Images | This library, main thread | Frames per second during the updates | 20.9 fps |  | 1 |
| Images | This library, main thread | Worst frame gap during the updates | 92 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 14.0 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 39 ms |  | 1 |
| Images | This library, worker | addImage and the icon layer: to idle | 399 ms |  | 1 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 14262 ms |  | 1 |
| Images | This library, worker | Frames per second during the updates | 22.0 fps |  | 1 |
| Images | This library, worker | Worst frame gap during the updates | 583 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 18.0 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 58 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 868 ms |  | 1 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 2.5 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 1423 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 21.8 fps |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 97 ms |  | 1 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 470 ms |  | 1 |
| Lifecycle | This library, main thread | remove(), median of 8 | 12.0 ms |  | 1 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 |  | 1 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 939 ms |  | 1 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 15.3 fps |  | 1 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 170 ms |  | 1 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 583 ms |  | 1 |
| Lifecycle | This library, worker | remove(), median of 8 | 0.0 ms |  | 1 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 1100 ms |  | 1 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 15.9 fps |  | 1 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 278 ms |  | 1 |
| Cold start | MapLibre GL JS | First tile request | 448 ms | 431–485 | 5 |
| Cold start | MapLibre GL JS | First frame | 361 ms | 340–370 | 5 |
| Cold start | MapLibre GL JS | Idle | 1333 ms | 1299–1375 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 7 | 7–7 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 6 | 6–6 | 5 |
| Cold start | This library, main thread | First tile request | 438 ms | 421–472 | 5 |
| Cold start | This library, main thread | First frame | 591 ms | 565–625 | 5 |
| Cold start | This library, main thread | Idle | 1054 ms | 1011–1132 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 29 | 29–30 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 7 | 7–7 | 5 |
| Cold start | This library, worker | First tile request | 449 ms | 444–454 | 5 |
| Cold start | This library, worker | First frame | 601 ms | 599–608 | 5 |
| Cold start | This library, worker | Idle | 1121 ms | 1059–1184 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 15 | 15–15 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 2 | 2–2 | 5 |
