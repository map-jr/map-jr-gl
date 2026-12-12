### win32-webkit (webkit 27.2)

win32 10.0.26100 x64, AMD EPYC 7763 64-Core Processor                

GPU: Apple GPU · secure context: yes · screen pixel ratio 1 · map-jr-gl 0.13.0, commit unknown · MapLibre GL JS 6.21.0 · AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Safari/605.1.15

Runs of the page: 1 in 9.4 min.

- worker: loaded, renderer main, 4 features at the centre, terrain on (centre 0 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 0 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 1682 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 226 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 1589 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 1523 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 336 ms |  | 1 |
| Load to idle | This library, main thread | load event | 1523 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 1021 ms |  | 1 |
| Load to idle | This library, worker | First frame | 76 ms |  | 1 |
| Load to idle | This library, worker | load event | 1021 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 6997 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 2.5 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 198.5 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 946.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 946 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 1235 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 7.0 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 131.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 197.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 224 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 888 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 6.6 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 134.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 223.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 268 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 2039 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 9.1 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 90.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 175.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 211 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 1880 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 11.8 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 77.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 108.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 179 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 1099 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 11.4 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 80.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 111.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 164 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 3121 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 16.6 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 57.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 72.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 83 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 1561 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 45.7 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 20.0 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 26.0 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 57 ms |  | 1 |
| Globe | This library, worker | Load to idle | 1122 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 46.8 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 20.0 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 24.0 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 58 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 14.9 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 66.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 72.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 80 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 12.7 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 70.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 120.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 168 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 13.1 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 74.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 87.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 116 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 16.5 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 49.5 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 104.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 244 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 13.1 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 74.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 83.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 96 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 11.2 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 81.0 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 141.0 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 177 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 11.6 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 84.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 95.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 108 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 23.0 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 32.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 78.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 194 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 13.3 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 73.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 85.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 90 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 11.9 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 78.0 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 99.0 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 170 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 11.9 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 83.0 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 94.0 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 98 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 24.0 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 33.0 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 69.0 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 100 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 9.6 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 102.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 114.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 119 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 8.5 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 106.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 178.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 205 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 9.1 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 107.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 124.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 124 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 10.2 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 89.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 152.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 223 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 8.6 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 113.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 128.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 130 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 7.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 120.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 176.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 238 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 7.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 124.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 155.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 160 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 13.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 59.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 96.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 192 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 8.7 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 113.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 125.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 126 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 8.0 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 118.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 182.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 218 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 7.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 124.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 150.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 157 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 14.0 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 58.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 92.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 168 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 6.5 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 151.5 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 165.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 167 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 5.7 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 163.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 249.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 289 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 6.2 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 158.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 171.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 198 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 6.7 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 127.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 242.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 288 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 5.8 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 168.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 183.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 183 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 5.3 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 179.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 210.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 326 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 5.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 179.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 187.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 187 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 8.3 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 98.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 192.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 267 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 5.8 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 171.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 182.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 194 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 5.5 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 168.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 228.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 252 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 5.7 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 172.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 183.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 184 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 9.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 99.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 167.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 195 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 148 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 11.7 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 138.0 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 220 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 5 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 19.4 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 84.0 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 161 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 2 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 19.5 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 79.0 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 139 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 1166 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 2.5 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 601.0 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 601 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 2 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 18.7 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 83.0 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 162 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 2 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 18.8 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 80.0 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 169 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 382 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Frames per second during the updates | 7.8 fps |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 9.2 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 152 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 174 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 722 ms |  | 1 |
| GeoJSON setData | This library, main thread | Frames per second during the updates | 9.9 fps |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 10.0 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 124 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 204 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 288 ms |  | 1 |
| GeoJSON setData | This library, worker | Frames per second during the updates | 10.3 fps |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 10.4 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 122 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 289 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 6966 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 408 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 2082 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 140 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 8161 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 316 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 2659 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 46 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 8273 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 306 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 2762 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 23 ms |  | 1 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 722 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 35172 ms |  | 1 |
| Images | MapLibre GL JS | Frames per second during the updates | 14.2 fps |  | 1 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 98 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 1.0 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 67 ms |  | 1 |
| Images | This library, main thread | addImage and the icon layer: to idle | 577 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 39022 ms |  | 1 |
| Images | This library, main thread | Frames per second during the updates | 12.8 fps |  | 1 |
| Images | This library, main thread | Worst frame gap during the updates | 108 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 6.0 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 77 ms |  | 1 |
| Images | This library, worker | addImage and the icon layer: to idle | 386 ms |  | 1 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 41799 ms |  | 1 |
| Images | This library, worker | Frames per second during the updates | 12.0 fps |  | 1 |
| Images | This library, worker | Worst frame gap during the updates | 141 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 1.0 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 87 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 2010 ms |  | 1 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 28.0 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 3285 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 6.7 fps |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 279 ms |  | 1 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 1144 ms |  | 1 |
| Lifecycle | This library, main thread | remove(), median of 8 | 51.0 ms |  | 1 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 |  | 1 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 2965 ms |  | 1 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 5.4 fps |  | 1 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 344 ms |  | 1 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 1110 ms |  | 1 |
| Lifecycle | This library, worker | remove(), median of 8 | 17.5 ms |  | 1 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 2863 ms |  | 1 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 6.3 fps |  | 1 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 398 ms |  | 1 |
| Cold start | MapLibre GL JS | First tile request | 633 ms | 597–961 | 5 |
| Cold start | MapLibre GL JS | First frame | 570 ms | 543–813 | 5 |
| Cold start | MapLibre GL JS | Idle | 2193 ms | 2157–2955 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 9 | 9–9 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, main thread | First tile request | 541 ms | 532–543 | 5 |
| Cold start | This library, main thread | First frame | 590 ms | 564–596 | 5 |
| Cold start | This library, main thread | Idle | 1860 ms | 1826–1909 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 34 | 34–34 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, worker | First tile request | 547 ms | 537–575 | 5 |
| Cold start | This library, worker | First frame | 617 ms | 590–633 | 5 |
| Cold start | This library, worker | Idle | 1885 ms | 1874–1937 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 34 | 34–34 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
