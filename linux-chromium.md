### linux-chromium (chromium 159.0.8154.6)

linux 7.0.0-1024-azure x64, INTEL(R) XEON(R) PLATINUM 8573C

GPU: ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver) · secure context: yes · screen pixel ratio 1 · map-jr-gl 0.15.0, commit unknown · MapLibre GL JS 6.21.0 · AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/159.0.8154.6 Safari/537.36

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 683 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 77 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 667 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 581 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 96 ms |  | 1 |
| Load to idle | This library, main thread | load event | 580 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 405 ms |  | 1 |
| Load to idle | This library, worker | First frame | 68 ms |  | 1 |
| Load to idle | This library, worker | load event | 405 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 672 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 6.4 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 17.3 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 1027.7 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 1086 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 537 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 4.9 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 20.1 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 764.3 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 810 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 590 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 4.6 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 20.7 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 894.1 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 978 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 813 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 12.6 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 22.9 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 194.4 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 287 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 901 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 6.8 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 185.1 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 271.7 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 292 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 934 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 7.5 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 163.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 268.8 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 330 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 839 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 9.7 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 94.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 161.9 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 500 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 750 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 23.7 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 45.4 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 55.9 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 75 ms |  | 1 |
| Globe | This library, worker | Load to idle | 469 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 32.1 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 18.0 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 78.1 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 171 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: frames per second | 17.1 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: 90th percentile frame gap | 150.2 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: worst frame gap | 320 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: frames per second | 8.5 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: 90th percentile frame gap | 166.5 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: worst frame gap | 193 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: frames per second | 7.6 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: 90th percentile frame gap | 187.1 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: worst frame gap | 223 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: frames per second | 12.4 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: 90th percentile frame gap | 127.1 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: worst frame gap | 140 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: frames per second | 16.1 fps |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: 90th percentile frame gap | 137.8 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: worst frame gap | 269 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: frames per second | 16.1 fps |  | 1 |
| Dense labels | This library, main thread | Cairo pan: 90th percentile frame gap | 160.9 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: worst frame gap | 282 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: frames per second | 6.9 fps |  | 1 |
| Dense labels | This library, main thread | Cairo turn: 90th percentile frame gap | 174.3 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: worst frame gap | 284 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: frames per second | 5.9 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: 90th percentile frame gap | 174.0 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: worst frame gap | 239 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: frames per second | 4.4 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: 90th percentile frame gap | 573.0 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: worst frame gap | 573 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: frames per second | 9.7 fps |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: 90th percentile frame gap | 205.2 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: worst frame gap | 218 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: frames per second | 20.0 fps |  | 1 |
| Dense labels | This library, worker | Cairo pan: 90th percentile frame gap | 141.5 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: worst frame gap | 189 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: frames per second | 8.6 fps |  | 1 |
| Dense labels | This library, worker | Cairo turn: 90th percentile frame gap | 311.5 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: worst frame gap | 373 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: frames per second | 5.8 fps |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: 90th percentile frame gap | 280.5 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: worst frame gap | 625 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: frames per second | 6.4 fps |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: 90th percentile frame gap | 382.2 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: worst frame gap | 528 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: frames per second | 10.3 fps |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: 90th percentile frame gap | 273.8 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: worst frame gap | 311 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 17.0 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 16.9 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 139.3 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 258 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 6.8 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 132.8 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 216.5 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 344 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 7.8 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 135.8 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 159.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 216 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 5.7 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 163.8 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 298.2 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 317 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 12.7 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 17.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 210.5 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 374 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 4.9 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 190.3 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 355.3 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 355 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 5.7 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 190.1 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 207.4 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 370 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 4.4 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 216.7 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 356.3 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 356 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 14.9 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 18.2 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 191.8 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 366 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 5.4 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 192.5 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 286.2 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 368 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 5.7 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 154.2 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 372.7 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 545 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 6.2 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 179.1 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 376.1 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 416 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 13.9 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 16.8 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 231.7 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 449 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 3.6 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 229.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 510.9 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 511 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 4.3 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 225.4 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 466.6 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 467 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 4.3 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 219.7 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 419.2 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 419 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 10.0 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 337.8 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 671 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 2.7 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 350.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 473.8 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 474 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 2.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 344.2 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 357.2 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 357 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 3.2 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 352.3 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 472.7 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 473 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 13.0 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 19.3 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 334.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 346 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 3.1 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 347.1 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 528.8 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 529 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 3.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 334.9 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 759.1 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 759 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 2.6 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 447.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 697.1 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 697 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 12.2 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 362.8 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 733 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 2.6 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 366.8 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 467.2 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 467 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 2.7 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 365.1 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 379.1 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 379 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 2.9 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 369.6 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 566.4 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 566 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 8.5 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 16.7 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 565.1 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 1116 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 2.2 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 342.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 1118.1 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 1118 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 1.1 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 871.7 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 1186.2 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 1186 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 1.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 639.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 711.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 712 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 14.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 17.4 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 144.6 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 571 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 2.7 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 24.3 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 1115.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 1115 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 2.3 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 562.8 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 593.1 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 593 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 2.1 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 562.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 661.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 662 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 47 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 11.0 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 178.8 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 294 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 3 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 4.6 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 292.4 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 1263 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 1 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 7.9 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 196.3 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 412 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 469 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 2.7 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 451.0 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 532 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 1 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 4.9 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 424.2 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 974 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 9 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 6.6 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 352.2 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 607 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 290 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Frames per second during the updates | 8.4 fps |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 12.9 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 326 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 3 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 151 ms |  | 1 |
| GeoJSON setData | This library, main thread | Frames per second during the updates | 11.8 fps |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 14.6 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 425 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 2 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 340 ms |  | 1 |
| GeoJSON setData | This library, worker | Frames per second during the updates | 11.0 fps |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 13.8 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 403 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 238 ms |  | 1 |
| Live trails | This library, main thread | With trails: time of a frame (frameMs of the stats event) | 13.0 ms |  | 1 |
| Live trails | This library, main thread | With trails: worst frame gap in the 400 ms after a new position | 205 ms |  | 1 |
| Live trails | This library, main thread | Without trails: time of a frame (frameMs of the stats event) | 3.9 ms |  | 1 |
| Live trails | This library, main thread | Without trails: worst frame gap in the 400 ms after a new position | 214 ms |  | 1 |
| Live trails | This library, worker | With trails: time of a frame (frameMs of the stats event) | 13.2 ms |  | 1 |
| Live trails | This library, worker | With trails: worst frame gap in the 400 ms after a new position | 413 ms |  | 1 |
| Live trails | This library, worker | Without trails: time of a frame (frameMs of the stats event) | 4.5 ms |  | 1 |
| Live trails | This library, worker | Without trails: worst frame gap in the 400 ms after a new position | 297 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 10516 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 3.1 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 528 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 3830 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 271 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 15704 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 0.4 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 391 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 5658 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 31 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 8704 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 0.3 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 730 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 4058 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 33 ms |  | 1 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 746 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 67295 ms |  | 1 |
| Images | MapLibre GL JS | Frames per second during the updates | 7.4 fps |  | 1 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 273 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 0.6 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 129 ms |  | 1 |
| Images | This library, main thread | addImage and the icon layer: to idle | 273 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 93300 ms |  | 1 |
| Images | This library, main thread | Frames per second during the updates | 5.3 fps |  | 1 |
| Images | This library, main thread | Worst frame gap during the updates | 431 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 0.6 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 190 ms |  | 1 |
| Images | This library, worker | addImage and the icon layer: to idle | 403 ms |  | 1 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 75985 ms |  | 1 |
| Images | This library, worker | Frames per second during the updates | 5.5 fps |  | 1 |
| Images | This library, worker | Worst frame gap during the updates | 899 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 1.2 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 89 ms |  | 1 |

Errors: bench: run 1 of the page did not end within 15 min; the page says: Running 42 of 44, run 1 of 1: Lifecycle: MapLibre GL JS
