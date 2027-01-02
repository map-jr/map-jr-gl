### linux-firefox (firefox 159.0)

linux 7.0.0-1024-azure x64, AMD EPYC 9V45 96-Core Processor

GPU: llvmpipe, or similar · secure context: yes · screen pixel ratio 1 · map-jr-gl 6.23.1, commit unknown · MapLibre GL JS 6.23.1 · Gecko/20100101 Firefox/159.0

Runs of the page: 1 in 15 min.

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 1176 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 94 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 1090 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 750 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 152 ms |  | 1 |
| Load to idle | This library, main thread | load event | 750 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 823 ms |  | 1 |
| Load to idle | This library, worker | First frame | 178 ms |  | 1 |
| Load to idle | This library, worker | load event | 823 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 2093 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 13.4 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 48.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 153.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 424 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 1520 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 19.9 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 49.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 70.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 121 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 1341 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 18.4 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 50.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 76.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 178 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 858 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 17.0 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 54.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 95.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 155 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 626 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 14.4 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 68.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 124.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 206 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 608 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 13.9 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 67.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 144.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 185 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 1053 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 27.2 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 35.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 50.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 68 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 766 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 59.0 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 17.0 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 18.0 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 29 ms |  | 1 |
| Globe | This library, worker | Load to idle | 753 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 58.3 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 17.0 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 18.0 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 38 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: frames per second | 28.6 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: 90th percentile frame gap | 56.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: worst frame gap | 69 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: frames per second | 26.9 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: 90th percentile frame gap | 58.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: worst frame gap | 71 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: frames per second | 50.2 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: 90th percentile frame gap | 36.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: worst frame gap | 43 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: frames per second | 31.3 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: 90th percentile frame gap | 61.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: worst frame gap | 87 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: frames per second | 35.4 fps |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: 90th percentile frame gap | 48.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: worst frame gap | 77 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: frames per second | 27.8 fps |  | 1 |
| Dense labels | This library, main thread | Cairo pan: 90th percentile frame gap | 46.0 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: worst frame gap | 87 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: frames per second | 28.0 fps |  | 1 |
| Dense labels | This library, main thread | Cairo turn: 90th percentile frame gap | 42.0 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: worst frame gap | 92 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: frames per second | 31.4 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: 90th percentile frame gap | 55.0 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: worst frame gap | 108 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: frames per second | 27.6 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: 90th percentile frame gap | 67.0 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: worst frame gap | 90 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: frames per second | 33.5 fps |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: 90th percentile frame gap | 68.0 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: worst frame gap | 102 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: frames per second | 24.2 fps |  | 1 |
| Dense labels | This library, worker | Cairo pan: 90th percentile frame gap | 54.0 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: worst frame gap | 90 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: frames per second | 24.2 fps |  | 1 |
| Dense labels | This library, worker | Cairo turn: 90th percentile frame gap | 59.0 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: worst frame gap | 106 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: frames per second | 26.1 fps |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: 90th percentile frame gap | 84.0 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: worst frame gap | 147 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: frames per second | 27.2 fps |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: 90th percentile frame gap | 77.0 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: worst frame gap | 168 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: frames per second | 30.7 fps |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: 90th percentile frame gap | 55.0 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: worst frame gap | 160 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 25.3 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 34.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 51.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 69 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 22.8 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 36.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 69.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 90 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 21.5 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 50.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 54.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 69 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 35.9 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 24.5 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 50.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 65 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 25.6 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 33.5 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 60.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 73 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 20.7 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 50.0 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 72.0 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 91 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 19.8 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 51.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 62.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 75 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 40.2 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 18.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 48.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 61 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 22.7 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 46.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 51.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 64 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 19.0 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 50.0 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 77.0 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 140 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 19.0 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 51.0 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 55.0 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 71 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 36.5 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 20.0 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 46.0 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 91 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 16.1 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 67.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 70.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 85 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 14.4 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 68.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 96.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 135 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 14.5 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 68.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 83.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 88 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 20.2 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 46.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 70.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 136 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 16.4 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 67.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 77.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 83 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 13.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 68.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 109.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 128 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 14.1 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 68.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 84.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 116 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 22.0 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 35.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 74.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 116 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 16.3 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 62.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 80.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 89 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 13.6 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 66.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 98.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 241 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 13.6 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 68.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 103.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 150 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 22.0 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 35.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 68.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 133 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 10.8 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 97.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 108.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 117 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 9.6 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 99.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 140.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 207 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 9.7 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 101.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 119.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 120 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 12.9 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 84.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 111.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 136 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 11.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 84.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 114.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 118 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 10.2 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 102.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 119.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 232 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 10.1 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 102.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 124.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 153 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 15.4 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 56.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 104.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 138 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 10.8 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 87.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 112.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 141 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 9.9 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 92.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 138.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 281 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 10.2 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 93.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 135.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 236 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 15.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 56.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 91.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 256 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 52 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 29.7 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 53.0 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 80 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 1 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 32.9 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 51.0 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 126 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 1 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 26.7 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 55.0 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 113 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 410 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 6.9 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 171.0 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 188 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 2 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 31.4 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 61.0 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 104 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 2 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 26.9 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 54.0 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 162 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 262 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Rate of updates: pictures with new data per second (not dropped frames) | 17.6 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 18.8 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 103 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 155 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 394 ms |  | 1 |
| GeoJSON setData | This library, main thread | Rate of updates: pictures with new data per second (not dropped frames) | 15.5 /s |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 22.5 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 129 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 244 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 469 ms |  | 1 |
| GeoJSON setData | This library, worker | Rate of updates: pictures with new data per second (not dropped frames) | 14.6 /s |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 59.2 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 132 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 235 ms |  | 1 |
| Live trails | This library, main thread | With trails: time of a frame (frameMs of the stats event) | 5.8 ms |  | 1 |
| Live trails | This library, main thread | With trails: worst frame gap in the 400 ms after a new position | 51 ms |  | 1 |
| Live trails | This library, main thread | Without trails: time of a frame (frameMs of the stats event) | 3.7 ms |  | 1 |
| Live trails | This library, main thread | Without trails: worst frame gap in the 400 ms after a new position | 41 ms |  | 1 |
| Live trails | This library, worker | With trails: time of a frame (frameMs of the stats event) | 6.1 ms |  | 1 |
| Live trails | This library, worker | With trails: worst frame gap in the 400 ms after a new position | 99 ms |  | 1 |
| Live trails | This library, worker | Without trails: time of a frame (frameMs of the stats event) | 4.0 ms |  | 1 |
| Live trails | This library, worker | Without trails: worst frame gap in the 400 ms after a new position | 75 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 4242 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 0.0 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 338 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 1188 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 84 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 4493 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 336 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 1131 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 10 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 2002 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 2.0 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 351 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 560 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 20 ms |  | 1 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 666 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 20390 ms |  | 1 |
| Images | MapLibre GL JS | Frames per second during the updates | 24.5 fps |  | 1 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 69 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 1.0 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 34 ms |  | 1 |
| Images | This library, main thread | addImage and the icon layer: to idle | 357 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 19874 ms |  | 1 |
| Images | This library, main thread | Frames per second during the updates | 25.1 fps |  | 1 |
| Images | This library, main thread | Worst frame gap during the updates | 86 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 2.0 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 59 ms |  | 1 |
| Images | This library, worker | addImage and the icon layer: to idle | 349 ms |  | 1 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 8507 ms |  | 1 |
| Images | This library, worker | Frames per second during the updates | 22.7 fps |  | 1 |
| Images | This library, worker | Worst frame gap during the updates | 108 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 2.0 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 38 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 591 ms |  | 1 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 2.0 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 939 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 17.0 fps |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 110 ms |  | 1 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 375 ms |  | 1 |
| Lifecycle | This library, main thread | remove(), median of 8 | 1.0 ms |  | 1 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 |  | 1 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 734 ms |  | 1 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 16.9 fps |  | 1 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 165 ms |  | 1 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 413 ms |  | 1 |
| Lifecycle | This library, worker | remove(), median of 8 | 1.0 ms |  | 1 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 759 ms |  | 1 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 14.6 fps |  | 1 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 228 ms |  | 1 |

Errors: bench: run 2 of the page did not end within 15 min; the page says: Done: 44 pairs of a scenario and a library, 1 run of each. | bench: the cold start stopped after 0 loads, at the deadline of 15 min
