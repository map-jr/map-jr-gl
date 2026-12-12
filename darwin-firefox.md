### darwin-firefox (firefox 159.0)

darwin 25.6.0 arm64, Apple M1 (Virtual)

GPU: Apple M1, or similar · secure context: yes · screen pixel ratio 1 · map-jr-gl 0.13.0, commit unknown · MapLibre GL JS 6.21.0 · Gecko/20100101 Firefox/159.0

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 5464 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 283 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 2805 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 4554 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 194 ms |  | 1 |
| Load to idle | This library, main thread | load event | 4553 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 3257 ms |  | 1 |
| Load to idle | This library, worker | First frame | 145 ms |  | 1 |
| Load to idle | This library, worker | load event | 3256 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 34603 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 0.4 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 363.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 9962.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 9962 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 9925 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 1.5 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 292.5 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 2013.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 2013 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 19814 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 1.8 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 557.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 1373.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 1373 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 2768 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 2.1 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 459.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 842.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 842 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 1594 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 2.7 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 323.5 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 790.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 790 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 1884 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 2.2 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 378.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 1131.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 1131 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 11982 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 0.5 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 1654.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 3235.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 3235 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 3393 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 2.2 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 250.0 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 1747.0 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 1747 ms |  | 1 |
| Globe | This library, worker | Load to idle | 2224 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 6.9 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 141.0 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 202.0 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 210 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 2.5 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 439.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 463.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 463 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 2.3 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 479.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 770.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 770 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 1.5 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 650.5 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 730.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 730 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 0.6 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 1731.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 1731.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 1731 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 1.7 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 590.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 1086.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 1086 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 1.4 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 736.0 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 950.0 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 950 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 1.1 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 942.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 1232.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 1232 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 2.3 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 565.5 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 615.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 615 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 2.3 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 457.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 773.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 773 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 1.3 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 769.5 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 980.0 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 980 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 1.9 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 496.0 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 1028.0 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 1028 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 2.4 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 536.0 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 588.0 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 588 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 0.7 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 1363.5 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 1867.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 1867 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 1.4 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 623.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 1039.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 1039 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 1.0 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 954.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 1181.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 1181 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 1.6 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 573.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 868.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 868 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 1.7 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 655.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 934.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 934 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 1.0 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 1001.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 1237.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 1237 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 0.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 1181.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 1625.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 1625 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 0.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 1119.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 1230.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 1230 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 1.4 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 868.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 1043.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 1043 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 0.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 1302.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 1745.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 1745 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 0.7 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 1381.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 1761.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 1761 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 1.0 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 1027.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 1137.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 1137 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 0.3 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 3197.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 3197.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 3197 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 1.2 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 837.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 837.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 837 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 1.0 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 995.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 995.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 995 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 0.5 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 2132.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 3461.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 3461 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 1.2 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 1039.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 1174.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 1174 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 0.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 1611.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 1935.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 1935 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 0.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 1591.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 2158.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 2158 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 0.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 1.3 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 968.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 1043.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 1043 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 0.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 1674.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 2260.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 2260 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 0.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 0.8 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 1252.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 1257.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 1257 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 118 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 4.4 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 483.0 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 557 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 5 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 3.1 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 597.0 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 958 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 2 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 3.1 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 643.0 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 810 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 758 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 2.7 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 626.0 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 656 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 4 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 2.6 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 675.0 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 675 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 6 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 3.1 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 733.0 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 936 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 2279 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Frames per second during the updates | 2.0 fps |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 6.3 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 675 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 4 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 1430 ms |  | 1 |
| GeoJSON setData | This library, main thread | Frames per second during the updates | 1.4 fps |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 2.1 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 1306 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 1108 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 1471 ms |  | 1 |
| GeoJSON setData | This library, worker | Frames per second during the updates | 1.8 fps |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 2.9 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 890 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 591 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 36998 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 3.0 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 736 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 10538 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 667 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 41133 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 0.0 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 378 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 13427 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 111 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 39988 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 3.0 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 403 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 11892 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 118 ms |  | 1 |

Errors: bench: run 1 of the page did not end within 15 min; the page says: Running 35 of 39, run 1 of 1: Images: This library, main thread
