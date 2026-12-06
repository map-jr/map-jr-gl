### linux-chromium (chromium 159.0.8154.6)

linux 7.0.0-1018-aws x64, Intel(R) Xeon(R) 6975P-C

GPU: ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver) · secure context: yes · screen pixel ratio 1 · map-jr-gl 0.12.0, commit unknown · MapLibre GL JS 6.20.0 · AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/159.0.8154.6 Safari/537.36

Runs of the page: 1 in 11.9 min.

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 590 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 66 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 580 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 435 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 69 ms |  | 1 |
| Load to idle | This library, main thread | load event | 435 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 336 ms |  | 1 |
| Load to idle | This library, worker | First frame | 54 ms |  | 1 |
| Load to idle | This library, worker | load event | 336 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 591 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 18.1 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 16.6 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 98.1 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 686 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 393 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 7.4 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 21.1 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 350.5 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 789 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 470 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 7.8 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 17.4 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 351.4 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 688 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 734 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 14.2 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 29.6 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 163.1 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 179 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 762 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 8.5 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 148.9 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 195.4 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 301 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 733 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 10.6 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 123.9 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 191.5 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 325 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 757 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 12.3 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 66.4 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 133.3 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 558 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 717 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 36.4 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 28.8 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 34.9 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 52 ms |  | 1 |
| Globe | This library, worker | Load to idle | 435 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 45.6 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 16.8 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 44.5 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 120 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 17.7 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 17.3 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 116.9 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 307 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 8.2 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 112.8 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 196.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 309 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 8.7 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 115.2 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 127.4 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 261 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 6.7 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 141.8 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 251.2 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 252 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 14.2 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 17.3 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 136.2 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 309 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 7.5 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 134.3 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 241.7 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 255 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 7.1 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 136.8 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 200.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 295 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 6.3 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 156.7 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 205.5 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 319 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 20.3 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 17.5 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 127.9 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 251 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 9.2 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 124.5 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 253.7 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 261 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 7.1 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 134.1 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 270.3 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 510 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 4.8 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 207.4 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 557.1 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 557 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 13.6 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 16.8 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 195.3 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 384 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 4.8 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 192.6 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 279.1 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 279 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 6.1 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 191.7 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 195.1 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 201 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 4.4 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 216.3 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 325.8 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 326 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 12.6 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 17.1 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 242.4 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 346 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 3.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 245.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 345.3 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 345 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 4.0 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 247.2 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 262.2 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 262 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 4.0 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 254.3 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 270.4 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 270 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 15.0 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 17.6 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 236.9 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 250 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 5.5 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 234.1 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 324.1 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 484 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 5.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 238.1 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 251.8 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 472 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 3.6 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 257.9 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 958.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 959 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 12.5 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 308.7 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 607 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 2.5 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 309.3 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 675.2 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 675 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 2.7 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 311.3 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 613.1 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 613 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 3.3 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 379.5 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 451.2 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 451 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 9.3 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 16.8 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 409.7 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 814 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 2.8 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 415.6 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 507.8 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 508 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 2.4 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 409.4 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 414.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 415 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 2.8 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 409.8 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 435.7 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 436 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 11.3 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 17.1 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 349.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 816 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 3.2 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 387.1 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 811.8 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 812 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 2.4 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 410.1 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 412.9 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 413 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 3.3 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 209.1 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 799.2 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 799 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 37 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 12.6 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 164.6 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 427 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 2 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 11.4 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 138.9 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 341 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 1 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 14.2 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 165.8 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 256 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 356 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 3.2 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 406.9 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 617 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 1 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 10.4 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 147.0 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 161 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 6 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 11.1 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 255.7 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 290 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 285 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Frames per second during the updates | 9.4 fps |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 12.5 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 293 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 2 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 132 ms |  | 1 |
| GeoJSON setData | This library, main thread | Frames per second during the updates | 13.4 fps |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 13.8 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 378 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 2 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 346 ms |  | 1 |
| GeoJSON setData | This library, worker | Frames per second during the updates | 14.4 fps |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 16.7 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 294 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 275 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 8938 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 0.4 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 566 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 3319 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 126 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 11098 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 0.2 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 394 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 4084 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 25 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 7383 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 0.2 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 435 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 3682 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 21 ms |  | 1 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 641 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 57049 ms |  | 1 |
| Images | MapLibre GL JS | Frames per second during the updates | 8.8 fps |  | 1 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 235 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 0.6 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 110 ms |  | 1 |
| Images | This library, main thread | addImage and the icon layer: to idle | 291 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 65104 ms |  | 1 |
| Images | This library, main thread | Frames per second during the updates | 7.7 fps |  | 1 |
| Images | This library, main thread | Worst frame gap during the updates | 263 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 1.5 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 130 ms |  | 1 |
| Images | This library, worker | addImage and the icon layer: to idle | 408 ms |  | 1 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 54197 ms |  | 1 |
| Images | This library, worker | Frames per second during the updates | 8.0 fps |  | 1 |
| Images | This library, worker | Worst frame gap during the updates | 636 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 6.0 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 366 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 485 ms |  | 1 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 482.1 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | 0 |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 802 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 7.9 fps |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 272 ms |  | 1 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 259 ms |  | 1 |
| Lifecycle | This library, main thread | remove(), median of 8 | 378.7 ms |  | 1 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 |  | 1 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 722 ms |  | 1 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 6.0 fps |  | 1 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 335 ms |  | 1 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 813 ms |  | 1 |
| Lifecycle | This library, worker | remove(), median of 8 | 0.3 ms |  | 1 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 785 ms |  | 1 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 7.0 fps |  | 1 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 551 ms |  | 1 |
| Cold start | MapLibre GL JS | First tile request | 523 ms | 495–535 | 5 |
| Cold start | MapLibre GL JS | First frame | 425 ms | 402–443 | 5 |
| Cold start | MapLibre GL JS | Idle | 1087 ms | 1057–1114 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 7 | 7–7 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, main thread | First tile request | 503 ms | 475–510 | 5 |
| Cold start | This library, main thread | First frame | 512 ms | 486–519 | 5 |
| Cold start | This library, main thread | Idle | 1018 ms | 966–1046 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 30 | 30–30 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, worker | First tile request | 500 ms | 496–529 | 5 |
| Cold start | This library, worker | First frame | 509 ms | 504–538 | 5 |
| Cold start | This library, worker | Idle | 1019 ms | 1003–1047 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 15 | 15–15 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
