### win32-webkit (webkit 27.2)

win32 10.0.26100 x64, AMD EPYC 7763 64-Core Processor                

GPU: Apple GPU · secure context: yes · screen pixel ratio 1 · map-jr-gl 0.12.0, commit unknown · MapLibre GL JS 6.20.0 · AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Safari/605.1.15

Runs of the page: 1 in 9.2 min.

- worker: loaded, renderer main, 4 features at the centre, terrain on (centre 0 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 0 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 1675 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 229 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 1581 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 1222 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 175 ms |  | 1 |
| Load to idle | This library, main thread | load event | 1222 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 895 ms |  | 1 |
| Load to idle | This library, worker | First frame | 78 ms |  | 1 |
| Load to idle | This library, worker | load event | 895 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 5921 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 2.4 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 154.5 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 1053.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 1053 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 1278 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 6.8 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 137.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 197.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 216 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 932 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 6.8 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 135.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 194.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 208 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 2076 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 9.4 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 75.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 184.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 242 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 1675 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 10.7 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 82.5 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 116.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 216 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 1095 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 11.0 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 81.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 117.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 217 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 3030 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 16.9 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 56.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 73.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 79 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 1335 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 46.7 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 20.0 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 25.0 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 56 ms |  | 1 |
| Globe | This library, worker | Load to idle | 1136 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 48.4 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 19.0 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 23.0 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 55 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 15.2 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 64.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 71.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 83 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 13.1 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 68.5 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 111.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 140 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 13.5 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 73.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 83.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 94 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 17.4 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 48.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 92.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 227 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 13.3 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 72.5 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 86.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 88 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 11.3 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 77.5 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 143.0 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 195 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 12.3 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 80.5 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 93.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 95 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 26.1 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 32.5 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 61.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 80 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 13.6 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 72.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 81.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 84 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 11.7 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 79.0 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 107.0 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 177 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 12.1 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 81.0 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 93.0 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 101 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 26.0 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 31.0 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 59.0 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 94 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 9.7 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 103.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 112.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 114 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 7.5 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 134.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 173.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 193 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 7.9 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 127.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 145.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 153 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 8.5 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 106.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 193.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 239 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 8.2 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 121.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 132.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 135 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 7.2 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 123.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 203.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 233 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 7.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 126.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 148.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 171 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 14.5 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 64.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 96.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 118 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 8.5 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 115.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 127.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 135 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 7.7 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 121.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 171.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 206 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 7.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 123.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 150.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 169 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 14.2 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 65.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 97.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 119 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 5.4 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 182.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 224.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 263 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 5.3 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 166.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 253.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 256 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 5.4 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 182.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 215.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 216 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 4.1 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 256.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 326.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 326 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 4.3 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 228.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 256.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 270 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 3.5 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 246.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 443.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 443 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 4.1 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 229.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 318.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 318 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 6.4 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 126.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 251.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 283 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 4.4 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 227.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 234.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 240 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 3.8 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 233.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 474.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 474 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 3.7 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 259.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 341.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 341 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 6.7 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 140.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 187.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 215 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 177 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 6.6 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 223.0 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 254 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 20 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 15.5 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 100.0 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 234 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 1 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 20.4 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 80.0 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 129 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 1116 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 2.4 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 553.0 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 553 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 18 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 19.2 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 81.0 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 176 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 2 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 20.1 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 80.0 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 149 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 409 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Frames per second during the updates | 7.7 fps |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 8.3 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 141 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 170 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 495 ms |  | 1 |
| GeoJSON setData | This library, main thread | Frames per second during the updates | 9.0 fps |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 9.2 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 145 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 296 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 335 ms |  | 1 |
| GeoJSON setData | This library, worker | Frames per second during the updates | 10.0 fps |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 10.0 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 128 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 470 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 7058 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 2.0 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 399 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 2010 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 137 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 7970 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 376 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 2670 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 42 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 8216 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 382 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 2733 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 25 ms |  | 1 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 714 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 34733 ms |  | 1 |
| Images | MapLibre GL JS | Frames per second during the updates | 14.4 fps |  | 1 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 102 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 1.0 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 77 ms |  | 1 |
| Images | This library, main thread | addImage and the icon layer: to idle | 560 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 38382 ms |  | 1 |
| Images | This library, main thread | Frames per second during the updates | 13.0 fps |  | 1 |
| Images | This library, main thread | Worst frame gap during the updates | 112 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 9.0 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 82 ms |  | 1 |
| Images | This library, worker | addImage and the icon layer: to idle | 392 ms |  | 1 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 38266 ms |  | 1 |
| Images | This library, worker | Frames per second during the updates | 13.1 fps |  | 1 |
| Images | This library, worker | Worst frame gap during the updates | 118 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 1.0 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 64 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 1596 ms |  | 1 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 27.0 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 2500 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 10.3 fps |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 205 ms |  | 1 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 822 ms |  | 1 |
| Lifecycle | This library, main thread | remove(), median of 8 | 17.5 ms |  | 1 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 |  | 1 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 1929 ms |  | 1 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 9.1 fps |  | 1 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 246 ms |  | 1 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 750 ms |  | 1 |
| Lifecycle | This library, worker | remove(), median of 8 | 22.0 ms |  | 1 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 2023 ms |  | 1 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 9.1 fps |  | 1 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 224 ms |  | 1 |
| Cold start | MapLibre GL JS | First tile request | 582 ms | 566–776 | 5 |
| Cold start | MapLibre GL JS | First frame | 531 ms | 512–720 | 5 |
| Cold start | MapLibre GL JS | Idle | 2083 ms | 2058–2224 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 9 | 9–9 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, main thread | First tile request | 477 ms | 473–521 | 5 |
| Cold start | This library, main thread | First frame | 513 ms | 509–557 | 5 |
| Cold start | This library, main thread | Idle | 1770 ms | 1726–2272 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 33 | 33–33 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, worker | First tile request | 475 ms | 470–480 | 5 |
| Cold start | This library, worker | First frame | 511 ms | 503–517 | 5 |
| Cold start | This library, worker | Idle | 1805 ms | 1697–1862 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 33 | 33–33 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
