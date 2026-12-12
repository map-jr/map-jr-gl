### win32-chromium (chromium 159.0.8154.6)

win32 10.0.26100 x64, AMD EPYC 7763 64-Core Processor                

GPU: ANGLE (Microsoft, Microsoft Basic Render Driver (0x0000008C) Direct3D11 vs_5_0 ps_5_0, D3D11) · secure context: yes · screen pixel ratio 1 · map-jr-gl 0.13.0, commit unknown · MapLibre GL JS 6.21.0 · AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/159.0.8154.6 Safari/537.36

Runs of the page: 1 in 8.7 min.

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 1358 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 249 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 1324 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 888 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 114 ms |  | 1 |
| Load to idle | This library, main thread | load event | 887 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 702 ms |  | 1 |
| Load to idle | This library, worker | First frame | 82 ms |  | 1 |
| Load to idle | This library, worker | load event | 702 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 4576 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 8.2 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 87.9 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 335.8 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 511 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 3472 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 9.4 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 70.3 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 185.3 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 685 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 3816 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 11.4 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 55.9 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 159.5 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 523 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 1036 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 19.9 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 45.1 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 80.7 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 254 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 1642 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 16.4 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 52.7 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 80.2 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 412 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 1491 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 17.1 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 45.9 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 120.4 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 231 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 2992 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 19.3 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 50.5 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 66.6 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 96 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 925 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 57.7 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 17.0 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 22.2 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 36 ms |  | 1 |
| Globe | This library, worker | Load to idle | 469 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 57.4 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 17.1 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 21.3 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 32 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 16.4 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 60.5 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 81.9 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 125 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 19.8 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 45.9 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 72.8 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 124 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 13.2 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 65.5 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 124.2 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 196 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 30.0 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 28.7 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 53.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 76 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 1504 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 14.4 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 72.8 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 95.5 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 116 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 17.3 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 49.0 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 98.1 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 113 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 12.6 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 72.9 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 118.9 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 242 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 27.7 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 30.3 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 62.5 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 87 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 1664 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 14.5 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 64.5 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 104.5 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 161 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 15.0 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 59.0 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 108.1 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 144 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 12.7 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 80.5 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 123.4 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 138 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 27.1 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 31.8 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 66.1 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 104 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 11.1 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 95.5 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 130.5 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 184 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 13.5 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 64.1 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 112.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 294 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 9.8 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 88.1 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 126.8 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 559 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 18.3 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 50.7 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 89.5 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 127 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 1909 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 13.5 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 81.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 105.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 117 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 9.5 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 104.1 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 142.3 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 154 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 10.2 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 95.3 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 116.8 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 250 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 17.5 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 49.7 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 83.1 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 180 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 916 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 11.1 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 85.3 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 137.7 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 150 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 10.5 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 83.8 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 142.2 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 277 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 8.7 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 93.7 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 167.3 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 425 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 10.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 47.2 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 184.3 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 417 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 11.1 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 83.1 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 149.3 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 163 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 6.6 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 124.6 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 291.8 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 543 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 7.6 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 136.6 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 181.7 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 185 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 7.2 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 92.1 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 473.9 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 690 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 384 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 11.4 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 76.3 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 152.2 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 163 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 2.8 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 280.8 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 885.9 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 886 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 9.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 102.2 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 185.1 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 228 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 8.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 104.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 185.8 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 684 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 779 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 9.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 98.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 209.3 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 241 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 4.7 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 184.3 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 358.8 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 490 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 4.3 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 161.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 446.1 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 897 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 10.5 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 72.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 179.4 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 292 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 166 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 13.9 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 95.1 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 142 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 37 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 31.6 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 50.6 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 173 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 12 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 39.6 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 54.2 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 121 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 574 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 1.8 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 937.0 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 937 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 7 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 34.6 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 53.1 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 147 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 1 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 31.3 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 61.4 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 179 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 850 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Frames per second during the updates | 9.9 fps |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 46.7 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 155 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 1209 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 1243 ms |  | 1 |
| GeoJSON setData | This library, main thread | Frames per second during the updates | 10.5 fps |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 41.7 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 219 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 1661 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 1008 ms |  | 1 |
| GeoJSON setData | This library, worker | Frames per second during the updates | 11.0 fps |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 37.5 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 181 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 1616 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 6909 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 0.7 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 419 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 1957 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 198 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 8251 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 23.4 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 415 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 2572 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 19 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 2531 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 0.3 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 575 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 1131 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 190 ms |  | 1 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 1228 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 31351 ms |  | 1 |
| Images | MapLibre GL JS | Frames per second during the updates | 16.0 fps |  | 1 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 200 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 0.7 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 12 ms |  | 1 |
| Images | This library, main thread | addImage and the icon layer: to idle | 1078 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 34767 ms |  | 1 |
| Images | This library, main thread | Frames per second during the updates | 14.4 fps |  | 1 |
| Images | This library, main thread | Worst frame gap during the updates | 195 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 8.8 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 73 ms |  | 1 |
| Images | This library, worker | addImage and the icon layer: to idle | 1427 ms |  | 1 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 10980 ms |  | 1 |
| Images | This library, worker | Frames per second during the updates | 14.2 fps |  | 1 |
| Images | This library, worker | Worst frame gap during the updates | 234 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 15.7 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 191 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 1073 ms |  | 1 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 140.4 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 1712 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 15.2 fps |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 143 ms |  | 1 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 714 ms |  | 1 |
| Lifecycle | This library, main thread | remove(), median of 8 | 52.1 ms |  | 1 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 |  | 1 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 1398 ms |  | 1 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 12.7 fps |  | 1 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 160 ms |  | 1 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 745 ms |  | 1 |
| Lifecycle | This library, worker | remove(), median of 8 | 0.5 ms |  | 1 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 1530 ms |  | 1 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 11.1 fps |  | 1 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 604 ms |  | 1 |
| Cold start | MapLibre GL JS | First tile request | 499 ms | 497–563 | 5 |
| Cold start | MapLibre GL JS | First frame | 394 ms | 393–450 | 5 |
| Cold start | MapLibre GL JS | Idle | 1463 ms | 1423–1571 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 7 | 7–7 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, main thread | First tile request | 499 ms | 490–506 | 5 |
| Cold start | This library, main thread | First frame | 513 ms | 504–520 | 5 |
| Cold start | This library, main thread | Idle | 1409 ms | 1338–1424 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 31 | 31–31 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, worker | First tile request | 506 ms | 499–508 | 5 |
| Cold start | This library, worker | First frame | 520 ms | 515–522 | 5 |
| Cold start | This library, worker | Idle | 1409 ms | 1401–1465 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 15 | 15–15 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
