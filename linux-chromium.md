### linux-chromium (chromium 159.0.8154.6)

linux 7.0.0-1024-azure x64, AMD EPYC 9V45 96-Core Processor

GPU: ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver) · secure context: yes · screen pixel ratio 1 · map-jr-gl 6.23.1, commit unknown · MapLibre GL JS 6.23.1 · AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/159.0.8154.6 Safari/537.36

Runs of the page: 1 in 12.4 min.

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 536 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 65 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 524 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 421 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 87 ms |  | 1 |
| Load to idle | This library, main thread | load event | 421 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 389 ms |  | 1 |
| Load to idle | This library, worker | First frame | 64 ms |  | 1 |
| Load to idle | This library, worker | load event | 389 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 551 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 14.7 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 17.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 329.3 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 633 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 453 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 7.8 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 87.9 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 273.5 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 840 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 486 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 8.6 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 85.4 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 302.8 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 487 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 619 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 16.7 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 73.4 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 98.7 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 298 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 598 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 9.4 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 123.3 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 201.4 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 337 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 671 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 11.6 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 80.1 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 163.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 223 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 662 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 14.6 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 93.8 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 101.4 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 309 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 684 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 35.2 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 29.2 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 35.8 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 68 ms |  | 1 |
| Globe | This library, worker | Load to idle | 436 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 43.1 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 16.6 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 51.5 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 83 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: frames per second | 22.8 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: 90th percentile frame gap | 88.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: worst frame gap | 126 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: frames per second | 14.1 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: 90th percentile frame gap | 93.2 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: worst frame gap | 125 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: frames per second | 18.4 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: 90th percentile frame gap | 91.5 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: worst frame gap | 141 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: frames per second | 16.3 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: 90th percentile frame gap | 80.7 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: worst frame gap | 133 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: frames per second | 25.0 fps |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: 90th percentile frame gap | 71.1 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: worst frame gap | 121 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: frames per second | 19.8 fps |  | 1 |
| Dense labels | This library, main thread | Cairo pan: 90th percentile frame gap | 105.2 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: worst frame gap | 187 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: frames per second | 10.9 fps |  | 1 |
| Dense labels | This library, main thread | Cairo turn: 90th percentile frame gap | 136.4 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: worst frame gap | 180 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: frames per second | 9.8 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: 90th percentile frame gap | 182.8 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: worst frame gap | 224 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: frames per second | 9.2 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: 90th percentile frame gap | 186.6 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: worst frame gap | 314 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: frames per second | 13.4 fps |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: 90th percentile frame gap | 139.6 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: worst frame gap | 147 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: frames per second | 24.2 fps |  | 1 |
| Dense labels | This library, worker | Cairo pan: 90th percentile frame gap | 92.6 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: worst frame gap | 171 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: frames per second | 13.0 fps |  | 1 |
| Dense labels | This library, worker | Cairo turn: 90th percentile frame gap | 185.8 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: worst frame gap | 254 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: frames per second | 10.7 fps |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: 90th percentile frame gap | 198.2 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: worst frame gap | 246 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: frames per second | 7.6 fps |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: 90th percentile frame gap | 234.2 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: worst frame gap | 318 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: frames per second | 16.0 fps |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: 90th percentile frame gap | 134.5 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: worst frame gap | 269 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 22.1 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 17.9 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 87.2 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 165 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 10.9 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 84.7 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 140.5 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 241 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 11.4 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 91.3 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 108.1 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 112 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 8.0 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 105.6 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 211.7 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 234 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 16.6 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 17.6 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 114.8 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 323 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 8.3 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 107.5 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 202.7 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 222 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 8.6 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 116.5 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 134.8 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 147 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 7.3 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 133.8 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 157.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 263 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 18.2 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 19.6 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 118.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 208 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 11.7 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 103.4 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 161.7 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 213 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 10.2 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 107.0 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 212.0 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 231 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 7.4 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 154.4 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 246.2 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 288 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 16.5 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 17.8 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 146.6 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 285 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 6.3 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 148.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 210.8 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 368 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 6.8 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 145.9 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 260.4 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 284 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 5.3 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 167.4 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 262.2 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 308 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 11.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 17.1 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 206.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 442 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 4.6 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 199.3 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 325.2 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 325 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 5.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 192.6 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 203.7 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 206 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 4.7 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 207.8 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 309.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 310 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 16.2 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 17.9 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 201.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 268 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 5.5 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 202.3 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 214.7 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 297 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 6.1 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 186.6 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 379.1 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 393 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 6.3 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 171.2 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 304.8 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 394 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 12.8 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 16.9 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 242.5 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 474 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 3.9 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 239.5 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 317.2 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 317 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 5.1 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 241.4 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 261.4 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 261 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 3.8 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 247.6 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 363.3 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 363 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 9.9 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 17.2 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 361.1 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 635 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 2.9 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 325.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 457.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 457 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 2.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 322.7 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 640.2 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 640 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 3.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 317.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 346.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 346 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 12.9 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 17.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 314.2 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 354 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 4.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 309.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 400.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 400 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 3.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 308.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 633.6 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 634 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 2.1 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 308.8 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 1234.1 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 1234 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 46 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 14.6 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 125.9 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 230 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 3 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 8.4 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 153.3 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 250 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 1 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 13.7 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 182.1 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 394 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 350 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 3.2 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 405.8 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 426 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 1 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 9.9 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 157.2 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 264 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 1 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 13.4 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 234.0 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 262 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 282 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Rate of updates: pictures with new data per second (not dropped frames) | 15.0 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 22.1 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 221 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 6 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 125 ms |  | 1 |
| GeoJSON setData | This library, main thread | Rate of updates: pictures with new data per second (not dropped frames) | 13.3 /s |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 24.6 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 238 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 228 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 261 ms |  | 1 |
| GeoJSON setData | This library, worker | Rate of updates: pictures with new data per second (not dropped frames) | 14.6 /s |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 18.8 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 215 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 134 ms |  | 1 |
| Live trails | This library, main thread | With trails: time of a frame (frameMs of the stats event) | 8.9 ms |  | 1 |
| Live trails | This library, main thread | With trails: worst frame gap in the 400 ms after a new position | 170 ms |  | 1 |
| Live trails | This library, main thread | Without trails: time of a frame (frameMs of the stats event) | 3.6 ms |  | 1 |
| Live trails | This library, main thread | Without trails: worst frame gap in the 400 ms after a new position | 123 ms |  | 1 |
| Live trails | This library, worker | With trails: time of a frame (frameMs of the stats event) | 7.3 ms |  | 1 |
| Live trails | This library, worker | With trails: worst frame gap in the 400 ms after a new position | 134 ms |  | 1 |
| Live trails | This library, worker | Without trails: time of a frame (frameMs of the stats event) | 2.8 ms |  | 1 |
| Live trails | This library, worker | Without trails: worst frame gap in the 400 ms after a new position | 232 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 6912 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 0.5 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 427 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 2606 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 107 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 9437 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 0.2 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 338 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 2572 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 10 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 5980 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 0.1 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 429 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 2600 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 27 ms |  | 1 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 671 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 43032 ms |  | 1 |
| Images | MapLibre GL JS | Frames per second during the updates | 11.6 fps |  | 1 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 165 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 0.4 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 86 ms |  | 1 |
| Images | This library, main thread | addImage and the icon layer: to idle | 270 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 53661 ms |  | 1 |
| Images | This library, main thread | Frames per second during the updates | 9.3 fps |  | 1 |
| Images | This library, main thread | Worst frame gap during the updates | 245 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 0.4 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 110 ms |  | 1 |
| Images | This library, worker | addImage and the icon layer: to idle | 317 ms |  | 1 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 39412 ms |  | 1 |
| Images | This library, worker | Frames per second during the updates | 9.7 fps |  | 1 |
| Images | This library, worker | Worst frame gap during the updates | 429 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 1.2 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 314 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 423 ms |  | 1 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 390.3 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | 0 |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 680 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 9.6 fps |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 260 ms |  | 1 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 283 ms |  | 1 |
| Lifecycle | This library, main thread | remove(), median of 8 | 464.4 ms |  | 1 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 |  | 1 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 585 ms |  | 1 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 6.6 fps |  | 1 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 238 ms |  | 1 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 764 ms |  | 1 |
| Lifecycle | This library, worker | remove(), median of 8 | 0.3 ms |  | 1 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 734 ms |  | 1 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 7.6 fps |  | 1 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 574 ms |  | 1 |
| Cold start | MapLibre GL JS | First tile request | 401 ms | 382–417 | 5 |
| Cold start | MapLibre GL JS | First frame | 300 ms | 282–303 | 5 |
| Cold start | MapLibre GL JS | Idle | 910 ms | 882–931 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 7 | 7–7 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, main thread | First tile request | 398 ms | 394–400 | 5 |
| Cold start | This library, main thread | First frame | 405 ms | 402–408 | 5 |
| Cold start | This library, main thread | Idle | 894 ms | 880–928 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 26 | 26–26 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, worker | First tile request | 398 ms | 390–403 | 5 |
| Cold start | This library, worker | First frame | 405 ms | 398–412 | 5 |
| Cold start | This library, worker | Idle | 895 ms | 889–903 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 15 | 15–15 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
