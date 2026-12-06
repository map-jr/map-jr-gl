### linux-firefox (firefox 159.0)

linux 7.0.0-1020-azure x64, AMD EPYC 7763 64-Core Processor

GPU: llvmpipe, or similar · secure context: yes · screen pixel ratio 1 · map-jr-gl 0.12.0, commit unknown · MapLibre GL JS 6.20.0 · Gecko/20100101 Firefox/159.0

Runs of the page: 1 in 9.1 min.

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 1878 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 150 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 1742 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 983 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 158 ms |  | 1 |
| Load to idle | This library, main thread | load event | 983 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 565 ms |  | 1 |
| Load to idle | This library, worker | First frame | 144 ms |  | 1 |
| Load to idle | This library, worker | load event | 565 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 4242 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 7.5 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 60.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 432.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 626 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 1565 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 13.3 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 69.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 116.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 192 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 2294 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 11.9 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 17.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 32.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 2666 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 1628 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 11.8 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 75.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 148.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 200 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 945 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 9.5 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 102.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 175.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 216 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 1105 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 18.3 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 16.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 47.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 867 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 4018 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 18.3 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 52.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 70.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 93 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 1021 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 57.2 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 17.0 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 21.0 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 39 ms |  | 1 |
| Globe | This library, worker | Load to idle | 543 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 59.0 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 17.0 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 20.0 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 41 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 16.6 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 67.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 69.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 69 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 14.4 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 68.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 102.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 133 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 13.4 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 69.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 89.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 100 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 21.3 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 47.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 81.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 95 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 16.7 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 54.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 81.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 109 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 13.2 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 69.5 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 114.0 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 140 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 13.1 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 71.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 90.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 104 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 27.4 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 34.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 56.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 83 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 59.1 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 17.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 23.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 41 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 55.6 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 16.5 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 37.0 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 37 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 36.7 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 16.0 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 25.0 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 921 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 58.2 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 17.0 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 25.0 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 72 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 10.7 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 99.5 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 103.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 116 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 9.1 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 103.5 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 169.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 194 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 9.3 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 106.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 119.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 132 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 12.8 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 84.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 116.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 155 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 11.2 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 85.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 114.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 116 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 8.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 103.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 175.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 236 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 9.4 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 103.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 120.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 123 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 15.7 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 53.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 101.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 114 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 58.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 16.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 23.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 47 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 45.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 16.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 52.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 52 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 11.0 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 15.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 29.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 1943 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 58.3 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 23.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 66 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 6.9 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 148.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 175.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 182 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 5.8 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 154.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 267.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 327 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 6.3 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 155.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 189.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 278 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 7.2 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 142.5 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 193.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 238 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 7.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 138.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 175.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 263 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 6.2 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 155.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 298.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 316 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 6.5 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 153.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 167.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 173 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 9.8 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 87.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 136.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 169 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 50.4 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 35.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 44 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 53.3 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 19.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 31.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 31 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 55.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 18.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 26.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 35 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 57.8 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 22.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 85 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 110 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 19.1 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 88.0 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 104 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 2 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 22.1 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 71.0 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 128 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 1 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 44.0 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 24.0 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 448 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 958 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 5.1 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 230.0 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 262 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 2 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 21.0 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 70.0 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 163 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 6 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 48.2 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 24.0 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 299 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 347 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Frames per second during the updates | 11.7 fps |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 12.9 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 146 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 178 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 698 ms |  | 1 |
| GeoJSON setData | This library, main thread | Frames per second during the updates | 11.2 fps |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 13.8 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 189 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 154 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 802 ms |  | 1 |
| GeoJSON setData | This library, worker | Frames per second during the updates | 16.7 fps |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 58.8 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 1203 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 373 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 6430 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 0.0 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 423 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 1793 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 138 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 6470 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 0.0 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 324 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 2040 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 15 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 2117 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 362 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 564 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 38 ms |  | 1 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 753 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 31119 ms |  | 1 |
| Images | MapLibre GL JS | Frames per second during the updates | 16.1 fps |  | 1 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 90 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 0.0 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 67 ms |  | 1 |
| Images | This library, main thread | addImage and the icon layer: to idle | 409 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 29510 ms |  | 1 |
| Images | This library, main thread | Frames per second during the updates | 17.0 fps |  | 1 |
| Images | This library, main thread | Worst frame gap during the updates | 100 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 8.0 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 46 ms |  | 1 |
| Images | This library, worker | addImage and the icon layer: to idle | 542 ms |  | 1 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 8526 ms |  | 1 |
| Images | This library, worker | Frames per second during the updates | 58.8 fps |  | 1 |
| Images | This library, worker | Worst frame gap during the updates | 66 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 8.0 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 64 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 975 ms |  | 1 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 2.5 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 1626 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 10.7 fps |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 160 ms |  | 1 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 541 ms |  | 1 |
| Lifecycle | This library, main thread | remove(), median of 8 | 1.0 ms |  | 1 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 |  | 1 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 1245 ms |  | 1 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 9.9 fps |  | 1 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 223 ms |  | 1 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 671 ms |  | 1 |
| Lifecycle | This library, worker | remove(), median of 8 | 0.5 ms |  | 1 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 1378 ms |  | 1 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 21.7 fps |  | 1 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 678 ms |  | 1 |
| Cold start | MapLibre GL JS | First tile request | 490 ms | 469–491 | 5 |
| Cold start | MapLibre GL JS | First frame | 402 ms | 384–404 | 5 |
| Cold start | MapLibre GL JS | Idle | 1458 ms | 1381–1546 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 7 | 7–7 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 6 | 6–6 | 5 |
| Cold start | This library, main thread | First tile request | 454 ms | 449–465 | 5 |
| Cold start | This library, main thread | First frame | 504 ms | 497–512 | 5 |
| Cold start | This library, main thread | Idle | 1186 ms | 1101–1298 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 30 | 30–30 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 7 | 7–7 | 5 |
| Cold start | This library, worker | First tile request | 460 ms | 460–477 | 5 |
| Cold start | This library, worker | First frame | 506 ms | 501–516 | 5 |
| Cold start | This library, worker | Idle | 1173 ms | 1090–1243 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 15 | 15–15 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 2 | 2–2 | 5 |
