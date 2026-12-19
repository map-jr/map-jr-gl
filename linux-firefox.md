### linux-firefox (firefox 159.0)

linux 7.0.0-1024-azure x64, AMD EPYC 7763 64-Core Processor

GPU: llvmpipe, or similar · secure context: yes · screen pixel ratio 1 · map-jr-gl 0.15.0, commit unknown · MapLibre GL JS 6.21.0 · Gecko/20100101 Firefox/159.0

Runs of the page: 1 in 10.6 min.

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 1771 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 153 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 1672 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 1201 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 185 ms |  | 1 |
| Load to idle | This library, main thread | load event | 1201 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 549 ms |  | 1 |
| Load to idle | This library, worker | First frame | 147 ms |  | 1 |
| Load to idle | This library, worker | load event | 549 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 3503 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 7.1 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 67.5 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 427.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 657 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 2471 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 12.4 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 72.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 137.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 198 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 1753 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 32.9 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 17.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 28.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 495 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 6715 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 11.5 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 86.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 144.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 201 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 1198 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 9.4 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 107.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 177.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 280 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 1199 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 25.2 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 16.5 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 27.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 898 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 2974 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 18.2 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 52.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 68.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 72 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 1144 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 56.1 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 17.0 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 21.0 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 43 ms |  | 1 |
| Globe | This library, worker | Load to idle | 783 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 58.7 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 17.0 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 20.0 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 52 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: frames per second | 18.7 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: 90th percentile frame gap | 81.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: worst frame gap | 100 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: frames per second | 17.3 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: 90th percentile frame gap | 84.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: worst frame gap | 134 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: frames per second | 35.8 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: 90th percentile frame gap | 50.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: worst frame gap | 70 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: frames per second | 18.4 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: 90th percentile frame gap | 90.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: worst frame gap | 126 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: frames per second | 34.0 fps |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: 90th percentile frame gap | 53.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: worst frame gap | 93 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: frames per second | 18.0 fps |  | 1 |
| Dense labels | This library, main thread | Cairo pan: 90th percentile frame gap | 77.0 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: worst frame gap | 136 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: frames per second | 17.2 fps |  | 1 |
| Dense labels | This library, main thread | Cairo turn: 90th percentile frame gap | 82.0 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: worst frame gap | 199 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: frames per second | 20.4 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: 90th percentile frame gap | 72.0 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: worst frame gap | 127 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: frames per second | 16.6 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: 90th percentile frame gap | 116.0 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: worst frame gap | 154 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: frames per second | 29.3 fps |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: 90th percentile frame gap | 67.0 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: worst frame gap | 191 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: frames per second | 43.1 fps |  | 1 |
| Dense labels | This library, worker | Cairo pan: 90th percentile frame gap | 27.0 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: worst frame gap | 390 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: frames per second | 41.5 fps |  | 1 |
| Dense labels | This library, worker | Cairo turn: 90th percentile frame gap | 29.0 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: worst frame gap | 601 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: frames per second | 30.8 fps |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: 90th percentile frame gap | 26.0 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: worst frame gap | 1131 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: frames per second | 29.6 fps |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: 90th percentile frame gap | 29.0 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: worst frame gap | 991 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: frames per second | 53.9 fps |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: 90th percentile frame gap | 26.0 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: worst frame gap | 80 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 16.2 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 67.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 70.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 85 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 13.8 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 68.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 104.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 142 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 12.5 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 84.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 92.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 103 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 21.8 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 40.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 71.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 91 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 16.0 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 68.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 79.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 103 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 12.4 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 73.0 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 122.0 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 220 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 12.0 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 84.5 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 102.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 144 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 23.2 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 36.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 84.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 105 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 50.4 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 17.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 34.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 53 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 52.4 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 18.0 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 37.0 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 37 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 15.6 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 15.0 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 29.0 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 1790 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 56.5 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 17.0 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 29.0 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 37 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 10.4 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 101.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 116.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 121 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 8.3 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 109.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 182.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 222 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 8.9 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 114.5 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 134.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 202 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 11.4 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 90.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 129.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 185 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 9.7 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 102.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 126.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 139 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 8.0 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 119.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 229.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 259 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 8.3 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 122.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 138.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 211 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 11.1 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 71.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 160.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 206 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 50.5 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 35.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 51 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 52.2 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 34.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 36 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 7.6 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 124.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 226.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 262 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 12.3 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 67.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 145.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 173 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 6.8 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 150.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 170.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 212 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 5.6 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 156.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 283.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 304 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 6.3 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 156.5 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 170.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 175 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 7.3 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 150.5 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 214.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 224 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 6.2 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 155.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 189.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 310 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 5.2 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 171.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 341.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 393 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 5.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 173.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 205.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 301 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 7.9 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 115.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 223.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 238 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 6.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 153.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 181.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 185 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 5.2 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 172.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 302.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 459 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 5.4 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 186.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 220.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 310 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 7.7 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 101.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 240.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 245 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 104 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 18.5 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 84.0 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 112 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 2 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 19.6 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 97.0 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 144 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 1 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 19.4 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 90.0 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 152 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 995 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 4.9 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 251.0 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 254 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 2 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 19.1 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 89.0 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 148 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 2 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 18.7 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 89.0 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 164 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 375 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Frames per second during the updates | 11.6 fps |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 12.1 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 147 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 241 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 660 ms |  | 1 |
| GeoJSON setData | This library, main thread | Frames per second during the updates | 9.7 fps |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 10.4 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 189 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 190 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 708 ms |  | 1 |
| GeoJSON setData | This library, worker | Frames per second during the updates | 10.2 fps |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 11.3 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 191 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 426 ms |  | 1 |
| Live trails | This library, main thread | With trails: time of a frame (frameMs of the stats event) | 11.1 ms |  | 1 |
| Live trails | This library, main thread | With trails: worst frame gap in the 400 ms after a new position | 87 ms |  | 1 |
| Live trails | This library, main thread | Without trails: time of a frame (frameMs of the stats event) | 6.1 ms |  | 1 |
| Live trails | This library, main thread | Without trails: worst frame gap in the 400 ms after a new position | 76 ms |  | 1 |
| Live trails | This library, worker | With trails: time of a frame (frameMs of the stats event) | 11.3 ms |  | 1 |
| Live trails | This library, worker | With trails: worst frame gap in the 400 ms after a new position | 264 ms |  | 1 |
| Live trails | This library, worker | Without trails: time of a frame (frameMs of the stats event) | 5.9 ms |  | 1 |
| Live trails | This library, worker | Without trails: worst frame gap in the 400 ms after a new position | 75 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 6767 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 0.0 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 374 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 1820 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 134 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 7016 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 4.0 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 345 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 2161 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 17 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 7079 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 319 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 2196 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 19 ms |  | 1 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 747 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 32135 ms |  | 1 |
| Images | MapLibre GL JS | Frames per second during the updates | 15.6 fps |  | 1 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 92 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 0.0 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 69 ms |  | 1 |
| Images | This library, main thread | addImage and the icon layer: to idle | 439 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 31798 ms |  | 1 |
| Images | This library, main thread | Frames per second during the updates | 15.7 fps |  | 1 |
| Images | This library, main thread | Worst frame gap during the updates | 107 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 1.0 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 67 ms |  | 1 |
| Images | This library, worker | addImage and the icon layer: to idle | 498 ms |  | 1 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 32185 ms |  | 1 |
| Images | This library, worker | Frames per second during the updates | 15.5 fps |  | 1 |
| Images | This library, worker | Worst frame gap during the updates | 107 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 2.0 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 40 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 976 ms |  | 1 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 3.0 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 1668 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 10.3 fps |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 163 ms |  | 1 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 565 ms |  | 1 |
| Lifecycle | This library, main thread | remove(), median of 8 | 1.0 ms |  | 1 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 |  | 1 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 1243 ms |  | 1 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 9.5 fps |  | 1 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 294 ms |  | 1 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 586 ms |  | 1 |
| Lifecycle | This library, worker | remove(), median of 8 | 0.5 ms |  | 1 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 1417 ms |  | 1 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 9.8 fps |  | 1 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 310 ms |  | 1 |
| Cold start | MapLibre GL JS | First tile request | 486 ms | 483–512 | 5 |
| Cold start | MapLibre GL JS | First frame | 388 ms | 384–405 | 5 |
| Cold start | MapLibre GL JS | Idle | 1444 ms | 1381–1504 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 7 | 7–7 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 6 | 6–6 | 5 |
| Cold start | This library, main thread | First tile request | 478 ms | 471–491 | 5 |
| Cold start | This library, main thread | First frame | 518 ms | 512–530 | 5 |
| Cold start | This library, main thread | Idle | 1231 ms | 1145–1260 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 30 | 30–30 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 7 | 7–7 | 5 |
| Cold start | This library, worker | First tile request | 485 ms | 478–495 | 5 |
| Cold start | This library, worker | First frame | 524 ms | 516–534 | 5 |
| Cold start | This library, worker | Idle | 1209 ms | 1082–1269 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 15 | 15–15 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 2 | 2–2 | 5 |
