### linux-webkit (webkit 27.2)

linux 7.0.0-1024-azure x64, AMD EPYC 9V45 96-Core Processor

GPU: Apple GPU · secure context: yes · screen pixel ratio 1 · map-jr-gl 0.15.0, commit unknown · MapLibre GL JS 6.21.0 · AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Safari/605.1.15

Runs of the page: 1 in 9.8 min.

- worker: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 1757 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 207 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 1709 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 981 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 111 ms |  | 1 |
| Load to idle | This library, main thread | load event | 981 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 469 ms |  | 1 |
| Load to idle | This library, worker | First frame | 62 ms |  | 1 |
| Load to idle | This library, worker | load event | 469 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 4207 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 4.0 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 226.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 749.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 758 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 2149 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 16.6 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 54.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 93.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 155 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 1631 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 16.3 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 53.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 91.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 138 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 1332 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 11.3 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 76.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 121.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 153 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 917 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 12.0 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 79.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 102.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 154 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 528 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 12.1 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 78.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 98.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 115 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 2701 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 18.4 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 52.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 63.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 69 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 876 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 56.8 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 16.0 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 22.0 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 72 ms |  | 1 |
| Globe | This library, worker | Load to idle | 567 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 59.6 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 16.0 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 21.0 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 36 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: frames per second | 17.6 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: 90th percentile frame gap | 71.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: worst frame gap | 118 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: frames per second | 16.0 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: 90th percentile frame gap | 83.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: worst frame gap | 86 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: frames per second | 23.7 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: 90th percentile frame gap | 56.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: worst frame gap | 93 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: frames per second | 17.6 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: 90th percentile frame gap | 93.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: worst frame gap | 124 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: frames per second | 29.0 fps |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: 90th percentile frame gap | 59.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: worst frame gap | 145 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: frames per second | 17.9 fps |  | 1 |
| Dense labels | This library, main thread | Cairo pan: 90th percentile frame gap | 71.0 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: worst frame gap | 80 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: frames per second | 19.0 fps |  | 1 |
| Dense labels | This library, main thread | Cairo turn: 90th percentile frame gap | 64.0 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: worst frame gap | 83 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: frames per second | 24.9 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: 90th percentile frame gap | 62.0 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: worst frame gap | 77 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: frames per second | 20.7 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: 90th percentile frame gap | 81.0 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: worst frame gap | 89 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: frames per second | 36.1 fps |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: 90th percentile frame gap | 41.0 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: worst frame gap | 81 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: frames per second | 19.5 fps |  | 1 |
| Dense labels | This library, worker | Cairo pan: 90th percentile frame gap | 65.0 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: worst frame gap | 73 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: frames per second | 20.3 fps |  | 1 |
| Dense labels | This library, worker | Cairo turn: 90th percentile frame gap | 57.0 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: worst frame gap | 66 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: frames per second | 21.2 fps |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: 90th percentile frame gap | 64.0 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: worst frame gap | 203 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: frames per second | 17.3 fps |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: 90th percentile frame gap | 92.0 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: worst frame gap | 126 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: frames per second | 32.9 fps |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: 90th percentile frame gap | 59.0 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: worst frame gap | 81 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 16.1 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 60.5 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 72.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 83 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 14.5 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 63.5 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 93.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 118 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 14.3 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 70.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 75.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 82 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 21.4 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 36.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 79.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 96 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 19.7 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 50.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 54.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 63 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 15.0 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 62.0 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 91.0 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 95 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 14.3 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 67.5 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 74.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 135 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 27.9 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 28.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 62.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 73 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 18.4 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 53.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 62.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 66 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 15.2 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 64.5 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 85.0 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 94 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 14.4 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 68.0 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 79.0 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 86 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 30.4 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 25.0 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 53.0 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 79 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 10.1 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 99.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 107.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 114 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 8.5 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 103.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 173.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 184 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 9.1 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 110.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 123.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 134 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 11.7 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 84.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 131.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 187 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 12.7 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 76.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 93.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 97 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 10.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 83.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 121.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 143 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 10.5 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 92.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 112.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 134 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 18.6 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 42.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 81.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 98 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 12.7 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 77.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 90.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 95 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 11.0 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 85.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 117.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 148 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 10.6 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 93.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 113.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 120 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 19.2 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 42.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 79.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 116 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 6.8 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 145.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 163.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 166 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 5.5 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 159.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 252.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 253 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 6.7 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 152.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 159.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 161 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 7.6 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 135.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 211.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 243 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 8.8 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 111.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 115.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 167 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 7.8 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 125.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 185.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 228 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 7.7 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 125.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 166.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 170 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 13.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 66.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 115.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 126 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 8.8 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 110.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 126.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 149 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 7.8 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 116.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 177.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 227 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 7.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 120.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 192.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 216 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 12.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 72.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 127.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 165 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 62 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 12.8 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 106.0 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 164 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 4 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 22.9 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 67.0 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 138 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 1 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 23.1 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 62.0 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 126 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 552 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 2.4 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 589.0 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 589 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 3 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 21.6 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 73.0 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 118 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 1 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 23.3 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 66.0 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 83 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 408 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Frames per second during the updates | 10.1 fps |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 10.8 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 131 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 184 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 531 ms |  | 1 |
| GeoJSON setData | This library, main thread | Frames per second during the updates | 14.3 fps |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 14.2 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 104 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 328 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 394 ms |  | 1 |
| GeoJSON setData | This library, worker | Frames per second during the updates | 13.5 fps |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 14.2 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 103 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 178 ms |  | 1 |
| Live trails | This library, main thread | With trails: time of a frame (frameMs of the stats event) | 31.2 ms |  | 1 |
| Live trails | This library, main thread | With trails: worst frame gap in the 400 ms after a new position | 83 ms |  | 1 |
| Live trails | This library, main thread | Without trails: time of a frame (frameMs of the stats event) | 26.0 ms |  | 1 |
| Live trails | This library, main thread | Without trails: worst frame gap in the 400 ms after a new position | 68 ms |  | 1 |
| Live trails | This library, worker | With trails: time of a frame (frameMs of the stats event) | 31.4 ms |  | 1 |
| Live trails | This library, worker | With trails: worst frame gap in the 400 ms after a new position | 60 ms |  | 1 |
| Live trails | This library, worker | Without trails: time of a frame (frameMs of the stats event) | 26.4 ms |  | 1 |
| Live trails | This library, worker | Without trails: worst frame gap in the 400 ms after a new position | 64 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 6663 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 389 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 1898 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 133 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 6367 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 0.0 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 345 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 1824 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 58 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 6273 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 0.0 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 382 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 1781 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 68 ms |  | 1 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 807 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 31349 ms |  | 1 |
| Images | MapLibre GL JS | Frames per second during the updates | 16.0 fps |  | 1 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 99 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 0.0 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 60 ms |  | 1 |
| Images | This library, main thread | addImage and the icon layer: to idle | 409 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 29063 ms |  | 1 |
| Images | This library, main thread | Frames per second during the updates | 17.2 fps |  | 1 |
| Images | This library, main thread | Worst frame gap during the updates | 76 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 1.0 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 64 ms |  | 1 |
| Images | This library, worker | addImage and the icon layer: to idle | 352 ms |  | 1 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 29297 ms |  | 1 |
| Images | This library, worker | Frames per second during the updates | 17.1 fps |  | 1 |
| Images | This library, worker | Worst frame gap during the updates | 105 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 0.0 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 56 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 859 ms |  | 1 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 7.5 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 1318 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 9.9 fps |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 126 ms |  | 1 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 425 ms |  | 1 |
| Lifecycle | This library, main thread | remove(), median of 8 | 0.5 ms |  | 1 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 |  | 1 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 1177 ms |  | 1 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 11.1 fps |  | 1 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 135 ms |  | 1 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 427 ms |  | 1 |
| Lifecycle | This library, worker | remove(), median of 8 | 1.0 ms |  | 1 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -10 |  | 1 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 1269 ms |  | 1 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 11.2 fps |  | 1 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 140 ms |  | 1 |
| Cold start | MapLibre GL JS | First tile request | 488 ms | 472–557 | 5 |
| Cold start | MapLibre GL JS | First frame | 403 ms | 394–443 | 5 |
| Cold start | MapLibre GL JS | Idle | 1406 ms | 1378–1494 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 9 | 9–9 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, main thread | First tile request | 449 ms | 439–457 | 5 |
| Cold start | This library, main thread | First frame | 493 ms | 480–503 | 5 |
| Cold start | This library, main thread | Idle | 1256 ms | 1214–1392 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 31 | 31–31 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, worker | First tile request | 687 ms | 672–695 | 5 |
| Cold start | This library, worker | First frame | 733 ms | 717–742 | 5 |
| Cold start | This library, worker | Idle | 1578 ms | 1504–1596 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 31 | 31–31 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
