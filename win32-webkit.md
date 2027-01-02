### win32-webkit (webkit 27.2)

win32 10.0.26100 x64, AMD EPYC 7763 64-Core Processor                

GPU: Apple GPU · secure context: yes · screen pixel ratio 1 · map-jr-gl 6.23.1, commit unknown · MapLibre GL JS 6.23.1 · AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Safari/605.1.15

Runs of the page: 1 in 11.4 min.

- worker: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 1606 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 223 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 1544 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 1320 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 200 ms |  | 1 |
| Load to idle | This library, main thread | load event | 1320 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 963 ms |  | 1 |
| Load to idle | This library, worker | First frame | 95 ms |  | 1 |
| Load to idle | This library, worker | load event | 963 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 5828 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 2.2 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 164.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 1049.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 1049 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 3587 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 8.4 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 105.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 166.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 253 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 2406 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 8.6 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 103.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 166.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 207 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 2062 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 9.3 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 79.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 205.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 264 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 1930 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 10.9 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 82.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 121.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 221 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 1003 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 11.0 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 85.5 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 117.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 156 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 3201 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 17.0 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 56.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 71.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 85 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 1810 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 44.6 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 21.0 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 26.0 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 53 ms |  | 1 |
| Globe | This library, worker | Load to idle | 1426 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 44.6 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 20.0 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 27.0 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 56 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: frames per second | 14.9 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: 90th percentile frame gap | 94.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: worst frame gap | 120 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: frames per second | 12.1 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: 90th percentile frame gap | 120.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: worst frame gap | 125 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: frames per second | 11.5 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: 90th percentile frame gap | 247.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: worst frame gap | 359 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: frames per second | 8.5 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: 90th percentile frame gap | 308.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: worst frame gap | 519 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: frames per second | 9.4 fps |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: 90th percentile frame gap | 247.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: worst frame gap | 312 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: frames per second | 11.6 fps |  | 1 |
| Dense labels | This library, main thread | Cairo pan: 90th percentile frame gap | 119.0 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: worst frame gap | 194 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: frames per second | 12.2 fps |  | 1 |
| Dense labels | This library, main thread | Cairo turn: 90th percentile frame gap | 99.0 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: worst frame gap | 136 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: frames per second | 17.5 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: 90th percentile frame gap | 85.0 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: worst frame gap | 126 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: frames per second | 12.9 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: 90th percentile frame gap | 129.0 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: worst frame gap | 165 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: frames per second | 28.4 fps |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: 90th percentile frame gap | 56.0 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: worst frame gap | 139 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: frames per second | 15.9 fps |  | 1 |
| Dense labels | This library, worker | Cairo pan: 90th percentile frame gap | 71.0 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: worst frame gap | 117 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: frames per second | 16.7 fps |  | 1 |
| Dense labels | This library, worker | Cairo turn: 90th percentile frame gap | 69.0 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: worst frame gap | 92 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: frames per second | 15.4 fps |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: 90th percentile frame gap | 101.0 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: worst frame gap | 122 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: frames per second | 11.1 fps |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: 90th percentile frame gap | 164.0 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: worst frame gap | 242 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: frames per second | 19.6 fps |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: 90th percentile frame gap | 112.0 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: worst frame gap | 154 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 10.7 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 91.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 105.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 124 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 8.8 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 97.5 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 189.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 238 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 9.6 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 100.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 123.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 137 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 11.0 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 85.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 160.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 244 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 7.8 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 110.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 183.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 274 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 7.3 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 128.5 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 201.0 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 252 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 7.9 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 116.5 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 149.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 212 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 15.8 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 44.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 106.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 224 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 8.8 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 108.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 120.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 184 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 8.4 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 107.0 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 178.0 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 214 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 8.6 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 111.0 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 136.0 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 143 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 18.2 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 43.0 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 85.0 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 189 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 9.7 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 100.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 112.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 118 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 8.5 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 108.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 177.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 177 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 9.0 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 110.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 124.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 134 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 9.8 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 85.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 183.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 244 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 7.5 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 121.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 174.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 206 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 7.2 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 119.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 216.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 249 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 8.0 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 122.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 136.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 143 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 13.4 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 62.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 112.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 138 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 8.5 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 115.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 126.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 128 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 7.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 120.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 163.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 205 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 8.1 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 122.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 136.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 136 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 13.7 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 60.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 103.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 173 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 6.4 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 154.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 164.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 165 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 5.7 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 162.5 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 254.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 267 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 6.2 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 160.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 178.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 183 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 6.5 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 147.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 230.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 233 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 5.7 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 174.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 186.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 190 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 5.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 180.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 234.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 331 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 5.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 172.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 189.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 201 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 8.5 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 98.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 170.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 232 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 5.7 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 173.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 183.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 184 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 5.4 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 169.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 238.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 262 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 5.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 175.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 190.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 201 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 8.7 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 99.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 163.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 187 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 150 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 11.7 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 148.0 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 164 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 6 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 18.4 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 80.0 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 144 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 1 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 18.5 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 79.0 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 149 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 1134 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 2.4 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 564.0 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 564 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 14 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 17.6 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 97.0 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 148 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 2 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 18.1 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 84.0 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 130 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 420 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Rate of updates: pictures with new data per second (not dropped frames) | 7.6 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 8.8 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 146 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 182 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 458 ms |  | 1 |
| GeoJSON setData | This library, main thread | Rate of updates: pictures with new data per second (not dropped frames) | 9.6 /s |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 9.6 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 126 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 323 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 368 ms |  | 1 |
| GeoJSON setData | This library, worker | Rate of updates: pictures with new data per second (not dropped frames) | 9.5 /s |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 9.6 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 193 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 205 ms |  | 1 |
| Live trails | This library, main thread | With trails: time of a frame (frameMs of the stats event) | 13.0 ms |  | 1 |
| Live trails | This library, main thread | With trails: worst frame gap in the 400 ms after a new position | 86 ms |  | 1 |
| Live trails | This library, main thread | Without trails: time of a frame (frameMs of the stats event) | 7.0 ms |  | 1 |
| Live trails | This library, main thread | Without trails: worst frame gap in the 400 ms after a new position | 60 ms |  | 1 |
| Live trails | This library, worker | With trails: time of a frame (frameMs of the stats event) | 11.2 ms |  | 1 |
| Live trails | This library, worker | With trails: worst frame gap in the 400 ms after a new position | 94 ms |  | 1 |
| Live trails | This library, worker | Without trails: time of a frame (frameMs of the stats event) | 7.1 ms |  | 1 |
| Live trails | This library, worker | Without trails: worst frame gap in the 400 ms after a new position | 59 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 7084 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 404 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 2060 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 158 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 8550 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 377 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 1978 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 26 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 9312 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 316 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 2022 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 22 ms |  | 1 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 781 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 34910 ms |  | 1 |
| Images | MapLibre GL JS | Frames per second during the updates | 14.3 fps |  | 1 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 105 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 1.0 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 71 ms |  | 1 |
| Images | This library, main thread | addImage and the icon layer: to idle | 418 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 40709 ms |  | 1 |
| Images | This library, main thread | Frames per second during the updates | 12.3 fps |  | 1 |
| Images | This library, main thread | Worst frame gap during the updates | 169 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 2.0 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 80 ms |  | 1 |
| Images | This library, worker | addImage and the icon layer: to idle | 430 ms |  | 1 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 39943 ms |  | 1 |
| Images | This library, worker | Frames per second during the updates | 12.5 fps |  | 1 |
| Images | This library, worker | Worst frame gap during the updates | 112 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 14.0 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 67 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 1604 ms |  | 1 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 26.5 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 2564 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 10.1 fps |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 172 ms |  | 1 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 873 ms |  | 1 |
| Lifecycle | This library, main thread | remove(), median of 8 | 31.5 ms |  | 1 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 |  | 1 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 2452 ms |  | 1 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 8.9 fps |  | 1 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 240 ms |  | 1 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 872 ms |  | 1 |
| Lifecycle | This library, worker | remove(), median of 8 | 26.0 ms |  | 1 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 2358 ms |  | 1 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 8.9 fps |  | 1 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 233 ms |  | 1 |
| Cold start | MapLibre GL JS | First tile request | 550 ms | 546–582 | 5 |
| Cold start | MapLibre GL JS | First frame | 494 ms | 491–527 | 5 |
| Cold start | MapLibre GL JS | Idle | 2068 ms | 2041–2152 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 9 | 9–9 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, main thread | First tile request | 501 ms | 495–519 | 5 |
| Cold start | This library, main thread | First frame | 552 ms | 545–624 | 5 |
| Cold start | This library, main thread | Idle | 2023 ms | 1932–2028 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 28 | 28–28 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, worker | First tile request | 502 ms | 491–514 | 5 |
| Cold start | This library, worker | First frame | 556 ms | 541–587 | 5 |
| Cold start | This library, worker | Idle | 2015 ms | 1948–2058 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 28 | 28–28 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
