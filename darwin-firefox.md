### darwin-firefox (firefox 159.0)

darwin 25.6.0 arm64, Apple M1 (Virtual)

GPU: Apple M1, or similar · secure context: yes · screen pixel ratio 1 · map-jr-gl 0.15.0, commit unknown · MapLibre GL JS 6.21.0 · Gecko/20100101 Firefox/159.0

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 5514 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 297 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 2756 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 4023 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 119 ms |  | 1 |
| Load to idle | This library, main thread | load event | 4023 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 1002 ms |  | 1 |
| Load to idle | This library, worker | First frame | 126 ms |  | 1 |
| Load to idle | This library, worker | load event | 1002 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 36315 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 0.3 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 761.5 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 13287.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 13287 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 30532 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 0.5 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 335.5 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 8051.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 8051 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 24705 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 0.8 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 228.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 2879.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 2879 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 2479 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 2.5 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 506.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 713.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 713 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 1343 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 2.8 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 340.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 779.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 779 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 1559 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 3.1 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 314.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 651.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 717 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 10173 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 0.4 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 2648.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 2648.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 2648 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 4280 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 3.6 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 182.0 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 425.0 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 590 ms |  | 1 |
| Globe | This library, worker | Load to idle | 1361 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 4.6 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 114.0 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 830.0 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 834 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: frames per second | 3.7 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: 90th percentile frame gap | 601.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: worst frame gap | 601 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: frames per second | 4.2 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: 90th percentile frame gap | 461.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: worst frame gap | 461 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: frames per second | 8.8 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: 90th percentile frame gap | 232.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: worst frame gap | 329 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: frames per second | 3.3 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: 90th percentile frame gap | 517.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: worst frame gap | 517 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: frames per second | 10.8 fps |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: 90th percentile frame gap | 221.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: worst frame gap | 440 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: frames per second | 2.1 fps |  | 1 |
| Dense labels | This library, main thread | Cairo pan: 90th percentile frame gap | 1131.0 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: worst frame gap | 1131 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: frames per second | 2.9 fps |  | 1 |
| Dense labels | This library, main thread | Cairo turn: 90th percentile frame gap | 615.0 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: worst frame gap | 615 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: frames per second | 3.3 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: 90th percentile frame gap | 598.0 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: worst frame gap | 598 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: frames per second | 2.4 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: 90th percentile frame gap | 664.0 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: worst frame gap | 664 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: frames per second | 3.8 fps |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: 90th percentile frame gap | 441.0 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: worst frame gap | 441 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: frames per second | 3.5 fps |  | 1 |
| Dense labels | This library, worker | Cairo pan: 90th percentile frame gap | 681.0 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: worst frame gap | 681 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: frames per second | 4.1 fps |  | 1 |
| Dense labels | This library, worker | Cairo turn: 90th percentile frame gap | 431.0 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: worst frame gap | 431 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: frames per second | 3.8 fps |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: 90th percentile frame gap | 494.0 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: worst frame gap | 494 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: frames per second | 3.0 fps |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: 90th percentile frame gap | 714.0 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: worst frame gap | 714 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: frames per second | 6.2 fps |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: 90th percentile frame gap | 615.0 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: worst frame gap | 787 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 2.6 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 421.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 432.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 432 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 2.4 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 458.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 755.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 755 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 1.4 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 728.5 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 778.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 778 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 3.6 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 312.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 473.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 473 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 2.7 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 369.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 746.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 746 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 2.1 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 465.0 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 950.0 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 950 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 1.9 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 512.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 1071.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 1071 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 3.3 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 302.5 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 499.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 499 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 2.4 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 423.5 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 801.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 801 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 2.1 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 454.5 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 935.0 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 935 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 1.9 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 493.0 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 1062.0 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 1062 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 2.8 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 466.0 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 507.0 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 507 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 0.7 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 1353.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 1973.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 1973 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 1.8 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 636.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 1038.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 1038 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 1.4 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 709.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 771.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 771 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 1.0 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 1028.5 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 1557.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 1557 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 1.6 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 750.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 813.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 813 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 0.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 1239.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 1615.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 1615 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 0.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 1288.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 1692.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 1692 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 1.0 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 968.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 1061.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 1061 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 1.7 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 789.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 834.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 834 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 0.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 1289.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 1728.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 1728 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 0.7 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 1483.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 1933.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 1933 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 1.1 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 922.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 955.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 955 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 0.4 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 2451.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 2451.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 2451 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 1.0 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 1025.5 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 1223.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 1223 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 1.1 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 894.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 999.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 999 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 0.8 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 1259.5 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 1865.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 1865 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 1.2 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 1062.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 1243.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 1243 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 0.7 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 1476.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 1822.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 1822 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 0.5 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 1850.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 2534.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 2534 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 0.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 1.1 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 1154.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 1331.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 1331 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 0.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 0.5 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 1858.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 2543.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 2543 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 0.8 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 1206.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 1268.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 1268 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 55 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 4.6 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 466.0 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 477 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 8 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 2.8 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 768.0 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 1027 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 2 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 3.8 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 518.0 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 766 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 458 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 4.6 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 366.0 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 402 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 7 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 3.4 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 551.0 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 822 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 2 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 3.1 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 475.0 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 569 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 1308 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Frames per second during the updates | 3.4 fps |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 4.6 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 412 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 2 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 1266 ms |  | 1 |
| GeoJSON setData | This library, main thread | Frames per second during the updates | 1.8 fps |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 2.1 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 1051 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 380 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 1213 ms |  | 1 |
| GeoJSON setData | This library, worker | Frames per second during the updates | 1.9 fps |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 2.5 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 968 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 744 ms |  | 1 |
| Live trails | This library, main thread | With trails: time of a frame (frameMs of the stats event) | 9.2 ms |  | 1 |
| Live trails | This library, main thread | With trails: worst frame gap in the 400 ms after a new position | 147 ms |  | 1 |
| Live trails | This library, main thread | Without trails: time of a frame (frameMs of the stats event) | 3.1 ms |  | 1 |
| Live trails | This library, main thread | Without trails: worst frame gap in the 400 ms after a new position | 119 ms |  | 1 |
| Live trails | This library, worker | With trails: time of a frame (frameMs of the stats event) | 7.1 ms |  | 1 |
| Live trails | This library, worker | With trails: worst frame gap in the 400 ms after a new position | 118 ms |  | 1 |
| Live trails | This library, worker | Without trails: time of a frame (frameMs of the stats event) | 3.8 ms |  | 1 |
| Live trails | This library, worker | Without trails: worst frame gap in the 400 ms after a new position | 145 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 38674 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 616 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 9505 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 621 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 37274 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 368 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 11160 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 62 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 38143 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 0.0 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 372 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 11295 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 86 ms |  | 1 |

Errors: bench: run 1 of the page did not end within 15 min; the page says: Running 39 of 44, run 1 of 1: Images: MapLibre GL JS
