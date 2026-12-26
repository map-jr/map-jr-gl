### linux-firefox (firefox 159.0)

linux 7.0.0-1024-azure x64, INTEL(R) XEON(R) PLATINUM 8573C

GPU: llvmpipe, or similar · secure context: yes · screen pixel ratio 1 · map-jr-gl 6.23.1, commit unknown · MapLibre GL JS 6.23.1 · Gecko/20100101 Firefox/159.0

Runs of the page: 1 in 9.3 min.

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 1604 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 140 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 1499 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 1354 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 221 ms |  | 1 |
| Load to idle | This library, main thread | load event | 1354 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 961 ms |  | 1 |
| Load to idle | This library, worker | First frame | 194 ms |  | 1 |
| Load to idle | This library, worker | load event | 961 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 3049 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 7.0 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 64.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 552.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 700 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 2326 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 12.9 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 70.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 135.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 167 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 2238 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 12.1 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 72.5 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 119.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 304 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 1425 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 11.5 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 87.5 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 143.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 192 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 1163 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 9.8 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 99.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 181.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 217 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 1019 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 8.7 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 102.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 219.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 317 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 1567 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 18.0 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 53.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 70.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 74 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 2316 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 56.1 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 17.0 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 21.0 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 40 ms |  | 1 |
| Globe | This library, worker | Load to idle | 1195 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 51.7 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 18.0 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 27.0 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 50 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: frames per second | 18.5 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: 90th percentile frame gap | 83.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: worst frame gap | 114 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: frames per second | 16.8 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: 90th percentile frame gap | 93.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: worst frame gap | 101 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: frames per second | 34.8 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: 90th percentile frame gap | 49.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: worst frame gap | 68 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: frames per second | 19.5 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: 90th percentile frame gap | 89.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: worst frame gap | 136 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: frames per second | 26.8 fps |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: 90th percentile frame gap | 71.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: worst frame gap | 87 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: frames per second | 17.7 fps |  | 1 |
| Dense labels | This library, main thread | Cairo pan: 90th percentile frame gap | 78.0 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: worst frame gap | 149 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: frames per second | 18.1 fps |  | 1 |
| Dense labels | This library, main thread | Cairo turn: 90th percentile frame gap | 75.0 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: worst frame gap | 209 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: frames per second | 21.4 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: 90th percentile frame gap | 68.0 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: worst frame gap | 141 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: frames per second | 17.7 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: 90th percentile frame gap | 89.0 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: worst frame gap | 137 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: frames per second | 28.4 fps |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: 90th percentile frame gap | 74.0 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: worst frame gap | 166 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: frames per second | 15.9 fps |  | 1 |
| Dense labels | This library, worker | Cairo pan: 90th percentile frame gap | 87.0 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: worst frame gap | 263 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: frames per second | 17.1 fps |  | 1 |
| Dense labels | This library, worker | Cairo turn: 90th percentile frame gap | 68.0 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: worst frame gap | 135 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: frames per second | 20.6 fps |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: 90th percentile frame gap | 70.0 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: worst frame gap | 167 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: frames per second | 16.3 fps |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: 90th percentile frame gap | 115.0 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: worst frame gap | 205 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: frames per second | 28.5 fps |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: 90th percentile frame gap | 84.0 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: worst frame gap | 122 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 16.2 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 67.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 70.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 82 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 14.7 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 68.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 97.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 112 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 13.8 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 68.5 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 85.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 91 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 22.1 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 38.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 69.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 85 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 16.4 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 67.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 78.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 85 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 12.5 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 71.0 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 136.0 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 162 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 12.2 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 84.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 107.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 124 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 25.0 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 34.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 79.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 128 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 15.5 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 65.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 70.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 99 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 12.1 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 76.5 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 106.0 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 267 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 12.2 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 80.5 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 98.0 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 178 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 24.0 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 33.0 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 80.0 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 128 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 10.1 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 102.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 117.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 133 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 8.8 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 102.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 207.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 213 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 9.2 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 107.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 118.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 123 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 12.7 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 83.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 119.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 133 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 10.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 100.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 110.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 116 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 8.3 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 115.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 190.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 273 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 8.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 113.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 156.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 195 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 13.5 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 51.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 139.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 184 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 10.2 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 100.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 108.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 133 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 7.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 112.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 155.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 391 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 8.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 114.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 143.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 245 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 13.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 55.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 125.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 197 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 6.9 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 152.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 165.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 169 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 5.7 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 162.5 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 220.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 345 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 6.1 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 165.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 199.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 288 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 7.3 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 148.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 210.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 219 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 7.1 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 151.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 165.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 167 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 5.7 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 163.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 299.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 381 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 6.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 167.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 219.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 292 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 8.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 88.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 190.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 232 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 6.9 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 151.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 182.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 191 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 5.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 142.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 319.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 606 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 6.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 151.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 206.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 417 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 9.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 86.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 220.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 375 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 70 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 18.8 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 86.0 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 141 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 3 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 21.1 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 68.0 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 139 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 1 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 19.1 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 80.0 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 198 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 710 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 5.8 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 216.0 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 245 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 3 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 20.1 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 85.0 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 172 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 3 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 17.9 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 89.0 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 205 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 383 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Rate of updates: pictures with new data per second (not dropped frames) | 12.7 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 15.4 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 147 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 307 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 467 ms |  | 1 |
| GeoJSON setData | This library, main thread | Rate of updates: pictures with new data per second (not dropped frames) | 9.8 /s |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 16.3 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 190 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 181 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 393 ms |  | 1 |
| GeoJSON setData | This library, worker | Rate of updates: pictures with new data per second (not dropped frames) | 10.9 /s |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 59.6 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 179 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 388 ms |  | 1 |
| Live trails | This library, main thread | With trails: time of a frame (frameMs of the stats event) | 7.6 ms |  | 1 |
| Live trails | This library, main thread | With trails: worst frame gap in the 400 ms after a new position | 66 ms |  | 1 |
| Live trails | This library, main thread | Without trails: time of a frame (frameMs of the stats event) | 4.3 ms |  | 1 |
| Live trails | This library, main thread | Without trails: worst frame gap in the 400 ms after a new position | 70 ms |  | 1 |
| Live trails | This library, worker | With trails: time of a frame (frameMs of the stats event) | 10.2 ms |  | 1 |
| Live trails | This library, worker | With trails: worst frame gap in the 400 ms after a new position | 69 ms |  | 1 |
| Live trails | This library, worker | Without trails: time of a frame (frameMs of the stats event) | 5.7 ms |  | 1 |
| Live trails | This library, worker | Without trails: worst frame gap in the 400 ms after a new position | 258 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 6342 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 373 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 1780 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 121 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 6517 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 0.0 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 316 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 1652 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 13 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 2049 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 325 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 606 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 84 ms |  | 1 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 681 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 30746 ms |  | 1 |
| Images | MapLibre GL JS | Frames per second during the updates | 16.3 fps |  | 1 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 85 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 1.0 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 51 ms |  | 1 |
| Images | This library, main thread | addImage and the icon layer: to idle | 363 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 30490 ms |  | 1 |
| Images | This library, main thread | Frames per second during the updates | 16.4 fps |  | 1 |
| Images | This library, main thread | Worst frame gap during the updates | 87 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 1.0 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 68 ms |  | 1 |
| Images | This library, worker | addImage and the icon layer: to idle | 362 ms |  | 1 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 8522 ms |  | 1 |
| Images | This library, worker | Frames per second during the updates | 15.3 fps |  | 1 |
| Images | This library, worker | Worst frame gap during the updates | 148 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 3.0 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 59 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 886 ms |  | 1 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 2.5 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 1601 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 10.8 fps |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 164 ms |  | 1 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 569 ms |  | 1 |
| Lifecycle | This library, main thread | remove(), median of 8 | 1.0 ms |  | 1 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 |  | 1 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 1032 ms |  | 1 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 10.2 fps |  | 1 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 318 ms |  | 1 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 577 ms |  | 1 |
| Lifecycle | This library, worker | remove(), median of 8 | 1.0 ms |  | 1 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 1086 ms |  | 1 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 9.4 fps |  | 1 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 271 ms |  | 1 |
| Cold start | MapLibre GL JS | First tile request | 472 ms | 468–489 | 5 |
| Cold start | MapLibre GL JS | First frame | 373 ms | 370–380 | 5 |
| Cold start | MapLibre GL JS | Idle | 1361 ms | 1327–1378 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 7 | 7–7 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 6 | 6–6 | 5 |
| Cold start | This library, main thread | First tile request | 474 ms | 448–482 | 5 |
| Cold start | This library, main thread | First frame | 523 ms | 491–527 | 5 |
| Cold start | This library, main thread | Idle | 1188 ms | 1080–1264 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 26 | 26–26 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 7 | 7–7 | 5 |
| Cold start | This library, worker | First tile request | 461 ms | 453–467 | 5 |
| Cold start | This library, worker | First frame | 505 ms | 496–512 | 5 |
| Cold start | This library, worker | Idle | 1100 ms | 1087–1110 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 15 | 15–15 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 2 | 2–2 | 5 |
