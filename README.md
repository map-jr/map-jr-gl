# Results in browsers

Commit 22b4d643322be6c8fc55599b366a0c2ebf7a97c9, 2026-12-19T13:33Z. The workflow "Browsers" writes this branch.

## Behaviour tests

| System and browser | Pass | Fail |
|---|---|---|
| darwin-chromium-interact | not complete (984 passed, 6 failed before the job stopped) | not complete |
| darwin-chromium-rest | 974 | 3 |
| darwin-firefox-interact | 1032 | 16 |
| darwin-firefox-rest | 818 | 117 |
| darwin-webkit-interact | 1058 | 2 |
| darwin-webkit-rest | 935 | 1 |
| linux-chromium-interact | 1134 | 0 |
| linux-chromium-rest | 977 | 0 |
| linux-firefox-interact | 1057 | 0 |
| linux-firefox-rest | 932 | 4 |
| linux-webkit-interact | 999 | 13 |
| linux-webkit-rest | 903 | 8 |
| win32-chromium-interact | 1134 | 0 |
| win32-chromium-rest | 976 | 1 |
| win32-firefox-interact | 1056 | 1 |
| win32-firefox-rest | not complete (732 passed, 0 failed before the job stopped) | not complete |
| win32-webkit-interact | 982 | 2 |
| win32-webkit-rest | 695 | 7 |

## Benchmarks

### darwin-chromium (chromium 159.0.8154.6)

darwin 25.6.0 arm64, Apple M1 (Virtual)

GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version) · secure context: yes · screen pixel ratio 1 · map-jr-gl 0.15.0, commit unknown · MapLibre GL JS 6.21.0 · AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/159.0.8154.6 Safari/537.36

Runs of the page: 1 in 9.3 min.

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 2052 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 488 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 2040 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 711 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 141 ms |  | 1 |
| Load to idle | This library, main thread | load event | 711 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 389 ms |  | 1 |
| Load to idle | This library, worker | First frame | 86 ms |  | 1 |
| Load to idle | This library, worker | load event | 389 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 2229 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 36.3 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 24.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 58.3 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 85 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 831 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 35.6 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 26.3 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 52.8 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 79 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 558 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 29.1 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 33.2 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 67.4 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 84 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 958 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 32.8 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 25.3 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 60.4 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 83 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 1113 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 33.9 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 24.6 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 59.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 82 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 659 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 25.8 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 35.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 76.2 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 97 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 2227 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 34.0 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 24.7 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 59.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 85 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 945 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 31.6 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 27.1 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 68.5 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 91 ms |  | 1 |
| Globe | This library, worker | Load to idle | 462 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 22.8 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 35.5 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 78.7 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 530 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: frames per second | 30.2 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: 90th percentile frame gap | 66.3 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: worst frame gap | 87 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: frames per second | 32.4 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: 90th percentile frame gap | 69.3 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: worst frame gap | 85 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: frames per second | 29.4 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: 90th percentile frame gap | 66.4 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: worst frame gap | 112 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: frames per second | 33.3 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: 90th percentile frame gap | 68.7 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: worst frame gap | 93 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: frames per second | 40.3 fps |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: 90th percentile frame gap | 54.7 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: worst frame gap | 74 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: frames per second | 28.5 fps |  | 1 |
| Dense labels | This library, main thread | Cairo pan: 90th percentile frame gap | 68.3 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: worst frame gap | 89 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: frames per second | 31.8 fps |  | 1 |
| Dense labels | This library, main thread | Cairo turn: 90th percentile frame gap | 65.4 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: worst frame gap | 118 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: frames per second | 34.8 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: 90th percentile frame gap | 59.9 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: worst frame gap | 110 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: frames per second | 35.8 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: 90th percentile frame gap | 62.6 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: worst frame gap | 79 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: frames per second | 40.9 fps |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: 90th percentile frame gap | 43.8 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: worst frame gap | 75 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: frames per second | 15.0 fps |  | 1 |
| Dense labels | This library, worker | Cairo pan: 90th percentile frame gap | 126.6 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: worst frame gap | 153 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: frames per second | 19.1 fps |  | 1 |
| Dense labels | This library, worker | Cairo turn: 90th percentile frame gap | 104.8 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: worst frame gap | 116 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: frames per second | 25.8 fps |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: 90th percentile frame gap | 87.7 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: worst frame gap | 145 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: frames per second | 19.3 fps |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: 90th percentile frame gap | 117.0 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: worst frame gap | 142 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: frames per second | 18.0 fps |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: 90th percentile frame gap | 124.1 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: worst frame gap | 159 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 23.1 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 27.3 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 112.5 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 144 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 24.1 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 25.7 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 102.1 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 117 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 25.4 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 21.4 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 97.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 136 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 22.0 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 26.5 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 109.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 151 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 16.9 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 52.2 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 119.3 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 143 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 20.0 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 46.3 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 108.2 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 162 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 17.3 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 55.6 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 110.7 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 136 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 16.0 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 57.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 138.9 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 149 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 15.6 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 57.4 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 127.7 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 149 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 18.0 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 48.0 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 122.8 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 144 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 13.3 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 97.4 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 128.5 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 152 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 28.7 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 20.9 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 94.8 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 149 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 29.4 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 23.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 98.3 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 120 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 25.0 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 36.3 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 88.4 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 138 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 23.3 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 28.4 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 102.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 122 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 21.6 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 44.6 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 85.8 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 156 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 21.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 25.6 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 123.4 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 159 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 16.7 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 51.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 116.7 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 135 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 17.6 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 47.1 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 110.3 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 156 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 21.7 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 25.8 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 108.6 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 129 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 15.6 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 40.9 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 141.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 171 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 21.5 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 30.3 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 109.7 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 151 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 15.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 57.6 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 140.4 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 154 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 16.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 48.2 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 134.9 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 157 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 19.1 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 40.8 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 118.9 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 144 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 18.9 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 43.8 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 111.9 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 131 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 18.5 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 36.3 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 114.6 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 128 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 29.0 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 21.1 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 84.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 142 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 15.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 55.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 123.4 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 159 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 20.2 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 45.1 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 100.9 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 118 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 20.4 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 38.1 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 108.2 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 138 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 29.5 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 21.6 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 85.9 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 112 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 17.3 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 59.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 106.6 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 159 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 20.8 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 29.1 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 120.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 174 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 15.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 55.1 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 135.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 155 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 15.5 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 54.1 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 136.9 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 158 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 43 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 10.4 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 139.7 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 408 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 4 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 19.2 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 111.1 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 131 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 1 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 21.2 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 117.8 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 190 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 614 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 0.8 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 1607.1 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 1607 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 3 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 24.9 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 102.5 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 128 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 1 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 18.6 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 136.4 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 160 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 363 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Frames per second during the updates | 20.0 fps |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 26.3 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 150 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 192 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 153 ms |  | 1 |
| GeoJSON setData | This library, main thread | Frames per second during the updates | 17.4 fps |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 18.8 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 133 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 5 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 274 ms |  | 1 |
| GeoJSON setData | This library, worker | Frames per second during the updates | 15.5 fps |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 21.7 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 204 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 180 ms |  | 1 |
| Live trails | This library, main thread | With trails: time of a frame (frameMs of the stats event) | 11.2 ms |  | 1 |
| Live trails | This library, main thread | With trails: worst frame gap in the 400 ms after a new position | 120 ms |  | 1 |
| Live trails | This library, main thread | Without trails: time of a frame (frameMs of the stats event) | 6.8 ms |  | 1 |
| Live trails | This library, main thread | Without trails: worst frame gap in the 400 ms after a new position | 131 ms |  | 1 |
| Live trails | This library, worker | With trails: time of a frame (frameMs of the stats event) | 13.0 ms |  | 1 |
| Live trails | This library, worker | With trails: worst frame gap in the 400 ms after a new position | 156 ms |  | 1 |
| Live trails | This library, worker | Without trails: time of a frame (frameMs of the stats event) | 6.1 ms |  | 1 |
| Live trails | This library, worker | Without trails: worst frame gap in the 400 ms after a new position | 148 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 4814 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 3.3 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 373 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 1458 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 119 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 5551 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 0.7 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 356 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 1595 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 29 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 5158 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 0.5 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 323 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 1150 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 88 ms |  | 1 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 714 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 21883 ms |  | 1 |
| Images | MapLibre GL JS | Frames per second during the updates | 22.8 fps |  | 1 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 158 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 1.1 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 15 ms |  | 1 |
| Images | This library, main thread | addImage and the icon layer: to idle | 331 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 12643 ms |  | 1 |
| Images | This library, main thread | Frames per second during the updates | 39.8 fps |  | 1 |
| Images | This library, main thread | Worst frame gap during the updates | 142 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 1.3 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 9 ms |  | 1 |
| Images | This library, worker | addImage and the icon layer: to idle | 330 ms |  | 1 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 29367 ms |  | 1 |
| Images | This library, worker | Frames per second during the updates | 15.7 fps |  | 1 |
| Images | This library, worker | Worst frame gap during the updates | 172 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 2.4 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 84 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 859 ms |  | 1 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 56.8 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -1 |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 1499 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 25.3 fps |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 147 ms |  | 1 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 474 ms |  | 1 |
| Lifecycle | This library, main thread | remove(), median of 8 | 25.7 ms |  | 1 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 |  | 1 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 1500 ms |  | 1 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 20.6 fps |  | 1 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 146 ms |  | 1 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 444 ms |  | 1 |
| Lifecycle | This library, worker | remove(), median of 8 | 0.3 ms |  | 1 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -1 |  | 1 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 1194 ms |  | 1 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 19.2 fps |  | 1 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 164 ms |  | 1 |
| Cold start | MapLibre GL JS | First tile request | 544 ms | 531–632 | 5 |
| Cold start | MapLibre GL JS | First frame | 415 ms | 403–524 | 5 |
| Cold start | MapLibre GL JS | Idle | 1452 ms | 1440–1486 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 7 | 7–7 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, main thread | First tile request | 528 ms | 511–562 | 5 |
| Cold start | This library, main thread | First frame | 551 ms | 528–599 | 5 |
| Cold start | This library, main thread | Idle | 1310 ms | 1124–1519 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 29 | 29–29 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, worker | First tile request | 543 ms | 521–579 | 5 |
| Cold start | This library, worker | First frame | 564 ms | 542–605 | 5 |
| Cold start | This library, worker | Idle | 1181 ms | 1103–1286 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 14 | 14–14 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
### darwin-firefox (firefox 159.0)

darwin 25.6.0 arm64, Apple M1 (Virtual)

GPU: Apple M1, or similar · secure context: yes · screen pixel ratio 1 · map-jr-gl 0.15.0, commit unknown · MapLibre GL JS 6.21.0 · Gecko/20100101 Firefox/159.0

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 5514 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 297 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 2756 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 4023 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 119 ms |  | 1 |
| Load to idle | This library, main thread | load event | 4023 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 1002 ms |  | 1 |
| Load to idle | This library, worker | First frame | 126 ms |  | 1 |
| Load to idle | This library, worker | load event | 1002 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 36315 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 0.3 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 761.5 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 13287.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 13287 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 30532 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 0.5 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 335.5 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 8051.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 8051 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 24705 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 0.8 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 228.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 2879.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 2879 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 2479 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 2.5 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 506.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 713.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 713 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 1343 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 2.8 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 340.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 779.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 779 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 1559 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 3.1 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 314.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 651.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 717 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 10173 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 0.4 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 2648.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 2648.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 2648 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 4280 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 3.6 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 182.0 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 425.0 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 590 ms |  | 1 |
| Globe | This library, worker | Load to idle | 1361 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 4.6 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 114.0 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 830.0 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 834 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: frames per second | 3.7 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: 90th percentile frame gap | 601.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: worst frame gap | 601 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: frames per second | 4.2 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: 90th percentile frame gap | 461.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: worst frame gap | 461 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: frames per second | 8.8 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: 90th percentile frame gap | 232.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: worst frame gap | 329 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: frames per second | 3.3 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: 90th percentile frame gap | 517.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: worst frame gap | 517 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: frames per second | 10.8 fps |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: 90th percentile frame gap | 221.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: worst frame gap | 440 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: frames per second | 2.1 fps |  | 1 |
| Dense labels | This library, main thread | Cairo pan: 90th percentile frame gap | 1131.0 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: worst frame gap | 1131 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: frames per second | 2.9 fps |  | 1 |
| Dense labels | This library, main thread | Cairo turn: 90th percentile frame gap | 615.0 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: worst frame gap | 615 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: frames per second | 3.3 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: 90th percentile frame gap | 598.0 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: worst frame gap | 598 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: frames per second | 2.4 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: 90th percentile frame gap | 664.0 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: worst frame gap | 664 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: frames per second | 3.8 fps |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: 90th percentile frame gap | 441.0 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: worst frame gap | 441 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: frames per second | 3.5 fps |  | 1 |
| Dense labels | This library, worker | Cairo pan: 90th percentile frame gap | 681.0 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: worst frame gap | 681 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: frames per second | 4.1 fps |  | 1 |
| Dense labels | This library, worker | Cairo turn: 90th percentile frame gap | 431.0 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: worst frame gap | 431 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: frames per second | 3.8 fps |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: 90th percentile frame gap | 494.0 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: worst frame gap | 494 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: frames per second | 3.0 fps |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: 90th percentile frame gap | 714.0 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: worst frame gap | 714 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: frames per second | 6.2 fps |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: 90th percentile frame gap | 615.0 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: worst frame gap | 787 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 2.6 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 421.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 432.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 432 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 2.4 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 458.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 755.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 755 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 1.4 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 728.5 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 778.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 778 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 3.6 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 312.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 473.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 473 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 2.7 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 369.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 746.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 746 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 2.1 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 465.0 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 950.0 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 950 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 1.9 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 512.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 1071.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 1071 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 3.3 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 302.5 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 499.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 499 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 2.4 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 423.5 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 801.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 801 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 2.1 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 454.5 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 935.0 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 935 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 1.9 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 493.0 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 1062.0 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 1062 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 2.8 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 466.0 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 507.0 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 507 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 0.7 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 1353.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 1973.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 1973 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 1.8 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 636.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 1038.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 1038 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 1.4 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 709.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 771.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 771 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 1.0 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 1028.5 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 1557.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 1557 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 1.6 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 750.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 813.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 813 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 0.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 1239.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 1615.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 1615 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 0.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 1288.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 1692.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 1692 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 1.0 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 968.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 1061.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 1061 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 1.7 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 789.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 834.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 834 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 0.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 1289.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 1728.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 1728 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 0.7 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 1483.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 1933.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 1933 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 1.1 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 922.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 955.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 955 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 0.4 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 2451.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 2451.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 2451 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 1.0 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 1025.5 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 1223.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 1223 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 1.1 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 894.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 999.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 999 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 0.8 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 1259.5 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 1865.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 1865 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 1.2 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 1062.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 1243.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 1243 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 0.7 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 1476.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 1822.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 1822 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 0.5 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 1850.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 2534.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 2534 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 0.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 1.1 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 1154.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 1331.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 1331 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 0.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 0.5 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 1858.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 2543.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 2543 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 0.8 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 1206.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 1268.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 1268 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 55 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 4.6 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 466.0 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 477 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 8 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 2.8 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 768.0 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 1027 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 2 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 3.8 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 518.0 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 766 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 458 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 4.6 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 366.0 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 402 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 7 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 3.4 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 551.0 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 822 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 2 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 3.1 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 475.0 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 569 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 1308 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Frames per second during the updates | 3.4 fps |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 4.6 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 412 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 2 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 1266 ms |  | 1 |
| GeoJSON setData | This library, main thread | Frames per second during the updates | 1.8 fps |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 2.1 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 1051 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 380 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 1213 ms |  | 1 |
| GeoJSON setData | This library, worker | Frames per second during the updates | 1.9 fps |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 2.5 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 968 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 744 ms |  | 1 |
| Live trails | This library, main thread | With trails: time of a frame (frameMs of the stats event) | 9.2 ms |  | 1 |
| Live trails | This library, main thread | With trails: worst frame gap in the 400 ms after a new position | 147 ms |  | 1 |
| Live trails | This library, main thread | Without trails: time of a frame (frameMs of the stats event) | 3.1 ms |  | 1 |
| Live trails | This library, main thread | Without trails: worst frame gap in the 400 ms after a new position | 119 ms |  | 1 |
| Live trails | This library, worker | With trails: time of a frame (frameMs of the stats event) | 7.1 ms |  | 1 |
| Live trails | This library, worker | With trails: worst frame gap in the 400 ms after a new position | 118 ms |  | 1 |
| Live trails | This library, worker | Without trails: time of a frame (frameMs of the stats event) | 3.8 ms |  | 1 |
| Live trails | This library, worker | Without trails: worst frame gap in the 400 ms after a new position | 145 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 38674 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 616 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 9505 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 621 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 37274 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 368 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 11160 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 62 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 38143 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 0.0 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 372 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 11295 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 86 ms |  | 1 |

Errors: bench: run 1 of the page did not end within 15 min; the page says: Running 39 of 44, run 1 of 1: Images: MapLibre GL JS
### darwin-webkit (webkit 27.2)

darwin 25.6.0 arm64, Apple M1 (Virtual)

GPU: Apple GPU · secure context: yes · screen pixel ratio 1 · map-jr-gl 0.15.0, commit unknown · MapLibre GL JS 6.21.0 · AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Safari/605.1.15

Runs of the page: 1 in 8.4 min.

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 2588 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 227 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 2489 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 880 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 189 ms |  | 1 |
| Load to idle | This library, main thread | load event | 880 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 585 ms |  | 1 |
| Load to idle | This library, worker | First frame | 173 ms |  | 1 |
| Load to idle | This library, worker | load event | 585 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 3179 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 53.9 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 17.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 25.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 61 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 1795 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 53.8 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 17.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 26.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 89 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 1419 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 48.4 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 18.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 35.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 59 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 1713 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 39.9 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 18.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 54.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 167 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 1321 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 56.4 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 17.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 23.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 78 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 943 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 48.9 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 18.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 31.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 106 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 4117 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 59.0 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 17.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 20.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 57 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 1288 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 59.7 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 17.0 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 20.0 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 45 ms |  | 1 |
| Globe | This library, worker | Load to idle | 727 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 59.2 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 17.0 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 22.0 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 36 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: frames per second | 43.7 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: 90th percentile frame gap | 30.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: worst frame gap | 226 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: frames per second | 55.8 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: 90th percentile frame gap | 24.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: worst frame gap | 54 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: frames per second | 34.7 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: 90th percentile frame gap | 50.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: worst frame gap | 297 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: frames per second | 52.2 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: 90th percentile frame gap | 29.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: worst frame gap | 63 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: frames per second | 36.4 fps |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: 90th percentile frame gap | 46.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: worst frame gap | 269 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: frames per second | 50.6 fps |  | 1 |
| Dense labels | This library, main thread | Cairo pan: 90th percentile frame gap | 23.0 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: worst frame gap | 296 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: frames per second | 56.7 fps |  | 1 |
| Dense labels | This library, main thread | Cairo turn: 90th percentile frame gap | 21.0 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: worst frame gap | 60 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: frames per second | 53.2 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: 90th percentile frame gap | 26.0 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: worst frame gap | 65 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: frames per second | 55.4 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: 90th percentile frame gap | 20.0 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: worst frame gap | 80 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: frames per second | 54.8 fps |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: 90th percentile frame gap | 25.0 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: worst frame gap | 90 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: frames per second | 54.3 fps |  | 1 |
| Dense labels | This library, worker | Cairo pan: 90th percentile frame gap | 25.0 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: worst frame gap | 61 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: frames per second | 32.5 fps |  | 1 |
| Dense labels | This library, worker | Cairo turn: 90th percentile frame gap | 23.0 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: worst frame gap | 1075 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: frames per second | 57.0 fps |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: 90th percentile frame gap | 21.0 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: worst frame gap | 65 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: frames per second | 54.3 fps |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: 90th percentile frame gap | 25.0 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: worst frame gap | 67 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: frames per second | 45.0 fps |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: 90th percentile frame gap | 41.0 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: worst frame gap | 105 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 59.4 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 17.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 19.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 39 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 54.6 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 17.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 21.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 70 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 57.1 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 17.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 20.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 60 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 47.4 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 17.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 21.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 192 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 59.8 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 17.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 19.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 48 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 60.0 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 17.0 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 19.0 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 27 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 60.0 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 17.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 20.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 24 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 50.8 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 17.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 20.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 180 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 54.5 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 17.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 28.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 41 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 52.8 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 17.0 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 25.0 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 74 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 54.8 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 17.0 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 25.0 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 53 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 53.5 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 17.0 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 25.0 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 98 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 48.2 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 16.5 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 27.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 169 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 55.7 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 19.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 100 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 59.9 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 20.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 29 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 48.7 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 26.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 154 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 59.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 19.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 25 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 57.1 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 20.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 60 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 58.7 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 20.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 62 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 56.2 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 19.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 96 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 57.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 23.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 35 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 54.7 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 18.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 23.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 34 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 57.1 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 22.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 33 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 55.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 24.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 69 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 57.8 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 19.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 102 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 50.4 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 25.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 129 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 60.0 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 20.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 26 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 47.1 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 20.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 196 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 59.9 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 19.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 22 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 54.2 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 22.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 92 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 60.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 19.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 24 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 56.7 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 20.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 95 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 57.7 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 16.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 23.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 39 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 43.3 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 21.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 35.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 77 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 40.8 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 23.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 38.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 99 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 47.1 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 20.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 33.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 71 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 88 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 47.4 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 30.0 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 125 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 9 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 57.8 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 18.0 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 68 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 0 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 55.0 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 22.0 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 33 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 841 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 2.7 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 707.0 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 707 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 2 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 58.2 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 19.0 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 93 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 2 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 54.6 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 23.0 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 68 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 554 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Frames per second during the updates | 20.9 fps |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 46.3 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 76 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 94 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 186 ms |  | 1 |
| GeoJSON setData | This library, main thread | Frames per second during the updates | 26.7 fps |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 29.2 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 492 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 133 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 220 ms |  | 1 |
| GeoJSON setData | This library, worker | Frames per second during the updates | 52.8 fps |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 51.7 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 117 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 112 ms |  | 1 |
| Live trails | This library, main thread | With trails: time of a frame (frameMs of the stats event) | 7.1 ms |  | 1 |
| Live trails | This library, main thread | With trails: worst frame gap in the 400 ms after a new position | 94 ms |  | 1 |
| Live trails | This library, main thread | Without trails: time of a frame (frameMs of the stats event) | 3.3 ms |  | 1 |
| Live trails | This library, main thread | Without trails: worst frame gap in the 400 ms after a new position | 35 ms |  | 1 |
| Live trails | This library, worker | With trails: time of a frame (frameMs of the stats event) | 5.7 ms |  | 1 |
| Live trails | This library, worker | With trails: worst frame gap in the 400 ms after a new position | 41 ms |  | 1 |
| Live trails | This library, worker | Without trails: time of a frame (frameMs of the stats event) | 2.9 ms |  | 1 |
| Live trails | This library, worker | Without trails: worst frame gap in the 400 ms after a new position | 29 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 1980 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 0.0 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 338 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 509 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 31 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 1973 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 0.0 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 303 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 510 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 8 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 1968 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 0.0 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 316 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 545 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 30 ms |  | 1 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 664 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 8367 ms |  | 1 |
| Images | MapLibre GL JS | Frames per second during the updates | 59.8 fps |  | 1 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 41 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 0.0 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 8 ms |  | 1 |
| Images | This library, main thread | addImage and the icon layer: to idle | 279 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 8352 ms |  | 1 |
| Images | This library, main thread | Frames per second during the updates | 59.9 fps |  | 1 |
| Images | This library, main thread | Worst frame gap during the updates | 45 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 1.0 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 17 ms |  | 1 |
| Images | This library, worker | addImage and the icon layer: to idle | 290 ms |  | 1 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 8351 ms |  | 1 |
| Images | This library, worker | Frames per second during the updates | 59.6 fps |  | 1 |
| Images | This library, worker | Worst frame gap during the updates | 37 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 2.0 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 18 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 760 ms |  | 1 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 5.0 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 1437 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 58.5 fps |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 49 ms |  | 1 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 481 ms |  | 1 |
| Lifecycle | This library, main thread | remove(), median of 8 | 10.0 ms |  | 1 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 |  | 1 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 833 ms |  | 1 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 59.0 fps |  | 1 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 85 ms |  | 1 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 387 ms |  | 1 |
| Lifecycle | This library, worker | remove(), median of 8 | 0.5 ms |  | 1 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 910 ms |  | 1 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 55.7 fps |  | 1 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 75 ms |  | 1 |
| Cold start | MapLibre GL JS | First tile request | 507 ms | 493–539 | 5 |
| Cold start | MapLibre GL JS | First frame | 364 ms | 347–382 | 5 |
| Cold start | MapLibre GL JS | Idle | 1470 ms | 1251–1554 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 9 | 9–9 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, main thread | First tile request | 475 ms | 442–498 | 5 |
| Cold start | This library, main thread | First frame | 495 ms | 459–520 | 5 |
| Cold start | This library, main thread | Idle | 1280 ms | 1140–1360 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 31 | 31–31 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, worker | First tile request | 500 ms | 447–516 | 5 |
| Cold start | This library, worker | First frame | 522 ms | 466–536 | 5 |
| Cold start | This library, worker | Idle | 1238 ms | 1120–1370 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 16 | 16–16 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
### linux-chromium (chromium 159.0.8154.6)

linux 7.0.0-1024-azure x64, INTEL(R) XEON(R) PLATINUM 8573C

GPU: ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver) · secure context: yes · screen pixel ratio 1 · map-jr-gl 0.15.0, commit unknown · MapLibre GL JS 6.21.0 · AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/159.0.8154.6 Safari/537.36

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 683 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 77 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 667 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 581 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 96 ms |  | 1 |
| Load to idle | This library, main thread | load event | 580 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 405 ms |  | 1 |
| Load to idle | This library, worker | First frame | 68 ms |  | 1 |
| Load to idle | This library, worker | load event | 405 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 672 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 6.4 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 17.3 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 1027.7 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 1086 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 537 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 4.9 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 20.1 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 764.3 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 810 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 590 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 4.6 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 20.7 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 894.1 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 978 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 813 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 12.6 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 22.9 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 194.4 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 287 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 901 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 6.8 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 185.1 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 271.7 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 292 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 934 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 7.5 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 163.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 268.8 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 330 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 839 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 9.7 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 94.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 161.9 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 500 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 750 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 23.7 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 45.4 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 55.9 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 75 ms |  | 1 |
| Globe | This library, worker | Load to idle | 469 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 32.1 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 18.0 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 78.1 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 171 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: frames per second | 17.1 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: 90th percentile frame gap | 150.2 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: worst frame gap | 320 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: frames per second | 8.5 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: 90th percentile frame gap | 166.5 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: worst frame gap | 193 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: frames per second | 7.6 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: 90th percentile frame gap | 187.1 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: worst frame gap | 223 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: frames per second | 12.4 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: 90th percentile frame gap | 127.1 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: worst frame gap | 140 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: frames per second | 16.1 fps |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: 90th percentile frame gap | 137.8 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: worst frame gap | 269 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: frames per second | 16.1 fps |  | 1 |
| Dense labels | This library, main thread | Cairo pan: 90th percentile frame gap | 160.9 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: worst frame gap | 282 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: frames per second | 6.9 fps |  | 1 |
| Dense labels | This library, main thread | Cairo turn: 90th percentile frame gap | 174.3 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: worst frame gap | 284 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: frames per second | 5.9 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: 90th percentile frame gap | 174.0 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: worst frame gap | 239 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: frames per second | 4.4 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: 90th percentile frame gap | 573.0 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: worst frame gap | 573 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: frames per second | 9.7 fps |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: 90th percentile frame gap | 205.2 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: worst frame gap | 218 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: frames per second | 20.0 fps |  | 1 |
| Dense labels | This library, worker | Cairo pan: 90th percentile frame gap | 141.5 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: worst frame gap | 189 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: frames per second | 8.6 fps |  | 1 |
| Dense labels | This library, worker | Cairo turn: 90th percentile frame gap | 311.5 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: worst frame gap | 373 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: frames per second | 5.8 fps |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: 90th percentile frame gap | 280.5 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: worst frame gap | 625 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: frames per second | 6.4 fps |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: 90th percentile frame gap | 382.2 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: worst frame gap | 528 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: frames per second | 10.3 fps |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: 90th percentile frame gap | 273.8 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: worst frame gap | 311 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 17.0 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 16.9 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 139.3 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 258 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 6.8 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 132.8 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 216.5 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 344 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 7.8 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 135.8 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 159.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 216 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 5.7 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 163.8 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 298.2 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 317 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 12.7 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 17.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 210.5 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 374 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 4.9 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 190.3 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 355.3 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 355 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 5.7 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 190.1 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 207.4 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 370 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 4.4 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 216.7 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 356.3 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 356 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 14.9 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 18.2 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 191.8 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 366 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 5.4 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 192.5 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 286.2 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 368 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 5.7 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 154.2 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 372.7 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 545 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 6.2 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 179.1 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 376.1 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 416 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 13.9 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 16.8 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 231.7 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 449 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 3.6 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 229.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 510.9 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 511 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 4.3 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 225.4 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 466.6 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 467 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 4.3 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 219.7 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 419.2 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 419 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 10.0 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 337.8 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 671 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 2.7 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 350.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 473.8 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 474 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 2.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 344.2 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 357.2 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 357 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 3.2 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 352.3 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 472.7 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 473 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 13.0 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 19.3 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 334.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 346 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 3.1 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 347.1 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 528.8 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 529 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 3.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 334.9 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 759.1 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 759 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 2.6 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 447.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 697.1 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 697 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 12.2 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 362.8 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 733 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 2.6 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 366.8 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 467.2 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 467 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 2.7 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 365.1 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 379.1 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 379 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 2.9 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 369.6 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 566.4 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 566 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 8.5 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 16.7 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 565.1 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 1116 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 2.2 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 342.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 1118.1 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 1118 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 1.1 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 871.7 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 1186.2 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 1186 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 1.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 639.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 711.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 712 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 14.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 17.4 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 144.6 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 571 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 2.7 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 24.3 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 1115.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 1115 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 2.3 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 562.8 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 593.1 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 593 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 2.1 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 562.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 661.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 662 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 47 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 11.0 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 178.8 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 294 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 3 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 4.6 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 292.4 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 1263 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 1 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 7.9 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 196.3 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 412 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 469 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 2.7 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 451.0 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 532 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 1 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 4.9 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 424.2 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 974 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 9 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 6.6 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 352.2 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 607 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 290 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Frames per second during the updates | 8.4 fps |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 12.9 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 326 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 3 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 151 ms |  | 1 |
| GeoJSON setData | This library, main thread | Frames per second during the updates | 11.8 fps |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 14.6 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 425 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 2 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 340 ms |  | 1 |
| GeoJSON setData | This library, worker | Frames per second during the updates | 11.0 fps |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 13.8 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 403 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 238 ms |  | 1 |
| Live trails | This library, main thread | With trails: time of a frame (frameMs of the stats event) | 13.0 ms |  | 1 |
| Live trails | This library, main thread | With trails: worst frame gap in the 400 ms after a new position | 205 ms |  | 1 |
| Live trails | This library, main thread | Without trails: time of a frame (frameMs of the stats event) | 3.9 ms |  | 1 |
| Live trails | This library, main thread | Without trails: worst frame gap in the 400 ms after a new position | 214 ms |  | 1 |
| Live trails | This library, worker | With trails: time of a frame (frameMs of the stats event) | 13.2 ms |  | 1 |
| Live trails | This library, worker | With trails: worst frame gap in the 400 ms after a new position | 413 ms |  | 1 |
| Live trails | This library, worker | Without trails: time of a frame (frameMs of the stats event) | 4.5 ms |  | 1 |
| Live trails | This library, worker | Without trails: worst frame gap in the 400 ms after a new position | 297 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 10516 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 3.1 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 528 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 3830 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 271 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 15704 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 0.4 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 391 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 5658 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 31 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 8704 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 0.3 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 730 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 4058 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 33 ms |  | 1 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 746 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 67295 ms |  | 1 |
| Images | MapLibre GL JS | Frames per second during the updates | 7.4 fps |  | 1 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 273 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 0.6 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 129 ms |  | 1 |
| Images | This library, main thread | addImage and the icon layer: to idle | 273 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 93300 ms |  | 1 |
| Images | This library, main thread | Frames per second during the updates | 5.3 fps |  | 1 |
| Images | This library, main thread | Worst frame gap during the updates | 431 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 0.6 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 190 ms |  | 1 |
| Images | This library, worker | addImage and the icon layer: to idle | 403 ms |  | 1 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 75985 ms |  | 1 |
| Images | This library, worker | Frames per second during the updates | 5.5 fps |  | 1 |
| Images | This library, worker | Worst frame gap during the updates | 899 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 1.2 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 89 ms |  | 1 |

Errors: bench: run 1 of the page did not end within 15 min; the page says: Running 42 of 44, run 1 of 1: Lifecycle: MapLibre GL JS
### linux-firefox (firefox 159.0)

linux 7.0.0-1024-azure x64, AMD EPYC 7763 64-Core Processor

GPU: llvmpipe, or similar · secure context: yes · screen pixel ratio 1 · map-jr-gl 0.15.0, commit unknown · MapLibre GL JS 6.21.0 · Gecko/20100101 Firefox/159.0

Runs of the page: 1 in 10.6 min.

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 1771 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 153 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 1672 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 1201 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 185 ms |  | 1 |
| Load to idle | This library, main thread | load event | 1201 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 549 ms |  | 1 |
| Load to idle | This library, worker | First frame | 147 ms |  | 1 |
| Load to idle | This library, worker | load event | 549 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 3503 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 7.1 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 67.5 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 427.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 657 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 2471 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 12.4 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 72.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 137.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 198 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 1753 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 32.9 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 17.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 28.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 495 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 6715 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 11.5 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 86.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 144.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 201 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 1198 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 9.4 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 107.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 177.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 280 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 1199 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 25.2 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 16.5 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 27.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 898 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 2974 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 18.2 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 52.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 68.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 72 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 1144 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 56.1 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 17.0 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 21.0 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 43 ms |  | 1 |
| Globe | This library, worker | Load to idle | 783 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 58.7 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 17.0 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 20.0 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 52 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: frames per second | 18.7 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: 90th percentile frame gap | 81.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: worst frame gap | 100 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: frames per second | 17.3 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: 90th percentile frame gap | 84.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: worst frame gap | 134 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: frames per second | 35.8 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: 90th percentile frame gap | 50.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: worst frame gap | 70 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: frames per second | 18.4 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: 90th percentile frame gap | 90.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: worst frame gap | 126 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: frames per second | 34.0 fps |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: 90th percentile frame gap | 53.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: worst frame gap | 93 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: frames per second | 18.0 fps |  | 1 |
| Dense labels | This library, main thread | Cairo pan: 90th percentile frame gap | 77.0 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: worst frame gap | 136 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: frames per second | 17.2 fps |  | 1 |
| Dense labels | This library, main thread | Cairo turn: 90th percentile frame gap | 82.0 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: worst frame gap | 199 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: frames per second | 20.4 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: 90th percentile frame gap | 72.0 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: worst frame gap | 127 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: frames per second | 16.6 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: 90th percentile frame gap | 116.0 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: worst frame gap | 154 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: frames per second | 29.3 fps |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: 90th percentile frame gap | 67.0 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: worst frame gap | 191 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: frames per second | 43.1 fps |  | 1 |
| Dense labels | This library, worker | Cairo pan: 90th percentile frame gap | 27.0 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: worst frame gap | 390 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: frames per second | 41.5 fps |  | 1 |
| Dense labels | This library, worker | Cairo turn: 90th percentile frame gap | 29.0 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: worst frame gap | 601 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: frames per second | 30.8 fps |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: 90th percentile frame gap | 26.0 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: worst frame gap | 1131 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: frames per second | 29.6 fps |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: 90th percentile frame gap | 29.0 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: worst frame gap | 991 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: frames per second | 53.9 fps |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: 90th percentile frame gap | 26.0 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: worst frame gap | 80 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 16.2 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 67.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 70.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 85 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 13.8 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 68.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 104.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 142 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 12.5 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 84.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 92.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 103 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 21.8 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 40.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 71.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 91 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 16.0 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 68.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 79.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 103 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 12.4 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 73.0 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 122.0 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 220 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 12.0 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 84.5 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 102.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 144 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 23.2 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 36.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 84.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 105 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 50.4 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 17.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 34.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 53 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 52.4 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 18.0 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 37.0 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 37 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 15.6 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 15.0 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 29.0 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 1790 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 56.5 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 17.0 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 29.0 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 37 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 10.4 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 101.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 116.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 121 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 8.3 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 109.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 182.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 222 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 8.9 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 114.5 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 134.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 202 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 11.4 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 90.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 129.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 185 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 9.7 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 102.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 126.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 139 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 8.0 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 119.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 229.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 259 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 8.3 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 122.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 138.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 211 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 11.1 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 71.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 160.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 206 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 50.5 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 35.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 51 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 52.2 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 34.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 36 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 7.6 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 124.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 226.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 262 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 12.3 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 67.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 145.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 173 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 6.8 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 150.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 170.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 212 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 5.6 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 156.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 283.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 304 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 6.3 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 156.5 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 170.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 175 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 7.3 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 150.5 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 214.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 224 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 6.2 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 155.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 189.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 310 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 5.2 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 171.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 341.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 393 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 5.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 173.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 205.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 301 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 7.9 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 115.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 223.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 238 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 6.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 153.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 181.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 185 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 5.2 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 172.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 302.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 459 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 5.4 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 186.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 220.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 310 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 7.7 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 101.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 240.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 245 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 104 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 18.5 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 84.0 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 112 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 2 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 19.6 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 97.0 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 144 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 1 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 19.4 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 90.0 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 152 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 995 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 4.9 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 251.0 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 254 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 2 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 19.1 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 89.0 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 148 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 2 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 18.7 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 89.0 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 164 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 375 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Frames per second during the updates | 11.6 fps |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 12.1 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 147 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 241 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 660 ms |  | 1 |
| GeoJSON setData | This library, main thread | Frames per second during the updates | 9.7 fps |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 10.4 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 189 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 190 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 708 ms |  | 1 |
| GeoJSON setData | This library, worker | Frames per second during the updates | 10.2 fps |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 11.3 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 191 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 426 ms |  | 1 |
| Live trails | This library, main thread | With trails: time of a frame (frameMs of the stats event) | 11.1 ms |  | 1 |
| Live trails | This library, main thread | With trails: worst frame gap in the 400 ms after a new position | 87 ms |  | 1 |
| Live trails | This library, main thread | Without trails: time of a frame (frameMs of the stats event) | 6.1 ms |  | 1 |
| Live trails | This library, main thread | Without trails: worst frame gap in the 400 ms after a new position | 76 ms |  | 1 |
| Live trails | This library, worker | With trails: time of a frame (frameMs of the stats event) | 11.3 ms |  | 1 |
| Live trails | This library, worker | With trails: worst frame gap in the 400 ms after a new position | 264 ms |  | 1 |
| Live trails | This library, worker | Without trails: time of a frame (frameMs of the stats event) | 5.9 ms |  | 1 |
| Live trails | This library, worker | Without trails: worst frame gap in the 400 ms after a new position | 75 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 6767 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 0.0 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 374 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 1820 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 134 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 7016 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 4.0 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 345 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 2161 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 17 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 7079 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 319 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 2196 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 19 ms |  | 1 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 747 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 32135 ms |  | 1 |
| Images | MapLibre GL JS | Frames per second during the updates | 15.6 fps |  | 1 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 92 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 0.0 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 69 ms |  | 1 |
| Images | This library, main thread | addImage and the icon layer: to idle | 439 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 31798 ms |  | 1 |
| Images | This library, main thread | Frames per second during the updates | 15.7 fps |  | 1 |
| Images | This library, main thread | Worst frame gap during the updates | 107 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 1.0 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 67 ms |  | 1 |
| Images | This library, worker | addImage and the icon layer: to idle | 498 ms |  | 1 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 32185 ms |  | 1 |
| Images | This library, worker | Frames per second during the updates | 15.5 fps |  | 1 |
| Images | This library, worker | Worst frame gap during the updates | 107 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 2.0 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 40 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 976 ms |  | 1 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 3.0 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 1668 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 10.3 fps |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 163 ms |  | 1 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 565 ms |  | 1 |
| Lifecycle | This library, main thread | remove(), median of 8 | 1.0 ms |  | 1 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 |  | 1 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 1243 ms |  | 1 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 9.5 fps |  | 1 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 294 ms |  | 1 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 586 ms |  | 1 |
| Lifecycle | This library, worker | remove(), median of 8 | 0.5 ms |  | 1 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 1417 ms |  | 1 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 9.8 fps |  | 1 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 310 ms |  | 1 |
| Cold start | MapLibre GL JS | First tile request | 486 ms | 483–512 | 5 |
| Cold start | MapLibre GL JS | First frame | 388 ms | 384–405 | 5 |
| Cold start | MapLibre GL JS | Idle | 1444 ms | 1381–1504 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 7 | 7–7 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 6 | 6–6 | 5 |
| Cold start | This library, main thread | First tile request | 478 ms | 471–491 | 5 |
| Cold start | This library, main thread | First frame | 518 ms | 512–530 | 5 |
| Cold start | This library, main thread | Idle | 1231 ms | 1145–1260 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 30 | 30–30 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 7 | 7–7 | 5 |
| Cold start | This library, worker | First tile request | 485 ms | 478–495 | 5 |
| Cold start | This library, worker | First frame | 524 ms | 516–534 | 5 |
| Cold start | This library, worker | Idle | 1209 ms | 1082–1269 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 15 | 15–15 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 2 | 2–2 | 5 |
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
### win32-chromium (chromium 159.0.8154.6)

win32 10.0.26100 x64, AMD EPYC 9V45 96-Core Processor                

GPU: ANGLE (Microsoft, Microsoft Basic Render Driver (0x0000008C) Direct3D11 vs_5_0 ps_5_0, D3D11) · secure context: yes · screen pixel ratio 1 · map-jr-gl 0.15.0, commit unknown · MapLibre GL JS 6.21.0 · AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/159.0.8154.6 Safari/537.36

Runs of the page: 1 in 9.2 min.

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 924 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 138 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 814 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 627 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 70 ms |  | 1 |
| Load to idle | This library, main thread | load event | 627 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 424 ms |  | 1 |
| Load to idle | This library, worker | First frame | 48 ms |  | 1 |
| Load to idle | This library, worker | load event | 421 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 2984 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 12.6 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 50.2 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 175.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 319 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 1480 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 16.2 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 38.8 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 97.2 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 594 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 6288 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 16.1 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 41.3 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 107.2 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 606 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 642 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 30.8 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 28.7 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 50.4 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 153 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 1127 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 23.7 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 34.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 71.1 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 298 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 1286 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 24.2 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 37.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 80.7 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 152 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 8574 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 28.6 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 34.8 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 51.6 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 98 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 1270 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 60.1 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 16.6 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 17.6 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 30 ms |  | 1 |
| Globe | This library, worker | Load to idle | 428 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 59.3 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 16.5 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 21.6 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 33 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: frames per second | 35.2 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: 90th percentile frame gap | 47.6 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: worst frame gap | 74 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: frames per second | 37.1 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: 90th percentile frame gap | 43.6 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: worst frame gap | 58 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: frames per second | 22.6 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: 90th percentile frame gap | 102.1 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: worst frame gap | 538 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: frames per second | 34.1 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: 90th percentile frame gap | 56.5 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: worst frame gap | 86 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: frames per second | 45.9 fps |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: 90th percentile frame gap | 31.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: worst frame gap | 175 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: frames per second | 30.0 fps |  | 1 |
| Dense labels | This library, main thread | Cairo pan: 90th percentile frame gap | 42.2 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: worst frame gap | 77 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: frames per second | 30.8 fps |  | 1 |
| Dense labels | This library, main thread | Cairo turn: 90th percentile frame gap | 36.5 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: worst frame gap | 65 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: frames per second | 40.3 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: 90th percentile frame gap | 35.7 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: worst frame gap | 176 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: frames per second | 33.6 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: 90th percentile frame gap | 48.9 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: worst frame gap | 77 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: frames per second | 37.7 fps |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: 90th percentile frame gap | 34.8 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: worst frame gap | 402 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: frames per second | 29.1 fps |  | 1 |
| Dense labels | This library, worker | Cairo pan: 90th percentile frame gap | 57.0 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: worst frame gap | 75 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: frames per second | 31.1 fps |  | 1 |
| Dense labels | This library, worker | Cairo turn: 90th percentile frame gap | 42.7 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: worst frame gap | 55 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: frames per second | 34.3 fps |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: 90th percentile frame gap | 48.5 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: worst frame gap | 66 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: frames per second | 33.8 fps |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: 90th percentile frame gap | 45.7 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: worst frame gap | 83 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: frames per second | 35.9 fps |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: 90th percentile frame gap | 43.1 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: worst frame gap | 395 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 26.9 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 36.1 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 53.3 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 75 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 31.7 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 29.4 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 48.6 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 91 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 25.8 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 36.9 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 61.2 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 83 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 45.9 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 17.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 30.6 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 138 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 275 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 23.3 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 38.6 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 67.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 114 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 23.9 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 37.0 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 54.8 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 183 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 21.3 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 40.5 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 70.6 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 127 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 40.6 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 18.2 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 35.6 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 218 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 280 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 23.4 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 42.7 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 55.6 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 74 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 20.6 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 41.6 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 82.0 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 123 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 20.5 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 48.0 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 73.2 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 122 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 40.5 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 19.3 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 40.3 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 116 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 19.2 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 46.9 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 89.7 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 153 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 19.9 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 44.6 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 87.9 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 146 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 15.1 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 56.5 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 92.9 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 265 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 28.6 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 30.3 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 64.8 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 160 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 1307 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 19.3 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 52.6 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 69.9 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 136 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 10.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 64.6 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 181.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 562 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 13.1 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 73.7 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 117.7 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 208 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 26.6 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 32.6 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 55.9 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 116 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 63 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 17.7 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 58.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 69.2 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 152 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 12.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 58.7 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 105.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 413 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 14.3 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 66.1 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 103.2 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 120 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 25.1 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 33.1 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 68.1 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 133 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 15.4 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 58.1 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 99.6 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 249 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 11.9 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 54.7 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 173.2 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 593 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 11.0 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 71.7 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 187.9 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 331 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 17.1 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 47.8 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 83.8 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 364 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 582 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 14.4 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 59.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 138.6 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 143 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 5.8 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 89.6 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 399.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 1072 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 11.1 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 96.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 119.3 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 243 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 11.3 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 54.4 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 100.2 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 815 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 541 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 13.9 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 76.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 96.7 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 135 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 6.2 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 101.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 527.1 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 618 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 9.7 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 96.4 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 183.6 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 215 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 17.8 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 52.2 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 100.8 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 128 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 64 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 53 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 22.0 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 61.8 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 96 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 18 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 39.2 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 43.4 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 74 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 0 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 35.1 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 48.7 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 88 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 249 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 3.4 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 418.8 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 529 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 14 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 45.0 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 37.4 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 101 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 1 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 42.1 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 42.4 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 83 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 554 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Frames per second during the updates | 20.4 fps |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 52.9 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 102 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 421 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 400 ms |  | 1 |
| GeoJSON setData | This library, main thread | Frames per second during the updates | 16.7 fps |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 53.8 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 151 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 994 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 554 ms |  | 1 |
| GeoJSON setData | This library, worker | Frames per second during the updates | 19.4 fps |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 57.1 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 101 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 1060 ms |  | 1 |
| Live trails | This library, main thread | With trails: time of a frame (frameMs of the stats event) | 19.9 ms |  | 1 |
| Live trails | This library, main thread | With trails: worst frame gap in the 400 ms after a new position | 103 ms |  | 1 |
| Live trails | This library, main thread | Without trails: time of a frame (frameMs of the stats event) | 19.7 ms |  | 1 |
| Live trails | This library, main thread | Without trails: worst frame gap in the 400 ms after a new position | 44 ms |  | 1 |
| Live trails | This library, worker | With trails: time of a frame (frameMs of the stats event) | 15.4 ms |  | 1 |
| Live trails | This library, worker | With trails: worst frame gap in the 400 ms after a new position | 57 ms |  | 1 |
| Live trails | This library, worker | Without trails: time of a frame (frameMs of the stats event) | 15.9 ms |  | 1 |
| Live trails | This library, worker | Without trails: worst frame gap in the 400 ms after a new position | 49 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 3982 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 0.5 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 374 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 1169 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 118 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 4989 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 0.2 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 420 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 1794 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 28 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 2166 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 5.0 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 410 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 1131 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 34 ms |  | 1 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 893 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 18316 ms |  | 1 |
| Images | MapLibre GL JS | Frames per second during the updates | 27.3 fps |  | 1 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 133 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 2.1 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 45 ms |  | 1 |
| Images | This library, main thread | addImage and the icon layer: to idle | 1235 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 21738 ms |  | 1 |
| Images | This library, main thread | Frames per second during the updates | 23.0 fps |  | 1 |
| Images | This library, main thread | Worst frame gap during the updates | 98 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 5.1 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 40 ms |  | 1 |
| Images | This library, worker | addImage and the icon layer: to idle | 450 ms |  | 1 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 10220 ms |  | 1 |
| Images | This library, worker | Frames per second during the updates | 22.9 fps |  | 1 |
| Images | This library, worker | Worst frame gap during the updates | 179 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 31.4 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 85 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 507 ms |  | 1 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 48.5 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 727 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 25.8 fps |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 89 ms |  | 1 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 334 ms |  | 1 |
| Lifecycle | This library, main thread | remove(), median of 8 | 37.1 ms |  | 1 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 |  | 1 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 848 ms |  | 1 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 18.7 fps |  | 1 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 96 ms |  | 1 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 405 ms |  | 1 |
| Lifecycle | This library, worker | remove(), median of 8 | 2.5 ms |  | 1 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 1400 ms |  | 1 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 18.5 fps |  | 1 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 266 ms |  | 1 |
| Cold start | MapLibre GL JS | First tile request | 455 ms | 440–468 | 5 |
| Cold start | MapLibre GL JS | First frame | 333 ms | 325–352 | 5 |
| Cold start | MapLibre GL JS | Idle | 1114 ms | 1076–1162 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 7 | 7–7 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, main thread | First tile request | 453 ms | 439–459 | 5 |
| Cold start | This library, main thread | First frame | 460 ms | 448–470 | 5 |
| Cold start | This library, main thread | Idle | 1096 ms | 961–1181 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 30 | 30–30 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, worker | First tile request | 444 ms | 431–458 | 5 |
| Cold start | This library, worker | First frame | 454 ms | 440–468 | 5 |
| Cold start | This library, worker | Idle | 1107 ms | 1046–1148 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 15 | 13–15 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
### win32-firefox (firefox 159.0)

win32 10.0.26100 x64, AMD EPYC 9V45 96-Core Processor                

GPU: ANGLE (Microsoft, Microsoft Basic Render Driver (0x0000008C) Direct3D11 vs_5_0 ps_5_0), or similar · secure context: yes · screen pixel ratio 1 · map-jr-gl 0.15.0, commit unknown · MapLibre GL JS 6.21.0 · Gecko/20100101 Firefox/159.0

Runs of the page: 1 in 9.1 min.

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 1048 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 88 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 956 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 650 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 310 ms |  | 1 |
| Load to idle | This library, main thread | load event | 639 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 482 ms |  | 1 |
| Load to idle | This library, worker | First frame | 284 ms |  | 1 |
| Load to idle | This library, worker | load event | 482 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 5715 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 6.3 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 155.5 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 361.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 379 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 1785 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 13.1 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 71.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 114.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 149 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 1993 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 17.6 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 40.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 126.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 319 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 1201 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 23.4 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 41.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 62.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 72 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 754 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 19.7 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 49.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 70.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 92 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 881 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 21.6 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 41.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 79.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 158 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 1693 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 27.3 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 37.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 39.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 42 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 1008 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 54.3 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 17.0 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 27.0 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 36 ms |  | 1 |
| Globe | This library, worker | Load to idle | 675 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 56.6 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 16.0 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 27.0 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 39 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: frames per second | 27.9 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: 90th percentile frame gap | 42.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: worst frame gap | 50 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: frames per second | 29.8 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: 90th percentile frame gap | 39.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: worst frame gap | 58 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: frames per second | 41.4 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: 90th percentile frame gap | 29.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: worst frame gap | 102 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: frames per second | 28.7 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: 90th percentile frame gap | 58.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: worst frame gap | 90 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: frames per second | 44.5 fps |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: 90th percentile frame gap | 32.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: worst frame gap | 61 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: frames per second | 26.2 fps |  | 1 |
| Dense labels | This library, main thread | Cairo pan: 90th percentile frame gap | 47.0 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: worst frame gap | 83 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: frames per second | 27.5 fps |  | 1 |
| Dense labels | This library, main thread | Cairo turn: 90th percentile frame gap | 47.0 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: worst frame gap | 69 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: frames per second | 29.7 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: 90th percentile frame gap | 52.0 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: worst frame gap | 71 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: frames per second | 28.1 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: 90th percentile frame gap | 55.0 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: worst frame gap | 69 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: frames per second | 36.6 fps |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: 90th percentile frame gap | 50.0 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: worst frame gap | 91 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: frames per second | 25.8 fps |  | 1 |
| Dense labels | This library, worker | Cairo pan: 90th percentile frame gap | 50.0 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: worst frame gap | 91 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: frames per second | 26.7 fps |  | 1 |
| Dense labels | This library, worker | Cairo turn: 90th percentile frame gap | 50.0 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: worst frame gap | 124 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: frames per second | 32.2 fps |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: 90th percentile frame gap | 48.0 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: worst frame gap | 102 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: frames per second | 26.5 fps |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: 90th percentile frame gap | 58.0 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: worst frame gap | 83 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: frames per second | 36.2 fps |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: 90th percentile frame gap | 42.0 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: worst frame gap | 87 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 23.2 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 43.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 45.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 69 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 26.7 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 35.5 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 46.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 70 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 21.5 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 46.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 57.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 64 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 41.3 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 21.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 36.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 48 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 19.9 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 51.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 53.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 93 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 17.5 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 55.0 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 73.0 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 108 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 19.0 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 52.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 68.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 107 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 38.4 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 21.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 47.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 76 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 21.1 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 44.5 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 87.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 113 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 18.1 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 54.0 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 81.0 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 108 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 19.4 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 50.0 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 72.0 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 97 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 35.3 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 23.0 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 48.0 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 131 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 14.4 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 69.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 78.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 109 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 17.9 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 50.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 72.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 100 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 14.2 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 70.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 89.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 96 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 23.3 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 36.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 59.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 93 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 13.2 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 76.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 108.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 133 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 11.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 89.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 116.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 122 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 12.0 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 82.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 113.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 138 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 21.4 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 38.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 85.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 99 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 13.6 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 75.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 111.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 173 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 12.1 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 78.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 140.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 174 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 13.4 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 71.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 121.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 160 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 21.3 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 42.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 90.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 100 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 10.4 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 99.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 137.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 151 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 11.1 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 86.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 107.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 146 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 10.0 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 95.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 131.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 162 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 15.1 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 60.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 78.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 136 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 8.9 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 116.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 160.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 179 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 8.4 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 114.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 164.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 169 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 8.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 113.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 176.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 188 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 13.7 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 73.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 102.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 122 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 19.3 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 47.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 95.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 218 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 5.8 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 162.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 324.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 324 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 12.9 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 60.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 185.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 306 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 7.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 71.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 420.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 526 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 60 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 21.2 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 61.0 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 83 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 12 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 30.6 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 51.0 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 107 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 1 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 30.3 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 60.0 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 84 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 547 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 4.8 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 244.0 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 259 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 13 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 28.4 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 62.0 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 104 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 1 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 28.9 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 56.0 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 173 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 423 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Frames per second during the updates | 17.7 fps |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 37.9 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 125 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 515 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 490 ms |  | 1 |
| GeoJSON setData | This library, main thread | Frames per second during the updates | 15.8 fps |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 35.0 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 126 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 941 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 412 ms |  | 1 |
| GeoJSON setData | This library, worker | Frames per second during the updates | 15.2 fps |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 42.9 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 131 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 676 ms |  | 1 |
| Live trails | This library, main thread | With trails: time of a frame (frameMs of the stats event) | 24.4 ms |  | 1 |
| Live trails | This library, main thread | With trails: worst frame gap in the 400 ms after a new position | 58 ms |  | 1 |
| Live trails | This library, main thread | Without trails: time of a frame (frameMs of the stats event) | 25.4 ms |  | 1 |
| Live trails | This library, main thread | Without trails: worst frame gap in the 400 ms after a new position | 53 ms |  | 1 |
| Live trails | This library, worker | With trails: time of a frame (frameMs of the stats event) | 26.7 ms |  | 1 |
| Live trails | This library, worker | With trails: worst frame gap in the 400 ms after a new position | 129 ms |  | 1 |
| Live trails | This library, worker | Without trails: time of a frame (frameMs of the stats event) | 24.6 ms |  | 1 |
| Live trails | This library, worker | Without trails: worst frame gap in the 400 ms after a new position | 58 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 4324 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 0.0 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 329 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 1174 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 81 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 6187 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 3.0 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 374 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 1611 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 16 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 2705 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 0.0 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 399 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 1643 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 73 ms |  | 1 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 851 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 19900 ms |  | 1 |
| Images | MapLibre GL JS | Frames per second during the updates | 25.2 fps |  | 1 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 65 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 1.0 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 29 ms |  | 1 |
| Images | This library, main thread | addImage and the icon layer: to idle | 465 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 23891 ms |  | 1 |
| Images | This library, main thread | Frames per second during the updates | 20.9 fps |  | 1 |
| Images | This library, main thread | Worst frame gap during the updates | 92 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 14.0 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 39 ms |  | 1 |
| Images | This library, worker | addImage and the icon layer: to idle | 399 ms |  | 1 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 14262 ms |  | 1 |
| Images | This library, worker | Frames per second during the updates | 22.0 fps |  | 1 |
| Images | This library, worker | Worst frame gap during the updates | 583 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 18.0 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 58 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 868 ms |  | 1 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 2.5 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 1423 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 21.8 fps |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 97 ms |  | 1 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 470 ms |  | 1 |
| Lifecycle | This library, main thread | remove(), median of 8 | 12.0 ms |  | 1 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 |  | 1 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 939 ms |  | 1 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 15.3 fps |  | 1 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 170 ms |  | 1 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 583 ms |  | 1 |
| Lifecycle | This library, worker | remove(), median of 8 | 0.0 ms |  | 1 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 1100 ms |  | 1 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 15.9 fps |  | 1 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 278 ms |  | 1 |
| Cold start | MapLibre GL JS | First tile request | 448 ms | 431–485 | 5 |
| Cold start | MapLibre GL JS | First frame | 361 ms | 340–370 | 5 |
| Cold start | MapLibre GL JS | Idle | 1333 ms | 1299–1375 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 7 | 7–7 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 6 | 6–6 | 5 |
| Cold start | This library, main thread | First tile request | 438 ms | 421–472 | 5 |
| Cold start | This library, main thread | First frame | 591 ms | 565–625 | 5 |
| Cold start | This library, main thread | Idle | 1054 ms | 1011–1132 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 29 | 29–30 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 7 | 7–7 | 5 |
| Cold start | This library, worker | First tile request | 449 ms | 444–454 | 5 |
| Cold start | This library, worker | First frame | 601 ms | 599–608 | 5 |
| Cold start | This library, worker | Idle | 1121 ms | 1059–1184 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 15 | 15–15 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 2 | 2–2 | 5 |
### win32-webkit (webkit 27.2)

win32 10.0.26100 x64, AMD EPYC 9V45 96-Core Processor                

GPU: Apple GPU · secure context: yes · screen pixel ratio 1 · map-jr-gl 0.15.0, commit unknown · MapLibre GL JS 6.21.0 · AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Safari/605.1.15

Runs of the page: 1 in 9.3 min.

- worker: loaded, renderer main, 4 features at the centre, terrain on (centre 0 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 0 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 959 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 127 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 901 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 782 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 118 ms |  | 1 |
| Load to idle | This library, main thread | load event | 782 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 495 ms |  | 1 |
| Load to idle | This library, worker | First frame | 101 ms |  | 1 |
| Load to idle | This library, worker | load event | 495 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 3812 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 4.1 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 150.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 579.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 803 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 870 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 12.1 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 78.5 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 101.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 125 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 602 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 10.5 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 92.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 119.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 167 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 1244 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 15.7 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 48.5 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 102.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 196 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 1097 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 17.9 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 51.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 72.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 111 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 700 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 17.2 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 56.5 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 68.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 100 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 3235 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 24.7 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 38.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 49.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 82 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 921 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 69.4 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 13.0 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 17.0 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 43 ms |  | 1 |
| Globe | This library, worker | Load to idle | 649 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 70.9 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 13.0 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 17.0 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 34 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: frames per second | 24.5 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: 90th percentile frame gap | 61.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: worst frame gap | 111 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: frames per second | 24.3 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: 90th percentile frame gap | 53.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: worst frame gap | 71 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: frames per second | 28.6 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: 90th percentile frame gap | 68.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: worst frame gap | 191 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: frames per second | 26.9 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: 90th percentile frame gap | 57.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: worst frame gap | 202 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: frames per second | 32.4 fps |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: 90th percentile frame gap | 58.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: worst frame gap | 120 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: frames per second | 24.6 fps |  | 1 |
| Dense labels | This library, main thread | Cairo pan: 90th percentile frame gap | 57.0 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: worst frame gap | 64 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: frames per second | 23.7 fps |  | 1 |
| Dense labels | This library, main thread | Cairo turn: 90th percentile frame gap | 48.0 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: worst frame gap | 78 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: frames per second | 26.0 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: 90th percentile frame gap | 59.0 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: worst frame gap | 74 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: frames per second | 26.3 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: 90th percentile frame gap | 62.0 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: worst frame gap | 98 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: frames per second | 41.0 fps |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: 90th percentile frame gap | 54.0 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: worst frame gap | 96 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: frames per second | 25.7 fps |  | 1 |
| Dense labels | This library, worker | Cairo pan: 90th percentile frame gap | 45.0 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: worst frame gap | 72 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: frames per second | 24.8 fps |  | 1 |
| Dense labels | This library, worker | Cairo turn: 90th percentile frame gap | 46.0 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: worst frame gap | 61 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: frames per second | 26.3 fps |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: 90th percentile frame gap | 69.0 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: worst frame gap | 87 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: frames per second | 27.2 fps |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: 90th percentile frame gap | 62.0 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: worst frame gap | 97 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: frames per second | 41.9 fps |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: 90th percentile frame gap | 44.0 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: worst frame gap | 73 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 24.3 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 40.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 44.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 56 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 19.2 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 46.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 72.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 100 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 19.9 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 49.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 57.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 62 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 27.5 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 27.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 69.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 150 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 15.2 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 64.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 74.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 82 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 13.3 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 69.0 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 81.0 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 177 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 13.9 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 70.5 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 79.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 98 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 27.3 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 29.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 59.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 93 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 15.6 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 63.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 70.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 77 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 13.9 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 68.5 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 84.0 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 122 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 16.8 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 56.0 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 73.0 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 83 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 35.2 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 23.0 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 40.0 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 97 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 13.1 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 71.5 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 91.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 129 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 11.6 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 79.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 141.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 153 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 10.3 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 94.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 108.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 141 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 11.8 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 72.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 166.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 222 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 9.5 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 103.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 115.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 123 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 8.1 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 116.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 161.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 227 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 9.1 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 110.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 117.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 123 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 15.0 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 56.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 98.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 156 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 9.7 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 101.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 112.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 117 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 8.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 109.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 149.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 161 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 8.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 111.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 122.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 125 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 15.6 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 57.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 98.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 120 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 8.0 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 124.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 137.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 139 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 8.9 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 108.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 154.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 160 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 8.3 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 107.5 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 150.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 239 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 11.5 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 76.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 131.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 183 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 8.9 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 111.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 119.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 121 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 8.3 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 113.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 141.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 197 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 8.8 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 113.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 122.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 122 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 13.3 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 64.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 108.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 173 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 8.5 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 112.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 123.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 166 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 8.5 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 111.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 159.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 160 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 8.5 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 116.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 129.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 138 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 13.5 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 66.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 103.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 126 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 65 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 21.5 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 68.0 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 127 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 4 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 28.8 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 53.0 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 130 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 0 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 31.6 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 50.0 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 87 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 481 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 4.3 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 311.0 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 322 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 1 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 30.9 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 49.0 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 115 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 2 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 30.8 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 51.0 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 90 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 263 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Frames per second during the updates | 13.5 fps |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 14.2 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 86 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 105 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 337 ms |  | 1 |
| GeoJSON setData | This library, main thread | Frames per second during the updates | 15.2 fps |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 15.8 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 85 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 196 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 224 ms |  | 1 |
| GeoJSON setData | This library, worker | Frames per second during the updates | 15.7 fps |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 16.3 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 104 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 128 ms |  | 1 |
| Live trails | This library, main thread | With trails: time of a frame (frameMs of the stats event) | 11.8 ms |  | 1 |
| Live trails | This library, main thread | With trails: worst frame gap in the 400 ms after a new position | 72 ms |  | 1 |
| Live trails | This library, main thread | Without trails: time of a frame (frameMs of the stats event) | 4.8 ms |  | 1 |
| Live trails | This library, main thread | Without trails: worst frame gap in the 400 ms after a new position | 12467 ms |  | 1 |
| Live trails | This library, worker | With trails: time of a frame (frameMs of the stats event) | 12.3 ms |  | 1 |
| Live trails | This library, worker | With trails: worst frame gap in the 400 ms after a new position | 67 ms |  | 1 |
| Live trails | This library, worker | Without trails: time of a frame (frameMs of the stats event) | 4.4 ms |  | 1 |
| Live trails | This library, worker | Without trails: worst frame gap in the 400 ms after a new position | 52 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 4577 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 368 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 1313 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 91 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 5662 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 2.0 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 346 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 1729 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 36 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 5622 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 354 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 1782 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 26 ms |  | 1 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 667 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 23134 ms |  | 1 |
| Images | MapLibre GL JS | Frames per second during the updates | 21.6 fps |  | 1 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 76 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 0.0 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 45 ms |  | 1 |
| Images | This library, main thread | addImage and the icon layer: to idle | 332 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 25999 ms |  | 1 |
| Images | This library, main thread | Frames per second during the updates | 19.2 fps |  | 1 |
| Images | This library, main thread | Worst frame gap during the updates | 74 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 17.0 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 57 ms |  | 1 |
| Images | This library, worker | addImage and the icon layer: to idle | 306 ms |  | 1 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 26647 ms |  | 1 |
| Images | This library, worker | Frames per second during the updates | 18.8 fps |  | 1 |
| Images | This library, worker | Worst frame gap during the updates | 124 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 8.0 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 43 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 977 ms |  | 1 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 20.5 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 1577 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 16.4 fps |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 115 ms |  | 1 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 503 ms |  | 1 |
| Lifecycle | This library, main thread | remove(), median of 8 | 16.5 ms |  | 1 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 |  | 1 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 1127 ms |  | 1 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 15.7 fps |  | 1 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 147 ms |  | 1 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 513 ms |  | 1 |
| Lifecycle | This library, worker | remove(), median of 8 | 11.0 ms |  | 1 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 1292 ms |  | 1 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 15.4 fps |  | 1 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 139 ms |  | 1 |
| Cold start | MapLibre GL JS | First tile request | 475 ms | 459–493 | 5 |
| Cold start | MapLibre GL JS | First frame | 392 ms | 378–411 | 5 |
| Cold start | MapLibre GL JS | Idle | 1465 ms | 1431–1509 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 9 | 9–9 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, main thread | First tile request | 424 ms | 415–452 | 5 |
| Cold start | This library, main thread | First frame | 468 ms | 456–504 | 5 |
| Cold start | This library, main thread | Idle | 1355 ms | 1310–1400 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 33 | 33–33 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, worker | First tile request | 445 ms | 425–458 | 5 |
| Cold start | This library, worker | First frame | 497 ms | 466–503 | 5 |
| Cold start | This library, worker | Idle | 1370 ms | 1335–1417 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 33 | 33–33 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
## Failed behaviour tests

### darwin-chromium-interact

```
FAIL  [main] a pinch released while it turns goes on turning in its direction, around the fingers, and one released after a pause does not (#2650) {"fast":{"gesture":[-60,-0.8789062500000284],"inertia":[0,0,0],"center":[-0.8789062500000284,1.0663254086245288],"slip":5.995566172523748e-13},"still":{"gesture":[-60,-0.8789062500000284],"inertia":[0,0,0],"center":[-0.8789062500000284,1.0663254086245288],"slip":5.995566172523748e-13}}
FAIL  [main] the filter of a symbol layer reads ["pitch"] and ["bearing"] of the camera, as in MapLibre GL JS (#3803) {"flat":"0,3,0","turned":"0,0,0"}
FAIL  [main] maplibre-compat: cooperativeGestures: a two-finger flick whose fingers lift 100 ms apart glides, about as far as a one-finger flick of the same speed and not farther (#4001) one finger 2.8 px, two fingers 100 ms apart 0.0 px
FAIL  [worker] with a light render listener, a frame whose report goes after the next animation frame of the worker does not cost a vsync (#4621) {"renderer":"worker","renders":18,"perSecond":9.4,"over2px":0,"over05":0,"worst":0.06}
FAIL  [worker] follow: the keys + and - and Shift with an arrow, a drag of the compass and a double click keep the follow around the point, and an arrow key pans and ends it (#4698) {"steps":{"zoomIn":{"most":0.1,"reports":23,"late":0,"zoom":17,"bearing":0,"ended":0},"zoomOut":{"most":0.1,"reports":16,"late":0,"zoom":16,"bearing":0,"ended":0},"shiftLeft":{"most":0.1,"reports":22,"late":0,"zoom":16,"bearing":-15,"ended":0},"compass":{"most":0.1,"reports":20,"late":0,"zoom":16,"bearing":0,"ended":0},"plus":{"most":0.1,"reports":17,"late":0,"zoom":17,"bearing":0,"ended":0},"minus":{"most":0.1,"reports":21,"late":0,"zoom":16,"bearing":0,"ended":0},"compassDrag":{"most":21.1,"reports":20,"late":0,"zoom":16,"bearing":20,"ended":0},"dblclick":{"most":0.1,"reports":17,"late":0.1,"zoom":17,"bearing":20,"ended":0},"arrow":{"most":0,"reports":1,"ended":1}},"renderer":"worker"}
FAIL  maplibre-compat (worker): while the page repaints in each frame, the worker engine asks for no animation frame at once to send idle (#3172) {"frames":38,"renders":39,"renderer":"worker","atOnce":8}
```

### darwin-chromium-rest

```
FAIL  [worker] follow with duration and zoom eases from 200 km to a moving point with no jump and then holds it at that zoom (#4586) {"start":204.7,"frames":33,"longest":23.7,"held":25,"most":0.2,"zoom":8,"ended":0,"flown":{"way":205.6,"longest":52.4,"end":0}}
FAIL  [main] line-dash-offset moves the dashes toward the end of the line with no tile work, a transition moves them smoothly, animations loops them, and the compat entry moves them the same way with no error (#4362) {"dashes":145,"jump":8,"mid1":12,"mid2":24,"end":24,"loop":[14,25],"tiles":[],"warnings":[],"compat":8,"compatErrors":0}
FAIL  a pool that waits to end ends at once for a map with another tileWorkers, and a pool that a map with another workerUrl replaced ends at its last removal (#2998) {"n":1,"loaded":[true,true,true,true,true],"first":{"started":1,"ended":0},"reused":{"started":1,"ended":0},"kept":{"started":1,"ended":0},"later":{"started":1,"ended":1},"recount":{"started":2,"ended":1},"replaced":{"started":3,"ended":2}}
```

### darwin-firefox-interact

```
FAIL  [main] the globe: a line north of 85.05° N or south of 85.05° S has the width of MapLibre GL JS within 2%, and Mercator clips it at the edge of the world (#2307) {"ours globe 88":790,"ml globe 88":745,"ours globe -88":821,"ml globe -88":737,"ours globe 84":760,"ml globe 84":756,"ours mercator 88":300,"ml mercator 88":300}
FAIL  [main] on the globe a large icon on the ground far from the center is drawn on the pixels of MapLibre GL JS, also edge on, with both renderers (#2297, #2575) {"mjr main -60,20":[71,10],"mjr main -75,30":[334,11],"mjr worker -60,20":[71,10],"mjr worker -75,30":[334,11]}
FAIL  [main] compat: on a pitched map the soft edge of a line is as wide on the screen whichever way the line runs, as in MapLibre GL JS (#2064) {"line":{"across":0,"toward":0,"y":-1},"gap":{"across":0,"toward":0,"y":-1}}
FAIL  [main] compat: on a pitched map a line across a tile edge has each pixel drawn once, with no hole and no pixel drawn twice (#2443) [{"pitch":60,"bearing":-40,"inside":67224,"holes":0,"twice":0},{"pitch":60,"bearing":200,"inside":60913,"holes":12,"twice":0},{"pitch":60,"bearing":250,"inside":78714,"holes":0,"twice":0},{"pitch":50,"bearing":300,"inside":74809,"holes":0,"twice":0}]
FAIL  [main] maplibre-compat: a custom layer between two style layers draws in its place, with the matrix of MapLibre GL JS (flat, and with bearing and pitch) {"flat":{"inside":"red","covered":"blue","outside":"white","edgeIn":"red","edgeOut":"white","fillOnly":"blue"},"tilted":{"inside":["red","red","red","red"],"outside":["red","red","red","red"],"covered":"red"},"matrix":2.842170943040401e-14,"close":0.000008173728397421397}
FAIL  [main] maplibre-compat and createMap: renderWorldCopies: false keeps the view and markers in one world as MapLibre does (setRenderWorldCopies moves the view only at the next camera change), and draws and covers no other copy (#1710) {"ml":[[74.5312,0,0],[-153.6328,10,2],[166.8164,-20,3],[30,0,3],["project",3982.2222],[-166.8164,0],false,true,["kept",190],["moved",127.2656]],"compat":[[74.5312,0,0],[-153.6328,10,2],[166.8164,-20,3],[30,0,3],["project",3982.2222],[-166.8164,0],false,true,["kept",190],["moved",127.2656]],"drawn":[[false,"0,1"],[false,"0"]],"main":[[74.5312,0],0,190]}
FAIL  [worker] the globe: a line north of 85.05° N or south of 85.05° S has the width of MapLibre GL JS within 2%, and Mercator clips it at the edge of the world (#2307) {"ours globe 88":790,"ml globe 88":792,"ours globe -88":819,"ml globe -88":717,"ours globe 84":760,"ml globe 84":756,"ours mercator 88":300,"ml mercator 88":300}
FAIL  [worker] maplibre-compat: jumpTo, setZoom and easeTo with duration 0 fire their events during the call, once and in the order of MapLibre GL JS, also during an easeTo (#2340) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 https://map-jr.org/e/798 why="the worker did not draw or answer within 5 seconds""; the check passed on the main thread) {"ours":"movestart:a move:a zoomstart:a zoom:a zoomend:a rotatestart:a rotate:a rotateend:a moveend:a |a movestart:b move:b zoomstart:b zoom:b zoomend:b moveend:b |b movestart:c zoomstart:c pitchstart:c move:c zoom:c pitch:c zoomend:c pitchend:c moveend:c |c |late movestart:e zoomstart:e zoomend:e moveend:e movestart:j move:j zoomstart:j zoom:j zoomend:j moveend:j |j moving:false |end","ml":"movestart:a move:a zoomstart:a zoom:a zoomend:a rotatestart:a rotate:a rotateend:a moveend:a |a movestart:b move:b zoomstart:b zoom:b zoomend:b moveend:b |b movestart:c zoomstart:c pitchstart:c move:c zoom:c pitch:c zoomend:c pitchend:c moveend:c |c |late movestart:e zoomstart:e zoomend:e moveend:e movestart:j move:j zoomstart:j zoom:j zoomend:j moveend:j |j moving:false |end"}
FAIL  [worker] maplibre-compat: setRoll, the roll of jumpTo and easeTo and of the style turn the camera as in MapLibre GL JS (#1708) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 https://map-jr.org/e/798 why="an engine worker of this page did not draw or answer within 5 seconds before""; the check passed on the main thread) {"ours":{"loaded":true,"style":20,"events":"movestart:a move:a rollstart:a roll:a rollend:a moveend:a","jumped":190,"project":[[128.936,118.348],[158.989,83.749]],"unproject":[[5108.929,40010.069],[4932.724,40045.184]],"eased":260,"moving":false},"ml":{"loaded":true,"style":20,"events":"movestart:a move:a rollstart:a roll:a rollend:a moveend:a","jumped":190,"project":[[128.936,118.348],[158.989,83.749]],"unproject":[[5108.929,40010.069],[4932.724,40045.184]],"eased":260,"moving":false}}
FAIL  [worker] on a page whose render listener is busy for 40 ms, project() puts a circle within 2 px of where the canvas shows it in the frames of a wheel zoom, the first frame included (#4063, #4480) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 https://map-jr.org/e/798 why="the worker did not draw or answer within 5 seconds""; the check passed on the main thread) {"frames":19,"first":0.04,"over2px":0,"worst":0.04}
FAIL  [worker] on a page whose render listener is busy for 40 ms, an ease fires no more move events than render events: the canvas is not ahead of the camera (#4457) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 https://map-jr.org/e/798 why="an engine worker of this page did not draw or answer within 5 seconds before""; the check passed on the main thread) {"move":51,"render":51}
FAIL  [worker] follow: a pinch near the followed point zooms around it, keeps it at the center in each frame and through its zoom inertia, and calls no onFollowEnd (#4697) {"error":"TimeoutError: page.goto: Timeout 30000ms exceeded.\nCall log:\n  - navigating to \"http://localhost:8080/bench\", waiting until \"load\"\n"}
FAIL  [worker] the test run was completed (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 https://map-jr.org/e/798 why="the worker did not draw or answer within 5 seconds""; the check failed on the main thread) (area events) page.waitForFunction: Timeout 30000ms exceeded.
FAIL  [worker] 3D terrain: a drag moves the map over ground whose elevation has not arrived (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 https://map-jr.org/e/798 why="the worker did not draw or answer within 5 seconds""; the check failed on the main thread) [0,0,0]
FAIL  [worker] 3D terrain: the labels of a vector tile that arrives show in the same frame as its fills, also while the picture of the ground tile waits for more data (#4300) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 https://map-jr.org/e/798 why="an engine worker of this page did not draw or answer within 5 seconds before""; the check passed on the main thread) {"go":true,"bad":0,"frames":7,"last":[3522,768],"renderer":"main","ms":3063}
FAIL  [worker] setStyle with other layer ids on the same vector source: no frame shows the new background alone between the old picture and the new, the new water has the new seed, and the tile is requested once (#4101) {"idle":false,"last":[0,0],"flashes":0,"frames":"0/0 0/0 0/0 0/0","asked":1}
```

### darwin-firefox-rest

```
FAIL  [worker] sky, light and transition of the description replace those of the style without a new style, null removes them, and no field gives them back (#4136) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: the worker did not draw or answer within 5 seconds"; the check failed on the main thread) 0,255,0 [{"sky-color":"#00ff00","horizon-color":"#00ff00","star-intensity":0.5},{"anchor":"map"},{"duration":5}] > 0,0,0 [null,null,null] > 255,255,255 [{"sky-color":"#ffffff","horizon-color":"#ffffff"},{"intensity":0.9},{"duration":0,"delay":0}] > 255,0,0 [{"sky-color":"#ff0000","horizon-color":"#ff0000"},{"intensity":0.2},{"duration":0}] > transition ok loads 1 style requests 0
FAIL  [worker] the control terrain() sets terrain of the description without a new style, calls onTerrainChange, and an update with the description keeps the terrain (#1106) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) {"source":"dem"}/{"source":"dem"}/Disable terrain > null/null/Enable terrain > null/null/Enable terrain > {"source":"dem","exaggeration":2}/{"source":"dem","exaggeration":2}/Disable terrain > {"source":"dem","exaggeration":2}/{"source":"dem","exaggeration":2}/Disable terrain > undefined/null/Enable terrain calls null,{"source":"dem","exaggeration":2} loads 0 style requests 0
FAIL  [worker] queryElevation without a raster-dem source rejects with a [map-jr-gl] message that says to add one (#1214) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check failed on the main thread) [map-jr-gl] E11214 queryElevation(): the style has no "raster-dem" source. Add a source of type "raster-dem" to the style.
FAIL  [worker] queryElevation reads the raster-dem source that the option source names, and rejects for an unknown one (#1213) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check failed on the main thread) [1000,2000,"[map-jr-gl] E1214 queryElevation(): the style has no \"raster-dem\" source \"none\". Name a source of type \"raster-dem\"."]
FAIL  [worker] the standalone queryElevation of the main entry reads the page's protocol and agrees with the map's queryElevation (#4435) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) [1000,1000,13,"© DEM"]
FAIL  [worker] projection: the description replaces the projection of the style, null gives it back, and globe() switches it (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) {"start":"globe","cleared":"vertical-perspective","mercator":"mercator","again":"mercator","clicked":"globe","kept":"globe","events":["globe","vertical-perspective","mercator","globe"]}
FAIL  [worker] projection identity: two maps on one page keep their own projection, and a GeoJSON point is drawn and found where identity puts it (#1729) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before" (and 1 more); the check passed on the main thread) {"identity":[64.7,185.3,1,-30,-30],"mercator":[107.3,144.8,1,-30,-30]}
FAIL  [worker] flat projections: a fill, a line, a circle and a hillshade are drawn where project() puts them, in equal-earth and in equirectangular (#2978) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before" (and 3 more); the check passed on the main thread) {"equal-earth shapes":{"fill":[255,0,0,255],"line":[0,0,255,255],"circle":[0,192,0,255],"between":[255,255,255,255],"corner":[0,0,0,0]},"equal-earth relief":{"darkShare":0.7122,"corner":[0,0,0,0]},"equirectangular shapes":{"fill":[255,0,0,255],"line":[0,0,255,255],"circle":[0,192,0,255],"between":[255,255,255,255],"corner":[0,0,0,0]},"equirectangular relief":{"darkShare":0.54175,"corner":[0,0,0,0]}}
FAIL  [worker] conic projections: albers and lambert-conformal-conic draw the box of the United States at zoom 2 with the parallel 49 as an arc, and Mercator at zoom 10 (#4107) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before" (and 1 more); the check passed on the main thread) {"albers 2":{"zoom":2,"center":[255,0,0,255],"inside":[255,0,0,255],"outside":[255,255,255,255],"arc":20.89999999999999},"albers 10":{"zoom":10,"center":[255,0,0,255],"arc":0},"lambert-conformal-conic 2":{"zoom":2,"center":[255,0,0,255],"inside":[255,0,0,255],"outside":[255,255,255,255],"arc":21.200000000000003},"lambert-conformal-conic 10":{"zoom":10,"center":[255,0,0,255],"arc":0}}
FAIL  [worker] lambert-conformal-conic draws the hemisphere of its parallels: the fan fits a phone at the lowest zoom, and the south draws at zoom 6 and 9 (#4250) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) {"6":{"zoom":6,"lat":-30,"center":true},"9":{"zoom":9,"lat":-34.6,"center":true},"lowest":{"zoom":-0.05,"south":0,"box":[0,165,390,435],"top":164,"nearEquator":true}}
FAIL  [worker] sky: space-color fills the space around the globe, star-intensity draws stars there and not on the sphere, and a sky without them leaves it transparent (#4108) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before" (and 2 more); the check passed on the main thread) {"none":{"corner":[0,0,0,0],"middle":[64,128,96,255],"bright":0},"color":{"corner":[32,48,64,255],"middle":[64,128,96,255],"bright":0},"stars":{"corner":[1,0,0,255],"middle":[64,128,96,255],"bright":111}}
FAIL  [worker] sky: in Mercator star-intensity draws stars above the horizon and none on the ground, and a translucent sky-color is drawn over space-color (#4458) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before" (and 3 more); the check passed on the main thread) {"none":{"top":[0,0,0,0],"bright":0,"ground":0},"stars":{"top":[1,1,1,255],"bright":118,"ground":0},"translucent":{"top":[128,0,0,255],"bright":0,"ground":0},"flat":{"top":[64,128,96,255],"bright":0,"ground":0}}
FAIL  [worker] sky: space-color reaches under the edge of the globe, and no pixel along the edge is transparent or brighter than both its neighbors (#4305) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before" (and 1 more); the check failed on the main thread) {"1":{"transparent":0,"dots":0},"2.5":{"transparent":51,"dots":1}}
FAIL  [worker] projection identity: a view larger than the world square keeps zoom 0, and the background is drawn on the square only (#2796) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) {"zoom":0,"outside":false,"inside":true}
FAIL  [worker] pitched map: the area beyond the top edge of the world, and past the antimeridian without copies of the world, is transparent, as in MapLibre GL JS (#4554) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before" (and 1 more); the check passed on the main thread) [{"beyond":0,"middle":255},{"beyond":0,"middle":255}]
FAIL  [worker] globalState: the description replaces the default of the style, a change repaints without a style request, a name left out goes back to the default, a new style keeps the values (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) {"start":"#00f","changed":"#0f0","requests":0,"cleared":"#f00","restyled":"#0f0"}
FAIL  [worker] loadingGrid: a map without tiles draws the grid by default, darker on a light background and lighter on a dark one; false turns it off, a color sets it, and a map with its tiles or without sources draws none (#3945) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before" (and 5 more); the check passed on the main thread) {"light":true,"off":0,"red":true,"dark":true,"tiles":0,"none":0}
FAIL  [worker] a GeoJSON source without buffer keeps 16 pixels past the tile edge in the main entry, and a buffer that is given is used (#1085) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before" (and 1 more); the check passed on the main thread) {"128":255,"none":0}
FAIL  [worker] a line-color of the zoom and the feature blends toward the next zoom between tile levels, as in MapLibre GL JS (#2791) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before" (and 2 more); the check passed on the main thread) {"5":[255,0,0],"5.5":[128,0,128],"5.99":[3,0,252]}
FAIL  [worker] a color and an opacity that read the zoom and the feature blend each along its own curve (#2791) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before" (and 2 more); the check failed on the main thread) {"line":[204,102,153],"fill":[255,255,255],"circle":[204,102,153]}
FAIL  [worker] a fill-outline-color of the zoom and the feature blends toward the next zoom between tile levels, as in MapLibre GL JS (#2917) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before" (and 2 more); the check passed on the main thread) {"5":[255,128,128],"5.5":[191,128,191],"5.99":[129,128,254]}
FAIL  [worker] visibility: an expression of the global state hides a hillshade layer, whose raster-dem source requests no tiles until the state shows it (#998) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) {"hidden":0,"shown":true}
FAIL  [worker] attribution: a source whose layers a visibility expression of the global state hides is not named, and is named while the state shows them (#1032) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) [false,true,false]
FAIL  [worker] paint transitions: update() moves a background colour over the style's transition, idle waits for its end, and a duration of 0 is at once (#960) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) {"start":0,"middle":132,"idleInMiddle":false,"took":true,"end":255,"instant":0}
FAIL  [worker] colorScheme sets the global state property color-scheme: a background and an icon template change with no request, and globalState of the same name wins (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) {"light":"#f00 #0f0","dark":"#00f #ff0","requests":0,"forced":"#f00 #0f0","back":"#00f #ff0"}
FAIL  [worker] getResolvedDescription: the style that a URL or a {light, dark} pair gave, the global state in effect, a copy at each call (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) {"early":true,"url":["url","bg-url","#00f",2,"light"],"copy":true,"light":["light","light"],"dark":["dark","dark","#f00","dark"]}
FAIL  [worker] a new style drops the stale tiles that are not on screen, so that a zoom out after a change of the scheme of style: {light, dark} draws no tile of the style before (#550) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) {"dropped":true,"colour":"#00f"}
FAIL  [worker] style: {light, dark}: a change of colorScheme keeps the old style in its old scheme (class, state, global state) until the other style is applied, and a second change before it arrives ends in the right state (#4113) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) {"waiting":["#fff light light light"],"back":["#fff",false,"light","light"],"arrived":true,"end":[true,"dark","dark"]}
FAIL  [worker] after a new style, the canvas at state.idle shows the new style: no pixel differs from the canvas 1 s later (#555) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check failed on the main thread) {"used":"main","out":[135000,135000,135000,135000,135000,135000]}
FAIL  [worker] the first drawImage of the canvas of a new map gives the map, at state.idle and 300 ms later (#965) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before" (and 3 more); the check failed on the main thread) ["255,0,255,255","renderer main","255,0,255,255","renderer main","0,0,0,0","renderer main","0,0,0,0","renderer main"]
FAIL  [worker] patch keeps the other fields, undefined removes a field, and description is the last description (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) {"first":true,"kept":["crosshair",10,2,10,2,"crosshair"],"removed":[false,false,2,22,""],"style":"[map-jr-gl] E57 patch(): the description has no \"style\". Do not set \"style\" to undefined.","styleKept":true,"pitch":[180,1,60],"elevation":[10000,0]}
FAIL  [worker] null in every optional field draws the same map as a description without those keys, and warns nothing (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before" (and 2 more); the check failed on the main thread) {"same":true,"a":{"style":"{\"version\":8,\"sources\":{\"omt\":{\"type\":\"vector\",\"tiles\":[\"http://localhost:8080/tiles/{z}/{x}/{y}.pbf\"],\"minzoom\":0,\"maxzoom\":14,\"attribution\":\"<a href=\\\"https://openfreemap.org\\\" target=\\\"_blank\\\">OpenFreeMap</a> <a href=\\\"https://www.openmaptiles.org/\\\" target=\\\"_blank\\\">&copy; OpenMapTiles</a> Data from <a href=\\\"https://www.openstreetmap.org/copyright\\\" target=\\\"_blank\\\">OpenStreetMap</a>\"},\"dem\":{\"type\":\"raster-dem\",\"tiles\":[\"https://tiles.mapterhorn.com/{z}/{x}/{y}.webp\"],\"encoding\":\"terrarium\",\"tileSize\":512,\"maxzoom\":12}},\"layers\":[{\"id\":\"background\",\"type\":\"background\",\"paint\":{\"background-color\":\"#f4f1ea\"}},{\"id\":\"landcover\",\"type\":\"fill\",\"source\":\"omt\",\"source-layer\":\"landcover\",\"metadata\":{\"map-jr:first-view\":{\"minSize\":4,\"simplify\":1.5}},\"paint\":{\"fill-color\":[\"match\",[\"get\",\"class\"],\"wood\",\"#cfe3c2\",\"grass\",\"#dcebcf\",\"sand\",\"#f3e9c6\",\"ice\",\"#fff\",\"wetland\",\"#d5e6dc\",\"#e6eedd\"],\"fill-opacity\":0.7}},{\"id\":\"landuse\",\"type\":\"fill\",\"source\":\"omt\",\"source-layer\":\"landuse\",\"paint\":{\"fill-color\":[\"match\",[\"get\",\"class\"],[\"hospital\",\"school\",\"university\",\"college\"],\"#efe6da\",[\"industrial\",\"railway\"],\"#e9e5e1\",\"cemetery\",\"#d9e6d0\",[\"commercial\",\"retail\"],\"#f3e9e4\",\"#eeeae2\"]}},{\"id\":\"park\",\"type\":\"fill\",\"source\":\"omt\",\"source-layer\":\"park\",\"paint\":{\"fill-color\":\"#cfe6c3\",\"fill-opacity\":0.8}},{\"id\":\"water\",\"type\":\"fill\",\"source\":\"omt\",\"source-layer\":\"water\",\"paint\":{\"fill-color\":\"#a9cfe8\"}},{\"id\":\"waterway\",\"type\":\"line\",\"source\":\"omt\",\"source-layer\":\"waterway\",\"paint\":{\"line-color\":\"#a9cfe8\",\"line-width\":[\"interpolate\",[\"linear\"],[\"zoom\"],8,0.5,14,2,18,8]}},{\"id\":\"aeroway\",\"type\":\"line\",\"source\":\"omt\",\"source-layer\":\"aeroway\",\"minzoom\":11,\"filter\":[\"==\
FAIL  [worker] patch merges data by key, null removes a source, and layers is replaced whole (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) {"both":[["a","b"],true,true],"removed":[["b"],false,true,false,true],"same":[["b"],false,true],"nulls":[["b"],false,false,""]}
FAIL  [worker] patch merges images by key, and null removes an image (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) {"start":[["a"],[true,false]],"added":[["a","b"],[true,true]],"replaced":[["a","b"],true,[true,true]],"removed":[["b"],[false,true]]}
FAIL  [worker] mistakes have a message: a container that is not there (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before" (and 3 more); the check passed on the main thread) {"noId":"[map-jr-gl] E10065 createMap(): no element with the id \"nope\".","isNull":"[map-jr-gl] E65 createMap(): the container is null. In a framework, make the map after the element is mounted.","left":0,"hook":"[map-jr-gl] E63 Style /no-such-style.json: HTTP 404","loggedWithHook":0,"styleInfo":"[{}]","sourceInfo":"[{\"sourceId\":\"broken\"}]","tileErrors":5,"tileSource":"v","logged":"[map-jr-gl] E63 Style /no-such-style.json: HTTP 404"}
FAIL  [worker] a PMTiles archive on a server that ignores Range gives the error E277 to onError, not a TypeError (#2863) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) {"noRange":[{"message":"[map-jr-gl] E2106 The source \"pm\": E277 https://map-jr.org/e/277 url=\"http://localhost:8080/t2863/a.pmtiles?worker\" megabytes=70","sourceId":"pm"}],"ranges":["bytes=0-16383","bytes=132-231"],"errors":[]}
FAIL  [worker] two maps with one extend object both load its source (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before" (and 1 more); the check passed on the main thread) {"idles":[true,true],"drawn":[1,1]}
FAIL  [worker] a part of the worker that failed to load once loads again, so that a later query finds features (#2950) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check failed on the main thread) {"queryPartTries":[],"afterFailedPart":[1,1]}
FAIL  [worker] queryFeatures and querySource give a GeoJSON feature without an id one time when several tiles hold it (#606) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before" (and 1 more); the check passed on the main thread) {"points":[3,3,3,3,3],"keys":true,"square":[1,1,1,1,1]}
FAIL  [worker] queryFeatures and querySource give the string id of a GeoJSON feature and the number for a string of digits, and setFeatureState takes a string id (#528) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) {"square":["\"square-a\"","\"square-a\"","\"square-a\"","\"square-a\""],"places":["\"louvre\",12","\"louvre\",12"],"colour":"red","state":{"on":true},"digits":"true","digitsRemoved":"none"}
FAIL  [worker] queryFeatures and state.hover find a heatmap feature within heatmap-radius, from a property (#4770) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) {"heatQuery":{"at":"heat:1","near":"heat:1","far":""},"heatHover":"hover","heatLeft":"none"}
FAIL  [worker] a GeoJSON line with longitudes past 180° is drawn past the antimeridian (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) 1
FAIL  [worker] a source and a layer with the id "__proto__", "constructor" or "toString" are drawn, and ["has", "constructor"] is false for a feature without it (#3577) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) {"west":"0,0,255","east":"0,255,0","found":"__proto__/__proto__","errors":[]}
FAIL  [worker] fitMaxZoom limits the fit in initialView, moveTo and fitBounds (#1147) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) {"initial":4,"initialOld":20.423421665644398,"moved":5,"fitted":6,"movedOld":22,"padded":0,"warned":["[map-jr-gl] E1147 initialView: \"padding\" is not an option of a fit, so it has no effect. For the fit of \"bounds\", write \"fitPadding\". \"padding\" of the description applies to the map for good.","[map-jr-gl] E1147 initialView: \"maxZoom\" is not an option of a fit, so it has no effect. For the fit of \"bounds\", write \"fitMaxZoom\". \"maxZoom\" of the description applies to the map for good.","[map-jr-gl] E1147 moveTo(): \"maxZoom\" is not an option of a fit, so it has no effect. For the fit of \"bounds\", write \"fitMaxZoom\". \"maxZoom\" of the description applies to the map for good.","[map-jr-gl] E1147 fitBounds(): \"padding\" is not an option of a fit, so it has no effect. For the fit of \"bounds\", write \"fitPadding\". \"padding\" of the description applies to the map for good."]}
FAIL  [worker] initialView with bounds and fitPadding fits the box, and state.view.bounds is the visible box (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) {"center":[0,0],"zoom":2.491853096329674,"bearing":0,"pitch":0,"roll":0,"bounds":[[-12.500000000000028,-9.333445001916129],[12.5,9.33344500191615]]}
FAIL  [worker] initialView, moveTo and view take roll, state.view.roll follows it, and the map turns with it (#1708) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) {"first":30,"east":{"x":198.5344459416958,"y":18.11111111111132},"eased":-40,"viewed":90,"up":{"x":100,"y":-38.777777777777374},"easeEvents":"rollstart,rollend"}
FAIL  [worker] extend.sources gets features from data, and a partial owned view that the map reported is not applied again (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) {"before":0,"after":1,"jumps":0}
FAIL  [worker] setFeatureState of the host: queryFeatures reads the state, the fill draws it, and a new style keeps it (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) {"set":{"state":{"on":true,"n":1},"colour":"red"},"restyled":{"state":{"on":true,"n":1},"colour":"red"},"removed":{"state":{"n":1},"colour":"blue"},"after":"none"}
FAIL  [worker] animations, a live source and follow: a paint loop changes the color with no tile work, a live point glides, the camera follows it while the map is idle, and moveTo ends the follow (#1870) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) {"before":[255,0,0],"after":[0,0,255],"tiles":[],"start":54,"mid1":84.5,"mid2":109,"end":145,"lng1":4.325333333333333,"lng2":1.1093333333333248,"idleWhile":true,"shot":1.0346666666666806,"follow":99.5,"lng3":-8,"endedBefore":0,"ended":1,"lng4":20}
FAIL  [worker] a map that follows a live point with a loop stays idle while new positions come (#1870) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) {"notIdle":0,"moved":0.0011852499999776}
FAIL  [worker] a live point fed at 1 Hz with speed, heading and extrapolate is within 1 m of its true position at each frame, follow keeps it at the center, and a wrong extrapolate or a speed without heading warns (#4363) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) {"frames":301,"most":0.01,"centre":[0,204,0],"wrong":true,"half":true,"car":false}
FAIL  [worker] follow with duration and zoom eases from 200 km to a moving point with no jump and then holds it at that zoom (#4586) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before" (and 1 more); the check passed on the main thread) {"start":204.7,"frames":118,"longest":4.4,"held":84,"most":0.4,"zoom":8,"ended":0,"flown":{"way":205.6,"longest":9.6,"end":0}}
FAIL  [worker] a follow of a point that comes into the data during the move reaches it with no jump (#4586) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) {"fastest":0.45,"step":{"km":7.2,"ms":16},"longest":7.5,"end":0,"frames":121}
FAIL  [worker] a scaled icon moves by fractions of a pixel while the camera follows a live point, and stands at whole pixels when the point stops (#4565) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) {"moved":18.75,"fractions":8,"xs":[143.32,141.98,140,138,135.56,133.3,131,128.99,127.02,127,126,124.57],"still":"0.35","rest":"0.35"}
FAIL  [worker] the camera report gives the time of its frame by the clock that the page and a worker share, so a follow of a live point is within 1 m when their performance.timeOrigin disagree by 0.8 s (#4492) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) {"frames":150,"most":0.01}
FAIL  [worker] a live point whose positions reach the engine 500 ms late is within 1 m of its true position (#4473) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) {"frames":180,"most":0.01}
FAIL  [worker] queryFeatures finds the points of a live source with their properties of now (#4358) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) {"hit":["one"],"miss":[],"layers":["two","one","tiled"],"filter":["two"],"geometry":"Point","box":["two","one"],"renamed":["renamed"],"clicked":[["renamed"]]}
FAIL  [worker] a mousedown listener has the features under the press, and preventDefault() on a feature keeps the map from panning (#4874) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) {"free":9.0179443359375,"held":0,"beside":9.00869754789673,"seen":[{"type":"mousedown","names":["dot"]},{"type":"mousedown","names":["dot"]},{"type":"mousedown","names":[]}]}
FAIL  [worker] with 3D terrain a live point stands on the ground, as a circle of a tile does (#4359) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before" (and 2 more); the check passed on the main thread) {"flat":{"red":199.5,"green":199.5,"height":400},"step":{"red":199.5,"green":199.5,"height":400},"ridge":{"red":null,"green":null,"height":400}}
FAIL  [worker] with 3D terrain the trail of a live point is drawn on the ground up to the point, as a line of a tile is (#4451) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) {"red":[265,178,253],"green":[253,182,253],"blue":[52,174,181],"k":1}
FAIL  [worker] a live source with heightMode draws its trail at the third coordinate of its positions (#4694) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) {"red":[315,122,195],"green":[373,200,287]}
FAIL  [worker] follow puts a point of a source with heightMode at the center of the screen, and its end moves nothing (#4694) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) {"followed":[299.5,199.5],"after":[299.5,199.5],"zoom":13.64}
FAIL  [worker] follow over 3D terrain puts a point of a source with heightMode at the center, its end moves nothing, and a point below the ground does not put the camera into it (#4710) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before" (and 2 more); the check passed on the main thread) {"absolute":{"followed":[299.5,199.5],"after":[299.5,199.5],"later":[299.5,199.5],"height":1400,"landed":1000},"ground":{"followed":[299.5,199.5],"after":[299.5,199.5],"later":[299.5,199.5],"height":1400,"landed":1000},"below":{"followed":null,"after":null,"later":null,"height":970,"landed":1000}}
FAIL  [worker] a finished block of a trail with heights keeps the top of a straight climb (#4694) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) {"r":60,"g":182}
FAIL  [worker] a symbol of a live source is lifted by symbol-height-offset (#4694) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) {"red":[256,114,129],"green":[256,192,207]}
FAIL  [worker] with 3D terrain a trail with line-translate larger than a quarter of a tile is drawn across the border of the ground tiles (#4496) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) {"r":265,"g":278,"gx":171}
FAIL  [worker] a symbol layer draws the icon and the text of a live point, both glide, icon-rotate turns the short way, and text that uses placement gets E4357 (#4357) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) {"still":{"green":365,"x":93.6,"y":93.5,"blue":128},"mid":{"green":364,"x":142,"y":87.6,"blue":125},"end":{"green":364,"x":186.4,"y":90.1,"blue":130},"placed":{"green":365,"x":192.3,"y":100.3,"blue":0},"e4357":true}
FAIL  [worker] queryFeatures and onClick find a live point where a symbol layer draws its icon now, with its current properties (#4472) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) {"hit":["liveArrow:one"],"edge":["liveArrow:one"],"miss":[],"byLayer":["liveArrow:one"],"geometry":"Point","movedOld":[],"moved":["liveArrow:two"],"clicked":[["liveArrow:two"]]}
FAIL  [worker] the missing image of a live icon is asked for with styleimagemissing, and the icon is drawn when it arrives (#4357) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) {"asked":["late-4357"],"green":576}
FAIL  [worker] an icon of a live point whose image is an SVG template fills its slot from the property or from params, and a new value changes its color (#4585) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before" (and 1 more); the check passed on the main thread) {"slot":{"green":{"green":448,"blue":0},"found":1,"blue":{"green":0,"blue":448}},"params":{"green":{"green":448,"blue":0},"found":1,"blue":{"green":0,"blue":448}}}
FAIL  [worker] icon-allow-overlap and icon-ignore-placement set to false on a layer of a live source warn once each (E14357), and not without "live" (#4357) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) {"none":0,"live":["[map-jr-gl] E14357 the symbol layer \"liveCollision\": \"icon-allow-overlap\" has no effect, because the layer draws a source with the option \"live\", whose icons are drawn without collision. Remove \"icon-allow-overlap\" from the layer, or use a source without \"live\" for this layer if its icons must avoid other symbols.","[map-jr-gl] E14357 the symbol layer \"liveCollision\": \"icon-ignore-placement\" has no effect, because the layer draws a source with the option \"live\", whose icons are drawn without collision. Remove \"icon-ignore-placement\" from the layer, or use a source without \"live\" for this layer if its icons must avoid other symbols."],"tiled":0}
FAIL  [worker] a live trail ends at the gliding point with no gap and nothing ahead of it in each sampled frame (#4361) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before" (and 17 more); the check passed on the main thread) {"frames":353,"bad":[]}
FAIL  [worker] toBlob right after a new style URL shows the new style, also when the style comes 600 ms later, and a camera move during an equal style keeps idle (#1167) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before" (and 3 more); the check passed on the main thread) ["blue","blue","blue","idle"]
FAIL  [worker] update() with the same style URL asks for it again after a failed load and sends no request after a loaded one (#2949) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) {"sameUrl":{"errors":1,"loaded":true},"styleHits2949":{"http://localhost:8080/test-style-2949/ok.json":1,"http://localhost:8080/test-style-2949/flaky.json":2}}
FAIL  [worker] a key of data with no source makes a GeoJSON source, also as a new key and after a new style; a removed key removes it, and a key of a source of another type is an error (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) {"first":1,"added":1,"restyled":[1,1],"removed":true,"errors":["[map-jr-gl] E487 data: the source \"omt\" has the type \"vector\", and only a GeoJSON source takes data. Use another key in \"data\", or another id for the source."],"said":["[map-jr-gl] E2 the layer \"b-fill\" uses the source \"b\", which the map does not have. A key of \"data\" makes a source only while it is in \"data\": keep \"b\" in \"data\", or remove the layer."]}
FAIL  [worker] an unknown paint or layout property warns once for each layer and property with the nearest name in the development build (#1139) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) ["[map-jr-gl] E1139 the circle layer \"p-circle\", paint property \"circle-colour\": a layer of this type has no such property in the style specification, so the map ignores it. Write \"circle-color\".","[map-jr-gl] E1139 the line layer \"p-line\", layout property \"line-capp\": a layer of this type has no such property in the style specification, so the map ignores it. Write \"line-cap\"."]
FAIL  [worker] a line-width of -1 and an unknown line-cap in the description warn once each in the development build (#3830) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) ["[map-jr-gl] E3830 the layer \"p-line\", paint.line-width: -1 is less than the minimum value 0. The style specification does not allow this, so the map draws what it can. Correct it as the style specification requires.","[map-jr-gl] E3830 the layer \"p-line\", layout.line-cap: expected one of [butt, round, square], \"foo\" found. The style specification does not allow this, so the map draws what it can. Correct it as the style specification requires."]
FAIL  [worker] update() that makes the source of a fill layer with a source-layer a raster source warns once in the development build (#4771) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) ["[map-jr-gl] E3830 the layer \"w\": layer \"w\" requires a vector source. The style specification does not allow this, so the map draws what it can. Correct it as the style specification requires."]
FAIL  [worker] a layer that update() adds as an edit warns for its unknown property and zoom curve before the next idle, once each, in the development build (#1684) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) {"before":["[map-jr-gl] E1057 the layer \"p-dot\", paint property \"circle-radius\": \"zoom\" expression may only be used as input to a top-level \"step\" or \"interpolate\" expression. The map draws it, but MapLibre GL JS rejects the style. Write [\"zoom\"] only as the input of one [\"step\", [\"zoom\"], ...] or [\"interpolate\", ..., [\"zoom\"], ...] at the top of the expression (or as the result of a top-level \"let\", or as one argument of a top-level \"coalesce\"), and put the other parts in its outputs.","[map-jr-gl] E1139 the circle layer \"p-dot\", paint property \"circle-colr\": a layer of this type has no such property in the style specification, so the map ignores it. Write \"circle-color\"."],"all":["[map-jr-gl] E1057 the layer \"p-dot\", paint property \"circle-radius\": \"zoom\" expression may only be used as input to a top-level \"step\" or \"interpolate\" expression. The map draws it, but MapLibre GL JS rejects the style. Write [\"zoom\"] only as the input of one [\"step\", [\"zoom\"], ...] or [\"interpolate\", ..., [\"zoom\"], ...] at the top of the expression (or as the result of a top-level \"let\", or as one argument of a top-level \"coalesce\"), and put the other parts in its outputs.","[map-jr-gl] E1139 the circle layer \"p-dot\", paint property \"circle-colr\": a layer of this type has no such property in the style specification, so the map ignores it. Write \"circle-color\"."]}
FAIL  [worker] update() with an edited style object warns for a zoom curve, and a layer with a before that names no layer warns, in the development build (#1765, #1766) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) {"curve":1,"before":["[map-jr-gl] E5 layers: the layer \"added\" has before: \"nope\", but the style has no layer \"nope\", so the layer goes on top. Write the id of a layer of the style."]}
FAIL  [worker] a layer with a before that names a later layer of the same list warns once in update() and is placed as in createMap, in the development build (#2354) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before" (and 1 more); the check passed on the main thread) {"created":1,"updated":1,"order1":"bg,first,later","order2":"bg,first,later"}
FAIL  [worker] update() that changes only extend or images sets state.idle to false and then to true again (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) {"extendBusy":true,"extendIdle":true,"imagesIdle":true,"sameFree":true}
FAIL  [worker] a change of extend alone edits the map: no new style request, and a layer added through host._map stays (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) {"paint":"#0f0","hidden":"none","added":true,"hits":1,"removed":true,"app":true,"restyles":0,"requests":0}
FAIL  [worker] extend edits keep the description, work for two maps with one extend object and give back a style source (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before" (and 2 more); the check passed on the main thread) {"back":"#f00","description":"#f00","second":"#0f0","styleSource":"vector"}
FAIL  [worker] update() with a changed source (tiles, the url of a TileJSON, an option of a contour source, the data of a GeoJSON source) replaces it in place: no style.load, and the map shows the new tiles and values (#4741) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) {"before":{"v":13,"u":13,"eles":"250,300"},"after":{"v":13,"u":13,"eles":"450,500,550,600","n":"2"},"loads":0,"tiles2":6,"url2":6}
FAIL  [worker] the space of an icon from a buffer has icon-padding added before icon-rotate turns it, as in MapLibre GL JS (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: the worker did not draw or answer within 5 seconds"; the check passed on the main thread) {"left":"1","above":"0"}
FAIL  [worker] an SVG image without a viewBox has the size of its width and height: 40×40 is not cropped, and 9×9 after it is centred on its anchor (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) {"big":"423,462,280,319","small":"438,446,296,304"}
FAIL  [worker] a sweep of the pointer for 1 s asks the engine at most once in a frame, and the hover is the feature at the last position (#694) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) {"queries":41,"frames":85,"on":false,"moves":245,"top":2}
FAIL  [worker] state.hover keeps a fill with no id across a tile edge, and is set at most once more there (#4767) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) 1,1
FAIL  [worker] darkModeSelector: with 'auto' the class of an ancestor sets the scheme of two maps (class, state, global state, style of a pair) in a dark browser, a toggle of the class moves each map, also after a move to another parent and out of a shadow root, 'light' keeps light and warns, an unreadable or too long selector is light and warns, and a removed map stops following (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before" (and 5 more); the check passed on the main thread) {"start":["class dark dark dark","- light light light"],"toggled":["- light light light","class dark dark dark"],"root":"class dark dark dark","rootOff":"- light light light","moved":"- light light light","movedOn":"class dark dark dark","back":"class dark dark dark","shadow":"- light light light","shadowOut":"class dark dark dark","fixed":"- light light light","unreadable":["- light light light","- light light light","- light light light"],"warned":["[map-jr-gl] E13232","[map-jr-gl] E3232 "],"removed":false}
FAIL  [worker] destroy() removes the popups (open or fading out) and the markers of overlay() at once, and does not call onClose (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) {"during":2,"open":false,"marker":false,"popups":0,"closes":0}
FAIL  [worker] the control styles() lists its entries at once, draws a picture of each style that loads after the first idle, and a choice sets the style, keeps the camera, calls onStyleChange once and returns the focus; a style that fails ends its picture at once, and focus that leaves closes the list (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before" (and 1 more); the check passed on the main thread) {"open":"true/true/Streets,Red,Missing,Offline,Page/true,false,false,false,false/true","early":0,"placeholder":"p,p,p,p,p","labelBelow":true,"glass":true,"escape":"true/true","drawn":1990,"pageRule":"-/0px/1","again":0,"pictures":"img,img,-,-,-","fade":"map-jr-styles-in","red":true,"chosen":"true/Red/true/true/true","pressed":"false,true,false,false,false","calls":1,"extraMaps":0,"tabOut":true,"newCallback":"true/Streets/1","twoMaps":"Red/"}
FAIL  [worker] a press of the mouse on an entry of styles() chooses it, and a press on the open button closes the list, when the browser does not focus a pressed button (Safari), and the entries form one column on a tall map and one row on a short map (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before" (and 1 more); the check passed on the main thread) {"260":"shut:row:true/#0f0/#0f0","600":"shut:column:true/#0f0/#0f0"}
FAIL  [worker] preview.style and the default preview.firstView of styles() change the style of the pictures only, preview.firstView false draws the full style, and a style of a URL comes to preview.style with absolute URLs (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before" (and 1 more); the check passed on the main thread) {"count":3,"colors":"rb","seen":"Hidden:1,Blue:1,URL:true","mapColor":"#ff0000","entryColor":"#ff0000","off":"g"}
FAIL  [worker] without preview, a picture of styles() shows the area of the shorter side of the map: a point near a corner of that area is near the corner of the picture (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before" (and 1 more); the check passed on the main thread) {"n":55,"x":5,"y":5}
FAIL  [worker] a picture of styles() that fails warns once with the label and the reason, later pictures draw, a style of addProtocol has a picture, and a preview with center and no zoom warns (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before" (and 1 more); the check passed on the main thread) {"pics":"-,-,-,-,img,img","seconds":20,"labels":"Throws,Number,Missing,Hangs","text":"[map-jr-gl] E1560 https://map-jr.org/e/1560 label=\"Throws\" reason=\"preview.style threw \\\"boom\\\". Fix the function, or return the style unchanged\" | [map-jr-gl] E1560 https://map-jr.org/e/1560 label=\"Number\" reason=\"preview.style returned 42, which is not a style. Change the style in place and return nothing, or return a style object with \\\"version\\\", \\\"sources\\\" and \\\"layers\\\"\" | [map-jr-gl] E1560 https://map-jr.org/e/1560 label=\"Missing\" reason=\"the style /no-such-style-1507.json answered HTTP 404. Check the URL\" | [map-jr-gl] E1560 https://map-jr.org/e/1560 label=\"Hangs\" reason=\"the style hang1507://style did not answer in 20 s. Check the URL\" | [map-jr-gl] E21560 https://map-jr.org/e/21560","half":true}
FAIL  [worker] a failed style request of styles() warns with one prefix, and removing the control while a style request hangs aborts it and removes the hidden box (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) {"before":1,"after":0,"aborted":true,"warning":"[map-jr-gl] E1560 https://map-jr.org/e/1560 label=\"Fails\" reason=\"the request for the style fail1507://x failed (E1163 the request for the Style fail1507://x failed: Failed to fetch). Check the URL and that the server allows it\"","prefixes":1}
FAIL  [worker] removing the control styles() while a picture is drawn removes the hidden map at once (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) {"drawing":true,"after":0}
FAIL  [worker] the pictures of styles() follow a new view of the map after 2 s of idle while the list is closed, and a pan of a few pixels draws nothing (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) {"small":"0/true","early":0,"redrawn":true,"closed":true}
FAIL  [worker] an entry of styles() with a light and a dark form, a pair or a style that reads the global state color-scheme, has a picture of each form, and a choice of a form sets the style and colorScheme and calls onStyleChange and onColorSchemeChange (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) {"names":"Plain,Pair, Light,Pair, Dark,Reads, Light,Reads, Dark","shown":"Plain,Pair,Pair,Reads,Reads","colors":"white,red,blue,green,blue","dark":"true/dark/dark","pressed":"false,false,true,false,false","light":"true/light","calls":"Pair/dark,light","live":"false,false,true,false,false","auto":"auto/0/dark/dark/auto"}
FAIL  [worker] with colorScheme 'auto' and the system in dark, a choice of the dark form of styles() keeps 'auto', the light form sets 'light', and the dark form then sets 'auto' (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) auto,light,auto/light,auto
FAIL  [worker] styles() warns of "colorScheme" on an entry and of "colorScheme" or "colorSchemes" on its options, and not of "colorSchemes" on an entry (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before" (and 3 more); the check passed on the main thread) {"entry":["colorScheme an entry"],"schemes":["colorSchemes styles()"],"scheme":["colorScheme styles()"],"right":[]}
FAIL  [worker] an entry of styles() sets its terrain and global state with its style, the next choice gives back the values of the application, the entry that matches the most fields is current, and its picture shows its global state over that of the application (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) {"start":"1000","flat":"{\"app\":1,\"relief\":true}/null/0100","radar":"{\"app\":1,\"relief\":false}/-/0010","other":"{\"app\":1,\"relief\":true,\"other\":2}/-/0001","plain":"{\"app\":1,\"relief\":true}/-/1000","calls":"Flat,Radar,Other,Plain","byHand":"0100","pictures":"red,red,blue,red"}
FAIL  [worker] an entry of styles() with terrain, global state and a light and a dark form sets them all with the scheme, its other form changes only the scheme, and the next entry gives back the rest (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) {"dark":"{\"app\":1,\"relief\":false}/null/dark/001","light":"{\"app\":1,\"relief\":false}/null/light/010","plain":"{\"app\":1}/-/light/100","calls":"Both,Plain","pictures":"red,green,blue"}
FAIL  [worker] style: {light, dark} uses the style of the resolved scheme (light with no colorScheme), changes it with prefers-color-scheme under 'auto' and keeps a layer of the description and its data (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) {"light":"L,dots","warned":"true,true","dark":"D,dots","data":1,"sameReloads":0,"none":"L,dots"}
FAIL  [worker] clusterExpansionZoom, clusterChildren and clusterLeaves({limit, offset}) answer for a cluster, and reject with a message otherwise; the host has _map and no map (#503) (a map of this check ran on the main thread, not in a worker: the watch moved a worker map, #4549: "[map-jr-gl] E798 Worker rendering unavailable, using the main thread: an engine worker of this page did not draw or answer within 5 seconds before"; the check passed on the main thread) {"id":27,"zoom":15,"children":2,"all":12,"two":2,"point":"Point","ten":10,"errors":["[map-jr-gl] clusterExpansionZoom(): Source \"plain\" has no clusters.","[map-jr-gl] clusterLeaves(): E217 \"nothing\" is not a GeoJSON source of the style.","[map-jr-gl] clusterChildren(): No cluster with the specified id.","[map-jr-gl] clusterLeaves(): E503 the third argument is 2. Pass {limit, offset}, for example clusterLeaves(sourceId, clusterId, {limit: 50, offset: 100})."],"members":[false,true]}
FAIL  [main] sky: space-color reaches under the edge of the globe, and no pixel along the edge is transparent or brighter than both its neighbors (#4305) {"1":{"transparent":0,"dots":0},"2.5":{"transparent":51,"dots":1}}
FAIL  [main] a color and an opacity that read the zoom and the feature blend each along its own curve (#2791) {"line":[204,102,153],"fill":[255,255,255],"circle":[204,102,153]}
FAIL  examples, harness page: the svelte form of each example runs in the stage and reaches idle (#1115) basic:ok reactive:ok/2 markers:ok draggable:ok images:ok terrain:no/2 globe:ok query:ok hover:ok fit:ok/1 back:ok/1 pmtiles:ok styles:ok 
FAIL  a layer that takes over at a zoom: the background never shows on a zoom across it by easeTo (#3098) {"first":"0,0,255","samples":165,"last":13.5,"white":["13.22:255,255,255"]}
FAIL  [worker] a tile with max-age=2 is requested again while it is in view, and the map fires idle after reloads {"vector":6,"raster":6,"idles":2,"idle":true}
FAIL  a raster tile whose reload answers 404 loses its old image, and a tile of a lower zoom stands in (#2124) {"first":"0,0,255","last":"255,0,0"}
FAIL  a pool that waits to end ends at once for a map with another tileWorkers, and a pool that a map with another workerUrl replaced ends at its last removal (#2998) {"n":1,"loaded":[true,true,true,true,true],"first":{"started":1,"ended":0},"reused":{"started":1,"ended":0},"kept":{"started":1,"ended":0},"later":{"started":1,"ended":1},"recount":{"started":2,"ended":1},"replaced":{"started":3,"ended":2}}
FAIL  a circle behind the centre of a pitched map is smaller, and circle-pitch-scale: viewport keeps its size (#567) {"usual":[179,215],"viewport":[182,218]}
FAIL  circle-pitch-alignment: map draws the circle on the map, with either circle-pitch-scale (#567) {"flat":[179,205],"flatViewport":[183,206]}
FAIL  [worker] text-letter-spacing spaces the graphemes of Thai, Devanagari and Hebrew, as in MapLibre GL JS (#4322, #4379) {"thai":{"plain":132,"spaced":199,"want":110,"ok":false},"devanagari":{"plain":42,"spaced":62,"want":20,"ok":true},"hebrew":{"plain":58,"spaced":118,"want":60,"ok":true}}
FAIL  [main] text-letter-spacing spaces the graphemes of Thai, Devanagari and Hebrew, as in MapLibre GL JS (#4322, #4379) {"thai":{"plain":132,"spaced":199,"want":110,"ok":false},"devanagari":{"plain":42,"spaced":62,"want":20,"ok":true},"hebrew":{"plain":58,"spaced":118,"want":60,"ok":true}}
```

### darwin-webkit-interact

```
FAIL  [worker] queryRenderedFeatures read at once has the features of tiles: in a click listener, and on idle {"idle":[4,4],"click":0}
FAIL  [worker] maplibre-compat: load and idle fire while the page calls jumpTo in each frame from the start (#4477) {"still":{"load":40,"idle":40},"moving":{"load":2095,"idle":2095}}
```

### darwin-webkit-rest

```
FAIL  [main] geolocate() draws the dot and the accuracy circle (50 m in px) in the canvas, the camera follows the dot as it glides, moveTo and a drag end the lock, and onFollowEnd of the description is not called (#4364) {"first":{"state":"map-jr-ctrl-geolocate-active","dot":299.5,"dotWidth":13,"circle":26.5,"elements":0},"glide":{"mid":{"lng":10.000767999999994,"dot":299.5},"end":{"lng":10.00200000000001,"dot":299.5},"state":"map-jr-ctrl-geolocate-active","ended":0},"moved":{"state":"map-jr-ctrl-geolocate-background","lng":10.01,"ended":0},"dragged":{"state":"map-jr-ctrl-geolocate-background","lng":10.012682133494849,"dot":null},"after":{"mid":{"lng":10.013061697455242,"dot":null},"end":{"lng":10.013061697455242,"dot":null},"state":"map-jr-ctrl-geolocate-background","ended":0},"off":{"state":"","dot":null,"dotWidth":0,"circle":0}}
```

### linux-chromium-interact

```
(none)
```

### linux-chromium-rest

```
(none)
```

### linux-firefox-interact

```
(none)
```

### linux-firefox-rest

```
FAIL  [worker] a watchFeatures listener that throws is called again, and a listener that throws leaves the next listener its event and is reported as an error {"calls":1,"second":1,"error":"thrown by a listener"}
FAIL  the globe shows no pinholes along the seam between tiles of zoom 2 and zoom 3 (#2558) {"n":2,"at":[[82,162],[717,162]],"gray":465235}
FAIL  [worker] text-letter-spacing spaces the graphemes of Thai, Devanagari and Hebrew, as in MapLibre GL JS (#4322, #4379) {"thai":{"plain":139,"spaced":205,"want":110,"ok":false},"devanagari":{"plain":44,"spaced":64,"want":20,"ok":true},"hebrew":{"plain":61,"spaced":121,"want":60,"ok":true}}
FAIL  [main] text-letter-spacing spaces the graphemes of Thai, Devanagari and Hebrew, as in MapLibre GL JS (#4322, #4379) {"thai":{"plain":139,"spaced":205,"want":110,"ok":false},"devanagari":{"plain":44,"spaced":64,"want":20,"ok":true},"hebrew":{"plain":61,"spaced":121,"want":60,"ok":true}}
```

### linux-webkit-interact

```
FAIL  [main] paint transitions: text-color and fill-extrusion-height move over their transition (#972) {"start":{"max":27,"n":15236},"middle":{"max":82,"n":15988},"end":{"max":186,"n":17300}}
FAIL  [main] the halo of a format section with font-scale 2 is twice as wide as at scale 1, as in MapLibre GL JS (#4028) []
FAIL  [main] the globe: the atmosphere of a sky is drawn under the labels, so a label near the edge of the globe keeps its color (#4097) {"at":[206,128],"n":0,"mean":null,"worst":0,"band":223}
FAIL  [main] queryRenderedFeatures on the globe without pitch finds point text with text-pitch-alignment map where it is drawn, with both renderers (#2012) {"main":{"drawn":[391,182,439,216],"x":[377,450],"y":[175,224]},"worker":{"drawn":[391,182,439,216],"x":[377,450],"y":[175,224]}}
FAIL  [main] an icon with text on a curved line draws the icon at the anchor and the text bent along the line, as MapLibre GL JS does (#1732) {"red":32,"at":[2,-7],"middle":[225,61],"ends":[68,72]}
FAIL  [main] Hebrew text that wraps breaks into the lines of MapLibre GL JS inside "text-max-width", at the same place, with a font of the advances of the glyph file (#1796, #3924) {"hebrewWrapOurs":{"lines":3,"x0":176,"x1":224,"y0":109,"y1":190},"hebrewWrapMl":{"lines":3,"x0":135,"x1":262,"y0":112,"y1":179}}
FAIL  [main] Hebrew text along a line is drawn once, around the same center of the line as in MapLibre GL JS (#1796) {"hebrewLineOurs":{"lines":1,"x0":180,"x1":181,"y0":136,"y1":163},"hebrewLineMl":{"lines":1,"x0":141,"x1":222,"y0":141,"y1":150}}
FAIL  [main] Thai text along a line is drawn once, around the same center of the line as in MapLibre GL JS (#1796) {"thaiLineOurs":{"lines":1,"x0":159,"x1":208,"y0":141,"y1":163},"thaiLineMl":{"lines":1,"x0":117,"x1":247,"y0":141,"y1":159}}
FAIL  [main] Thai text without spaces breaks between words into lines of the same box as in MapLibre GL JS (#1796) {"thaiBreakOurs":{"lines":2,"x0":135,"x1":264,"y0":113,"y1":170},"thaiBreakMl":{"lines":2,"x0":117,"x1":283,"y0":112,"y1":188}}
FAIL  [main] CJK text drawn from a local font in a style with glyphs has the height of MapLibre GL JS, within 1 pixel (#4027) {"cjkOurs":{"lines":1,"x0":189,"x1":210,"y0":110,"y1":199},"cjkMl":{"lines":1,"x0":131,"x1":265,"y0":119,"y1":188}}
FAIL  [worker] paint transitions: text-color and fill-extrusion-height move over their transition (#972) {"start":{"max":27,"n":15236},"middle":{"max":82,"n":15986},"end":{"max":186,"n":17300}}
FAIL  [worker] the halo of a format section with font-scale 2 is twice as wide as at scale 1, as in MapLibre GL JS (#4028) []
FAIL  [worker] the globe: the atmosphere of a sky is drawn under the labels, so a label near the edge of the globe keeps its color (#4097) {"at":[206,128],"n":0,"mean":null,"worst":0,"band":223}
```

### linux-webkit-rest

```
FAIL  [worker] each symbol layer draws its icons and then its text in the order of the layers: the icon of a later layer hides the text of an earlier one, and the text of a later layer is drawn over the icon (#2750) {"below":{"green":0,"magenta":1600},"above":{"green":0,"magenta":1344}}
FAIL  [main] each symbol layer draws its icons and then its text in the order of the layers: the icon of a later layer hides the text of an earlier one, and the text of a later layer is drawn over the icon (#2750) {"below":{"green":0,"magenta":1600},"above":{"green":0,"magenta":1344}}
FAIL  fonts of the description: a font added in update() is fetched and the labels are drawn again with it; a font that does not load is an error with its name and the HTTP status (#1193) {"asked":["/test-fonts/square.ttf","/test-fonts/missing.ttf"],"before":2080,"after":2496,"errors":["[map-jr-gl] E10494 https://map-jr.org/e/10494 font=\"Test Gone Regular\" E1163 https://map-jr.org/e/1163 what=\"font\" url=\"http://localhost:8080/test-fonts/missing.ttf\" reason=\"HTTP 404\""]}
FAIL  scaleFactor 1.5 of the description draws the text 1.5 times as wide and places the labels again, without loading the style again (#4105) {"one":{"width":57,"labels":2},"big":{"width":86,"labels":1},"loads":1}
FAIL  format sections: the text-color of a section is drawn on a label along a line (#2173) {"red":0,"blue":0}
FAIL  the globe shows no pinholes along the seam between tiles of zoom 2 and zoom 3 (#2558) {"n":2,"at":[[82,162],[717,162]],"gray":465234}
FAIL  [worker] text-letter-spacing spaces the graphemes of Thai, Devanagari and Hebrew, as in MapLibre GL JS (#4322, #4379) {"thai":{"plain":-400,"spaced":-400,"want":110,"ok":false},"devanagari":{"plain":-400,"spaced":-400,"want":20,"ok":false},"hebrew":{"plain":-400,"spaced":-400,"want":60,"ok":false}}
FAIL  [main] text-letter-spacing spaces the graphemes of Thai, Devanagari and Hebrew, as in MapLibre GL JS (#4322, #4379) {"thai":{"plain":-400,"spaced":-400,"want":110,"ok":false},"devanagari":{"plain":-400,"spaced":-400,"want":20,"ok":false},"hebrew":{"plain":-400,"spaced":-400,"want":60,"ok":false}}
```

### win32-chromium-interact

```
(none)
```

### win32-chromium-rest

```
FAIL  the script time of a frame with 100,000 icons from buffers is less than 5 times that with 1,000 icons (main thread) {"few":7.477777777791575,"many":54.53571428581407,"ratio":7.29}
```

### win32-firefox-interact

```
FAIL  [main] maplibre-compat: while setNow freezes the time, a raster tile that arrives shows at once as in MapLibre GL JS, and a tile that fades in keeps its opacity until the time moves, on both renderers (#3513) {"ml new":{"frozen":255,"still":255,"later":255,"stillLater":255},"main new":{"frozen":255,"still":255,"later":255,"stillLater":255},"worker new":{"frozen":255,"still":255,"later":255,"stillLater":255},"main fading":{"seen":21,"frozen":22,"still":22,"later":34,"stillLater":34},"worker fading":{"seen":249,"frozen":0,"still":0,"later":13,"stillLater":13}}
```

### win32-firefox-rest

```
(none)
```

### win32-webkit-interact

```
FAIL  [main] compat: with 3D terrain at pitch 75, the center has the height of MapLibre GL JS, read from the elevation tiles of the coarser ground tile there (#4849) {"ml":[144.245,32.991],"jr":[0,0]}
FAIL  [main] compat: with 3D terrain and elevation tiles of 512 pixels at zoom 13, the center has the height of MapLibre GL JS at pitch 0 and 75 (#4856) {"ml":[144.495,144.495],"jr":[0,0]}
```

### win32-webkit-rest

```
FAIL  [worker] geolocate() draws the dot and the accuracy circle (50 m in px) in the canvas, the camera follows the dot as it glides, moveTo and a drag end the lock, and onFollowEnd of the description is not called (#4364) {"first":{"state":"map-jr-ctrl-geolocate-active","dot":299.5,"dotWidth":13,"circle":26.5,"elements":0},"glide":{"mid":{"lng":10.000796000000008,"dot":299.5},"end":{"lng":10.00200000000001,"dot":299.5},"state":"map-jr-ctrl-geolocate-active","ended":0},"moved":{"state":"map-jr-ctrl-geolocate-background","lng":10.01,"ended":0},"dragged":{"state":"map-jr-ctrl-geolocate-background","lng":10.00815515923415,"dot":12.5},"after":{"mid":{"lng":10.00815515923415,"dot":50.5},"end":{"lng":10.00815515923415,"dot":105.5},"state":"map-jr-ctrl-geolocate-background","ended":0},"off":{"state":"","dot":null,"dotWidth":0,"circle":0}}
FAIL  [worker] with 3D terrain a live point stands on the ground, as a circle of a tile does (#4359) {"flat":{"red":199.5,"green":199.5,"height":400},"step":{"red":199.5,"green":199.5,"height":400},"ridge":{"red":9.771428571428572,"green":9.771428571428572,"height":400}}
FAIL  [worker] the test run was completed page.evaluate: Error: Elevation tiles need a browser or decodeImage
FAIL  [main] geolocate() draws the dot and the accuracy circle (50 m in px) in the canvas, the camera follows the dot as it glides, moveTo and a drag end the lock, and onFollowEnd of the description is not called (#4364) {"first":{"state":"map-jr-ctrl-geolocate-active","dot":299.5,"dotWidth":13,"circle":26.5,"elements":0},"glide":{"mid":{"lng":10.000793999999985,"dot":299.5},"end":{"lng":10.00200000000001,"dot":299.5},"state":"map-jr-ctrl-geolocate-active","ended":0},"moved":{"state":"map-jr-ctrl-geolocate-background","lng":10.01,"ended":0},"dragged":{"state":"map-jr-ctrl-geolocate-background","lng":10.0098391275896,"dot":null},"after":{"mid":{"lng":10.00985196256795,"dot":null},"end":{"lng":10.00985196256795,"dot":26.5},"state":"map-jr-ctrl-geolocate-background","ended":0},"off":{"state":"","dot":null,"dotWidth":0,"circle":0}}
FAIL  [main] with 3D terrain a live point stands on the ground, as a circle of a tile does (#4359) {"flat":{"red":199.5,"green":199.5,"height":400},"step":{"red":199.5,"green":199.5,"height":400},"ridge":{"red":9.771428571428572,"green":9.771428571428572,"height":400}}
FAIL  [main] the test run was completed page.evaluate: Error: Elevation tiles need a browser or decodeImage
FAIL  [worker] the engine that takes over from a worker without WebGL starts at the size that the container has now (#4796) {"renderer":"main","resized":false,"width":400,"height":500,"hits":1}
```

