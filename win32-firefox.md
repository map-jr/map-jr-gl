### win32-firefox (firefox 159.0)

win32 10.0.26100 x64, Intel(R) Xeon(R) 6973P-C

GPU: ANGLE (Microsoft, Microsoft Basic Render Driver (0x0000008C) Direct3D11 vs_5_0 ps_5_0), or similar · secure context: yes · screen pixel ratio 1 · map-jr-gl 6.23.1, commit unknown · MapLibre GL JS 6.23.1 · Gecko/20100101 Firefox/159.0

Runs of the page: 1 in 9.5 min.

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 1013 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 103 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 954 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 830 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 474 ms |  | 1 |
| Load to idle | This library, main thread | load event | 829 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 700 ms |  | 1 |
| Load to idle | This library, worker | First frame | 440 ms |  | 1 |
| Load to idle | This library, worker | load event | 700 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 6819 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 4.0 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 119.5 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 722.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 793 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 1906 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 11.8 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 80.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 131.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 151 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 1740 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 11.7 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 70.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 149.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 189 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 1388 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 21.6 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 46.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 64.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 86 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 830 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 16.5 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 62.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 91.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 125 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 810 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 14.0 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 67.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 120.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 159 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 1858 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 22.1 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 45.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 49.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 56 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 1282 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 58.3 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 16.0 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 20.0 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 35 ms |  | 1 |
| Globe | This library, worker | Load to idle | 945 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 57.2 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 17.0 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 21.0 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 49 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: frames per second | 23.9 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: 90th percentile frame gap | 46.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: worst frame gap | 57 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: frames per second | 25.8 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: 90th percentile frame gap | 45.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: worst frame gap | 52 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: frames per second | 39.4 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: 90th percentile frame gap | 38.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: worst frame gap | 91 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: frames per second | 24.9 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: 90th percentile frame gap | 73.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: worst frame gap | 86 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: frames per second | 33.9 fps |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: 90th percentile frame gap | 44.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: worst frame gap | 54 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: frames per second | 22.2 fps |  | 1 |
| Dense labels | This library, main thread | Cairo pan: 90th percentile frame gap | 57.0 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: worst frame gap | 173 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: frames per second | 22.3 fps |  | 1 |
| Dense labels | This library, main thread | Cairo turn: 90th percentile frame gap | 58.0 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: worst frame gap | 71 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: frames per second | 25.9 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: 90th percentile frame gap | 55.0 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: worst frame gap | 64 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: frames per second | 21.5 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: 90th percentile frame gap | 84.0 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: worst frame gap | 124 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: frames per second | 32.8 fps |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: 90th percentile frame gap | 59.0 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: worst frame gap | 103 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: frames per second | 22.7 fps |  | 1 |
| Dense labels | This library, worker | Cairo pan: 90th percentile frame gap | 58.0 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: worst frame gap | 95 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: frames per second | 23.5 fps |  | 1 |
| Dense labels | This library, worker | Cairo turn: 90th percentile frame gap | 43.0 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: worst frame gap | 114 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: frames per second | 27.5 fps |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: 90th percentile frame gap | 56.0 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: worst frame gap | 111 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: frames per second | 19.3 fps |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: 90th percentile frame gap | 79.0 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: worst frame gap | 101 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: frames per second | 30.4 fps |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: 90th percentile frame gap | 60.0 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: worst frame gap | 116 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 19.6 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 52.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 58.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 66 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 21.1 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 45.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 65.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 84 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 17.1 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 58.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 73.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 86 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 32.7 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 28.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 46.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 57 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 17.7 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 55.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 77.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 90 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 16.6 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 58.0 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 87.0 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 128 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 16.2 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 61.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 83.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 121 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 31.7 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 27.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 54.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 90 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 17.5 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 57.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 63.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 67 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 14.3 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 68.0 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 93.0 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 170 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 15.1 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 67.0 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 73.0 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 128 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 32.9 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 25.0 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 52.0 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 88 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 12.8 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 77.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 88.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 119 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 15.3 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 60.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 86.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 127 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 12.1 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 81.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 113.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 142 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 21.1 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 42.5 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 67.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 83 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 11.3 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 91.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 112.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 125 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 11.2 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 83.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 124.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 172 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 11.4 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 93.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 115.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 126 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 19.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 42.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 91.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 163 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 11.6 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 86.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 99.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 103 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 10.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 89.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 120.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 187 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 11.7 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 85.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 93.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 169 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 20.5 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 38.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 82.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 113 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 8.8 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 117.5 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 155.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 179 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 9.9 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 94.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 142.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 190 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 8.5 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 123.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 170.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 195 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 12.3 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 72.5 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 111.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 169 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 7.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 133.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 163.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 225 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 7.9 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 140.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 173.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 217 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 8.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 117.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 175.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 177 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 12.5 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 65.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 127.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 173 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 8.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 130.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 158.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 182 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 7.1 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 137.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 286.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 315 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 7.9 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 127.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 162.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 246 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 12.2 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 67.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 121.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 172 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 73 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 18.7 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 73.0 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 112 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 30 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 24.5 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 67.0 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 153 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 22 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 23.2 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 79.0 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 143 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 670 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 4.9 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 257.0 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 261 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 1 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 24.5 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 67.0 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 108 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 14 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 23.1 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 74.0 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 164 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 478 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Rate of updates: pictures with new data per second (not dropped frames) | 13.7 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 35.0 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 118 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 858 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 591 ms |  | 1 |
| GeoJSON setData | This library, main thread | Rate of updates: pictures with new data per second (not dropped frames) | 13.6 /s |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 31.3 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 151 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 668 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 890 ms |  | 1 |
| GeoJSON setData | This library, worker | Rate of updates: pictures with new data per second (not dropped frames) | 12.1 /s |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 33.8 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 155 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 1391 ms |  | 1 |
| Live trails | This library, main thread | With trails: time of a frame (frameMs of the stats event) | 22.8 ms |  | 1 |
| Live trails | This library, main thread | With trails: worst frame gap in the 400 ms after a new position | 69 ms |  | 1 |
| Live trails | This library, main thread | Without trails: time of a frame (frameMs of the stats event) | 26.3 ms |  | 1 |
| Live trails | This library, main thread | Without trails: worst frame gap in the 400 ms after a new position | 329 ms |  | 1 |
| Live trails | This library, worker | With trails: time of a frame (frameMs of the stats event) | 15.6 ms |  | 1 |
| Live trails | This library, worker | With trails: worst frame gap in the 400 ms after a new position | 98 ms |  | 1 |
| Live trails | This library, worker | Without trails: time of a frame (frameMs of the stats event) | 12.0 ms |  | 1 |
| Live trails | This library, worker | Without trails: worst frame gap in the 400 ms after a new position | 67 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 5797 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 0.0 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 372 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 1517 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 104 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 6618 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 5.0 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 370 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 1273 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 41 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 2424 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 365 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 838 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 115 ms |  | 1 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 714 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 25460 ms |  | 1 |
| Images | MapLibre GL JS | Frames per second during the updates | 19.7 fps |  | 1 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 82 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 0.0 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 38 ms |  | 1 |
| Images | This library, main thread | addImage and the icon layer: to idle | 538 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 29323 ms |  | 1 |
| Images | This library, main thread | Frames per second during the updates | 17.1 fps |  | 1 |
| Images | This library, main thread | Worst frame gap during the updates | 100 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 12.0 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 26 ms |  | 1 |
| Images | This library, worker | addImage and the icon layer: to idle | 432 ms |  | 1 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 9394 ms |  | 1 |
| Images | This library, worker | Frames per second during the updates | 15.1 fps |  | 1 |
| Images | This library, worker | Worst frame gap during the updates | 116 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 3.0 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 59 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 1021 ms |  | 1 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 8.0 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 1602 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 17.2 fps |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 123 ms |  | 1 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 660 ms |  | 1 |
| Lifecycle | This library, main thread | remove(), median of 8 | 14.0 ms |  | 1 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 |  | 1 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 1151 ms |  | 1 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 13.1 fps |  | 1 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 152 ms |  | 1 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 696 ms |  | 1 |
| Lifecycle | This library, worker | remove(), median of 8 | 1.0 ms |  | 1 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 1233 ms |  | 1 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 12.8 fps |  | 1 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 170 ms |  | 1 |
| Cold start | MapLibre GL JS | First tile request | 414 ms | 400–436 | 5 |
| Cold start | MapLibre GL JS | First frame | 329 ms | 322–343 | 5 |
| Cold start | MapLibre GL JS | Idle | 1419 ms | 1410–1498 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 7 | 7–7 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 6 | 6–6 | 5 |
| Cold start | This library, main thread | First tile request | 423 ms | 407–443 | 5 |
| Cold start | This library, main thread | First frame | 706 ms | 691–724 | 5 |
| Cold start | This library, main thread | Idle | 1186 ms | 1130–1296 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 24 | 24–26 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 7 | 7–7 | 5 |
| Cold start | This library, worker | First tile request | 423 ms | 405–429 | 5 |
| Cold start | This library, worker | First frame | 715 ms | 686–733 | 5 |
| Cold start | This library, worker | Idle | 1118 ms | 953–1197 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 15 | 15–15 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 2 | 2–2 | 5 |
