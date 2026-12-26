### darwin-firefox (firefox 159.0)

darwin 25.6.0 arm64, Apple M1 (Virtual)

GPU: Apple M1, or similar · secure context: yes · screen pixel ratio 1 · map-jr-gl 6.23.1, commit unknown · MapLibre GL JS 6.23.1 · Gecko/20100101 Firefox/159.0

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 7726 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 259 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 3375 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 4736 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 184 ms |  | 1 |
| Load to idle | This library, main thread | load event | 4736 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 5619 ms |  | 1 |
| Load to idle | This library, worker | First frame | 1462 ms |  | 1 |
| Load to idle | This library, worker | load event | 5619 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 35172 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 0.3 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 589.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 14596.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 14596 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 17424 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 0.9 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 785.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 2414.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 2414 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 21068 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 0.0 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | n/a ms |  | 0 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | n/a ms |  | 0 |
| 3D terrain | This library, worker | Pan: worst frame gap | n/a ms |  | 0 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 4585 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 2.2 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 397.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 1313.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 1313 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 4548 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 2.2 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 483.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 1253.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 1253 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 4660 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 2.9 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 205.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 932.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 932 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 13010 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 0.9 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 1300.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 1698.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 1698 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 5718 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 1.4 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 588.5 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 1331.0 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 1331 ms |  | 1 |
| Globe | This library, worker | Load to idle | 4334 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 2.8 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 402.0 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 688.0 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 688 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: frames per second | 3.9 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: 90th percentile frame gap | 613.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: worst frame gap | 613 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: frames per second | 3.7 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: 90th percentile frame gap | 516.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: worst frame gap | 516 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: frames per second | 8.6 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: 90th percentile frame gap | 184.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: worst frame gap | 253 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: frames per second | 3.0 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: 90th percentile frame gap | 645.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: worst frame gap | 645 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: frames per second | 10.6 fps |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: 90th percentile frame gap | 222.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: worst frame gap | 417 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: frames per second | 1.2 fps |  | 1 |
| Dense labels | This library, main thread | Cairo pan: 90th percentile frame gap | 866.0 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: worst frame gap | 866 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: frames per second | 3.6 fps |  | 1 |
| Dense labels | This library, main thread | Cairo turn: 90th percentile frame gap | 504.0 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: worst frame gap | 504 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: frames per second | 4.4 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: 90th percentile frame gap | 463.0 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: worst frame gap | 463 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: frames per second | 2.0 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: 90th percentile frame gap | 933.0 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: worst frame gap | 933 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: frames per second | 9.5 fps |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: 90th percentile frame gap | 311.0 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: worst frame gap | 311 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: frames per second | 1.6 fps |  | 1 |
| Dense labels | This library, worker | Cairo pan: 90th percentile frame gap | 1382.0 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: worst frame gap | 1382 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: frames per second | 3.8 fps |  | 1 |
| Dense labels | This library, worker | Cairo turn: 90th percentile frame gap | 590.0 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: worst frame gap | 590 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: frames per second | 3.1 fps |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: 90th percentile frame gap | 626.0 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: worst frame gap | 626 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: frames per second | 3.2 fps |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: 90th percentile frame gap | 913.0 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: worst frame gap | 913 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: frames per second | 6.9 fps |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: 90th percentile frame gap | 318.0 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: worst frame gap | 363 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 1.4 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 669.5 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 925.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 925 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 1.5 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 583.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 898.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 898 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 1.7 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 613.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 1112.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 1112 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 3.1 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 389.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 570.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 570 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 2.0 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 502.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 1047.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 1047 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 1.3 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 792.5 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 1030.0 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 1030 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 0.9 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 1070.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 1485.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 1485 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 2.0 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 739.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 758.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 758 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 2.3 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 16.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 1267.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 1267 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 1.8 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 539.0 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 1068.0 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 1068 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 0.0 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | n/a ms |  | 0 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | n/a ms |  | 0 |
| Camera | This library, worker | Rotation: worst frame gap | n/a ms |  | 0 |
| Camera | This library, worker | Zoom: frames per second | 3.1 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 249.0 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 696.0 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 696 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 1.1 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 647.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 1630.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 1630 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 1.6 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 561.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 878.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 878 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 1.5 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 645.5 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 656.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 656 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 1.0 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 1013.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 1552.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 1552 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 0.6 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 1598.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 1598.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 1598 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 1.3 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 867.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 1429.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 1429 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 0.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 1294.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 1680.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 1680 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 1.1 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 875.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 913.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 913 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 0.0 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 0.0 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 0.0 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 2.1 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 367.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 1038.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 1038 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 0.8 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 1318.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 1770.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 1770 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 1.3 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 764.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 764.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 764 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 1.1 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 873.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 873.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 873 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 0.8 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 1333.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 1989.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 1989 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 1.2 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 1109.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 1417.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 1417 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 0.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 1553.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 2000.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 2000 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 0.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 0.8 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 1202.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 1231.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 1231 ms |  | 1 |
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
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 0.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 0.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 60 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 3.5 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 525.0 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 592 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 4 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 2.6 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 1000.0 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 1000 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 1 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 1.4 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 1064.0 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 1064 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 492 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 3.6 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 477.0 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 643 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 4 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 1.7 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 1708.0 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 1708 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 1 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 2.9 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 681.0 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 681 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 1697 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Rate of updates: pictures with new data per second (not dropped frames) | 2.5 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 3.8 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 552 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 4 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 3104 ms |  | 1 |
| GeoJSON setData | This library, main thread | Rate of updates: pictures with new data per second (not dropped frames) | 1.9 /s |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 4.2 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 920 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 7 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 901 ms |  | 1 |
| GeoJSON setData | This library, worker | Rate of updates: pictures with new data per second (not dropped frames) | 2.9 /s |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 60.8 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 939 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 1444 ms |  | 1 |
| Live trails | This library, main thread | With trails: time of a frame (frameMs of the stats event) | 8.2 ms |  | 1 |
| Live trails | This library, main thread | With trails: worst frame gap in the 400 ms after a new position | 203 ms |  | 1 |
| Live trails | This library, main thread | Without trails: time of a frame (frameMs of the stats event) | 4.4 ms |  | 1 |
| Live trails | This library, main thread | Without trails: worst frame gap in the 400 ms after a new position | 175 ms |  | 1 |
| Live trails | This library, worker | With trails: time of a frame (frameMs of the stats event) | 10.8 ms |  | 1 |
| Live trails | This library, worker | With trails: worst frame gap in the 400 ms after a new position | 151 ms |  | 1 |
| Live trails | This library, worker | Without trails: time of a frame (frameMs of the stats event) | 4.4 ms |  | 1 |
| Live trails | This library, worker | Without trails: worst frame gap in the 400 ms after a new position | 334 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 38186 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 859 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 11586 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 821 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 43059 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 500 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 14116 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 253 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 2329 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 434 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 941 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 159 ms |  | 1 |

Errors: bench: run 1 of the page did not end within 15 min; the page says: Running 39 of 44, run 1 of 1: Images: MapLibre GL JS
