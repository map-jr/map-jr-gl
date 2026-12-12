### linux-chromium (chromium 159.0.8154.6)

linux 7.0.0-1020-azure x64, AMD EPYC 9V45 96-Core Processor

GPU: ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver) · secure context: yes · screen pixel ratio 1 · map-jr-gl 0.13.0, commit unknown · MapLibre GL JS 6.21.0 · AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/159.0.8154.6 Safari/537.36

Runs of the page: 1 in 11.8 min.

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 589 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 69 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 581 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 566 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 154 ms |  | 1 |
| Load to idle | This library, main thread | load event | 566 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 351 ms |  | 1 |
| Load to idle | This library, worker | First frame | 51 ms |  | 1 |
| Load to idle | This library, worker | load event | 351 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 567 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 14.5 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 19.9 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 183.7 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 461 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 473 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 7.3 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 120.4 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 330.9 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 435 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 478 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 9.8 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 23.5 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 296.3 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 497 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 9081 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 14.9 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 80.4 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 142.1 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 196 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 796 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 9.1 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 122.4 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 207.4 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 319 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 762 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 12.4 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 29.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 207.5 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 309 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 4904 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 9.5 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 116.1 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 123.6 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 415 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 735 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 36.5 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 27.7 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 38.1 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 67 ms |  | 1 |
| Globe | This library, worker | Load to idle | 455 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 45.5 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 17.0 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 44.8 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 84 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 20.2 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 18.1 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 95.9 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 182 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 10.3 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 93.4 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 96.8 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 303 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 10.3 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 106.9 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 119.8 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 166 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 7.5 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 118.6 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 182.9 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 420 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 15.0 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 17.9 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 149.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 252 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 8.1 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 120.1 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 165.7 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 249 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 7.6 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 124.5 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 234.2 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 277 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 5.9 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 155.7 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 285.8 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 386 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 17.0 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 19.1 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 164.1 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 240 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 9.9 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 118.7 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 235.3 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 247 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 8.5 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 123.9 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 254.8 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 275 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 7.5 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 21.4 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 325.5 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 676 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 14.5 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 181.4 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 350 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 4.8 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 177.4 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 419.4 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 419 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 6.9 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 171.8 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 188.5 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 214 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 5.0 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 183.6 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 333.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 356 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 10.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 361.7 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 450 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 4.1 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 229.8 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 347.1 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 347 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 5.2 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 225.9 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 354.2 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 354 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 3.3 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 246.4 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 528.2 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 528 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 15.2 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 17.8 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 229.1 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 457 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 4.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 224.6 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 462.4 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 462 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 5.2 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 138.9 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 478.9 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 678 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 5.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 215.1 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 398.8 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 562 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 11.9 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 16.7 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 287.5 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 579 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 3.3 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 278.4 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 375.6 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 376 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 4.6 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 272.8 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 282.5 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 283 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 3.2 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 275.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 516.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 516 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 11.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 16.8 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 365.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 737 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 2.1 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 418.7 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 737.6 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 738 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 2.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 379.8 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 434.9 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 435 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 2.8 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 386.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 618.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 618 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 13.5 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 17.6 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 339.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 483 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 3.1 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 331.4 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 770.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 771 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 3.2 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 359.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 725.7 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 726 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 2.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 539.8 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 952.7 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 953 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 36 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 13.3 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 166.7 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 255 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 4 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 12.8 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 144.4 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 268 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 1 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 13.8 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 220.5 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 278 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 320 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 3.0 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 449.5 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 465 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 1 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 10.9 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 231.7 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 278 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 11 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 10.5 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 225.7 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 623 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 258 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Frames per second during the updates | 11.3 fps |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 16.3 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 290 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 5 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 162 ms |  | 1 |
| GeoJSON setData | This library, main thread | Frames per second during the updates | 12.3 fps |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 15.0 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 298 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 3 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 354 ms |  | 1 |
| GeoJSON setData | This library, worker | Frames per second during the updates | 14.0 fps |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 16.7 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 278 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 143 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 7709 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 0.6 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 476 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 2749 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 196 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 11062 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 0.4 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 420 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 4312 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 16 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 6575 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 0.2 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 493 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 2790 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 1089 ms |  | 1 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 712 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 49011 ms |  | 1 |
| Images | MapLibre GL JS | Frames per second during the updates | 10.2 fps |  | 1 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 200 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 0.5 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 96 ms |  | 1 |
| Images | This library, main thread | addImage and the icon layer: to idle | 274 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 58777 ms |  | 1 |
| Images | This library, main thread | Frames per second during the updates | 8.5 fps |  | 1 |
| Images | This library, main thread | Worst frame gap during the updates | 345 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 0.5 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 119 ms |  | 1 |
| Images | This library, worker | addImage and the icon layer: to idle | 317 ms |  | 1 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 60480 ms |  | 1 |
| Images | This library, worker | Frames per second during the updates | 8.3 fps |  | 1 |
| Images | This library, worker | Worst frame gap during the updates | 254 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 2.5 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 120 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 499 ms |  | 1 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 473.0 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | 0 |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 767 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 8.6 fps |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 271 ms |  | 1 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 258 ms |  | 1 |
| Lifecycle | This library, main thread | remove(), median of 8 | 373.7 ms |  | 1 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 |  | 1 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 835 ms |  | 1 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 6.5 fps |  | 1 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 282 ms |  | 1 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 250 ms |  | 1 |
| Lifecycle | This library, worker | remove(), median of 8 | 380.0 ms |  | 1 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 729 ms |  | 1 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 5.9 fps |  | 1 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 334 ms |  | 1 |
| Cold start | MapLibre GL JS | First tile request | 478 ms | 466–513 | 5 |
| Cold start | MapLibre GL JS | First frame | 381 ms | 369–413 | 5 |
| Cold start | MapLibre GL JS | Idle | 1068 ms | 1047–1095 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 7 | 7–7 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, main thread | First tile request | 467 ms | 456–477 | 5 |
| Cold start | This library, main thread | First frame | 474 ms | 463–485 | 5 |
| Cold start | This library, main thread | Idle | 1020 ms | 1008–1064 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 31 | 31–31 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, worker | First tile request | 472 ms | 466–522 | 5 |
| Cold start | This library, worker | First frame | 481 ms | 474–531 | 5 |
| Cold start | This library, worker | Idle | 1036 ms | 1014–1082 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 15 | 15–15 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
