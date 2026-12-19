### win32-webkit (webkit 27.2)

win32 10.0.26100 x64, AMD EPYC 9V45 96-Core Processor                

GPU: Apple GPU · secure context: yes · screen pixel ratio 1 · map-jr-gl 0.15.0, commit unknown · MapLibre GL JS 6.21.0 · AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Safari/605.1.15

Runs of the page: 1 in 9.3 min.

- worker: loaded, renderer main, 4 features at the centre, terrain on (centre 0 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 0 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 959 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 127 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 901 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 782 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 118 ms |  | 1 |
| Load to idle | This library, main thread | load event | 782 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 495 ms |  | 1 |
| Load to idle | This library, worker | First frame | 101 ms |  | 1 |
| Load to idle | This library, worker | load event | 495 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 3812 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 4.1 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 150.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 579.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 803 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 870 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 12.1 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 78.5 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 101.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 125 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 602 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 10.5 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 92.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 119.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 167 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 1244 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 15.7 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 48.5 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 102.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 196 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 1097 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 17.9 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 51.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 72.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 111 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 700 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 17.2 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 56.5 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 68.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 100 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 3235 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 24.7 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 38.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 49.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 82 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 921 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 69.4 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 13.0 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 17.0 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 43 ms |  | 1 |
| Globe | This library, worker | Load to idle | 649 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 70.9 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 13.0 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 17.0 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 34 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: frames per second | 24.5 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: 90th percentile frame gap | 61.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: worst frame gap | 111 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: frames per second | 24.3 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: 90th percentile frame gap | 53.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: worst frame gap | 71 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: frames per second | 28.6 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: 90th percentile frame gap | 68.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: worst frame gap | 191 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: frames per second | 26.9 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: 90th percentile frame gap | 57.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: worst frame gap | 202 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: frames per second | 32.4 fps |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: 90th percentile frame gap | 58.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: worst frame gap | 120 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: frames per second | 24.6 fps |  | 1 |
| Dense labels | This library, main thread | Cairo pan: 90th percentile frame gap | 57.0 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: worst frame gap | 64 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: frames per second | 23.7 fps |  | 1 |
| Dense labels | This library, main thread | Cairo turn: 90th percentile frame gap | 48.0 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: worst frame gap | 78 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: frames per second | 26.0 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: 90th percentile frame gap | 59.0 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: worst frame gap | 74 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: frames per second | 26.3 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: 90th percentile frame gap | 62.0 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: worst frame gap | 98 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: frames per second | 41.0 fps |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: 90th percentile frame gap | 54.0 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: worst frame gap | 96 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: frames per second | 25.7 fps |  | 1 |
| Dense labels | This library, worker | Cairo pan: 90th percentile frame gap | 45.0 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: worst frame gap | 72 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: frames per second | 24.8 fps |  | 1 |
| Dense labels | This library, worker | Cairo turn: 90th percentile frame gap | 46.0 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: worst frame gap | 61 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: frames per second | 26.3 fps |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: 90th percentile frame gap | 69.0 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: worst frame gap | 87 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: frames per second | 27.2 fps |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: 90th percentile frame gap | 62.0 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: worst frame gap | 97 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: frames per second | 41.9 fps |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: 90th percentile frame gap | 44.0 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: worst frame gap | 73 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 24.3 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 40.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 44.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 56 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 19.2 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 46.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 72.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 100 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 19.9 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 49.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 57.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 62 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 27.5 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 27.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 69.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 150 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 15.2 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 64.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 74.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 82 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 13.3 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 69.0 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 81.0 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 177 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 13.9 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 70.5 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 79.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 98 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 27.3 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 29.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 59.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 93 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 15.6 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 63.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 70.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 77 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 13.9 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 68.5 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 84.0 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 122 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 16.8 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 56.0 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 73.0 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 83 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 35.2 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 23.0 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 40.0 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 97 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 13.1 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 71.5 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 91.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 129 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 11.6 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 79.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 141.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 153 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 10.3 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 94.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 108.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 141 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 11.8 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 72.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 166.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 222 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 9.5 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 103.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 115.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 123 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 8.1 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 116.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 161.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 227 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 9.1 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 110.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 117.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 123 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 15.0 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 56.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 98.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 156 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 9.7 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 101.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 112.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 117 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 8.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 109.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 149.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 161 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 8.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 111.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 122.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 125 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 15.6 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 57.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 98.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 120 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 8.0 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 124.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 137.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 139 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 8.9 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 108.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 154.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 160 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 8.3 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 107.5 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 150.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 239 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 11.5 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 76.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 131.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 183 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 8.9 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 111.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 119.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 121 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 8.3 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 113.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 141.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 197 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 8.8 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 113.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 122.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 122 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 13.3 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 64.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 108.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 173 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 8.5 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 112.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 123.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 166 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 8.5 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 111.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 159.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 160 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 8.5 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 116.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 129.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 138 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 13.5 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 66.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 103.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 126 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 65 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 21.5 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 68.0 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 127 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 4 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 28.8 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 53.0 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 130 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 0 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 31.6 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 50.0 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 87 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 481 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 4.3 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 311.0 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 322 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 1 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 30.9 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 49.0 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 115 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 2 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 30.8 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 51.0 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 90 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 263 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Frames per second during the updates | 13.5 fps |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 14.2 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 86 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 105 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 337 ms |  | 1 |
| GeoJSON setData | This library, main thread | Frames per second during the updates | 15.2 fps |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 15.8 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 85 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 196 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 224 ms |  | 1 |
| GeoJSON setData | This library, worker | Frames per second during the updates | 15.7 fps |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 16.3 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 104 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 128 ms |  | 1 |
| Live trails | This library, main thread | With trails: time of a frame (frameMs of the stats event) | 11.8 ms |  | 1 |
| Live trails | This library, main thread | With trails: worst frame gap in the 400 ms after a new position | 72 ms |  | 1 |
| Live trails | This library, main thread | Without trails: time of a frame (frameMs of the stats event) | 4.8 ms |  | 1 |
| Live trails | This library, main thread | Without trails: worst frame gap in the 400 ms after a new position | 12467 ms |  | 1 |
| Live trails | This library, worker | With trails: time of a frame (frameMs of the stats event) | 12.3 ms |  | 1 |
| Live trails | This library, worker | With trails: worst frame gap in the 400 ms after a new position | 67 ms |  | 1 |
| Live trails | This library, worker | Without trails: time of a frame (frameMs of the stats event) | 4.4 ms |  | 1 |
| Live trails | This library, worker | Without trails: worst frame gap in the 400 ms after a new position | 52 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 4577 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 368 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 1313 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 91 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 5662 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 2.0 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 346 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 1729 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 36 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 5622 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 354 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 1782 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 26 ms |  | 1 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 667 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 23134 ms |  | 1 |
| Images | MapLibre GL JS | Frames per second during the updates | 21.6 fps |  | 1 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 76 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 0.0 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 45 ms |  | 1 |
| Images | This library, main thread | addImage and the icon layer: to idle | 332 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 25999 ms |  | 1 |
| Images | This library, main thread | Frames per second during the updates | 19.2 fps |  | 1 |
| Images | This library, main thread | Worst frame gap during the updates | 74 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 17.0 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 57 ms |  | 1 |
| Images | This library, worker | addImage and the icon layer: to idle | 306 ms |  | 1 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 26647 ms |  | 1 |
| Images | This library, worker | Frames per second during the updates | 18.8 fps |  | 1 |
| Images | This library, worker | Worst frame gap during the updates | 124 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 8.0 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 43 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 977 ms |  | 1 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 20.5 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 1577 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 16.4 fps |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 115 ms |  | 1 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 503 ms |  | 1 |
| Lifecycle | This library, main thread | remove(), median of 8 | 16.5 ms |  | 1 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 |  | 1 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 1127 ms |  | 1 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 15.7 fps |  | 1 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 147 ms |  | 1 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 513 ms |  | 1 |
| Lifecycle | This library, worker | remove(), median of 8 | 11.0 ms |  | 1 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 1292 ms |  | 1 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 15.4 fps |  | 1 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 139 ms |  | 1 |
| Cold start | MapLibre GL JS | First tile request | 475 ms | 459–493 | 5 |
| Cold start | MapLibre GL JS | First frame | 392 ms | 378–411 | 5 |
| Cold start | MapLibre GL JS | Idle | 1465 ms | 1431–1509 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 9 | 9–9 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, main thread | First tile request | 424 ms | 415–452 | 5 |
| Cold start | This library, main thread | First frame | 468 ms | 456–504 | 5 |
| Cold start | This library, main thread | Idle | 1355 ms | 1310–1400 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 33 | 33–33 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, worker | First tile request | 445 ms | 425–458 | 5 |
| Cold start | This library, worker | First frame | 497 ms | 466–503 | 5 |
| Cold start | This library, worker | Idle | 1370 ms | 1335–1417 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 33 | 33–33 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
