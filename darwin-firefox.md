### darwin-firefox (firefox 159.0)

darwin 25.6.0 arm64, Apple M1 (Virtual)

GPU: Apple M1, or similar · secure context: yes · screen pixel ratio 1 · map-jr-gl 0.12.0, commit unknown · MapLibre GL JS 6.20.0 · Gecko/20100101 Firefox/159.0

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 6885 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 276 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 3459 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 5269 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 257 ms |  | 1 |
| Load to idle | This library, main thread | load event | 5269 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 2586 ms |  | 1 |
| Load to idle | This library, worker | First frame | 251 ms |  | 1 |
| Load to idle | This library, worker | load event | 2586 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 40551 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 0.2 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 630.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 24164.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 24164 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 19696 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 1.3 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 482.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 1840.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 1840 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 26229 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 0.7 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 2203.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 2287.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 2287 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 2693 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 1.5 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 613.5 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 1400.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 1400 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 2032 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 2.1 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 458.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 923.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 923 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 4353 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 3.0 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 30.5 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 2412.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 2412 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 17889 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 0.5 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 1752.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 3233.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 3233 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 5521 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 3.3 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 259.0 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 427.0 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 539 ms |  | 1 |
| Globe | This library, worker | Load to idle | 1365 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 19.6 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 16.5 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 27.0 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 2520 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 2.4 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 434.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 481.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 481 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 2.3 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 457.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 821.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 821 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 1.4 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 713.5 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 887.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 887 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 1.9 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 527.5 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 657.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 657 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 2.4 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 411.5 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 828.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 828 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 2.1 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 471.0 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 983.0 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 983 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 1.6 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 657.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 1169.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 1169 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 1.8 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 729.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 892.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 892 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 2.2 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 458.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 458.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 458 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 59.0 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 18.0 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 24.0 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 25 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 59.5 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 20.0 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 27.0 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 34 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 60.1 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 17.0 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 18.0 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 23 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 0.6 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 1571.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 2057.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 2057 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 1.3 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 718.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 991.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 991 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 0.9 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 1135.5 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 1364.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 1364 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 1.1 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 884.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 1419.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 1419 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 1.3 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 719.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 1555.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 1555 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 0.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 1098.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 1432.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 1432 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 1.2 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 811.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 811.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 811 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 1.1 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 926.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 940.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 940 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 0.0 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 9.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 100.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 249.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 249 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 1.3 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 785.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 1450.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 1450 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 1.2 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 833.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 842.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 842 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 0.7 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 1346.5 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 1789.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 1789 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 1.0 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 1032.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 1338.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 1338 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 0.9 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 1054.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 1054.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 1054 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 0.9 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 1168.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 1816.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 1816 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 0.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 1598.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 1977.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 1977 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 0.7 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 1504.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 1901.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 1901 ms |  | 1 |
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
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 5.7 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 153.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 443.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 443 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 0.4 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 2384.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 2384.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 2384 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 0.9 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 1147.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 1147.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 1147 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 74 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 2.9 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 553.0 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 757 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 2 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 3.0 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 519.0 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 825 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 1 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 27.7 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 59.0 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 106 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 564 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 3.1 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 691.0 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 772 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 3 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 3.5 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 401.0 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 773 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 3 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 69.4 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 38.0 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 38 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 1509 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Frames per second during the updates | 2.5 fps |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 4.2 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 684 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 4 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 1243 ms |  | 1 |
| GeoJSON setData | This library, main thread | Frames per second during the updates | 2.4 fps |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 3.3 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 820 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 978 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 2600 ms |  | 1 |
| GeoJSON setData | This library, worker | Frames per second during the updates | 51.0 fps |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 60.4 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 34 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 1022 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 37870 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 702 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 9794 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 699 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 36973 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 402 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 11384 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 183 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 2457 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 0.0 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 372 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 555 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 105 ms |  | 1 |

Errors: bench: run 1 of the page did not end within 15 min; the page says: Running 35 of 39, run 1 of 1: Images: This library, main thread
