### darwin-firefox (firefox 159.0)

darwin 25.6.0 arm64, Apple M1 (Virtual)

GPU: Apple M1, or similar · secure context: yes · screen pixel ratio 1 · map-jr-gl 0.12.0, commit unknown · MapLibre GL JS 6.20.0 · Gecko/20100101 Firefox/159.0

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 7 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 11994 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 402 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 8540 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 3577 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 192 ms |  | 1 |
| Load to idle | This library, main thread | load event | 3576 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 1443 ms |  | 1 |
| Load to idle | This library, worker | First frame | 264 ms |  | 1 |
| Load to idle | This library, worker | load event | 1443 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 29613 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 0.2 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 582.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 18868.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 18868 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 11301 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 1.2 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 533.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 1922.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 1922 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 21291 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 0.8 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 1314.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 2021.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 2021 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 1693 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 2.7 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 431.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 612.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 712 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 1312 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 2.5 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 377.5 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 819.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 819 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 3929 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 102.0 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 11.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 18.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 18 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 19040 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 0.6 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 1476.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 2056.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 2056 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 4518 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 1.2 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 803.5 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 899.0 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 899 ms |  | 1 |
| Globe | This library, worker | Load to idle | 3368 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 57.0 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 17.0 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 22.0 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 136 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 2.0 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 523.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 695.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 695 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 2.2 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 428.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 938.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 938 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 1.7 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 615.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 644.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 644 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 0.6 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 1703.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 1703.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 1703 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 2.1 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 474.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 995.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 995 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 1.3 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 750.0 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 854.0 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 854 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 1.1 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 911.5 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 1221.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 1221 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 1.9 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 431.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 794.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 794 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 333.3 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 3.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 3.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 3 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 40.0 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 18.0 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 37.0 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 181 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 57.3 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 16.0 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 24.0 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 28 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 60.1 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 16.0 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 20.0 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 24 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 0.8 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 1311.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 1881.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 1881 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 1.5 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 639.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 855.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 855 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 1.8 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 622.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 1070.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 1070 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 2.2 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 585.5 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 612.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 612 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 1.6 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 604.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 1283.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 1283 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 0.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 1084.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 1482.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 1482 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 0.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 1130.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 1561.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 1561 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 1.1 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 889.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 963.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 963 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 59.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 22.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 31 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 60.3 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 15.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 29.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 32 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 63.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 16.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 19.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 19 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 60.2 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 16.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 22.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 29 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 0.4 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 2585.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 2585.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 2585 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 1.3 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 763.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 763.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 763 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 0.9 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 1158.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 1158.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 1158 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 1.0 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 1029.5 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 1696.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 1696 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 0.9 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 1027.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 2202.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 2202 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 0.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 1734.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 2277.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 2277 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 0.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 0.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 0.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 0.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 61.5 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 13.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 27.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 33 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 60.3 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 20.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 25 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 77 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 4.2 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 493.0 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 548 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 4 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 2.7 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 1046.0 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 1046 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 1 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 0.0 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | n/a ms |  | 0 |
| 1,000 markers | This library, worker | Pan: worst frame gap | n/a ms |  | 0 |
| 10,000 markers | MapLibre GL JS | Add the markers | 582 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 4.4 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 401.0 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 523 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 1 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 3.3 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 774.0 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 854 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 5 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 6.0 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 1117.0 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 1117 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 1427 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Frames per second during the updates | 2.8 fps |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 4.2 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 514 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 4 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 1171 ms |  | 1 |
| GeoJSON setData | This library, main thread | Frames per second during the updates | 2.5 fps |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 2.9 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 796 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 843 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 1660 ms |  | 1 |
| GeoJSON setData | This library, worker | Frames per second during the updates | 40.5 fps |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 60.0 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 65 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 2797 ms |  | 1 |

Errors: bench: run 1 of the page did not end within 15 min; the page says: Running 32 of 39, run 1 of 1: Run-time edits: This library, main thread
