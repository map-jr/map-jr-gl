### win32-webkit (webkit 27.2)

win32 10.0.26100 x64, AMD EPYC 7763 64-Core Processor                

GPU: Apple GPU · secure context: yes · screen pixel ratio 1 · map-jr-gl 0.12.0, commit unknown · MapLibre GL JS 6.20.0 · AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Safari/605.1.15

Runs of the page: 1 in 9.2 min.

- worker: loaded, renderer main, 4 features at the centre, terrain on (centre 0 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 0 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 1645 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 235 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 1569 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 1234 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 201 ms |  | 1 |
| Load to idle | This library, main thread | load event | 1233 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 759 ms |  | 1 |
| Load to idle | This library, worker | First frame | 79 ms |  | 1 |
| Load to idle | This library, worker | load event | 759 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 5385 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 2.1 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 163.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 1548.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 1548 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 1408 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 6.7 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 140.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 200.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 235 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 997 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 6.9 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 139.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 209.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 251 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 2190 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 8.6 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 88.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 192.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 251 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 1665 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 11.0 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 85.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 113.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 195 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 1018 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 11.2 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 83.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 114.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 168 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 3072 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 16.6 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 57.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 72.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 83 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 1260 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 45.8 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 20.0 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 26.0 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 69 ms |  | 1 |
| Globe | This library, worker | Load to idle | 1166 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 47.6 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 19.0 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 24.0 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 58 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 14.9 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 65.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 72.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 79 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 12.4 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 70.5 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 128.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 153 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 12.9 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 75.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 90.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 99 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 16.8 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 42.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 118.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 207 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 13.3 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 73.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 83.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 96 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 11.1 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 79.0 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 147.0 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 171 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 12.0 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 82.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 91.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 105 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 25.7 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 33.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 59.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 83 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 13.3 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 73.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 84.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 93 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 11.9 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 79.0 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 118.0 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 153 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 12.3 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 80.0 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 90.0 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 97 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 26.0 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 32.0 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 55.0 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 79 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 9.6 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 102.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 111.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 116 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 8.9 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 105.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 184.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 205 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 9.1 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 108.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 119.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 120 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 10.7 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 84.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 141.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 210 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 8.6 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 114.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 126.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 128 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 7.7 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 118.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 195.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 222 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 7.7 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 124.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 142.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 185 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 14.5 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 62.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 92.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 129 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 8.6 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 114.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 127.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 127 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 7.7 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 118.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 160.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 232 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 8.2 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 119.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 130.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 147 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 14.6 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 59.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 92.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 127 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 6.5 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 152.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 164.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 164 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 5.8 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 161.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 218.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 243 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 6.2 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 159.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 175.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 187 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 6.4 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 151.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 215.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 272 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 5.7 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 170.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 184.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 186 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 5.2 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 175.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 244.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 281 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 5.8 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 171.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 180.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 181 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 9.3 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 97.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 143.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 155 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 5.8 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 169.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 181.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 182 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 5.4 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 179.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 229.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 238 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 5.7 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 171.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 192.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 209 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 9.4 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 101.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 140.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 155 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 152 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 11.5 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 132.0 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 250 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 5 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 20.5 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 74.0 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 131 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 1 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 20.9 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 77.0 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 129 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 1141 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 2.5 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 554.0 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 554 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 3 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 20.0 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 79.0 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 158 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 2 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 19.9 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 78.0 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 136 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 429 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Frames per second during the updates | 7.7 fps |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 8.8 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 156 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 182 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 430 ms |  | 1 |
| GeoJSON setData | This library, main thread | Frames per second during the updates | 10.2 fps |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 10.4 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 136 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 302 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 331 ms |  | 1 |
| GeoJSON setData | This library, worker | Frames per second during the updates | 9.9 fps |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 10.0 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 142 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 181 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 7078 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 402 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 2046 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 143 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 8125 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 376 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 2661 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 54 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 8046 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 0.0 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 365 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 2641 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 21 ms |  | 1 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 757 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 35065 ms |  | 1 |
| Images | MapLibre GL JS | Frames per second during the updates | 14.3 fps |  | 1 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 115 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 1.0 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 69 ms |  | 1 |
| Images | This library, main thread | addImage and the icon layer: to idle | 814 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 51136 ms |  | 1 |
| Images | This library, main thread | Frames per second during the updates | 9.8 fps |  | 1 |
| Images | This library, main thread | Worst frame gap during the updates | 192 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 10.0 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 74 ms |  | 1 |
| Images | This library, worker | addImage and the icon layer: to idle | 367 ms |  | 1 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 37432 ms |  | 1 |
| Images | This library, worker | Frames per second during the updates | 13.4 fps |  | 1 |
| Images | This library, worker | Worst frame gap during the updates | 131 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 1.0 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 77 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 1528 ms |  | 1 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 26.5 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 2544 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 10.2 fps |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 244 ms |  | 1 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 801 ms |  | 1 |
| Lifecycle | This library, main thread | remove(), median of 8 | 19.5 ms |  | 1 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 |  | 1 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 1891 ms |  | 1 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 9.4 fps |  | 1 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 218 ms |  | 1 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 749 ms |  | 1 |
| Lifecycle | This library, worker | remove(), median of 8 | 26.0 ms |  | 1 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 1829 ms |  | 1 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 9.3 fps |  | 1 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 214 ms |  | 1 |
| Cold start | MapLibre GL JS | First tile request | 564 ms | 554–575 | 5 |
| Cold start | MapLibre GL JS | First frame | 508 ms | 481–510 | 5 |
| Cold start | MapLibre GL JS | Idle | 2097 ms | 2085–2141 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 9 | 9–9 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, main thread | First tile request | 469 ms | 463–479 | 5 |
| Cold start | This library, main thread | First frame | 503 ms | 498–515 | 5 |
| Cold start | This library, main thread | Idle | 1766 ms | 1750–1832 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 33 | 33–33 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, worker | First tile request | 466 ms | 459–483 | 5 |
| Cold start | This library, worker | First frame | 500 ms | 492–517 | 5 |
| Cold start | This library, worker | Idle | 1776 ms | 1727–1812 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 33 | 33–33 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
