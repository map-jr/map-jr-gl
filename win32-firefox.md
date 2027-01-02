### win32-firefox (firefox 159.0)

win32 10.0.26100 x64, AMD EPYC 9V45 96-Core Processor                

GPU: ANGLE (Microsoft, Microsoft Basic Render Driver (0x0000008C) Direct3D11 vs_5_0 ps_5_0), or similar · secure context: yes · screen pixel ratio 1 · map-jr-gl 6.23.1, commit unknown · MapLibre GL JS 6.23.1 · Gecko/20100101 Firefox/159.0

Runs of the page: 1 in 8.6 min.

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 1011 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 68 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 980 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 678 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 397 ms |  | 1 |
| Load to idle | This library, main thread | load event | 675 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 593 ms |  | 1 |
| Load to idle | This library, worker | First frame | 378 ms |  | 1 |
| Load to idle | This library, worker | load event | 593 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 4774 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 6.0 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 93.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 351.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 555 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 1803 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 15.3 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 60.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 96.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 138 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 1303 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 15.5 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 60.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 107.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 155 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 1146 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 26.9 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 36.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 49.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 74 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 633 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 21.2 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 46.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 62.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 90 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 702 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 19.3 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 46.5 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 97.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 148 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 1517 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 29.5 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 34.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 37.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 44 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 1051 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 54.8 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 16.0 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 29.0 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 35 ms |  | 1 |
| Globe | This library, worker | Load to idle | 773 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 57.5 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 17.0 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 20.0 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 34 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: frames per second | 32.0 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: 90th percentile frame gap | 38.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: worst frame gap | 54 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: frames per second | 33.0 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: 90th percentile frame gap | 34.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: worst frame gap | 45 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: frames per second | 43.2 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: 90th percentile frame gap | 35.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: worst frame gap | 99 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: frames per second | 32.6 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: 90th percentile frame gap | 46.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: worst frame gap | 108 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: frames per second | 43.8 fps |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: 90th percentile frame gap | 33.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: worst frame gap | 51 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: frames per second | 30.2 fps |  | 1 |
| Dense labels | This library, main thread | Cairo pan: 90th percentile frame gap | 38.0 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: worst frame gap | 57 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: frames per second | 31.1 fps |  | 1 |
| Dense labels | This library, main thread | Cairo turn: 90th percentile frame gap | 42.0 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: worst frame gap | 54 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: frames per second | 31.5 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: 90th percentile frame gap | 45.0 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: worst frame gap | 86 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: frames per second | 29.3 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: 90th percentile frame gap | 61.0 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: worst frame gap | 90 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: frames per second | 36.9 fps |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: 90th percentile frame gap | 45.0 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: worst frame gap | 66 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: frames per second | 29.0 fps |  | 1 |
| Dense labels | This library, worker | Cairo pan: 90th percentile frame gap | 39.0 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: worst frame gap | 78 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: frames per second | 28.5 fps |  | 1 |
| Dense labels | This library, worker | Cairo turn: 90th percentile frame gap | 39.0 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: worst frame gap | 91 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: frames per second | 31.6 fps |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: 90th percentile frame gap | 48.0 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: worst frame gap | 97 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: frames per second | 31.7 fps |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: 90th percentile frame gap | 53.0 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: worst frame gap | 98 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: frames per second | 36.8 fps |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: 90th percentile frame gap | 45.0 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: worst frame gap | 116 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 25.8 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 39.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 41.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 43 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 29.3 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 33.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 41.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 53 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 24.7 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 40.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 48.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 57 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 41.6 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 23.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 32.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 45 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 22.9 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 43.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 47.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 74 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 22.6 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 41.0 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 65.0 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 83 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 21.8 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 44.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 59.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 66 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 41.8 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 21.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 36.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 66 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 22.7 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 44.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 47.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 52 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 20.9 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 44.0 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 83.0 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 108 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 21.2 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 46.0 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 51.0 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 98 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 40.8 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 20.0 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 43.0 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 61 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 17.0 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 59.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 75.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 79 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 19.8 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 49.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 63.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 91 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 16.4 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 61.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 79.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 89 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 28.1 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 31.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 47.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 78 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 15.0 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 66.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 81.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 94 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 15.1 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 63.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 88.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 115 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 14.6 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 69.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 88.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 94 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 26.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 30.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 70.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 96 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 14.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 67.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 73.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 82 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 13.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 67.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 127.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 160 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 14.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 66.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 71.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 128 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 26.2 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 32.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 62.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 96 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 11.2 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 89.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 121.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 135 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 13.0 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 70.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 108.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 128 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 11.3 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 87.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 123.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 143 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 16.6 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 54.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 85.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 105 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 9.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 104.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 132.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 137 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 9.1 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 105.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 136.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 156 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 9.3 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 102.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 149.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 180 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 15.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 58.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 96.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 161 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 9.7 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 101.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 124.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 124 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 9.3 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 96.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 162.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 263 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 10.1 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 95.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 117.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 213 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 15.9 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 51.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 94.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 119 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 56 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 24.0 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 58.0 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 87 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 18 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 31.3 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 49.0 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 85 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 25 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 32.0 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 50.0 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 109 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 482 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 5.6 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 209.0 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 223 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 12 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 32.9 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 48.0 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 71 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 1 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 32.1 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 51.0 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 125 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 476 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Rate of updates: pictures with new data per second (not dropped frames) | 19.7 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 40.0 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 96 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 388 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 508 ms |  | 1 |
| GeoJSON setData | This library, main thread | Rate of updates: pictures with new data per second (not dropped frames) | 17.3 /s |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 34.2 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 110 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 689 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 353 ms |  | 1 |
| GeoJSON setData | This library, worker | Rate of updates: pictures with new data per second (not dropped frames) | 17.6 /s |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 52.5 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 119 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 519 ms |  | 1 |
| Live trails | This library, main thread | With trails: time of a frame (frameMs of the stats event) | 16.3 ms |  | 1 |
| Live trails | This library, main thread | With trails: worst frame gap in the 400 ms after a new position | 52 ms |  | 1 |
| Live trails | This library, main thread | Without trails: time of a frame (frameMs of the stats event) | 21.8 ms |  | 1 |
| Live trails | This library, main thread | Without trails: worst frame gap in the 400 ms after a new position | 42 ms |  | 1 |
| Live trails | This library, worker | With trails: time of a frame (frameMs of the stats event) | 10.8 ms |  | 1 |
| Live trails | This library, worker | With trails: worst frame gap in the 400 ms after a new position | 82 ms |  | 1 |
| Live trails | This library, worker | Without trails: time of a frame (frameMs of the stats event) | 9.0 ms |  | 1 |
| Live trails | This library, worker | Without trails: worst frame gap in the 400 ms after a new position | 54 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 4152 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 0.0 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 378 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 1136 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 85 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 5262 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 5.0 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 389 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 921 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 46 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 2391 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 342 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 669 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 16 ms |  | 1 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 647 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 18331 ms |  | 1 |
| Images | MapLibre GL JS | Frames per second during the updates | 27.3 fps |  | 1 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 57 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 1.0 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 20 ms |  | 1 |
| Images | This library, main thread | addImage and the icon layer: to idle | 485 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 21698 ms |  | 1 |
| Images | This library, main thread | Frames per second during the updates | 23.0 fps |  | 1 |
| Images | This library, main thread | Worst frame gap during the updates | 64 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 21.0 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 30 ms |  | 1 |
| Images | This library, worker | addImage and the icon layer: to idle | 468 ms |  | 1 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 9076 ms |  | 1 |
| Images | This library, worker | Frames per second during the updates | 20.2 fps |  | 1 |
| Images | This library, worker | Worst frame gap during the updates | 89 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 19.0 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 42 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 765 ms |  | 1 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 2.0 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 1346 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 22.9 fps |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 95 ms |  | 1 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 428 ms |  | 1 |
| Lifecycle | This library, main thread | remove(), median of 8 | 1.0 ms |  | 1 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 |  | 1 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 926 ms |  | 1 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 16.6 fps |  | 1 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 119 ms |  | 1 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 539 ms |  | 1 |
| Lifecycle | This library, worker | remove(), median of 8 | 0.5 ms |  | 1 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 869 ms |  | 1 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 16.9 fps |  | 1 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 182 ms |  | 1 |
| Cold start | MapLibre GL JS | First tile request | 441 ms | 428–461 | 5 |
| Cold start | MapLibre GL JS | First frame | 351 ms | 337–364 | 5 |
| Cold start | MapLibre GL JS | Idle | 1291 ms | 1229–1313 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 7 | 7–7 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 6 | 6–6 | 5 |
| Cold start | This library, main thread | First tile request | 444 ms | 432–454 | 5 |
| Cold start | This library, main thread | First frame | 664 ms | 644–678 | 5 |
| Cold start | This library, main thread | Idle | 1017 ms | 985–1041 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 22 | 22–23 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 7 | 7–7 | 5 |
| Cold start | This library, worker | First tile request | 451 ms | 447–453 | 5 |
| Cold start | This library, worker | First frame | 669 ms | 665–687 | 5 |
| Cold start | This library, worker | Idle | 994 ms | 981–1016 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 16 | 16–16 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 2 | 2–2 | 5 |
