### linux-firefox (firefox 159.0)

linux 7.0.0-1020-azure x64, AMD EPYC 7763 64-Core Processor

GPU: llvmpipe, or similar · secure context: yes · screen pixel ratio 1 · map-jr-gl 0.12.0, commit unknown · MapLibre GL JS 6.20.0 · Gecko/20100101 Firefox/159.0

Runs of the page: 1 in 9.1 min.

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 1833 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 152 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 1707 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 1013 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 170 ms |  | 1 |
| Load to idle | This library, main thread | load event | 1013 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 550 ms |  | 1 |
| Load to idle | This library, worker | First frame | 150 ms |  | 1 |
| Load to idle | This library, worker | load event | 549 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 3514 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 8.3 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 55.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 346.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 639 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 1873 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 12.8 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 72.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 121.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 183 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 2289 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 13.8 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 13.5 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 28.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 1561 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 1417 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 12.1 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 80.5 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 132.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 172 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 980 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 9.7 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 96.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 200.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 209 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 1193 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 11.0 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 17.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 275.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 1116 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 1719 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 18.3 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 51.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 69.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 73 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 972 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 57.5 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 17.0 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 20.0 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 35 ms |  | 1 |
| Globe | This library, worker | Load to idle | 558 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 59.0 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 17.0 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 20.0 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 37 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 16.5 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 67.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 69.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 70 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 14.7 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 66.5 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 94.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 119 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 13.3 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 70.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 85.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 92 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 22.6 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 35.5 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 72.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 111 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 16.9 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 60.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 84.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 100 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 13.4 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 69.0 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 135.0 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 155 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 13.0 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 81.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 89.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 89 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 27.1 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 34.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 63.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 89 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 50.4 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 18.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 34.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 40 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 41.5 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 18.0 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 75.0 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 75 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 28.0 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 17.0 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 25.0 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 1275 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 58.6 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 17.0 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 24.0 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 58 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 10.8 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 99.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 104.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 104 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 9.0 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 102.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 145.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 188 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 9.4 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 105.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 117.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 121 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 12.3 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 82.5 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 136.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 165 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 11.0 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 85.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 113.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 122 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 9.1 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 102.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 187.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 211 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 9.4 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 103.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 118.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 124 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 15.1 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 67.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 97.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 105 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 59.0 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 16.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 23.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 41 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 54.5 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 15.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 45.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 45 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 10.2 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 15.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 27.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 1978 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 58.2 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 16.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 23.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 63 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 7.4 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 139.5 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 155.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 157 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 5.7 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 170.5 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 278.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 294 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 6.5 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 154.5 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 162.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 168 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 7.6 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 148.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 187.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 299 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 7.1 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 136.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 161.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 286 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 6.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 154.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 236.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 321 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 6.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 152.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 171.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 174 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 9.9 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 86.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 136.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 152 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 48.8 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 18.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 37.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 62 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 53.1 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 19.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 29.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 30 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 54.8 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 18.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 24.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 25 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 58.2 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 21.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 66 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 108 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 19.6 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 77.0 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 118 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 3 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 21.5 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 69.0 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 144 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 0 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 39.4 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 24.0 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 576 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 918 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 5.3 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 216.0 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 226 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 2 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 21.5 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 69.0 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 152 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 2 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 43.4 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 24.0 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 248 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 348 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Frames per second during the updates | 12.4 fps |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 14.2 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 117 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 223 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 541 ms |  | 1 |
| GeoJSON setData | This library, main thread | Frames per second during the updates | 11.1 fps |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 12.5 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 187 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 136 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 492 ms |  | 1 |
| GeoJSON setData | This library, worker | Frames per second during the updates | 12.9 fps |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 57.1 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 681 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 547 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 6417 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 0.0 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 372 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 1827 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 120 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 6620 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 369 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 2044 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 15 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 2041 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 354 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 631 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 130 ms |  | 1 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 655 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 30662 ms |  | 1 |
| Images | MapLibre GL JS | Frames per second during the updates | 16.3 fps |  | 1 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 87 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 0.0 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 50 ms |  | 1 |
| Images | This library, main thread | addImage and the icon layer: to idle | 370 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 29797 ms |  | 1 |
| Images | This library, main thread | Frames per second during the updates | 16.8 fps |  | 1 |
| Images | This library, main thread | Worst frame gap during the updates | 261 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 5.0 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 42 ms |  | 1 |
| Images | This library, worker | addImage and the icon layer: to idle | 629 ms |  | 1 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 8528 ms |  | 1 |
| Images | This library, worker | Frames per second during the updates | 58.8 fps |  | 1 |
| Images | This library, worker | Worst frame gap during the updates | 77 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 7.0 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 99 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 995 ms |  | 1 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 2.5 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 1654 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 10.6 fps |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 151 ms |  | 1 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 544 ms |  | 1 |
| Lifecycle | This library, main thread | remove(), median of 8 | 1.0 ms |  | 1 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 |  | 1 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 1028 ms |  | 1 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 10.1 fps |  | 1 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 251 ms |  | 1 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 666 ms |  | 1 |
| Lifecycle | This library, worker | remove(), median of 8 | 0.0 ms |  | 1 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 1330 ms |  | 1 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 27.3 fps |  | 1 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 1709 ms |  | 1 |
| Cold start | MapLibre GL JS | First tile request | 440 ms | 432–467 | 5 |
| Cold start | MapLibre GL JS | First frame | 354 ms | 336–375 | 5 |
| Cold start | MapLibre GL JS | Idle | 1414 ms | 1388–1467 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 7 | 7–7 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 6 | 6–6 | 5 |
| Cold start | This library, main thread | First tile request | 423 ms | 415–446 | 5 |
| Cold start | This library, main thread | First frame | 466 ms | 459–492 | 5 |
| Cold start | This library, main thread | Idle | 1169 ms | 1111–1299 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 30 | 30–30 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 7 | 7–7 | 5 |
| Cold start | This library, worker | First tile request | 443 ms | 410–450 | 5 |
| Cold start | This library, worker | First frame | 488 ms | 471–500 | 5 |
| Cold start | This library, worker | Idle | 1100 ms | 1056–1206 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 15 | 15–15 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 2 | 2–2 | 5 |
