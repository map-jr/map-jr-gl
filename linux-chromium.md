### linux-chromium (chromium 159.0.8154.6)

linux 7.0.0-1024-azure x64, AMD EPYC 7763 64-Core Processor

GPU: ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver) · secure context: yes · screen pixel ratio 1 · map-jr-gl 6.23.1, commit unknown · MapLibre GL JS 6.23.1 · AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/159.0.8154.6 Safari/537.36

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 884 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 102 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 868 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 752 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 129 ms |  | 1 |
| Load to idle | This library, main thread | load event | 752 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 592 ms |  | 1 |
| Load to idle | This library, worker | First frame | 113 ms |  | 1 |
| Load to idle | This library, worker | load event | 592 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 843 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 6.6 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 16.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 770.9 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 1645 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 708 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 5.4 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 17.2 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 1523.8 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 1564 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 711 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 4.7 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 21.5 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 976.7 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 1007 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 12296 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 11.1 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 21.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 225.5 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 310 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 1028 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 6.2 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 92.3 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 344.5 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 657 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 1114 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 6.8 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 130.9 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 304.2 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 317 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 1068 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 10.1 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 19.6 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 210.7 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 465 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 1101 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 14.6 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 70.0 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 90.1 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 147 ms |  | 1 |
| Globe | This library, worker | Load to idle | 668 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 24.0 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 17.5 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 113.8 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 212 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: frames per second | 14.4 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: 90th percentile frame gap | 203.2 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: worst frame gap | 293 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: frames per second | 7.2 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: 90th percentile frame gap | 177.9 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: worst frame gap | 205 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: frames per second | 6.6 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: 90th percentile frame gap | 302.4 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: worst frame gap | 372 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: frames per second | 10.2 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: 90th percentile frame gap | 150.7 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: worst frame gap | 261 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: frames per second | 11.3 fps |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: 90th percentile frame gap | 170.8 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: worst frame gap | 304 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: frames per second | 14.9 fps |  | 1 |
| Dense labels | This library, main thread | Cairo pan: 90th percentile frame gap | 189.7 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: worst frame gap | 348 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: frames per second | 6.7 fps |  | 1 |
| Dense labels | This library, main thread | Cairo turn: 90th percentile frame gap | 252.1 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: worst frame gap | 264 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: frames per second | 4.7 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: 90th percentile frame gap | 399.3 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: worst frame gap | 399 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: frames per second | 3.6 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: 90th percentile frame gap | 620.4 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: worst frame gap | 620 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: frames per second | 6.5 fps |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: 90th percentile frame gap | 258.7 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: worst frame gap | 266 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: frames per second | 15.9 fps |  | 1 |
| Dense labels | This library, worker | Cairo pan: 90th percentile frame gap | 173.3 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: worst frame gap | 200 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: frames per second | 8.4 fps |  | 1 |
| Dense labels | This library, worker | Cairo turn: 90th percentile frame gap | 359.1 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: worst frame gap | 430 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: frames per second | 2.9 fps |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: 90th percentile frame gap | 565.4 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: worst frame gap | 565 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: frames per second | 5.5 fps |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: 90th percentile frame gap | 397.9 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: worst frame gap | 819 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: frames per second | 6.0 fps |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: 90th percentile frame gap | 283.3 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: worst frame gap | 589 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 15.6 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 18.3 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 168.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 302 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 5.6 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 159.7 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 261.9 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 312 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 6.3 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 159.1 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 174.5 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 313 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 4.8 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 189.2 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 384.7 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 385 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 11.2 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 18.5 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 236.7 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 421 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 3.1 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 246.5 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 718.3 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 718 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 4.6 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 232.4 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 270.3 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 270 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 3.8 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 214.4 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 478.2 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 478 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 12.3 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 17.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 232.8 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 471 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 5.7 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 221.6 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 253.1 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 436 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 5.5 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 222.3 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 285.4 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 534 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 4.1 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 241.3 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 659.8 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 660 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 12.6 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 16.9 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 268.7 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 469 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 3.4 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 266.6 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 393.5 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 394 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 4.2 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 249.7 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 520.5 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 521 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 3.3 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 281.1 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 431.8 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 432 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 8.4 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 16.9 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 474.9 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 812 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 1.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 490.8 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 650.1 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 650 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 2.4 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 421.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 447.1 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 447 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 2.7 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 406.3 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 623.3 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 623 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 11.3 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 18.3 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 294.1 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 465 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 2.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 357.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 877.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 877 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 2.4 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 407.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 841.2 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 841 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 3.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 98.3 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 810.3 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 810 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 11.7 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 435.7 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 849 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 1.6 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 557.2 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 893.6 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 894 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 2.4 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 425.3 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 431.7 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 432 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 2.5 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 460.7 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 659.8 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 660 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 6.9 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 16.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 677.9 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 1327 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 2.2 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 461.8 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 753.8 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 754 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 1.3 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 744.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 758.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 758 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 1.3 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 749.7 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 822.1 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 822 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 11.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 17.2 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 225.7 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 737 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 0.9 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 1126.1 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 1376.9 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 1377 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 2.1 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 667.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 732.1 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 732 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 0.9 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 1083.2 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 1477.2 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 1477 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 59 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 9.6 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 191.4 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 474 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 4 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 3.7 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 473.9 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 529 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 2 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 5.1 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 444.5 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 746 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 598 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 1.9 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 857.3 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 857 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 2 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 3.6 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 428.4 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 447 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 7 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 4.8 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 460.1 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 491 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 356 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Rate of updates: pictures with new data per second (not dropped frames) | 9.7 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 17.1 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 370 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 3 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 270 ms |  | 1 |
| GeoJSON setData | This library, main thread | Rate of updates: pictures with new data per second (not dropped frames) | 8.6 /s |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 14.2 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 389 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 4 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 457 ms |  | 1 |
| GeoJSON setData | This library, worker | Rate of updates: pictures with new data per second (not dropped frames) | 11.2 /s |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 16.7 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 359 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 408 ms |  | 1 |
| Live trails | This library, main thread | With trails: time of a frame (frameMs of the stats event) | 15.4 ms |  | 1 |
| Live trails | This library, main thread | With trails: worst frame gap in the 400 ms after a new position | 150 ms |  | 1 |
| Live trails | This library, main thread | Without trails: time of a frame (frameMs of the stats event) | 6.0 ms |  | 1 |
| Live trails | This library, main thread | Without trails: worst frame gap in the 400 ms after a new position | 206 ms |  | 1 |
| Live trails | This library, worker | With trails: time of a frame (frameMs of the stats event) | 14.3 ms |  | 1 |
| Live trails | This library, worker | With trails: worst frame gap in the 400 ms after a new position | 399 ms |  | 1 |
| Live trails | This library, worker | Without trails: time of a frame (frameMs of the stats event) | 6.1 ms |  | 1 |
| Live trails | This library, worker | Without trails: worst frame gap in the 400 ms after a new position | 487 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 12187 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 0.8 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 468 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 4569 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 169 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 20092 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 1.9 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 457 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 3998 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 17 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 9814 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 0.6 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 367 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 3894 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 49 ms |  | 1 |

Errors: bench: run 1 of the page did not end within 15 min; the page says: Running 40 of 44, run 1 of 1: Images: This library, main thread
