### linux-webkit (webkit 27.2)

linux 7.0.0-1024-azure x64, AMD EPYC 7763 64-Core Processor

GPU: Apple GPU · secure context: yes · screen pixel ratio 1 · map-jr-gl 6.23.1, commit unknown · MapLibre GL JS 6.23.1 · AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Safari/605.1.15

Runs of the page: 1 in 10.8 min.

- worker: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 2593 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 337 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 2515 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 1487 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 178 ms |  | 1 |
| Load to idle | This library, main thread | load event | 1487 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 757 ms |  | 1 |
| Load to idle | This library, worker | First frame | 96 ms |  | 1 |
| Load to idle | This library, worker | load event | 757 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 6433 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 2.8 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 220.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 1076.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 1285 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 3210 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 11.5 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 79.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 125.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 211 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 2322 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 11.7 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 76.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 119.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 145 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 1848 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 8.4 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 113.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 161.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 186 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 1418 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 9.0 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 105.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 125.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 204 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 780 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 9.4 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 103.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 129.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 155 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 3765 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 13.9 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 70.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 81.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 95 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 1555 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 49.8 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 19.0 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 27.0 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 59 ms |  | 1 |
| Globe | This library, worker | Load to idle | 822 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 52.4 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 18.0 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 23.0 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 54 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: frames per second | 13.1 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: 90th percentile frame gap | 97.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: worst frame gap | 131 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: frames per second | 11.6 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: 90th percentile frame gap | 115.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: worst frame gap | 130 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: frames per second | 15.9 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: 90th percentile frame gap | 83.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: worst frame gap | 168 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: frames per second | 12.2 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: 90th percentile frame gap | 132.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: worst frame gap | 191 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: frames per second | 18.3 fps |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: 90th percentile frame gap | 106.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: worst frame gap | 145 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: frames per second | 14.7 fps |  | 1 |
| Dense labels | This library, main thread | Cairo pan: 90th percentile frame gap | 92.0 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: worst frame gap | 110 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: frames per second | 14.9 fps |  | 1 |
| Dense labels | This library, main thread | Cairo turn: 90th percentile frame gap | 76.0 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: worst frame gap | 103 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: frames per second | 18.9 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: 90th percentile frame gap | 68.0 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: worst frame gap | 124 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: frames per second | 15.0 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: 90th percentile frame gap | 106.0 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: worst frame gap | 120 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: frames per second | 24.9 fps |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: 90th percentile frame gap | 83.0 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: worst frame gap | 113 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: frames per second | 14.8 fps |  | 1 |
| Dense labels | This library, worker | Cairo pan: 90th percentile frame gap | 85.0 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: worst frame gap | 105 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: frames per second | 15.6 fps |  | 1 |
| Dense labels | This library, worker | Cairo turn: 90th percentile frame gap | 74.0 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: worst frame gap | 96 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: frames per second | 18.8 fps |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: 90th percentile frame gap | 70.0 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: worst frame gap | 115 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: frames per second | 15.7 fps |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: 90th percentile frame gap | 98.0 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: worst frame gap | 114 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: frames per second | 27.9 fps |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: 90th percentile frame gap | 58.0 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: worst frame gap | 84 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 12.2 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 81.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 88.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 92 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 10.8 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 86.5 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 118.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 138 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 9.9 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 99.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 107.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 151 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 13.5 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 72.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 112.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 139 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 14.1 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 69.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 77.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 97 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 11.7 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 83.0 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 98.0 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 152 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 11.2 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 88.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 95.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 102 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 23.4 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 33.5 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 70.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 85 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 14.7 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 66.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 74.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 97 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 12.4 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 80.0 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 102.0 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 113 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 11.6 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 86.0 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 91.0 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 107 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 23.8 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 33.0 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 71.0 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 83 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 7.7 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 129.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 139.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 141 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 6.6 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 139.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 201.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 204 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 7.0 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 140.5 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 164.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 180 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 8.6 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 110.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 180.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 202 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 9.4 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 102.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 121.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 151 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 7.1 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 125.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 189.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 222 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 8.5 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 115.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 129.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 150 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 14.2 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 58.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 110.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 134 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 9.4 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 102.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 119.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 136 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 8.2 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 116.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 145.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 175 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 8.4 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 118.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 131.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 134 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 14.4 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 60.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 97.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 126 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 5.2 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 188.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 202.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 218 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 4.3 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 213.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 309.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 309 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 4.8 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 205.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 222.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 262 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 5.6 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 182.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 273.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 302 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 6.5 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 151.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 159.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 192 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 5.4 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 160.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 256.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 280 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 5.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 169.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 202.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 265 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 8.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 92.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 190.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 203 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 6.5 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 153.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 157.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 180 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 5.4 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 169.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 263.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 295 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 5.9 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 168.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 194.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 200 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 8.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 126.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 160.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 165 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 117 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 9.7 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 154.0 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 191 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 5 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 15.7 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 90.0 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 336 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 0 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 17.8 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 79.0 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 116 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 989 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 1.9 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 823.0 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 823 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 1 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 16.1 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 87.0 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 156 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 3 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 16.5 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 81.0 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 139 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 566 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Rate of updates: pictures with new data per second (not dropped frames) | 7.7 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 8.8 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 166 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 253 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 581 ms |  | 1 |
| GeoJSON setData | This library, main thread | Rate of updates: pictures with new data per second (not dropped frames) | 9.9 /s |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 11.3 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 149 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 284 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 276 ms |  | 1 |
| GeoJSON setData | This library, worker | Rate of updates: pictures with new data per second (not dropped frames) | 11.1 /s |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 12.9 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 127 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 305 ms |  | 1 |
| Live trails | This library, main thread | With trails: time of a frame (frameMs of the stats event) | 39.4 ms |  | 1 |
| Live trails | This library, main thread | With trails: worst frame gap in the 400 ms after a new position | 121 ms |  | 1 |
| Live trails | This library, main thread | Without trails: time of a frame (frameMs of the stats event) | 32.0 ms |  | 1 |
| Live trails | This library, main thread | Without trails: worst frame gap in the 400 ms after a new position | 63 ms |  | 1 |
| Live trails | This library, worker | With trails: time of a frame (frameMs of the stats event) | 38.6 ms |  | 1 |
| Live trails | This library, worker | With trails: worst frame gap in the 400 ms after a new position | 83 ms |  | 1 |
| Live trails | This library, worker | Without trails: time of a frame (frameMs of the stats event) | 34.0 ms |  | 1 |
| Live trails | This library, worker | Without trails: worst frame gap in the 400 ms after a new position | 53 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 8877 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 450 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 2460 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 170 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 8257 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 360 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 1464 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 83 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 7910 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 418 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 1401 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 67 ms |  | 1 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 878 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 40976 ms |  | 1 |
| Images | MapLibre GL JS | Frames per second during the updates | 12.2 fps |  | 1 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 109 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 0.0 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 81 ms |  | 1 |
| Images | This library, main thread | addImage and the icon layer: to idle | 505 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 37456 ms |  | 1 |
| Images | This library, main thread | Frames per second during the updates | 13.3 fps |  | 1 |
| Images | This library, main thread | Worst frame gap during the updates | 111 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 1.0 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 88 ms |  | 1 |
| Images | This library, worker | addImage and the icon layer: to idle | 399 ms |  | 1 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 37143 ms |  | 1 |
| Images | This library, worker | Frames per second during the updates | 13.5 fps |  | 1 |
| Images | This library, worker | Worst frame gap during the updates | 106 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 0.0 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 68 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 1051 ms |  | 1 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 5.0 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 1794 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 7.8 fps |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 169 ms |  | 1 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 531 ms |  | 1 |
| Lifecycle | This library, main thread | remove(), median of 8 | 0.5 ms |  | 1 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 |  | 1 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 1410 ms |  | 1 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 8.9 fps |  | 1 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 188 ms |  | 1 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 491 ms |  | 1 |
| Lifecycle | This library, worker | remove(), median of 8 | 1.0 ms |  | 1 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -10 |  | 1 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 1792 ms |  | 1 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 9.0 fps |  | 1 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 198 ms |  | 1 |
| Cold start | MapLibre GL JS | First tile request | 494 ms | 438–535 | 5 |
| Cold start | MapLibre GL JS | First frame | 391 ms | 373–463 | 5 |
| Cold start | MapLibre GL JS | Idle | 1503 ms | 1479–1564 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 9 | 9–9 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, main thread | First tile request | 430 ms | 422–440 | 5 |
| Cold start | This library, main thread | First frame | 491 ms | 478–495 | 5 |
| Cold start | This library, main thread | Idle | 1553 ms | 1514–1600 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 27 | 27–27 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, worker | First tile request | 659 ms | 644–664 | 5 |
| Cold start | This library, worker | First frame | 720 ms | 706–728 | 5 |
| Cold start | This library, worker | Idle | 1761 ms | 1686–1792 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 27 | 27–27 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
