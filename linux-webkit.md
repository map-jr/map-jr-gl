### linux-webkit (webkit 27.2)

linux 7.0.0-1024-azure x64, AMD EPYC 7763 64-Core Processor

GPU: Apple GPU · secure context: yes · screen pixel ratio 1 · map-jr-gl 6.23.1, commit unknown · MapLibre GL JS 6.23.1 · AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Safari/605.1.15

Runs of the page: 1 in 10.9 min.

- worker: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 2603 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 341 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 2523 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 1553 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 165 ms |  | 1 |
| Load to idle | This library, main thread | load event | 1553 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 818 ms |  | 1 |
| Load to idle | This library, worker | First frame | 86 ms |  | 1 |
| Load to idle | This library, worker | load event | 818 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 6039 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 2.7 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 199.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 1070.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 1265 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 3226 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 11.6 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 81.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 118.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 160 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 2625 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 11.0 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 80.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 128.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 177 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 1799 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 7.8 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 124.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 171.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 188 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 1587 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 9.0 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 106.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 139.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 195 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 797 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 9.0 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 106.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 126.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 215 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 3861 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 14.0 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 69.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 80.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 96 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 1575 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 49.9 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 19.0 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 25.0 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 41 ms |  | 1 |
| Globe | This library, worker | Load to idle | 808 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 51.9 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 18.0 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 25.0 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 39 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: frames per second | 12.7 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: 90th percentile frame gap | 108.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: worst frame gap | 129 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: frames per second | 12.5 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: 90th percentile frame gap | 99.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: worst frame gap | 139 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: frames per second | 12.6 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: 90th percentile frame gap | 127.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: worst frame gap | 242 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: frames per second | 12.4 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: 90th percentile frame gap | 148.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: worst frame gap | 174 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: frames per second | 18.4 fps |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: 90th percentile frame gap | 104.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: worst frame gap | 137 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: frames per second | 14.7 fps |  | 1 |
| Dense labels | This library, main thread | Cairo pan: 90th percentile frame gap | 88.0 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: worst frame gap | 114 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: frames per second | 15.6 fps |  | 1 |
| Dense labels | This library, main thread | Cairo turn: 90th percentile frame gap | 76.0 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: worst frame gap | 96 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: frames per second | 18.4 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: 90th percentile frame gap | 65.0 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: worst frame gap | 134 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: frames per second | 14.8 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: 90th percentile frame gap | 105.0 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: worst frame gap | 126 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: frames per second | 24.8 fps |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: 90th percentile frame gap | 81.0 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: worst frame gap | 114 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: frames per second | 14.4 fps |  | 1 |
| Dense labels | This library, worker | Cairo pan: 90th percentile frame gap | 88.0 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: worst frame gap | 103 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: frames per second | 15.4 fps |  | 1 |
| Dense labels | This library, worker | Cairo turn: 90th percentile frame gap | 76.0 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: worst frame gap | 107 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: frames per second | 18.8 fps |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: 90th percentile frame gap | 68.0 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: worst frame gap | 93 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: frames per second | 15.3 fps |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: 90th percentile frame gap | 100.0 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: worst frame gap | 110 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: frames per second | 30.0 fps |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: 90th percentile frame gap | 53.0 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: worst frame gap | 92 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 12.2 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 81.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 93.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 94 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 10.4 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 84.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 140.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 215 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 10.2 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 95.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 107.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 131 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 13.3 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 71.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 114.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 150 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 13.9 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 70.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 80.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 85 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 11.0 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 89.0 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 100.0 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 129 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 10.9 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 92.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 100.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 104 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 22.4 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 35.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 76.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 105 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 14.4 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 67.5 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 76.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 82 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 12.3 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 82.0 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 89.0 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 123 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 11.5 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 87.0 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 95.0 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 100 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 23.9 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 34.0 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 68.0 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 89 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 7.8 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 127.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 139.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 156 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 6.6 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 143.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 199.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 202 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 7.0 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 141.5 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 155.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 167 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 8.8 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 113.5 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 178.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 192 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 9.7 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 101.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 117.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 122 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 7.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 121.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 183.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 192 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 8.4 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 116.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 130.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 147 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 14.1 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 56.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 106.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 144 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 9.7 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 101.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 114.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 120 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 8.3 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 117.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 139.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 194 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 8.5 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 115.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 135.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 138 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 14.5 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 61.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 99.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 121 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 5.3 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 189.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 197.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 205 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 4.5 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 221.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 300.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 300 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 4.8 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 206.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 218.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 296 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 5.4 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 191.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 286.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 293 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 6.4 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 153.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 191.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 205 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 5.5 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 163.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 231.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 297 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 5.9 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 167.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 208.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 215 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 9.1 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 91.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 161.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 193 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 6.5 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 152.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 161.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 202 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 5.7 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 161.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 235.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 246 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 6.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 165.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 178.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 178 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 9.7 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 87.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 133.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 218 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 155 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 10.0 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 149.0 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 179 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 4 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 16.4 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 91.0 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 115 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 1 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 16.6 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 87.0 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 102 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 991 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 2.0 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 785.0 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 785 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 3 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 14.5 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 105.0 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 188 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 3 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 16.7 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 91.0 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 110 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 578 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Rate of updates: pictures with new data per second (not dropped frames) | 7.5 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 8.8 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 167 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 248 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 589 ms |  | 1 |
| GeoJSON setData | This library, main thread | Rate of updates: pictures with new data per second (not dropped frames) | 10.9 /s |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 11.7 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 122 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 224 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 308 ms |  | 1 |
| GeoJSON setData | This library, worker | Rate of updates: pictures with new data per second (not dropped frames) | 11.2 /s |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 12.1 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 167 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 232 ms |  | 1 |
| Live trails | This library, main thread | With trails: time of a frame (frameMs of the stats event) | 40.0 ms |  | 1 |
| Live trails | This library, main thread | With trails: worst frame gap in the 400 ms after a new position | 77 ms |  | 1 |
| Live trails | This library, main thread | Without trails: time of a frame (frameMs of the stats event) | 33.6 ms |  | 1 |
| Live trails | This library, main thread | Without trails: worst frame gap in the 400 ms after a new position | 71 ms |  | 1 |
| Live trails | This library, worker | With trails: time of a frame (frameMs of the stats event) | 39.4 ms |  | 1 |
| Live trails | This library, worker | With trails: worst frame gap in the 400 ms after a new position | 71 ms |  | 1 |
| Live trails | This library, worker | Without trails: time of a frame (frameMs of the stats event) | 32.2 ms |  | 1 |
| Live trails | This library, worker | Without trails: worst frame gap in the 400 ms after a new position | 63 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 8951 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 2.0 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 429 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 2527 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 175 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 8533 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 369 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 1386 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 78 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 8070 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 377 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 1538 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 71 ms |  | 1 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 898 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 41176 ms |  | 1 |
| Images | MapLibre GL JS | Frames per second during the updates | 12.1 fps |  | 1 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 108 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 1.0 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 80 ms |  | 1 |
| Images | This library, main thread | addImage and the icon layer: to idle | 592 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 37218 ms |  | 1 |
| Images | This library, main thread | Frames per second during the updates | 13.4 fps |  | 1 |
| Images | This library, main thread | Worst frame gap during the updates | 104 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 2.0 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 88 ms |  | 1 |
| Images | This library, worker | addImage and the icon layer: to idle | 431 ms |  | 1 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 37554 ms |  | 1 |
| Images | This library, worker | Frames per second during the updates | 13.3 fps |  | 1 |
| Images | This library, worker | Worst frame gap during the updates | 106 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 0.0 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 71 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 1039 ms |  | 1 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 5.5 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 1709 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 7.8 fps |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 166 ms |  | 1 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 492 ms |  | 1 |
| Lifecycle | This library, main thread | remove(), median of 8 | 2.0 ms |  | 1 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 |  | 1 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 1504 ms |  | 1 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 9.1 fps |  | 1 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 195 ms |  | 1 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 496 ms |  | 1 |
| Lifecycle | This library, worker | remove(), median of 8 | 1.0 ms |  | 1 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -10 |  | 1 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 1467 ms |  | 1 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 9.0 fps |  | 1 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 171 ms |  | 1 |
| Cold start | MapLibre GL JS | First tile request | 483 ms | 440–506 | 5 |
| Cold start | MapLibre GL JS | First frame | 377 ms | 371–437 | 5 |
| Cold start | MapLibre GL JS | Idle | 1569 ms | 1445–1612 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 9 | 9–9 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, main thread | First tile request | 429 ms | 415–430 | 5 |
| Cold start | This library, main thread | First frame | 483 ms | 470–486 | 5 |
| Cold start | This library, main thread | Idle | 1593 ms | 1555–1642 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 26 | 26–26 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, worker | First tile request | 658 ms | 651–670 | 5 |
| Cold start | This library, worker | First frame | 718 ms | 713–730 | 5 |
| Cold start | This library, worker | Idle | 1747 ms | 1718–1777 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 28 | 28–28 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
