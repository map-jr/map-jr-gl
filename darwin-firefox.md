### darwin-firefox (firefox 159.0)

darwin 25.6.0 arm64, Apple M1 (Virtual)

GPU: Apple M1, or similar · secure context: yes · screen pixel ratio 1 · map-jr-gl 6.23.1, commit unknown · MapLibre GL JS 6.23.1 · Gecko/20100101 Firefox/159.0

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 5106 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 238 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 2661 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 8244 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 278 ms |  | 1 |
| Load to idle | This library, main thread | load event | 8244 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 6574 ms |  | 1 |
| Load to idle | This library, worker | First frame | 1046 ms |  | 1 |
| Load to idle | This library, worker | load event | 6574 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 27985 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 0.3 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 635.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 17293.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 17293 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 18023 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 1.3 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 178.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 2358.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 2358 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 16092 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 8.8 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 114.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 114.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 114 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 5382 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 2.5 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 389.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 788.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 788 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 3659 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 2.4 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 410.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 1001.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 1001 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 3158 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 0.0 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | n/a ms |  | 0 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | n/a ms |  | 0 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | n/a ms |  | 0 |
| Globe | MapLibre GL JS | Load to idle | 17181 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 0.4 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 1903.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 3451.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 3451 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 4784 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 0.8 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 1205.0 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 1390.0 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 1390 ms |  | 1 |
| Globe | This library, worker | Load to idle | 4875 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 2.2 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 232.0 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 1017.0 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 1017 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: frames per second | 3.6 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: 90th percentile frame gap | 569.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: worst frame gap | 569 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: frames per second | 3.6 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: 90th percentile frame gap | 563.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: worst frame gap | 563 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: frames per second | 7.1 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: 90th percentile frame gap | 230.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: worst frame gap | 248 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: frames per second | 3.2 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: 90th percentile frame gap | 615.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: worst frame gap | 615 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: frames per second | 5.8 fps |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: 90th percentile frame gap | 413.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: worst frame gap | 532 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: frames per second | 1.3 fps |  | 1 |
| Dense labels | This library, main thread | Cairo pan: 90th percentile frame gap | 1521.0 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: worst frame gap | 1521 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: frames per second | 2.9 fps |  | 1 |
| Dense labels | This library, main thread | Cairo turn: 90th percentile frame gap | 577.0 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: worst frame gap | 577 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: frames per second | 3.5 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: 90th percentile frame gap | 516.0 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: worst frame gap | 516 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: frames per second | 2.4 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: 90th percentile frame gap | 921.0 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: worst frame gap | 921 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: frames per second | 3.8 fps |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: 90th percentile frame gap | 308.0 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: worst frame gap | 1301 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: frames per second | 3.1 fps |  | 1 |
| Dense labels | This library, worker | Cairo pan: 90th percentile frame gap | 865.0 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: worst frame gap | 865 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: frames per second | 3.0 fps |  | 1 |
| Dense labels | This library, worker | Cairo turn: 90th percentile frame gap | 795.0 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: worst frame gap | 795 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: frames per second | 2.5 fps |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: 90th percentile frame gap | 860.0 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: worst frame gap | 860 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: frames per second | 2.8 fps |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: 90th percentile frame gap | 913.0 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: worst frame gap | 913 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: frames per second | 3.7 fps |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: 90th percentile frame gap | 1025.0 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: worst frame gap | 1025 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 2.2 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 473.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 651.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 651 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 2.1 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 437.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 1019.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 1019 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 1.7 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 548.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 653.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 653 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 2.9 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 361.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 546.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 546 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 2.0 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 417.5 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 1112.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 1112 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 2.0 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 449.0 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 1037.0 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 1037 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 1.1 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 911.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 1243.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 1243 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 0.7 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 1443.5 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 2098.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 2098 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 0.0 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | n/a ms |  | 0 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | n/a ms |  | 0 |
| Camera | This library, worker | Static repaint: worst frame gap | n/a ms |  | 0 |
| Camera | This library, worker | Pan: frames per second | 2.0 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 566.0 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 946.0 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 946 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 0.0 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | n/a ms |  | 0 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | n/a ms |  | 0 |
| Camera | This library, worker | Rotation: worst frame gap | n/a ms |  | 0 |
| Camera | This library, worker | Zoom: frames per second | 1.7 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 581.5 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 946.0 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 946 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 1.1 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 590.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 1632.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 1632 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 1.5 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 549.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 934.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 934 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 1.4 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 726.5 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 759.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 759 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 1.4 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 668.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 785.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 785 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 1.6 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 816.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 899.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 899 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 0.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 1121.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 1398.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 1398 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 0.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 1286.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 1736.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 1736 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 1.1 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 901.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 909.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 909 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 0.0 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 47.6 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 21.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 21.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 21 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 0.0 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 1.5 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 661.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 992.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 992 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 0.8 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 1295.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 1864.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 1864 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 1.1 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 727.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 1269.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 1269 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 0.7 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 1453.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 1906.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 1906 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 0.8 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 1270.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 2097.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 2097 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 1.3 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 1124.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 1254.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 1254 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 0.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 1552.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 1907.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 1907 ms |  | 1 |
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
| 1,000 markers | MapLibre GL JS | Add the markers | 123 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 3.3 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 500.0 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 523 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 5 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 2.5 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 1006.0 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 1006 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 3 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 2.3 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 931.0 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 931 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 602 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 3.4 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 492.0 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 517 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 4 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 2.6 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 697.0 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 697 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 2 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 2.4 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 927.0 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 927 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 1922 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Rate of updates: pictures with new data per second (not dropped frames) | 2.3 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 4.6 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 650 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 6 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 1547 ms |  | 1 |
| GeoJSON setData | This library, main thread | Rate of updates: pictures with new data per second (not dropped frames) | 1.6 /s |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 4.2 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 1145 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 905 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 2343 ms |  | 1 |
| GeoJSON setData | This library, worker | Rate of updates: pictures with new data per second (not dropped frames) | 0.0 /s |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 54.2 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | n/a ms |  | 0 |
| GeoJSON setData | This library, worker | Last setData to idle | 2365 ms |  | 1 |
| Live trails | This library, main thread | With trails: time of a frame (frameMs of the stats event) | 10.9 ms |  | 1 |
| Live trails | This library, main thread | With trails: worst frame gap in the 400 ms after a new position | 209 ms |  | 1 |
| Live trails | This library, main thread | Without trails: time of a frame (frameMs of the stats event) | 4.4 ms |  | 1 |
| Live trails | This library, main thread | Without trails: worst frame gap in the 400 ms after a new position | 167 ms |  | 1 |
| Live trails | This library, worker | With trails: time of a frame (frameMs of the stats event) | 11.7 ms |  | 1 |
| Live trails | This library, worker | With trails: worst frame gap in the 400 ms after a new position | 195 ms |  | 1 |
| Live trails | This library, worker | Without trails: time of a frame (frameMs of the stats event) | 4.7 ms |  | 1 |
| Live trails | This library, worker | Without trails: worst frame gap in the 400 ms after a new position | 271 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 37167 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 4.0 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 735 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 10427 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 722 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 42388 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 404 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 12143 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 1204 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 2621 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 416 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 949 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 190 ms |  | 1 |

Errors: bench: run 1 of the page did not end within 15 min; the page says: Running 39 of 44, run 1 of 1: Images: MapLibre GL JS
