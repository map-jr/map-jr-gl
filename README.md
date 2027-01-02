# Results in browsers

Commit 788020c35a27e109adb235ac1ededdfc17e7ea07, 2027-01-02T21:13Z. The workflow "Browsers" writes this branch.

## Behaviour tests

| System and browser | Pass | Fail |
|---|---|---|
| darwin-firefox-interact | 1764 | 54 |
| darwin-firefox-rest | 1397 | 10 |
| darwin-webkit-interact | 1858 | 1 |
| darwin-webkit-rest | 1407 | 0 |
| linux-chromium-interact | 1946 | 1 |
| linux-chromium-rest | 1501 | 0 |
| linux-firefox-interact | 1855 | 1 |
| linux-firefox-rest | 1407 | 0 |
| linux-webkit-interact | 1758 | 5 |
| linux-webkit-rest | 1354 | 1 |
| win32-chromium-interact | 1947 | 0 |
| win32-chromium-rest | 1501 | 0 |
| win32-firefox-interact | 1855 | 1 |
| win32-firefox-rest | 1407 | 0 |
| win32-webkit-interact | 1675 | 6 |
| win32-webkit-rest | 1353 | 2 |

## Benchmarks

### darwin-chromium (chromium 159.0.8154.6)

darwin 25.6.0 arm64, Apple M2 Pro (Virtual)

GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version) · secure context: yes · screen pixel ratio 1 · map-jr-gl 6.23.1, commit unknown · MapLibre GL JS 6.23.1 · AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/159.0.8154.6 Safari/537.36

Runs of the page: 1 in 9 min.

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 1008 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 102 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 948 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 348 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 68 ms |  | 1 |
| Load to idle | This library, main thread | load event | 348 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 302 ms |  | 1 |
| Load to idle | This library, worker | First frame | 49 ms |  | 1 |
| Load to idle | This library, worker | load event | 302 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 1246 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 32.8 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 25.1 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 62.9 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 88 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 560 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 25.6 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 38.5 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 73.6 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 89 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 535 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 32.7 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 23.5 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 64.8 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 89 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 528 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 27.4 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 29.9 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 76.8 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 93 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 453 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 28.6 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 29.6 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 72.1 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 91 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 390 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 28.5 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 25.9 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 74.4 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 96 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 1208 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 28.0 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 31.4 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 72.8 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 95 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 528 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 36.6 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 23.7 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 53.4 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 84 ms |  | 1 |
| Globe | This library, worker | Load to idle | 536 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 28.0 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 33.0 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 69.1 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 91 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: frames per second | 32.5 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: 90th percentile frame gap | 67.7 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: worst frame gap | 90 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: frames per second | 30.3 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: 90th percentile frame gap | 61.1 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: worst frame gap | 90 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: frames per second | 28.8 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: 90th percentile frame gap | 69.5 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: worst frame gap | 100 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: frames per second | 31.2 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: 90th percentile frame gap | 77.9 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: worst frame gap | 93 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: frames per second | 30.2 fps |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: 90th percentile frame gap | 67.1 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: worst frame gap | 91 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: frames per second | 30.0 fps |  | 1 |
| Dense labels | This library, main thread | Cairo pan: 90th percentile frame gap | 63.2 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: worst frame gap | 79 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: frames per second | 34.2 fps |  | 1 |
| Dense labels | This library, main thread | Cairo turn: 90th percentile frame gap | 57.6 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: worst frame gap | 79 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: frames per second | 33.4 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: 90th percentile frame gap | 57.2 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: worst frame gap | 87 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: frames per second | 29.5 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: 90th percentile frame gap | 69.6 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: worst frame gap | 93 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: frames per second | 31.4 fps |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: 90th percentile frame gap | 67.7 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: worst frame gap | 85 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: frames per second | 20.2 fps |  | 1 |
| Dense labels | This library, worker | Cairo pan: 90th percentile frame gap | 117.3 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: worst frame gap | 156 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: frames per second | 16.4 fps |  | 1 |
| Dense labels | This library, worker | Cairo turn: 90th percentile frame gap | 117.8 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: worst frame gap | 139 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: frames per second | 14.2 fps |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: 90th percentile frame gap | 139.2 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: worst frame gap | 160 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: frames per second | 12.9 fps |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: 90th percentile frame gap | 140.7 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: worst frame gap | 155 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: frames per second | 22.6 fps |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: 90th percentile frame gap | 119.2 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: worst frame gap | 178 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 27.1 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 18.2 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 78.7 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 122 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 26.5 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 27.8 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 90.5 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 147 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 22.5 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 37.1 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 103.7 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 142 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 24.4 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 28.3 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 99.6 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 135 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 21.8 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 37.9 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 104.1 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 133 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 22.0 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 33.4 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 106.6 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 153 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 17.4 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 63.4 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 109.3 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 125 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 17.5 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 42.3 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 126.4 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 154 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 14.7 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 82.5 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 137.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 151 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 15.1 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 60.3 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 113.6 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 156 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 15.4 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 69.1 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 127.8 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 162 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 18.9 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 23.7 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 140.0 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 160 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 15.9 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 69.5 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 111.8 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 117 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 22.0 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 44.9 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 92.1 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 116 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 16.5 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 51.5 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 109.4 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 136 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 19.7 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 44.3 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 103.3 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 161 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 16.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 55.2 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 113.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 161 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 23.4 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 24.7 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 96.7 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 157 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 18.4 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 48.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 104.7 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 136 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 14.4 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 67.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 107.9 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 155 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 16.2 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 58.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 124.4 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 153 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 16.0 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 44.7 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 143.3 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 157 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 15.1 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 67.9 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 122.3 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 169 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 24.6 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 21.2 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 112.3 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 149 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 18.0 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 37.6 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 117.3 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 160 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 20.5 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 38.1 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 108.5 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 130 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 16.0 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 58.6 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 114.2 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 161 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 19.3 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 31.8 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 116.8 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 124 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 20.5 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 47.1 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 88.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 139 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 18.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 41.6 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 120.8 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 153 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 17.3 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 64.4 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 102.9 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 113 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 19.3 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 35.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 118.7 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 160 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 15.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 70.3 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 137.8 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 149 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 15.5 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 49.6 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 146.4 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 169 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 14.4 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 59.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 139.8 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 212 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 16.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 49.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 126.3 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 154 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 24 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 19.4 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 104.1 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 155 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 2 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 19.8 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 104.8 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 144 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 1 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 16.0 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 124.2 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 163 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 209 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 4.9 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 279.8 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 320 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 1 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 18.9 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 122.4 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 152 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 1 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 18.7 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 130.4 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 155 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 329 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Rate of updates: pictures with new data per second (not dropped frames) | 34.9 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 38.3 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 152 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 3 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 181 ms |  | 1 |
| GeoJSON setData | This library, main thread | Rate of updates: pictures with new data per second (not dropped frames) | 15.4 /s |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 17.1 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 158 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 1 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 107 ms |  | 1 |
| GeoJSON setData | This library, worker | Rate of updates: pictures with new data per second (not dropped frames) | 14.2 /s |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 15.8 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 134 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 61 ms |  | 1 |
| Live trails | This library, main thread | With trails: time of a frame (frameMs of the stats event) | 9.8 ms |  | 1 |
| Live trails | This library, main thread | With trails: worst frame gap in the 400 ms after a new position | 167 ms |  | 1 |
| Live trails | This library, main thread | Without trails: time of a frame (frameMs of the stats event) | 3.9 ms |  | 1 |
| Live trails | This library, main thread | Without trails: worst frame gap in the 400 ms after a new position | 155 ms |  | 1 |
| Live trails | This library, worker | With trails: time of a frame (frameMs of the stats event) | 5.0 ms |  | 1 |
| Live trails | This library, worker | With trails: worst frame gap in the 400 ms after a new position | 151 ms |  | 1 |
| Live trails | This library, worker | Without trails: time of a frame (frameMs of the stats event) | 1.6 ms |  | 1 |
| Live trails | This library, worker | Without trails: worst frame gap in the 400 ms after a new position | 153 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 4376 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 396 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 1730 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 185 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 4933 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 0.4 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 366 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 1569 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 28 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 5600 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 0.3 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 310 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 1706 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 13 ms |  | 1 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 755 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 25954 ms |  | 1 |
| Images | MapLibre GL JS | Frames per second during the updates | 19.3 fps |  | 1 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 165 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 0.9 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 33 ms |  | 1 |
| Images | This library, main thread | addImage and the icon layer: to idle | 363 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 24662 ms |  | 1 |
| Images | This library, main thread | Frames per second during the updates | 20.3 fps |  | 1 |
| Images | This library, main thread | Worst frame gap during the updates | 159 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 1.9 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 18 ms |  | 1 |
| Images | This library, worker | addImage and the icon layer: to idle | 468 ms |  | 1 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 30783 ms |  | 1 |
| Images | This library, worker | Frames per second during the updates | 16.0 fps |  | 1 |
| Images | This library, worker | Worst frame gap during the updates | 166 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 1.1 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 36 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 475 ms |  | 1 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 14.0 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -3 |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 845 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 20.0 fps |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 170 ms |  | 1 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 292 ms |  | 1 |
| Lifecycle | This library, main thread | remove(), median of 8 | 60.3 ms |  | 1 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 |  | 1 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 479 ms |  | 1 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 27.0 fps |  | 1 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 145 ms |  | 1 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 389 ms |  | 1 |
| Lifecycle | This library, worker | remove(), median of 8 | 0.3 ms |  | 1 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -3 |  | 1 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 538 ms |  | 1 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 17.3 fps |  | 1 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 158 ms |  | 1 |
| Cold start | MapLibre GL JS | First tile request | 473 ms | 452–525 | 5 |
| Cold start | MapLibre GL JS | First frame | 357 ms | 340–409 | 5 |
| Cold start | MapLibre GL JS | Idle | 1100 ms | 990–1126 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 7 | 7–7 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, main thread | First tile request | 491 ms | 471–502 | 5 |
| Cold start | This library, main thread | First frame | 505 ms | 483–513 | 5 |
| Cold start | This library, main thread | Idle | 941 ms | 923–1042 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 26 | 26–26 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, worker | First tile request | 479 ms | 445–494 | 5 |
| Cold start | This library, worker | First frame | 490 ms | 458–504 | 5 |
| Cold start | This library, worker | Idle | 929 ms | 864–949 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 17 | 17–17 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
### darwin-firefox (firefox 159.0)

darwin 25.6.0 arm64, Apple M1 (Virtual)

GPU: Apple M1, or similar · secure context: yes · screen pixel ratio 1 · map-jr-gl 6.23.1, commit unknown · MapLibre GL JS 6.23.1 · Gecko/20100101 Firefox/159.0

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 5106 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 238 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 2661 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 8244 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 278 ms |  | 1 |
| Load to idle | This library, main thread | load event | 8244 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 6574 ms |  | 1 |
| Load to idle | This library, worker | First frame | 1046 ms |  | 1 |
| Load to idle | This library, worker | load event | 6574 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 27985 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 0.3 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 635.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 17293.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 17293 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 18023 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 1.3 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 178.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 2358.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 2358 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 16092 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 8.8 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 114.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 114.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 114 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 5382 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 2.5 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 389.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 788.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 788 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 3659 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 2.4 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 410.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 1001.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 1001 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 3158 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 0.0 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | n/a ms |  | 0 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | n/a ms |  | 0 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | n/a ms |  | 0 |
| Globe | MapLibre GL JS | Load to idle | 17181 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 0.4 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 1903.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 3451.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 3451 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 4784 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 0.8 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 1205.0 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 1390.0 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 1390 ms |  | 1 |
| Globe | This library, worker | Load to idle | 4875 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 2.2 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 232.0 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 1017.0 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 1017 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: frames per second | 3.6 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: 90th percentile frame gap | 569.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: worst frame gap | 569 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: frames per second | 3.6 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: 90th percentile frame gap | 563.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: worst frame gap | 563 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: frames per second | 7.1 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: 90th percentile frame gap | 230.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: worst frame gap | 248 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: frames per second | 3.2 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: 90th percentile frame gap | 615.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: worst frame gap | 615 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: frames per second | 5.8 fps |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: 90th percentile frame gap | 413.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: worst frame gap | 532 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: frames per second | 1.3 fps |  | 1 |
| Dense labels | This library, main thread | Cairo pan: 90th percentile frame gap | 1521.0 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: worst frame gap | 1521 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: frames per second | 2.9 fps |  | 1 |
| Dense labels | This library, main thread | Cairo turn: 90th percentile frame gap | 577.0 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: worst frame gap | 577 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: frames per second | 3.5 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: 90th percentile frame gap | 516.0 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: worst frame gap | 516 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: frames per second | 2.4 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: 90th percentile frame gap | 921.0 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: worst frame gap | 921 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: frames per second | 3.8 fps |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: 90th percentile frame gap | 308.0 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: worst frame gap | 1301 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: frames per second | 3.1 fps |  | 1 |
| Dense labels | This library, worker | Cairo pan: 90th percentile frame gap | 865.0 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: worst frame gap | 865 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: frames per second | 3.0 fps |  | 1 |
| Dense labels | This library, worker | Cairo turn: 90th percentile frame gap | 795.0 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: worst frame gap | 795 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: frames per second | 2.5 fps |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: 90th percentile frame gap | 860.0 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: worst frame gap | 860 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: frames per second | 2.8 fps |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: 90th percentile frame gap | 913.0 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: worst frame gap | 913 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: frames per second | 3.7 fps |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: 90th percentile frame gap | 1025.0 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: worst frame gap | 1025 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 2.2 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 473.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 651.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 651 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 2.1 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 437.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 1019.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 1019 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 1.7 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 548.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 653.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 653 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 2.9 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 361.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 546.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 546 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 2.0 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 417.5 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 1112.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 1112 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 2.0 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 449.0 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 1037.0 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 1037 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 1.1 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 911.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 1243.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 1243 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 0.7 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 1443.5 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 2098.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 2098 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 0.0 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | n/a ms |  | 0 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | n/a ms |  | 0 |
| Camera | This library, worker | Static repaint: worst frame gap | n/a ms |  | 0 |
| Camera | This library, worker | Pan: frames per second | 2.0 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 566.0 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 946.0 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 946 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 0.0 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | n/a ms |  | 0 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | n/a ms |  | 0 |
| Camera | This library, worker | Rotation: worst frame gap | n/a ms |  | 0 |
| Camera | This library, worker | Zoom: frames per second | 1.7 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 581.5 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 946.0 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 946 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 1.1 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 590.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 1632.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 1632 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 1.5 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 549.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 934.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 934 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 1.4 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 726.5 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 759.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 759 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 1.4 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 668.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 785.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 785 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 1.6 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 816.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 899.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 899 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 0.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 1121.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 1398.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 1398 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 0.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 1286.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 1736.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 1736 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 1.1 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 901.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 909.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 909 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 0.0 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 47.6 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 21.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 21.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 21 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 0.0 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 1.5 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 661.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 992.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 992 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 0.8 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 1295.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 1864.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 1864 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 1.1 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 727.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 1269.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 1269 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 0.7 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 1453.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 1906.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 1906 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 0.8 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 1270.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 2097.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 2097 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 1.3 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 1124.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 1254.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 1254 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 0.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 1552.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 1907.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 1907 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 0.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 0.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 0.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 0.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 0.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 0.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 123 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 3.3 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 500.0 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 523 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 5 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 2.5 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 1006.0 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 1006 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 3 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 2.3 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 931.0 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 931 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 602 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 3.4 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 492.0 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 517 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 4 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 2.6 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 697.0 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 697 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 2 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 2.4 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 927.0 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 927 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 1922 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Rate of updates: pictures with new data per second (not dropped frames) | 2.3 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 4.6 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 650 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 6 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 1547 ms |  | 1 |
| GeoJSON setData | This library, main thread | Rate of updates: pictures with new data per second (not dropped frames) | 1.6 /s |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 4.2 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 1145 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 905 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 2343 ms |  | 1 |
| GeoJSON setData | This library, worker | Rate of updates: pictures with new data per second (not dropped frames) | 0.0 /s |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 54.2 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | n/a ms |  | 0 |
| GeoJSON setData | This library, worker | Last setData to idle | 2365 ms |  | 1 |
| Live trails | This library, main thread | With trails: time of a frame (frameMs of the stats event) | 10.9 ms |  | 1 |
| Live trails | This library, main thread | With trails: worst frame gap in the 400 ms after a new position | 209 ms |  | 1 |
| Live trails | This library, main thread | Without trails: time of a frame (frameMs of the stats event) | 4.4 ms |  | 1 |
| Live trails | This library, main thread | Without trails: worst frame gap in the 400 ms after a new position | 167 ms |  | 1 |
| Live trails | This library, worker | With trails: time of a frame (frameMs of the stats event) | 11.7 ms |  | 1 |
| Live trails | This library, worker | With trails: worst frame gap in the 400 ms after a new position | 195 ms |  | 1 |
| Live trails | This library, worker | Without trails: time of a frame (frameMs of the stats event) | 4.7 ms |  | 1 |
| Live trails | This library, worker | Without trails: worst frame gap in the 400 ms after a new position | 271 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 37167 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 4.0 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 735 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 10427 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 722 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 42388 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 404 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 12143 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 1204 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 2621 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 416 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 949 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 190 ms |  | 1 |

Errors: bench: run 1 of the page did not end within 15 min; the page says: Running 39 of 44, run 1 of 1: Images: MapLibre GL JS
### darwin-webkit (webkit 27.2)

darwin 25.6.0 arm64, Apple M1 (Virtual)

GPU: Apple GPU · secure context: yes · screen pixel ratio 1 · map-jr-gl 6.23.1, commit unknown · MapLibre GL JS 6.23.1 · AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Safari/605.1.15

Runs of the page: 2 in 14.9 min.

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 1641 ms | 992–2290 | 2 |
| Load to idle | MapLibre GL JS | First frame | 207 ms | 115–298 | 2 |
| Load to idle | MapLibre GL JS | load event | 1569 ms | 897–2241 | 2 |
| Load to idle | This library, main thread | Load to idle | 929 ms | 926–932 | 2 |
| Load to idle | This library, main thread | First frame | 144 ms | 134–154 | 2 |
| Load to idle | This library, main thread | load event | 929 ms | 926–932 | 2 |
| Load to idle | This library, worker | Load to idle | 647 ms | 635–658 | 2 |
| Load to idle | This library, worker | First frame | 154 ms | 144–164 | 2 |
| Load to idle | This library, worker | load event | 646 ms | 635–657 | 2 |
| 3D terrain | MapLibre GL JS | Load to idle | 2030 ms | 1561–2498 | 2 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 53.8 fps | 53.4–54.2 | 2 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 23.0 ms | 22.0–24.0 | 2 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 95 ms | 83–106 | 2 |
| 3D terrain | This library, main thread | Load to idle | 1421 ms | 1236–1605 | 2 |
| 3D terrain | This library, main thread | Pan: frames per second | 55.5 fps | 54.5–56.6 | 2 |
| 3D terrain | This library, main thread | Pan: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 21.5 ms | 21.0–22.0 | 2 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 136 ms | 58–213 | 2 |
| 3D terrain | This library, worker | Load to idle | 1593 ms | 1175–2011 | 2 |
| 3D terrain | This library, worker | Pan: frames per second | 52.9 fps | 52.7–53.1 | 2 |
| 3D terrain | This library, worker | Pan: median frame gap | 18.0 ms | 18.0–18.0 | 2 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 24.0 ms | 24.0–24.0 | 2 |
| 3D terrain | This library, worker | Pan: worst frame gap | 99 ms | 62–136 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 1283 ms | 1281–1285 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 49.6 fps | 49.3–50.0 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 30.5 ms | 30.0–31.0 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 107 ms | 61–152 | 2 |
| Pitch 85 with sky | This library, main thread | Load to idle | 1025 ms | 996–1054 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 56.7 fps | 56.3–57.0 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 21.0 ms | 21.0–21.0 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 90 ms | 78–101 | 2 |
| Pitch 85 with sky | This library, worker | Load to idle | 671 ms | 666–675 | 2 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 54.9 fps | 54.3–55.5 | 2 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 18.0 ms | 17.0–19.0 | 2 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 23.0 ms | 23.0–23.0 | 2 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 44 ms | 30–57 | 2 |
| Globe | MapLibre GL JS | Load to idle | 1815 ms | 1513–2116 | 2 |
| Globe | MapLibre GL JS | Turn: frames per second | 59.9 fps | 59.9–59.9 | 2 |
| Globe | MapLibre GL JS | Turn: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 35 ms | 31–38 | 2 |
| Globe | This library, main thread | Load to idle | 848 ms | 698–997 | 2 |
| Globe | This library, main thread | Turn: frames per second | 59.9 fps | 59.6–60.1 | 2 |
| Globe | This library, main thread | Turn: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 20.0 ms | 20.0–20.0 | 2 |
| Globe | This library, main thread | Turn: worst frame gap | 32 ms | 31–33 | 2 |
| Globe | This library, worker | Load to idle | 852 ms | 723–981 | 2 |
| Globe | This library, worker | Turn: frames per second | 52.0 fps | 51.1–52.9 | 2 |
| Globe | This library, worker | Turn: median frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 23.5 ms | 23.0–24.0 | 2 |
| Globe | This library, worker | Turn: worst frame gap | 29 ms | 27–31 | 2 |
| Dense labels | MapLibre GL JS | Cairo pan: frames per second | 54.3 fps | 53.4–55.3 | 2 |
| Dense labels | MapLibre GL JS | Cairo pan: 90th percentile frame gap | 23.0 ms | 23.0–23.0 | 2 |
| Dense labels | MapLibre GL JS | Cairo pan: worst frame gap | 112 ms | 56–167 | 2 |
| Dense labels | MapLibre GL JS | Cairo turn: frames per second | 53.0 fps | 51.3–54.8 | 2 |
| Dense labels | MapLibre GL JS | Cairo turn: 90th percentile frame gap | 26.0 ms | 25.0–27.0 | 2 |
| Dense labels | MapLibre GL JS | Cairo turn: worst frame gap | 57 ms | 47–66 | 2 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: frames per second | 42.6 fps | 42.5–42.7 | 2 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: 90th percentile frame gap | 42.5 ms | 42.0–43.0 | 2 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: worst frame gap | 152 ms | 124–179 | 2 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: frames per second | 51.0 fps | 50.8–51.2 | 2 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: 90th percentile frame gap | 26.5 ms | 25.0–28.0 | 2 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: worst frame gap | 110 ms | 109–111 | 2 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: frames per second | 41.0 fps | 38.4–43.5 | 2 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: 90th percentile frame gap | 45.5 ms | 43.0–48.0 | 2 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: worst frame gap | 160 ms | 92–228 | 2 |
| Dense labels | This library, main thread | Cairo pan: frames per second | 58.8 fps | 58.8–58.8 | 2 |
| Dense labels | This library, main thread | Cairo pan: 90th percentile frame gap | 20.0 ms | 20.0–20.0 | 2 |
| Dense labels | This library, main thread | Cairo pan: worst frame gap | 41 ms | 38–43 | 2 |
| Dense labels | This library, main thread | Cairo turn: frames per second | 56.8 fps | 56.6–57.0 | 2 |
| Dense labels | This library, main thread | Cairo turn: 90th percentile frame gap | 20.5 ms | 20.0–21.0 | 2 |
| Dense labels | This library, main thread | Cairo turn: worst frame gap | 106 ms | 91–121 | 2 |
| Dense labels | This library, main thread | Tokyo zoom in: frames per second | 54.1 fps | 52.7–55.5 | 2 |
| Dense labels | This library, main thread | Tokyo zoom in: 90th percentile frame gap | 22.0 ms | 21.0–23.0 | 2 |
| Dense labels | This library, main thread | Tokyo zoom in: worst frame gap | 111 ms | 94–128 | 2 |
| Dense labels | This library, main thread | Tokyo pitch sweep: frames per second | 58.9 fps | 58.7–59.1 | 2 |
| Dense labels | This library, main thread | Tokyo pitch sweep: 90th percentile frame gap | 21.0 ms | 21.0–21.0 | 2 |
| Dense labels | This library, main thread | Tokyo pitch sweep: worst frame gap | 37 ms | 35–39 | 2 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: frames per second | 56.3 fps | 54.0–58.6 | 2 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: 90th percentile frame gap | 24.0 ms | 21.0–27.0 | 2 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: worst frame gap | 57 ms | 49–64 | 2 |
| Dense labels | This library, worker | Cairo pan: frames per second | 57.1 fps | 56.9–57.3 | 2 |
| Dense labels | This library, worker | Cairo pan: 90th percentile frame gap | 22.5 ms | 22.0–23.0 | 2 |
| Dense labels | This library, worker | Cairo pan: worst frame gap | 65 ms | 58–71 | 2 |
| Dense labels | This library, worker | Cairo turn: frames per second | 56.1 fps | 55.1–57.1 | 2 |
| Dense labels | This library, worker | Cairo turn: 90th percentile frame gap | 23.0 ms | 22.0–24.0 | 2 |
| Dense labels | This library, worker | Cairo turn: worst frame gap | 46 ms | 44–48 | 2 |
| Dense labels | This library, worker | Tokyo zoom in: frames per second | 45.7 fps | 41.7–49.6 | 2 |
| Dense labels | This library, worker | Tokyo zoom in: 90th percentile frame gap | 32.0 ms | 27.0–37.0 | 2 |
| Dense labels | This library, worker | Tokyo zoom in: worst frame gap | 124 ms | 58–189 | 2 |
| Dense labels | This library, worker | Tokyo pitch sweep: frames per second | 47.3 fps | 42.7–51.9 | 2 |
| Dense labels | This library, worker | Tokyo pitch sweep: 90th percentile frame gap | 23.5 ms | 22.0–25.0 | 2 |
| Dense labels | This library, worker | Tokyo pitch sweep: worst frame gap | 304 ms | 68–539 | 2 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: frames per second | 52.8 fps | 52.7–52.9 | 2 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: 90th percentile frame gap | 23.5 ms | 23.0–24.0 | 2 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: worst frame gap | 78 ms | 63–92 | 2 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 59.4 fps | 59.2–59.7 | 2 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 16.5 ms | 16.0–17.0 | 2 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 20.0 ms | 20.0–20.0 | 2 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 39 ms | 36–42 | 2 |
| Camera | MapLibre GL JS | Pan: frames per second | 51.3 fps | 50.5–52.2 | 2 |
| Camera | MapLibre GL JS | Pan: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 26.5 ms | 26.0–27.0 | 2 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 122 ms | 94–149 | 2 |
| Camera | MapLibre GL JS | Rotation: frames per second | 60.0 fps | 59.9–60.0 | 2 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 20.5 ms | 20.0–21.0 | 2 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 25 ms | 23–26 | 2 |
| Camera | MapLibre GL JS | Zoom: frames per second | 51.7 fps | 50.4–53.0 | 2 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 21.0 ms | 20.0–22.0 | 2 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 165 ms | 148–181 | 2 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera | This library, main thread | Static repaint: frames per second | 59.8 fps | 59.7–59.8 | 2 |
| Camera | This library, main thread | Static repaint: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 19.0 ms | 19.0–19.0 | 2 |
| Camera | This library, main thread | Static repaint: worst frame gap | 41 ms | 26–55 | 2 |
| Camera | This library, main thread | Pan: frames per second | 56.5 fps | 56.3–56.7 | 2 |
| Camera | This library, main thread | Pan: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Camera | This library, main thread | Pan: worst frame gap | 84 ms | 79–89 | 2 |
| Camera | This library, main thread | Rotation: frames per second | 60.1 fps | 60.0–60.2 | 2 |
| Camera | This library, main thread | Rotation: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 20.0 ms | 19.0–21.0 | 2 |
| Camera | This library, main thread | Rotation: worst frame gap | 23 ms | 21–25 | 2 |
| Camera | This library, main thread | Zoom: frames per second | 57.7 fps | 57.1–58.4 | 2 |
| Camera | This library, main thread | Zoom: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 20.0 ms | 19.0–21.0 | 2 |
| Camera | This library, main thread | Zoom: worst frame gap | 72 ms | 67–76 | 2 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera | This library, worker | Static repaint: frames per second | 55.3 fps | 54.1–56.6 | 2 |
| Camera | This library, worker | Static repaint: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 20.0 ms | 20.0–20.0 | 2 |
| Camera | This library, worker | Static repaint: worst frame gap | 143 ms | 112–174 | 2 |
| Camera | This library, worker | Pan: frames per second | 56.4 fps | 54.6–58.3 | 2 |
| Camera | This library, worker | Pan: median frame gap | 17.5 ms | 17.0–18.0 | 2 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 23.0 ms | 22.0–24.0 | 2 |
| Camera | This library, worker | Pan: worst frame gap | 32 ms | 25–39 | 2 |
| Camera | This library, worker | Rotation: frames per second | 54.7 fps | 52.5–56.8 | 2 |
| Camera | This library, worker | Rotation: median frame gap | 18.5 ms | 18.0–19.0 | 2 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 23.0 ms | 22.0–24.0 | 2 |
| Camera | This library, worker | Rotation: worst frame gap | 30 ms | 26–33 | 2 |
| Camera | This library, worker | Zoom: frames per second | 53.6 fps | 51.4–55.9 | 2 |
| Camera | This library, worker | Zoom: median frame gap | 18.5 ms | 18.0–19.0 | 2 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 22.5 ms | 22.0–23.0 | 2 |
| Camera | This library, worker | Zoom: worst frame gap | 71 ms | 59–83 | 2 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 56.9 fps | 56.3–57.6 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 20.0 ms | 20.0–20.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 109 ms | 99–119 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 55.4 fps | 53.2–57.5 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 21.5 ms | 21.0–22.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 73 ms | 43–102 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 60.1 fps | 60.1–60.1 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 16.5 ms | 16.0–17.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 20.0 ms | 19.0–21.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 25 ms | 22–28 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 51.8 fps | 49.8–53.8 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 23.0 ms | 22.0–24.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 110 ms | 99–121 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 59.9 fps | 59.8–60.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 25 ms | 22–27 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 59.5 fps | 58.8–60.1 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 16.5 ms | 16.0–17.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 20.0 ms | 20.0–20.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 40 ms | 28–52 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 60.1 fps | 60.1–60.1 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 16.8 ms | 16.5–17.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 20.0 ms | 20.0–20.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 24 ms | 24–24 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 58.0 fps | 57.7–58.3 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 20.5 ms | 20.0–21.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 66 ms | 55–76 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 59.7 fps | 59.1–60.3 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 16.5 ms | 16.0–17.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 29 ms | 22–35 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 54.6 fps | 53.9–55.3 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 18.0 ms | 18.0–18.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 24.5 ms | 24.0–25.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 42 ms | 36–47 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 54.8 fps | 54.7–54.8 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 18.0 ms | 18.0–18.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 23.5 ms | 23.0–24.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 34 ms | 27–40 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 50.8 fps | 50.2–51.4 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 19.0 ms | 19.0–19.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 24.0 ms | 24.0–24.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 74 ms | 42–106 | 2 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 58.8 fps | 58.6–59.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 16.5 ms | 16.0–17.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 50 ms | 40–59 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 55.3 fps | 53.7–56.8 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 16.5 ms | 16.0–17.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 21.5 ms | 21.0–22.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 98 ms | 90–105 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 60.1 fps | 60.1–60.2 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 19.0 ms | 19.0–19.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 23 ms | 22–23 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 53.9 fps | 53.3–54.6 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 20.5 ms | 20.0–21.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 115 ms | 99–130 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 59.9 fps | 59.8–59.9 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 23 ms | 22–24 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 58.7 fps | 58.0–59.4 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 16.0 ms | 16.0–16.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 66 ms | 51–81 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 60.0 fps | 59.9–60.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 20.0 ms | 20.0–20.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 24 ms | 24–24 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 57.5 fps | 55.0–60.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 58 ms | 25–90 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 59.4 fps | 59.2–59.6 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 20.0 ms | 20.0–20.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 35 ms | 32–38 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 54.2 fps | 52.1–56.3 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 18.0 ms | 18.0–18.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 24.0 ms | 22.0–26.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 49 ms | 30–67 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 55.3 fps | 55.0–55.6 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 18.0 ms | 18.0–18.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 22.5 ms | 22.0–23.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 41 ms | 40–42 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 52.2 fps | 47.5–57.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 18.0 ms | 17.0–19.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 26.0 ms | 20.0–32.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 58 ms | 45–71 | 2 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| 1,000 markers | MapLibre GL JS | Add the markers | 89 ms | 66–111 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 41.2 fps | 40.4–42.0 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 32.0 ms | 32.0–32.0 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 173 ms | 168–177 | 2 |
| 1,000 markers | This library, main thread | Add the markers | 4 ms | 4–4 | 2 |
| 1,000 markers | This library, main thread | Pan: frames per second | 58.0 fps | 57.3–58.7 | 2 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 63 ms | 54–71 | 2 |
| 1,000 markers | This library, worker | Add the markers | 1 ms | 0–2 | 2 |
| 1,000 markers | This library, worker | Pan: frames per second | 54.8 fps | 53.9–55.7 | 2 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 22.5 ms | 22.0–23.0 | 2 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 42 ms | 37–47 | 2 |
| 10,000 markers | MapLibre GL JS | Add the markers | 593 ms | 561–624 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 4.6 fps | 3.6–5.5 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 375.5 ms | 230.0–521.0 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 473 ms | 339–607 | 2 |
| 10,000 markers | This library, main thread | Add the markers | 5 ms | 3–7 | 2 |
| 10,000 markers | This library, main thread | Pan: frames per second | 59.0 fps | 58.7–59.3 | 2 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 20.0 ms | 20.0–20.0 | 2 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 69 ms | 62–75 | 2 |
| 10,000 markers | This library, worker | Add the markers | 2 ms | 2–2 | 2 |
| 10,000 markers | This library, worker | Pan: frames per second | 56.7 fps | 55.5–57.8 | 2 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 22.5 ms | 22.0–23.0 | 2 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 34 ms | 30–37 | 2 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 281 ms | 181–380 | 2 |
| GeoJSON setData | MapLibre GL JS | Rate of updates: pictures with new data per second (not dropped frames) | 31.8 /s | 28.6–34.9 | 2 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 51.9 /s | 50.8–52.9 | 2 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 85 ms | 74–96 | 2 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 87 ms | 85–89 | 2 |
| GeoJSON setData | This library, main thread | addSource to idle | 225 ms | 138–311 | 2 |
| GeoJSON setData | This library, main thread | Rate of updates: pictures with new data per second (not dropped frames) | 51.5 /s | 49.5–53.4 | 2 |
| GeoJSON setData | This library, main thread | setData calls per second | 56.0 /s | 54.2–57.9 | 2 |
| GeoJSON setData | This library, main thread | Worst frame gap | 74 ms | 74–74 | 2 |
| GeoJSON setData | This library, main thread | Last setData to idle | 72 ms | 57–86 | 2 |
| GeoJSON setData | This library, worker | addSource to idle | 214 ms | 187–240 | 2 |
| GeoJSON setData | This library, worker | Rate of updates: pictures with new data per second (not dropped frames) | 56.2 /s | 55.9–56.5 | 2 |
| GeoJSON setData | This library, worker | setData calls per second | 55.8 /s | 55.0–56.7 | 2 |
| GeoJSON setData | This library, worker | Worst frame gap | 60 ms | 56–63 | 2 |
| GeoJSON setData | This library, worker | Last setData to idle | 75 ms | 72–78 | 2 |
| Live trails | This library, main thread | With trails: time of a frame (frameMs of the stats event) | 4.6 ms | 4.1–5.0 | 2 |
| Live trails | This library, main thread | With trails: worst frame gap in the 400 ms after a new position | 73 ms | 53–93 | 2 |
| Live trails | This library, main thread | Without trails: time of a frame (frameMs of the stats event) | 4.0 ms | 3.9–4.2 | 2 |
| Live trails | This library, main thread | Without trails: worst frame gap in the 400 ms after a new position | 36 ms | 32–40 | 2 |
| Live trails | This library, worker | With trails: time of a frame (frameMs of the stats event) | 5.1 ms | 4.4–5.8 | 2 |
| Live trails | This library, worker | With trails: worst frame gap in the 400 ms after a new position | 49 ms | 45–53 | 2 |
| Live trails | This library, worker | Without trails: time of a frame (frameMs of the stats event) | 2.6 ms |  | 1 |
| Live trails | This library, worker | Without trails: worst frame gap in the 400 ms after a new position | 31 ms | 29–32 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 1969 ms | 1969–1969 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 2.0 ms | 1.0–3.0 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 323 ms | 315–331 | 2 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 502 ms | 492–511 | 2 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 36 ms | 30–42 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 1982 ms | 1947–2016 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 0.5 ms | 0.0–1.0 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 315 ms | 315–315 | 2 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 492 ms | 480–503 | 2 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 13 ms | 11–14 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 1968 ms | 1963–1972 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 1.0 ms | 1.0–1.0 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 330 ms | 327–333 | 2 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 496 ms | 488–503 | 2 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 32 ms | 30–33 | 2 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 658 ms | 635–681 | 2 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 8386 ms | 8340–8432 | 2 |
| Images | MapLibre GL JS | Frames per second during the updates | 59.6 fps | 59.3–60.0 | 2 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 58 ms | 24–92 | 2 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 0.5 ms | 0.0–1.0 | 2 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 21 ms | 15–26 | 2 |
| Images | This library, main thread | addImage and the icon layer: to idle | 261 ms | 252–270 | 2 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 8357 ms | 8333–8380 | 2 |
| Images | This library, main thread | Frames per second during the updates | 59.8 fps | 59.7–60.0 | 2 |
| Images | This library, main thread | Worst frame gap during the updates | 43 ms | 24–62 | 2 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 1.5 ms | 1.0–2.0 | 2 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 17 ms | 15–18 | 2 |
| Images | This library, worker | addImage and the icon layer: to idle | 283 ms | 280–285 | 2 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 8332 ms | 8327–8337 | 2 |
| Images | This library, worker | Frames per second during the updates | 58.9 fps | 58.9–59.0 | 2 |
| Images | This library, worker | Worst frame gap during the updates | 40 ms | 39–40 | 2 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 1.5 ms | 1.0–2.0 | 2 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 16 ms | 12–19 | 2 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 900 ms | 836–965 | 2 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 7.8 ms | 6.5–9.0 | 2 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -2 | -2–-2 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 1404 ms | 1317–1491 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 57.0 fps | 56.2–57.8 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 94 ms | 60–127 | 2 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 517 ms | 510–524 | 2 |
| Lifecycle | This library, main thread | remove(), median of 8 | 8.0 ms | 7.5–8.5 | 2 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 | 0–0 | 2 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 1046 ms | 973–1118 | 2 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 58.4 fps | 58.0–58.8 | 2 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 93 ms | 92–93 | 2 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 524 ms | 522–527 | 2 |
| Lifecycle | This library, worker | remove(), median of 8 | 1.0 ms | 1.0–1.0 | 2 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -2 | -2–-2 | 2 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 1394 ms | 1345–1443 | 2 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 51.7 fps | 51.0–52.4 | 2 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 106 ms | 100–112 | 2 |
| Cold start | MapLibre GL JS | First tile request | 557 ms |  | 1 |
| Cold start | MapLibre GL JS | First frame | 414 ms |  | 1 |
| Cold start | MapLibre GL JS | Idle | 1536 ms |  | 1 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 9 |  | 1 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 0 |  | 1 |
| Cold start | This library, main thread | First tile request | 478 ms |  | 1 |
| Cold start | This library, main thread | First frame | 503 ms |  | 1 |
| Cold start | This library, main thread | Idle | 1345 ms |  | 1 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 26 |  | 1 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 0 |  | 1 |
| Cold start | This library, worker | First tile request | 500 ms |  | 1 |
| Cold start | This library, worker | First frame | 534 ms |  | 1 |
| Cold start | This library, worker | Idle | 1257 ms |  | 1 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 17 |  | 1 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 0 |  | 1 |

Errors: bench: the cold start stopped after 3 loads, at the deadline of 15 min
### linux-chromium (chromium 159.0.8154.6)

linux 7.0.0-1024-azure x64, AMD EPYC 7763 64-Core Processor

GPU: ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver) · secure context: yes · screen pixel ratio 1 · map-jr-gl 6.23.1, commit unknown · MapLibre GL JS 6.23.1 · AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/159.0.8154.6 Safari/537.36

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 884 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 102 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 868 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 752 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 129 ms |  | 1 |
| Load to idle | This library, main thread | load event | 752 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 592 ms |  | 1 |
| Load to idle | This library, worker | First frame | 113 ms |  | 1 |
| Load to idle | This library, worker | load event | 592 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 843 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 6.6 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 16.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 770.9 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 1645 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 708 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 5.4 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 17.2 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 1523.8 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 1564 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 711 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 4.7 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 21.5 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 976.7 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 1007 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 12296 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 11.1 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 21.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 225.5 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 310 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 1028 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 6.2 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 92.3 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 344.5 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 657 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 1114 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 6.8 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 130.9 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 304.2 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 317 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 1068 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 10.1 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 19.6 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 210.7 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 465 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 1101 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 14.6 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 70.0 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 90.1 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 147 ms |  | 1 |
| Globe | This library, worker | Load to idle | 668 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 24.0 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 17.5 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 113.8 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 212 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: frames per second | 14.4 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: 90th percentile frame gap | 203.2 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: worst frame gap | 293 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: frames per second | 7.2 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: 90th percentile frame gap | 177.9 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: worst frame gap | 205 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: frames per second | 6.6 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: 90th percentile frame gap | 302.4 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: worst frame gap | 372 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: frames per second | 10.2 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: 90th percentile frame gap | 150.7 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: worst frame gap | 261 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: frames per second | 11.3 fps |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: 90th percentile frame gap | 170.8 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: worst frame gap | 304 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: frames per second | 14.9 fps |  | 1 |
| Dense labels | This library, main thread | Cairo pan: 90th percentile frame gap | 189.7 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: worst frame gap | 348 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: frames per second | 6.7 fps |  | 1 |
| Dense labels | This library, main thread | Cairo turn: 90th percentile frame gap | 252.1 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: worst frame gap | 264 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: frames per second | 4.7 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: 90th percentile frame gap | 399.3 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: worst frame gap | 399 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: frames per second | 3.6 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: 90th percentile frame gap | 620.4 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: worst frame gap | 620 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: frames per second | 6.5 fps |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: 90th percentile frame gap | 258.7 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: worst frame gap | 266 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: frames per second | 15.9 fps |  | 1 |
| Dense labels | This library, worker | Cairo pan: 90th percentile frame gap | 173.3 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: worst frame gap | 200 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: frames per second | 8.4 fps |  | 1 |
| Dense labels | This library, worker | Cairo turn: 90th percentile frame gap | 359.1 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: worst frame gap | 430 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: frames per second | 2.9 fps |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: 90th percentile frame gap | 565.4 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: worst frame gap | 565 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: frames per second | 5.5 fps |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: 90th percentile frame gap | 397.9 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: worst frame gap | 819 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: frames per second | 6.0 fps |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: 90th percentile frame gap | 283.3 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: worst frame gap | 589 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 15.6 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 18.3 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 168.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 302 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 5.6 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 159.7 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 261.9 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 312 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 6.3 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 159.1 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 174.5 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 313 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 4.8 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 189.2 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 384.7 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 385 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 11.2 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 18.5 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 236.7 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 421 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 3.1 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 246.5 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 718.3 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 718 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 4.6 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 232.4 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 270.3 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 270 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 3.8 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 214.4 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 478.2 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 478 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 12.3 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 17.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 232.8 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 471 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 5.7 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 221.6 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 253.1 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 436 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 5.5 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 222.3 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 285.4 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 534 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 4.1 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 241.3 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 659.8 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 660 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 12.6 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 16.9 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 268.7 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 469 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 3.4 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 266.6 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 393.5 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 394 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 4.2 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 249.7 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 520.5 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 521 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 3.3 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 281.1 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 431.8 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 432 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 8.4 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 16.9 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 474.9 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 812 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 1.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 490.8 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 650.1 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 650 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 2.4 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 421.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 447.1 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 447 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 2.7 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 406.3 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 623.3 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 623 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 11.3 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 18.3 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 294.1 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 465 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 2.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 357.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 877.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 877 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 2.4 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 407.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 841.2 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 841 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 3.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 98.3 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 810.3 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 810 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 11.7 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 435.7 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 849 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 1.6 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 557.2 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 893.6 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 894 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 2.4 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 425.3 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 431.7 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 432 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 2.5 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 460.7 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 659.8 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 660 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 6.9 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 16.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 677.9 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 1327 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 2.2 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 461.8 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 753.8 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 754 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 1.3 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 744.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 758.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 758 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 1.3 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 749.7 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 822.1 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 822 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 11.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 17.2 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 225.7 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 737 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 0.9 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 1126.1 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 1376.9 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 1377 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 2.1 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 667.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 732.1 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 732 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 0.9 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 1083.2 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 1477.2 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 1477 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 59 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 9.6 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 191.4 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 474 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 4 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 3.7 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 473.9 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 529 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 2 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 5.1 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 444.5 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 746 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 598 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 1.9 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 857.3 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 857 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 2 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 3.6 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 428.4 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 447 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 7 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 4.8 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 460.1 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 491 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 356 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Rate of updates: pictures with new data per second (not dropped frames) | 9.7 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 17.1 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 370 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 3 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 270 ms |  | 1 |
| GeoJSON setData | This library, main thread | Rate of updates: pictures with new data per second (not dropped frames) | 8.6 /s |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 14.2 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 389 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 4 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 457 ms |  | 1 |
| GeoJSON setData | This library, worker | Rate of updates: pictures with new data per second (not dropped frames) | 11.2 /s |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 16.7 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 359 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 408 ms |  | 1 |
| Live trails | This library, main thread | With trails: time of a frame (frameMs of the stats event) | 15.4 ms |  | 1 |
| Live trails | This library, main thread | With trails: worst frame gap in the 400 ms after a new position | 150 ms |  | 1 |
| Live trails | This library, main thread | Without trails: time of a frame (frameMs of the stats event) | 6.0 ms |  | 1 |
| Live trails | This library, main thread | Without trails: worst frame gap in the 400 ms after a new position | 206 ms |  | 1 |
| Live trails | This library, worker | With trails: time of a frame (frameMs of the stats event) | 14.3 ms |  | 1 |
| Live trails | This library, worker | With trails: worst frame gap in the 400 ms after a new position | 399 ms |  | 1 |
| Live trails | This library, worker | Without trails: time of a frame (frameMs of the stats event) | 6.1 ms |  | 1 |
| Live trails | This library, worker | Without trails: worst frame gap in the 400 ms after a new position | 487 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 12187 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 0.8 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 468 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 4569 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 169 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 20092 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 1.9 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 457 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 3998 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 17 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 9814 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 0.6 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 367 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 3894 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 49 ms |  | 1 |

Errors: bench: run 1 of the page did not end within 15 min; the page says: Running 40 of 44, run 1 of 1: Images: This library, main thread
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
### linux-webkit (webkit 27.2)

linux 7.0.0-1024-azure x64, AMD EPYC 7763 64-Core Processor

GPU: Apple GPU · secure context: yes · screen pixel ratio 1 · map-jr-gl 6.23.1, commit unknown · MapLibre GL JS 6.23.1 · AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Safari/605.1.15

Runs of the page: 1 in 10.9 min.

- worker: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 2603 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 341 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 2523 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 1553 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 165 ms |  | 1 |
| Load to idle | This library, main thread | load event | 1553 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 818 ms |  | 1 |
| Load to idle | This library, worker | First frame | 86 ms |  | 1 |
| Load to idle | This library, worker | load event | 818 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 6039 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 2.7 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 199.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 1070.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 1265 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 3226 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 11.6 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 81.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 118.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 160 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 2625 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 11.0 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 80.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 128.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 177 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 1799 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 7.8 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 124.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 171.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 188 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 1587 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 9.0 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 106.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 139.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 195 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 797 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 9.0 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 106.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 126.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 215 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 3861 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 14.0 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 69.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 80.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 96 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 1575 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 49.9 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 19.0 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 25.0 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 41 ms |  | 1 |
| Globe | This library, worker | Load to idle | 808 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 51.9 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 18.0 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 25.0 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 39 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: frames per second | 12.7 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: 90th percentile frame gap | 108.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: worst frame gap | 129 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: frames per second | 12.5 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: 90th percentile frame gap | 99.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: worst frame gap | 139 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: frames per second | 12.6 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: 90th percentile frame gap | 127.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: worst frame gap | 242 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: frames per second | 12.4 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: 90th percentile frame gap | 148.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: worst frame gap | 174 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: frames per second | 18.4 fps |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: 90th percentile frame gap | 104.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: worst frame gap | 137 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: frames per second | 14.7 fps |  | 1 |
| Dense labels | This library, main thread | Cairo pan: 90th percentile frame gap | 88.0 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: worst frame gap | 114 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: frames per second | 15.6 fps |  | 1 |
| Dense labels | This library, main thread | Cairo turn: 90th percentile frame gap | 76.0 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: worst frame gap | 96 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: frames per second | 18.4 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: 90th percentile frame gap | 65.0 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: worst frame gap | 134 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: frames per second | 14.8 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: 90th percentile frame gap | 105.0 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: worst frame gap | 126 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: frames per second | 24.8 fps |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: 90th percentile frame gap | 81.0 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: worst frame gap | 114 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: frames per second | 14.4 fps |  | 1 |
| Dense labels | This library, worker | Cairo pan: 90th percentile frame gap | 88.0 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: worst frame gap | 103 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: frames per second | 15.4 fps |  | 1 |
| Dense labels | This library, worker | Cairo turn: 90th percentile frame gap | 76.0 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: worst frame gap | 107 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: frames per second | 18.8 fps |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: 90th percentile frame gap | 68.0 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: worst frame gap | 93 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: frames per second | 15.3 fps |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: 90th percentile frame gap | 100.0 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: worst frame gap | 110 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: frames per second | 30.0 fps |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: 90th percentile frame gap | 53.0 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: worst frame gap | 92 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 12.2 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 81.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 93.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 94 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 10.4 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 84.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 140.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 215 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 10.2 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 95.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 107.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 131 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 13.3 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 71.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 114.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 150 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 13.9 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 70.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 80.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 85 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 11.0 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 89.0 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 100.0 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 129 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 10.9 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 92.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 100.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 104 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 22.4 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 35.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 76.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 105 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 14.4 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 67.5 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 76.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 82 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 12.3 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 82.0 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 89.0 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 123 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 11.5 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 87.0 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 95.0 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 100 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 23.9 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 34.0 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 68.0 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 89 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 7.8 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 127.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 139.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 156 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 6.6 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 143.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 199.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 202 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 7.0 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 141.5 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 155.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 167 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 8.8 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 113.5 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 178.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 192 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 9.7 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 101.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 117.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 122 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 7.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 121.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 183.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 192 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 8.4 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 116.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 130.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 147 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 14.1 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 56.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 106.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 144 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 9.7 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 101.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 114.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 120 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 8.3 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 117.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 139.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 194 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 8.5 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 115.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 135.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 138 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 14.5 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 61.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 99.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 121 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 5.3 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 189.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 197.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 205 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 4.5 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 221.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 300.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 300 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 4.8 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 206.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 218.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 296 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 5.4 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 191.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 286.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 293 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 6.4 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 153.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 191.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 205 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 5.5 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 163.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 231.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 297 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 5.9 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 167.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 208.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 215 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 9.1 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 91.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 161.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 193 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 6.5 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 152.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 161.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 202 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 5.7 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 161.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 235.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 246 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 6.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 165.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 178.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 178 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 9.7 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 87.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 133.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 218 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 155 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 10.0 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 149.0 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 179 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 4 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 16.4 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 91.0 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 115 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 1 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 16.6 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 87.0 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 102 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 991 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 2.0 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 785.0 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 785 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 3 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 14.5 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 105.0 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 188 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 3 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 16.7 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 91.0 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 110 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 578 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Rate of updates: pictures with new data per second (not dropped frames) | 7.5 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 8.8 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 167 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 248 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 589 ms |  | 1 |
| GeoJSON setData | This library, main thread | Rate of updates: pictures with new data per second (not dropped frames) | 10.9 /s |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 11.7 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 122 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 224 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 308 ms |  | 1 |
| GeoJSON setData | This library, worker | Rate of updates: pictures with new data per second (not dropped frames) | 11.2 /s |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 12.1 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 167 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 232 ms |  | 1 |
| Live trails | This library, main thread | With trails: time of a frame (frameMs of the stats event) | 40.0 ms |  | 1 |
| Live trails | This library, main thread | With trails: worst frame gap in the 400 ms after a new position | 77 ms |  | 1 |
| Live trails | This library, main thread | Without trails: time of a frame (frameMs of the stats event) | 33.6 ms |  | 1 |
| Live trails | This library, main thread | Without trails: worst frame gap in the 400 ms after a new position | 71 ms |  | 1 |
| Live trails | This library, worker | With trails: time of a frame (frameMs of the stats event) | 39.4 ms |  | 1 |
| Live trails | This library, worker | With trails: worst frame gap in the 400 ms after a new position | 71 ms |  | 1 |
| Live trails | This library, worker | Without trails: time of a frame (frameMs of the stats event) | 32.2 ms |  | 1 |
| Live trails | This library, worker | Without trails: worst frame gap in the 400 ms after a new position | 63 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 8951 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 2.0 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 429 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 2527 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 175 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 8533 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 369 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 1386 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 78 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 8070 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 377 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 1538 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 71 ms |  | 1 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 898 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 41176 ms |  | 1 |
| Images | MapLibre GL JS | Frames per second during the updates | 12.1 fps |  | 1 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 108 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 1.0 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 80 ms |  | 1 |
| Images | This library, main thread | addImage and the icon layer: to idle | 592 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 37218 ms |  | 1 |
| Images | This library, main thread | Frames per second during the updates | 13.4 fps |  | 1 |
| Images | This library, main thread | Worst frame gap during the updates | 104 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 2.0 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 88 ms |  | 1 |
| Images | This library, worker | addImage and the icon layer: to idle | 431 ms |  | 1 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 37554 ms |  | 1 |
| Images | This library, worker | Frames per second during the updates | 13.3 fps |  | 1 |
| Images | This library, worker | Worst frame gap during the updates | 106 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 0.0 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 71 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 1039 ms |  | 1 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 5.5 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 1709 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 7.8 fps |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 166 ms |  | 1 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 492 ms |  | 1 |
| Lifecycle | This library, main thread | remove(), median of 8 | 2.0 ms |  | 1 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 |  | 1 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 1504 ms |  | 1 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 9.1 fps |  | 1 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 195 ms |  | 1 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 496 ms |  | 1 |
| Lifecycle | This library, worker | remove(), median of 8 | 1.0 ms |  | 1 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -10 |  | 1 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 1467 ms |  | 1 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 9.0 fps |  | 1 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 171 ms |  | 1 |
| Cold start | MapLibre GL JS | First tile request | 483 ms | 440–506 | 5 |
| Cold start | MapLibre GL JS | First frame | 377 ms | 371–437 | 5 |
| Cold start | MapLibre GL JS | Idle | 1569 ms | 1445–1612 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 9 | 9–9 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, main thread | First tile request | 429 ms | 415–430 | 5 |
| Cold start | This library, main thread | First frame | 483 ms | 470–486 | 5 |
| Cold start | This library, main thread | Idle | 1593 ms | 1555–1642 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 26 | 26–26 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, worker | First tile request | 658 ms | 651–670 | 5 |
| Cold start | This library, worker | First frame | 718 ms | 713–730 | 5 |
| Cold start | This library, worker | Idle | 1747 ms | 1718–1777 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 28 | 28–28 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
### win32-chromium (chromium 159.0.8154.6)

win32 10.0.26100 x64, AMD EPYC 9V45 96-Core Processor                

GPU: ANGLE (Microsoft, Microsoft Basic Render Driver (0x0000008C) Direct3D11 vs_5_0 ps_5_0, D3D11) · secure context: yes · screen pixel ratio 1 · map-jr-gl 6.23.1, commit unknown · MapLibre GL JS 6.23.1 · AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/159.0.8154.6 Safari/537.36

Runs of the page: 1 in 9.3 min.

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 755 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 146 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 738 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 669 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 86 ms |  | 1 |
| Load to idle | This library, main thread | load event | 669 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 570 ms |  | 1 |
| Load to idle | This library, worker | First frame | 62 ms |  | 1 |
| Load to idle | This library, worker | load event | 570 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 4431 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 7.6 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 72.7 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 221.6 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 645 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 1743 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 16.3 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 53.6 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 106.8 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 308 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 2455 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 14.5 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 59.3 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 126.2 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 230 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 1608 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 23.5 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 39.9 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 73.1 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 91 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 1492 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 23.1 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 37.5 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 73.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 208 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 1250 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 22.1 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 46.4 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 82.7 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 125 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 2440 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 25.7 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 39.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 51.8 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 79 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 939 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 60.2 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 16.7 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 17.9 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 21 ms |  | 1 |
| Globe | This library, worker | Load to idle | 752 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 59.7 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 16.6 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 22.6 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 45 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: frames per second | 30.6 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: 90th percentile frame gap | 55.2 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: worst frame gap | 79 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: frames per second | 32.4 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: 90th percentile frame gap | 48.2 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: worst frame gap | 54 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: frames per second | 32.1 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: 90th percentile frame gap | 39.3 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: worst frame gap | 472 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: frames per second | 30.3 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: 90th percentile frame gap | 47.6 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: worst frame gap | 83 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: frames per second | 36.9 fps |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: 90th percentile frame gap | 37.9 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: worst frame gap | 237 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: frames per second | 27.6 fps |  | 1 |
| Dense labels | This library, main thread | Cairo pan: 90th percentile frame gap | 52.1 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: worst frame gap | 72 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: frames per second | 28.6 fps |  | 1 |
| Dense labels | This library, main thread | Cairo turn: 90th percentile frame gap | 46.9 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: worst frame gap | 63 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: frames per second | 36.6 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: 90th percentile frame gap | 43.5 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: worst frame gap | 69 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: frames per second | 31.7 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: 90th percentile frame gap | 54.0 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: worst frame gap | 79 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: frames per second | 35.3 fps |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: 90th percentile frame gap | 40.2 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: worst frame gap | 298 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: frames per second | 28.3 fps |  | 1 |
| Dense labels | This library, worker | Cairo pan: 90th percentile frame gap | 65.9 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: worst frame gap | 75 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: frames per second | 29.3 fps |  | 1 |
| Dense labels | This library, worker | Cairo turn: 90th percentile frame gap | 54.6 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: worst frame gap | 67 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: frames per second | 36.5 fps |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: 90th percentile frame gap | 42.8 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: worst frame gap | 103 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: frames per second | 32.7 fps |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: 90th percentile frame gap | 54.1 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: worst frame gap | 145 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: frames per second | 35.1 fps |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: 90th percentile frame gap | 40.7 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: worst frame gap | 466 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 25.2 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 38.9 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 52.8 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 82 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 31.5 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 27.8 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 48.7 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 69 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 21.8 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 44.7 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 66.5 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 70 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 43.1 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 19.4 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 39.7 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 56 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 321 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 23.6 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 39.7 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 64.5 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 96 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 22.1 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 40.7 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 70.5 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 131 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 20.8 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 49.5 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 61.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 94 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 42.5 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 19.6 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 41.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 77 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 1144 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 21.1 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 45.6 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 69.4 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 117 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 23.3 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 37.2 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 63.6 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 204 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 19.5 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 52.0 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 78.3 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 157 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 42.1 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 19.8 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 45.8 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 69 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 16.5 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 56.9 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 97.4 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 147 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 20.0 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 42.4 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 83.3 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 117 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 14.1 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 66.8 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 108.9 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 331 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 26.6 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 32.4 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 55.7 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 117 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 1622 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 18.6 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 51.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 72.6 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 170 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 11.2 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 56.6 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 132.3 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 560 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 13.3 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 68.2 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 104.2 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 222 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 26.0 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 34.4 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 57.2 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 99 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 569 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 14.3 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 65.8 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 126.1 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 181 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 13.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 63.4 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 107.1 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 201 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 13.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 65.1 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 125.6 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 171 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 25.4 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 41.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 65.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 118 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 12.2 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 87.7 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 134.1 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 163 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 12.3 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 68.8 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 131.1 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 315 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 9.8 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 72.5 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 164.9 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 408 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 15.2 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 53.1 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 102.4 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 153 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 1728 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 14.4 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 67.7 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 106.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 147 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 5.2 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 108.4 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 228.8 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 1040 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 9.8 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 77.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 131.6 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 727 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 13.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 73.6 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 122.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 154 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 479 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 11.3 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 78.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 125.2 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 241 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 9.2 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 114.1 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 187.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 243 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 8.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 99.6 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 334.9 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 425 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 15.7 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 57.8 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 99.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 227 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 48 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 19.4 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 70.2 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 100 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 18 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 36.9 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 46.7 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 87 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 1 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 39.5 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 48.5 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 116 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 312 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 2.5 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 503.3 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 595 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 1 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 34.3 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 45.0 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 105 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 1 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 41.3 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 42.4 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 100 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 515 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Rate of updates: pictures with new data per second (not dropped frames) | 17.8 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 48.8 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 97 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 414 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 370 ms |  | 1 |
| GeoJSON setData | This library, main thread | Rate of updates: pictures with new data per second (not dropped frames) | 16.9 /s |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 56.7 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 112 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 718 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 604 ms |  | 1 |
| GeoJSON setData | This library, worker | Rate of updates: pictures with new data per second (not dropped frames) | 17.3 /s |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 60.0 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 97 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 964 ms |  | 1 |
| Live trails | This library, main thread | With trails: time of a frame (frameMs of the stats event) | 21.3 ms |  | 1 |
| Live trails | This library, main thread | With trails: worst frame gap in the 400 ms after a new position | 54 ms |  | 1 |
| Live trails | This library, main thread | Without trails: time of a frame (frameMs of the stats event) | 19.3 ms |  | 1 |
| Live trails | This library, main thread | Without trails: worst frame gap in the 400 ms after a new position | 49 ms |  | 1 |
| Live trails | This library, worker | With trails: time of a frame (frameMs of the stats event) | 17.6 ms |  | 1 |
| Live trails | This library, worker | With trails: worst frame gap in the 400 ms after a new position | 97 ms |  | 1 |
| Live trails | This library, worker | Without trails: time of a frame (frameMs of the stats event) | 18.7 ms |  | 1 |
| Live trails | This library, worker | Without trails: worst frame gap in the 400 ms after a new position | 73 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 4518 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 13.8 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 393 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 1316 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 76 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 5672 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 16.6 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 415 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 690 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 41 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 2142 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 1.8 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 498 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 1146 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 50 ms |  | 1 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 855 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 21857 ms |  | 1 |
| Images | MapLibre GL JS | Frames per second during the updates | 22.9 fps |  | 1 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 97 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 0.5 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 44 ms |  | 1 |
| Images | This library, main thread | addImage and the icon layer: to idle | 774 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 25211 ms |  | 1 |
| Images | This library, main thread | Frames per second during the updates | 19.8 fps |  | 1 |
| Images | This library, main thread | Worst frame gap during the updates | 100 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 3.3 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 43 ms |  | 1 |
| Images | This library, worker | addImage and the icon layer: to idle | 865 ms |  | 1 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 9741 ms |  | 1 |
| Images | This library, worker | Frames per second during the updates | 19.7 fps |  | 1 |
| Images | This library, worker | Worst frame gap during the updates | 158 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 19.2 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 65 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 618 ms |  | 1 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 53.8 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 885 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 20.5 fps |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 89 ms |  | 1 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 531 ms |  | 1 |
| Lifecycle | This library, main thread | remove(), median of 8 | 43.3 ms |  | 1 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 |  | 1 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 896 ms |  | 1 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 17.8 fps |  | 1 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 127 ms |  | 1 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 612 ms |  | 1 |
| Lifecycle | This library, worker | remove(), median of 8 | 1.8 ms |  | 1 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 1089 ms |  | 1 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 18.5 fps |  | 1 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 217 ms |  | 1 |
| Cold start | MapLibre GL JS | First tile request | 407 ms | 398–416 | 5 |
| Cold start | MapLibre GL JS | First frame | 299 ms | 292–305 | 5 |
| Cold start | MapLibre GL JS | Idle | 1048 ms | 992–1056 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 7 | 7–7 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, main thread | First tile request | 421 ms | 408–431 | 5 |
| Cold start | This library, main thread | First frame | 432 ms | 419–444 | 5 |
| Cold start | This library, main thread | Idle | 1044 ms | 984–1111 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 24 | 22–25 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, worker | First tile request | 421 ms | 418–433 | 5 |
| Cold start | This library, worker | First frame | 433 ms | 430–445 | 5 |
| Cold start | This library, worker | Idle | 1060 ms | 1050–1088 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 16 | 15–16 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
### win32-firefox (firefox 159.0)

win32 10.0.26100 x64, AMD EPYC 9V45 96-Core Processor                

GPU: ANGLE (Microsoft, Microsoft Basic Render Driver (0x0000008C) Direct3D11 vs_5_0 ps_5_0), or similar · secure context: yes · screen pixel ratio 1 · map-jr-gl 6.23.1, commit unknown · MapLibre GL JS 6.23.1 · Gecko/20100101 Firefox/159.0

Runs of the page: 1 in 8.6 min.

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 1011 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 68 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 980 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 678 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 397 ms |  | 1 |
| Load to idle | This library, main thread | load event | 675 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 593 ms |  | 1 |
| Load to idle | This library, worker | First frame | 378 ms |  | 1 |
| Load to idle | This library, worker | load event | 593 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 4774 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 6.0 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 93.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 351.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 555 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 1803 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 15.3 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 60.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 96.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 138 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 1303 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 15.5 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 60.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 107.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 155 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 1146 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 26.9 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 36.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 49.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 74 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 633 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 21.2 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 46.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 62.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 90 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 702 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 19.3 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 46.5 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 97.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 148 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 1517 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 29.5 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 34.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 37.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 44 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 1051 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 54.8 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 16.0 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 29.0 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 35 ms |  | 1 |
| Globe | This library, worker | Load to idle | 773 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 57.5 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 17.0 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 20.0 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 34 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: frames per second | 32.0 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: 90th percentile frame gap | 38.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: worst frame gap | 54 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: frames per second | 33.0 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: 90th percentile frame gap | 34.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: worst frame gap | 45 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: frames per second | 43.2 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: 90th percentile frame gap | 35.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: worst frame gap | 99 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: frames per second | 32.6 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: 90th percentile frame gap | 46.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: worst frame gap | 108 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: frames per second | 43.8 fps |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: 90th percentile frame gap | 33.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: worst frame gap | 51 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: frames per second | 30.2 fps |  | 1 |
| Dense labels | This library, main thread | Cairo pan: 90th percentile frame gap | 38.0 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: worst frame gap | 57 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: frames per second | 31.1 fps |  | 1 |
| Dense labels | This library, main thread | Cairo turn: 90th percentile frame gap | 42.0 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: worst frame gap | 54 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: frames per second | 31.5 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: 90th percentile frame gap | 45.0 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: worst frame gap | 86 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: frames per second | 29.3 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: 90th percentile frame gap | 61.0 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: worst frame gap | 90 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: frames per second | 36.9 fps |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: 90th percentile frame gap | 45.0 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: worst frame gap | 66 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: frames per second | 29.0 fps |  | 1 |
| Dense labels | This library, worker | Cairo pan: 90th percentile frame gap | 39.0 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: worst frame gap | 78 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: frames per second | 28.5 fps |  | 1 |
| Dense labels | This library, worker | Cairo turn: 90th percentile frame gap | 39.0 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: worst frame gap | 91 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: frames per second | 31.6 fps |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: 90th percentile frame gap | 48.0 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: worst frame gap | 97 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: frames per second | 31.7 fps |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: 90th percentile frame gap | 53.0 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: worst frame gap | 98 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: frames per second | 36.8 fps |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: 90th percentile frame gap | 45.0 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: worst frame gap | 116 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 25.8 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 39.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 41.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 43 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 29.3 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 33.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 41.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 53 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 24.7 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 40.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 48.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 57 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 41.6 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 23.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 32.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 45 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 22.9 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 43.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 47.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 74 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 22.6 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 41.0 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 65.0 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 83 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 21.8 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 44.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 59.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 66 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 41.8 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 21.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 36.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 66 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 22.7 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 44.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 47.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 52 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 20.9 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 44.0 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 83.0 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 108 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 21.2 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 46.0 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 51.0 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 98 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 40.8 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 20.0 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 43.0 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 61 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 17.0 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 59.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 75.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 79 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 19.8 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 49.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 63.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 91 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 16.4 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 61.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 79.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 89 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 28.1 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 31.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 47.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 78 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 15.0 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 66.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 81.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 94 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 15.1 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 63.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 88.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 115 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 14.6 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 69.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 88.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 94 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 26.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 30.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 70.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 96 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 14.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 67.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 73.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 82 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 13.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 67.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 127.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 160 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 14.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 66.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 71.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 128 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 26.2 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 32.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 62.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 96 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 11.2 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 89.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 121.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 135 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 13.0 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 70.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 108.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 128 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 11.3 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 87.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 123.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 143 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 16.6 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 54.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 85.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 105 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 9.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 104.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 132.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 137 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 9.1 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 105.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 136.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 156 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 9.3 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 102.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 149.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 180 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 15.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 58.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 96.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 161 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 9.7 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 101.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 124.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 124 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 9.3 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 96.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 162.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 263 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 10.1 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 95.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 117.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 213 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 15.9 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 51.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 94.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 119 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 56 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 24.0 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 58.0 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 87 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 18 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 31.3 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 49.0 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 85 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 25 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 32.0 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 50.0 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 109 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 482 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 5.6 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 209.0 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 223 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 12 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 32.9 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 48.0 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 71 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 1 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 32.1 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 51.0 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 125 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 476 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Rate of updates: pictures with new data per second (not dropped frames) | 19.7 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 40.0 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 96 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 388 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 508 ms |  | 1 |
| GeoJSON setData | This library, main thread | Rate of updates: pictures with new data per second (not dropped frames) | 17.3 /s |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 34.2 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 110 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 689 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 353 ms |  | 1 |
| GeoJSON setData | This library, worker | Rate of updates: pictures with new data per second (not dropped frames) | 17.6 /s |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 52.5 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 119 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 519 ms |  | 1 |
| Live trails | This library, main thread | With trails: time of a frame (frameMs of the stats event) | 16.3 ms |  | 1 |
| Live trails | This library, main thread | With trails: worst frame gap in the 400 ms after a new position | 52 ms |  | 1 |
| Live trails | This library, main thread | Without trails: time of a frame (frameMs of the stats event) | 21.8 ms |  | 1 |
| Live trails | This library, main thread | Without trails: worst frame gap in the 400 ms after a new position | 42 ms |  | 1 |
| Live trails | This library, worker | With trails: time of a frame (frameMs of the stats event) | 10.8 ms |  | 1 |
| Live trails | This library, worker | With trails: worst frame gap in the 400 ms after a new position | 82 ms |  | 1 |
| Live trails | This library, worker | Without trails: time of a frame (frameMs of the stats event) | 9.0 ms |  | 1 |
| Live trails | This library, worker | Without trails: worst frame gap in the 400 ms after a new position | 54 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 4152 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 0.0 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 378 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 1136 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 85 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 5262 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 5.0 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 389 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 921 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 46 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 2391 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 342 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 669 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 16 ms |  | 1 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 647 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 18331 ms |  | 1 |
| Images | MapLibre GL JS | Frames per second during the updates | 27.3 fps |  | 1 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 57 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 1.0 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 20 ms |  | 1 |
| Images | This library, main thread | addImage and the icon layer: to idle | 485 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 21698 ms |  | 1 |
| Images | This library, main thread | Frames per second during the updates | 23.0 fps |  | 1 |
| Images | This library, main thread | Worst frame gap during the updates | 64 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 21.0 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 30 ms |  | 1 |
| Images | This library, worker | addImage and the icon layer: to idle | 468 ms |  | 1 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 9076 ms |  | 1 |
| Images | This library, worker | Frames per second during the updates | 20.2 fps |  | 1 |
| Images | This library, worker | Worst frame gap during the updates | 89 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 19.0 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 42 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 765 ms |  | 1 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 2.0 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 1346 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 22.9 fps |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 95 ms |  | 1 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 428 ms |  | 1 |
| Lifecycle | This library, main thread | remove(), median of 8 | 1.0 ms |  | 1 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 |  | 1 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 926 ms |  | 1 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 16.6 fps |  | 1 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 119 ms |  | 1 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 539 ms |  | 1 |
| Lifecycle | This library, worker | remove(), median of 8 | 0.5 ms |  | 1 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 869 ms |  | 1 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 16.9 fps |  | 1 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 182 ms |  | 1 |
| Cold start | MapLibre GL JS | First tile request | 441 ms | 428–461 | 5 |
| Cold start | MapLibre GL JS | First frame | 351 ms | 337–364 | 5 |
| Cold start | MapLibre GL JS | Idle | 1291 ms | 1229–1313 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 7 | 7–7 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 6 | 6–6 | 5 |
| Cold start | This library, main thread | First tile request | 444 ms | 432–454 | 5 |
| Cold start | This library, main thread | First frame | 664 ms | 644–678 | 5 |
| Cold start | This library, main thread | Idle | 1017 ms | 985–1041 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 22 | 22–23 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 7 | 7–7 | 5 |
| Cold start | This library, worker | First tile request | 451 ms | 447–453 | 5 |
| Cold start | This library, worker | First frame | 669 ms | 665–687 | 5 |
| Cold start | This library, worker | Idle | 994 ms | 981–1016 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 16 | 16–16 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 2 | 2–2 | 5 |
### win32-webkit (webkit 27.2)

win32 10.0.26100 x64, AMD EPYC 7763 64-Core Processor                

GPU: Apple GPU · secure context: yes · screen pixel ratio 1 · map-jr-gl 6.23.1, commit unknown · MapLibre GL JS 6.23.1 · AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Safari/605.1.15

Runs of the page: 1 in 11.4 min.

- worker: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 1606 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 223 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 1544 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 1320 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 200 ms |  | 1 |
| Load to idle | This library, main thread | load event | 1320 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 963 ms |  | 1 |
| Load to idle | This library, worker | First frame | 95 ms |  | 1 |
| Load to idle | This library, worker | load event | 963 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 5828 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 2.2 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 164.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 1049.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 1049 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 3587 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 8.4 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 105.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 166.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 253 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 2406 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 8.6 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 103.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 166.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 207 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 2062 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 9.3 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 79.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 205.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 264 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 1930 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 10.9 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 82.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 121.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 221 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 1003 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 11.0 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 85.5 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 117.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 156 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 3201 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 17.0 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 56.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 71.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 85 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 1810 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 44.6 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 21.0 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 26.0 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 53 ms |  | 1 |
| Globe | This library, worker | Load to idle | 1426 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 44.6 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 20.0 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 27.0 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 56 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: frames per second | 14.9 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: 90th percentile frame gap | 94.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo pan: worst frame gap | 120 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: frames per second | 12.1 fps |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: 90th percentile frame gap | 120.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Cairo turn: worst frame gap | 125 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: frames per second | 11.5 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: 90th percentile frame gap | 247.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo zoom in: worst frame gap | 359 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: frames per second | 8.5 fps |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: 90th percentile frame gap | 308.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Tokyo pitch sweep: worst frame gap | 519 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: frames per second | 9.4 fps |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: 90th percentile frame gap | 247.0 ms |  | 1 |
| Dense labels | MapLibre GL JS | Fast zoom from 3 to 15: worst frame gap | 312 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: frames per second | 11.6 fps |  | 1 |
| Dense labels | This library, main thread | Cairo pan: 90th percentile frame gap | 119.0 ms |  | 1 |
| Dense labels | This library, main thread | Cairo pan: worst frame gap | 194 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: frames per second | 12.2 fps |  | 1 |
| Dense labels | This library, main thread | Cairo turn: 90th percentile frame gap | 99.0 ms |  | 1 |
| Dense labels | This library, main thread | Cairo turn: worst frame gap | 136 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: frames per second | 17.5 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: 90th percentile frame gap | 85.0 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo zoom in: worst frame gap | 126 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: frames per second | 12.9 fps |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: 90th percentile frame gap | 129.0 ms |  | 1 |
| Dense labels | This library, main thread | Tokyo pitch sweep: worst frame gap | 165 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: frames per second | 28.4 fps |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: 90th percentile frame gap | 56.0 ms |  | 1 |
| Dense labels | This library, main thread | Fast zoom from 3 to 15: worst frame gap | 139 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: frames per second | 15.9 fps |  | 1 |
| Dense labels | This library, worker | Cairo pan: 90th percentile frame gap | 71.0 ms |  | 1 |
| Dense labels | This library, worker | Cairo pan: worst frame gap | 117 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: frames per second | 16.7 fps |  | 1 |
| Dense labels | This library, worker | Cairo turn: 90th percentile frame gap | 69.0 ms |  | 1 |
| Dense labels | This library, worker | Cairo turn: worst frame gap | 92 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: frames per second | 15.4 fps |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: 90th percentile frame gap | 101.0 ms |  | 1 |
| Dense labels | This library, worker | Tokyo zoom in: worst frame gap | 122 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: frames per second | 11.1 fps |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: 90th percentile frame gap | 164.0 ms |  | 1 |
| Dense labels | This library, worker | Tokyo pitch sweep: worst frame gap | 242 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: frames per second | 19.6 fps |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: 90th percentile frame gap | 112.0 ms |  | 1 |
| Dense labels | This library, worker | Fast zoom from 3 to 15: worst frame gap | 154 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 10.7 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 91.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 105.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 124 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 8.8 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 97.5 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 189.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 238 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 9.6 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 100.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 123.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 137 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 11.0 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 85.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 160.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 244 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 7.8 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 110.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 183.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 274 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 7.3 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 128.5 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 201.0 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 252 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 7.9 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 116.5 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 149.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 212 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 15.8 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 44.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 106.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 224 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 8.8 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 108.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 120.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 184 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 8.4 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 107.0 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 178.0 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 214 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 8.6 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 111.0 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 136.0 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 143 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 18.2 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 43.0 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 85.0 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 189 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 9.7 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 100.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 112.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 118 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 8.5 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 108.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 177.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 177 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 9.0 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 110.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 124.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 134 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 9.8 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 85.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 183.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 244 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 7.5 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 121.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 174.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 206 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 7.2 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 119.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 216.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 249 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 8.0 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 122.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 136.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 143 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 13.4 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 62.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 112.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 138 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 8.5 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 115.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 126.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 128 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 7.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 120.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 163.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 205 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 8.1 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 122.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 136.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 136 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 13.7 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 60.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 103.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 173 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 6.4 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 154.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 164.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 165 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 5.7 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 162.5 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 254.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 267 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 6.2 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 160.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 178.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 183 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 6.5 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 147.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 230.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 233 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 5.7 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 174.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 186.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 190 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 5.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 180.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 234.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 331 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 5.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 172.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 189.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 201 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 8.5 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 98.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 170.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 232 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 5.7 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 173.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 183.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 184 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 5.4 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 169.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 238.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 262 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 5.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 175.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 190.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 201 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 8.7 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 99.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 163.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 187 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 150 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 11.7 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 148.0 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 164 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 6 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 18.4 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 80.0 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 144 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 1 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 18.5 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 79.0 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 149 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 1134 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 2.4 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 564.0 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 564 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 14 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 17.6 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 97.0 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 148 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 2 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 18.1 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 84.0 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 130 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 420 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Rate of updates: pictures with new data per second (not dropped frames) | 7.6 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 8.8 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 146 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 182 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 458 ms |  | 1 |
| GeoJSON setData | This library, main thread | Rate of updates: pictures with new data per second (not dropped frames) | 9.6 /s |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 9.6 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 126 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 323 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 368 ms |  | 1 |
| GeoJSON setData | This library, worker | Rate of updates: pictures with new data per second (not dropped frames) | 9.5 /s |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 9.6 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 193 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 205 ms |  | 1 |
| Live trails | This library, main thread | With trails: time of a frame (frameMs of the stats event) | 13.0 ms |  | 1 |
| Live trails | This library, main thread | With trails: worst frame gap in the 400 ms after a new position | 86 ms |  | 1 |
| Live trails | This library, main thread | Without trails: time of a frame (frameMs of the stats event) | 7.0 ms |  | 1 |
| Live trails | This library, main thread | Without trails: worst frame gap in the 400 ms after a new position | 60 ms |  | 1 |
| Live trails | This library, worker | With trails: time of a frame (frameMs of the stats event) | 11.2 ms |  | 1 |
| Live trails | This library, worker | With trails: worst frame gap in the 400 ms after a new position | 94 ms |  | 1 |
| Live trails | This library, worker | Without trails: time of a frame (frameMs of the stats event) | 7.1 ms |  | 1 |
| Live trails | This library, worker | Without trails: worst frame gap in the 400 ms after a new position | 59 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 7084 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 404 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 2060 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 158 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 8550 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 377 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 1978 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 26 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 9312 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 316 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 2022 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 22 ms |  | 1 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 781 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 34910 ms |  | 1 |
| Images | MapLibre GL JS | Frames per second during the updates | 14.3 fps |  | 1 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 105 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 1.0 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 71 ms |  | 1 |
| Images | This library, main thread | addImage and the icon layer: to idle | 418 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 40709 ms |  | 1 |
| Images | This library, main thread | Frames per second during the updates | 12.3 fps |  | 1 |
| Images | This library, main thread | Worst frame gap during the updates | 169 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 2.0 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 80 ms |  | 1 |
| Images | This library, worker | addImage and the icon layer: to idle | 430 ms |  | 1 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 39943 ms |  | 1 |
| Images | This library, worker | Frames per second during the updates | 12.5 fps |  | 1 |
| Images | This library, worker | Worst frame gap during the updates | 112 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 14.0 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 67 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 1604 ms |  | 1 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 26.5 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 2564 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 10.1 fps |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 172 ms |  | 1 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 873 ms |  | 1 |
| Lifecycle | This library, main thread | remove(), median of 8 | 31.5 ms |  | 1 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 |  | 1 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 2452 ms |  | 1 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 8.9 fps |  | 1 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 240 ms |  | 1 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 872 ms |  | 1 |
| Lifecycle | This library, worker | remove(), median of 8 | 26.0 ms |  | 1 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 2358 ms |  | 1 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 8.9 fps |  | 1 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 233 ms |  | 1 |
| Cold start | MapLibre GL JS | First tile request | 550 ms | 546–582 | 5 |
| Cold start | MapLibre GL JS | First frame | 494 ms | 491–527 | 5 |
| Cold start | MapLibre GL JS | Idle | 2068 ms | 2041–2152 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 9 | 9–9 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, main thread | First tile request | 501 ms | 495–519 | 5 |
| Cold start | This library, main thread | First frame | 552 ms | 545–624 | 5 |
| Cold start | This library, main thread | Idle | 2023 ms | 1932–2028 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 28 | 28–28 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, worker | First tile request | 502 ms | 491–514 | 5 |
| Cold start | This library, worker | First frame | 556 ms | 541–587 | 5 |
| Cold start | This library, worker | Idle | 2015 ms | 1948–2058 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 28 | 28–28 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
## Failed behaviour tests

### darwin-firefox-interact

```
FAIL  [main] vertical-perspective: buildings and fills at zoom 16 to 20 are drawn as in MapLibre GL JS (#5224, #5219) [{"zoom":16,"pitch":60,"mjr":6696,"ml":6696,"off":37.2735},{"zoom":17,"pitch":0,"mjr":726,"ml":724,"off":66.12},{"zoom":20,"pitch":60,"mjr":6699,"ml":6699,"off":0.0365}]
FAIL  [main] vertical-perspective: a large fill covers the ground at zoom 20 and 22 and a high pitch (#5219) [{"zoom":20,"pitch":85,"mjr":2137,"ml":8},{"zoom":22,"pitch":60,"mjr":0,"ml":0},{"zoom":22,"pitch":85,"mjr":0,"ml":0}]
FAIL  [main] a large fill covers the ground up to the sky at zoom 17 to 20 and a high pitch (#5475) [{"zoom":17,"fill":145004,"background":4007},{"zoom":18,"fill":7874,"background":139184},{"zoom":19,"fill":151566,"background":369},{"zoom":20,"fill":746,"background":90796}]
FAIL  [main] vertical-perspective: a large fill has no gaps between its tiles at zoom 22 (#5219) {"mjr":86655,"ml":68750}
FAIL  [main] vertical-perspective: the background covers the ground at zoom 16 to 20 and a high pitch (#5223) [{"mjr":0.297,"ml":0.0485},{"mjr":53.60549999999999,"ml":0.0805},{"mjr":58.771499999999996,"ml":0.0075}]
FAIL  [main] sky: the fog without 3D terrain, flat and on the globe, is that of MapLibre GL JS (#5190) {"flat":{"off":13.1035,"fog":5.153,"sky":0.003},"turned":{"off":0,"fog":18.9695,"sky":23.176},"globe":{"off":7.0504999999999995,"fog":10.1625,"sky":0.2805},"near":{"off":0,"fog":17.017,"sky":2.0915},"setSky":{"off":4.9345,"before":0.2525},"model":{"off":10.1675},"modelUnderBuilding":{"off":10.1675},"sphere":{"off":0},"ground":[{"mjr":0.297,"ml":0.0485},{"mjr":53.60549999999999,"ml":0.0805},{"mjr":58.771499999999996,"ml":0.0075}],"high":[{"zoom":16,"pitch":60,"mjr":6696,"ml":6696,"off":37.2735},{"zoom":17,"pitch":0,"mjr":726,"ml":724,"off":66.12},{"zoom":20,"pitch":60,"mjr":6699,"ml":6699,"off":0.0365}],"large":[{"zoom":20,"pitch":85,"mjr":2137,"ml":8},{"zoom":22,"pitch":60,"mjr":0,"ml":0},{"zoom":22,"pitch":85,"mjr":0,"ml":0}],"edge":[{"zoom":17,"fill":145004,"background":4007},{"zoom":18,"fill":7874,"background":139184},{"zoom":19,"fill":151566,"background":369},{"zoom":20,"fill":746,"background":90796}],"seam":{"mjr":86655,"ml":68750}}
FAIL  [main] sky: the fog on 3D terrain is that of MapLibre GL JS (#5209) {"off":1.968,"fog":12.42,"sky":0.006}
FAIL  [main] sky: the fog on 3D terrain on the globe is that of MapLibre GL JS (#5210) {"error":"Error: the map of ml was not idle in 30 s"}
FAIL  [main] paint transitions: setPaintProperty and setStyle with diff move a colour over its transition, idle waits, diff: false is at once (#960) {"start":0,"middle":214,"idleInMiddle":true,"end":255,"diffMiddle":124,"instant":255}
FAIL  [main] a building height from the zoom and a property is that of the zoom of the map between two levels, also for a query (#5259) {"off":[15.16],"found":["0000011111111111110000000","0000011111111111110000000"]}
FAIL  [main] the gradient of the sky at zoom 17 and pitch 80 starts where it does in MapLibre GL JS (#5211) {"off":[21.24]}
FAIL  [main] the globe: a line north of 85.05° N or south of 85.05° S has the width of MapLibre GL JS within 2%, and Mercator clips it at the edge of the world (#2307) {"ours globe 88":796,"ml globe 88":792,"ours globe -88":805,"ml globe -88":717,"ours globe 84":764,"ml globe 84":756,"ours mercator 88":300,"ml mercator 88":300}
FAIL  [main] the globe: a building has the color of MapLibre GL JS (#5311) [{"mjr":0,"ml":90000,"missing":90000,"off":90000},{"mjr":90000,"ml":90000,"missing":0,"off":0}]
FAIL  [main] the globe: a fill is drawn on both sides of the antimeridian during the change to Mercator (#5306) [{"mjr":36878,"ml":37188,"missing":18831,"off":46731},{"mjr":77223,"ml":56696,"missing":9243,"off":42547}]
FAIL  [main] vertical-perspective: a large fill of a source with a low maxzoom covers the ground at zoom 20 to 22 (#5305) [{"mjr":0,"ml":0,"missing":0,"off":113240},{"mjr":0,"ml":0,"missing":0,"off":136174},{"mjr":0,"ml":0,"missing":0,"off":53}]
FAIL  [main] vertical-perspective: a fill has no gaps between its tiles from zoom 4 to 20 (#5300) [{"mjr":480000,"ml":480000,"missing":0,"off":0},{"mjr":473579,"ml":473579,"missing":0,"off":0},{"mjr":480000,"ml":480000,"missing":0,"off":0},{"mjr":333046,"ml":333046,"missing":0,"off":0},{"mjr":444495,"ml":444495,"missing":0,"off":0},{"mjr":0,"ml":0,"missing":0,"off":0}]
FAIL  [main] queryRenderedFeatures: line-offset on a polygon over several tiles with sharp corners is found where it is drawn, and nowhere else (#5318, #5319) {"ours30":{"found":306,"missed":8673,"extra":0},"ml30":{"found":73,"missed":0,"extra":42},"ours-30":{"found":530,"missed":8449,"extra":0},"ml-30":{"found":96,"missed":10,"extra":0}}
FAIL  [main] the icon of a polygon with a hole, of a U, of a convex polygon and of each polygon of a MultiPolygon is at the place of MapLibre GL JS, for GeoJSON and a vector tile (#5533) {"features":{"geojson 4":5,"geojson 7":1,"vector 4":5,"vector 7":1,"water":1,"building":1},"geojson 4":{"ours":[[443.5,200.5],[202.5,202.5],[269.5,304.5],[120.5,381.5],[368.5,412.5],[461.5,461.5]],"ml":[[443.5,200.5],[202.5,202.5],[269.5,304.5],[120.5,381.5],[368.5,411.5],[461.5,461.5]]},"geojson 7":{"ours":[[120.5,390.5]],"ml":[[120.5,390.5]]},"vector 4":{"ours":[[443.5,200.5],[202.5,202.5],[269.5,304.5],[120.5,381.5],[368.5,412.5],[461.5,461.5]],"ml":[[443.5,200.5],[202.5,202.5],[269.5,304.5],[120.5,381.5],[368.5,411.5],[461.5,461.5]]},"vector 7":{"ours":[[120.5,390.5]],"ml":[[120.5,390.5]]},"water":{"ours":[[255.5,255.5],[767.5,255.5],[896.5,638.5],[255.5,767.5]],"ml":[[255.5,255.5],[767.5,255.5],[896.5,638.5],[255.5,767.5]]},"building":{"ours":[[514.5,489.5]],"ml":[[433.5,433.5],[592.5,433.5],[433.5,567.5],[592.5,567.5]]}}
FAIL  [main] compat: the text of a label whose icon-size is 0 and larger at the next level looks (#5874) as in MapLibre GL JS {"0 at this level, pitch 0":{"off":0,"dark":610},"0 at this level, pitch 60":{"off":0,"dark":611},"between two levels, pitch 0":{"off":0,"dark":612},"between two levels, pitch 60":{"off":0,"dark":613},"a size for each feature, pitch 0":{"off":0,"dark":610},"a size for each feature, pitch 60":{"off":0,"dark":611},"on a line, pitch 0":{"off":0,"dark":620},"on a line, pitch 60":{"off":0,"dark":308},"on a line on the globe, pitch 0":{"off":123,"dark":615},"on a line on the globe, pitch 60":{"off":80,"dark":313},"the box, pitch 0":{"off":0,"dark":392},"the box, pitch 60":{"off":0,"dark":392}}
FAIL  [main] compat: text with a font-scale of 0.5 and an empty line is at the height of MapLibre GL JS at a line height of 1, 1.2 and 1.8 and at four anchors, in both renderers (#6046) {"ml":[{"y":82.1,"n":74},{"y":81.1,"n":74},{"y":78.2,"n":74},{"y":102.1,"n":74},{"y":105.1,"n":74},{"y":114.1,"n":74},{"y":62.1,"n":74},{"y":57.1,"n":74},{"y":42.1,"n":74},{"y":102.2,"n":74},{"y":105.2,"n":75},{"y":114.2,"n":74}],"main":[{"y":70,"n":933},{"y":78.8,"n":939},{"y":84,"n":1320},{"y":75.8,"n":1116},{"y":60.5,"n":1013},{"y":42.5,"n":664},{"y":45.1,"n":359},{"y":37.3,"n":154},{"y":42.2,"n":74},{"y":102.2,"n":75},{"y":105.2,"n":75},{"y":114.2,"n":75}],"worker":[{"y":70,"n":933},{"y":78.8,"n":939},{"y":84,"n":1320},{"y":75.8,"n":1116},{"y":60.5,"n":1013},{"y":42.5,"n":664},{"y":45.1,"n":359},{"y":37.3,"n":154},{"y":42.2,"n":74},{"y":102.2,"n":75},{"y":105.2,"n":75},{"y":114.2,"n":75}]}
FAIL  [main] on the globe a large icon on the ground far from the center is drawn on the pixels of MapLibre GL JS, also edge on, with both renderers (#2297, #2575) {"mjr main -60,20":[71,10],"mjr main -75,30":[334,11],"mjr worker -60,20":[71,10],"mjr worker -75,30":[334,11]}
FAIL  [main] compat: a line with a color for each feature has its colors where its line-pattern has ended, and the image has no alpha of them (#5567) {"image":[[0,0,0],[0,0,0]],"color":[[255,0,0],[102,0,0]],"later":[[0,255,0],[0,255,0]],"far":{"far":[[255,0,0],[255,0,0],[255,0,0],[255,0,0],[255,0,0]],"y":43.79478917175945}}
FAIL  [main] compat: on a pitched map the soft edge of a line is as wide on the screen whichever way the line runs, as in MapLibre GL JS (#2064) {"line":{"across":0,"toward":0,"y":-1},"gap":{"across":0,"toward":0,"y":-1}}
FAIL  [main] compat: line-offset keeps sharp corners, even dashes and the ends of a ring, from the data, after setPaintProperty and on the globe, as MapLibre GL JS (#5214) {"data":{"dark":5068,"ours":5083,"off":0},"zero":{"dark":4796,"ours":4809,"off":0},"set":{"dark":4247,"ours":4261,"off":0},"back":{"dark":4796,"ours":4809,"off":0},"globe":{"dark":5002,"ours":5059,"off":0.72}}
FAIL  [main] compat: on a pitched map a line across a tile edge has each pixel drawn once, with no hole and no pixel drawn twice (#2443) [{"pitch":60,"bearing":-40,"inside":67224,"holes":0,"twice":0},{"pitch":60,"bearing":200,"inside":60913,"holes":12,"twice":0},{"pitch":60,"bearing":250,"inside":78714,"holes":0,"twice":0},{"pitch":50,"bearing":300,"inside":74809,"holes":0,"twice":0}]
FAIL  [main] maplibre-compat: a custom layer between two style layers draws in its place, with the matrix of MapLibre GL JS (flat, and with bearing and pitch) {"flat":{"inside":"red","covered":"blue","outside":"white","edgeIn":"red","edgeOut":"white","fillOnly":"blue"},"tilted":{"inside":["red","red","red","red"],"outside":["red","red","red","red"],"covered":"red"},"matrix":2.842170943040401e-14,"close":0.000008173728397421397}
FAIL  [main] maplibre-compat and createMap: renderWorldCopies: false keeps the view and markers in one world as MapLibre does (setRenderWorldCopies moves the view only at the next camera change), and draws and covers no other copy (#1710) {"ml":[[74.5312,0,0],[-153.6328,10,2],[166.8164,-20,3],[30,0,3],["project",3982.2222],[-166.8164,0],false,true,["kept",190],["moved",127.2656]],"compat":[[74.5312,0,0],[-153.6328,10,2],[166.8164,-20,3],[30,0,3],["project",3982.2222],[-166.8164,0],false,true,["kept",190],["moved",127.2656]],"drawn":[[false,"0,1"],[false,"0"]],"main":[[74.5312,0],0,190]}
FAIL  [main] maplibre-compat: load waits for the data of a setData before it (#5698) {"calls":1,"during":true,"load":[255,0],"idle":true}
FAIL  main: 3D terrain: each point of the screen finds the fill that is drawn there, as in MapLibre GL JS (#5801) {"maplibre":{"exaggeration 1, zoom 12.5, pitch 30, bearing 0":"1111111111111111111111111111111111111111","exaggeration 3, zoom 12.5, pitch 60, bearing 0":"1111111111111111111111111111111111111111","exaggeration 3, zoom 13, pitch 60, bearing 40":"1111111111111111111111111111111111111111","exaggeration 1, zoom 11, pitch 80, bearing 0":"0000000000111111111111111111111111111111"},"compat":{"exaggeration 1, zoom 12.5, pitch 30, bearing 0":"1111111111111111111111111111111111111111","exaggeration 3, zoom 12.5, pitch 60, bearing 0":"1111111111111111111111111111111111111111","exaggeration 3, zoom 13, pitch 60, bearing 40":"1111111111111111111111111111111111111111","exaggeration 1, zoom 11, pitch 80, bearing 0":"0000000000111111111111111111111111111111","wrong":["exaggeration 1, zoom 14.5, pitch 80, bearing 40: 5,295 found true"]}}
FAIL  [worker] vertical-perspective: buildings and fills at zoom 16 to 20 are drawn as in MapLibre GL JS (#5224, #5219) [{"zoom":16,"pitch":60,"mjr":6696,"ml":6696,"off":37.2735},{"zoom":17,"pitch":0,"mjr":726,"ml":724,"off":66.12},{"zoom":20,"pitch":60,"mjr":6699,"ml":6699,"off":0.0365}]
FAIL  [worker] vertical-perspective: a large fill covers the ground at zoom 20 and 22 and a high pitch (#5219) [{"zoom":20,"pitch":85,"mjr":2137,"ml":8},{"zoom":22,"pitch":60,"mjr":0,"ml":0},{"zoom":22,"pitch":85,"mjr":0,"ml":0}]
FAIL  [worker] a large fill covers the ground up to the sky at zoom 17 to 20 and a high pitch (#5475) [{"zoom":17,"fill":145004,"background":4007},{"zoom":18,"fill":9752,"background":137876},{"zoom":19,"fill":151566,"background":369},{"zoom":20,"fill":746,"background":90796}]
FAIL  [worker] vertical-perspective: a large fill has no gaps between its tiles at zoom 22 (#5219) {"mjr":86655,"ml":68750}
FAIL  [worker] vertical-perspective: the background covers the ground at zoom 16 to 20 and a high pitch (#5223) [{"mjr":0.297,"ml":0.0485},{"mjr":53.60549999999999,"ml":0.0805},{"mjr":58.771499999999996,"ml":0.0075}]
FAIL  [worker] sky: the fog without 3D terrain, flat and on the globe, is that of MapLibre GL JS (#5190) {"flat":{"off":13.1035,"fog":5.153,"sky":0.003},"turned":{"off":0,"fog":18.9695,"sky":23.176},"globe":{"off":0,"fog":17.161,"sky":0.3485},"near":{"off":0,"fog":17.017,"sky":2.0915},"setSky":{"off":4.9345,"before":0.2525},"model":{"off":10.1675},"modelUnderBuilding":{"off":10.1675},"sphere":{"off":0},"ground":[{"mjr":0.297,"ml":0.0485},{"mjr":53.60549999999999,"ml":0.0805},{"mjr":58.771499999999996,"ml":0.0075}],"high":[{"zoom":16,"pitch":60,"mjr":6696,"ml":6696,"off":37.2735},{"zoom":17,"pitch":0,"mjr":726,"ml":724,"off":66.12},{"zoom":20,"pitch":60,"mjr":6699,"ml":6699,"off":0.0365}],"large":[{"zoom":20,"pitch":85,"mjr":2137,"ml":8},{"zoom":22,"pitch":60,"mjr":0,"ml":0},{"zoom":22,"pitch":85,"mjr":0,"ml":0}],"edge":[{"zoom":17,"fill":145004,"background":4007},{"zoom":18,"fill":9752,"background":137876},{"zoom":19,"fill":151566,"background":369},{"zoom":20,"fill":746,"background":90796}],"seam":{"mjr":86655,"ml":68750}}
FAIL  [worker] sky: the fog on 3D terrain is that of MapLibre GL JS (#5209) {"off":1.9720000000000002,"fog":12.416,"sky":0.006}
FAIL  [worker] sky: the fog on 3D terrain on the globe is that of MapLibre GL JS (#5210) {"off":2.752,"fog":15.758,"sky":0.396}
FAIL  [worker] a building height from the zoom and a property is that of the zoom of the map between two levels, also for a query (#5259) {"off":[15.16],"found":["0000011111111111110000000","0000011111111111110000000"]}
FAIL  [worker] the gradient of the sky at zoom 17 and pitch 80 starts where it does in MapLibre GL JS (#5211) {"off":[21.24]}
FAIL  [worker] the globe: a line north of 85.05° N or south of 85.05° S has the width of MapLibre GL JS within 2%, and Mercator clips it at the edge of the world (#2307) {"ours globe 88":796,"ml globe 88":792,"ours globe -88":805,"ml globe -88":717,"ours globe 84":764,"ml globe 84":756,"ours mercator 88":300,"ml mercator 88":300}
FAIL  [worker] the globe: a building has the color of MapLibre GL JS (#5311) [{"mjr":0,"ml":90000,"missing":90000,"off":90000},{"mjr":90000,"ml":90000,"missing":0,"off":0}]
FAIL  [worker] the globe: a fill is drawn on both sides of the antimeridian during the change to Mercator (#5306) [{"mjr":36878,"ml":38042,"missing":19983,"off":47605},{"mjr":77223,"ml":56696,"missing":9243,"off":42547}]
FAIL  [worker] vertical-perspective: a large fill of a source with a low maxzoom covers the ground at zoom 20 to 22 (#5305) [{"mjr":0,"ml":0,"missing":0,"off":113240},{"mjr":0,"ml":0,"missing":0,"off":136174},{"mjr":0,"ml":0,"missing":0,"off":53}]
FAIL  [worker] vertical-perspective: a fill has no gaps between its tiles from zoom 4 to 20 (#5300) [{"mjr":480000,"ml":480000,"missing":0,"off":0},{"mjr":473579,"ml":473579,"missing":0,"off":0},{"mjr":480000,"ml":480000,"missing":0,"off":0},{"mjr":333046,"ml":333046,"missing":0,"off":0},{"mjr":444495,"ml":444495,"missing":0,"off":0},{"mjr":0,"ml":0,"missing":0,"off":0}]
FAIL  [worker] the test run was completed (area events) page.evaluate: [map-jr-gl] E44 https://map-jr.org/e/44 mime="image/png" err=[Exception... "Failure"  nsresult: "0x80004005 (NS_ERROR_FAILURE)"  location: "JS frame :: blob:http://localhost:8080/02201487-48d2-4fd2-b4f1-37b7f82b9499 :: frame :: line 174"  data: no]
FAIL  [worker] queryRenderedFeatures: line-offset on a polygon over several tiles with sharp corners is found where it is drawn, and nowhere else (#5318, #5319) {"ours30":{"found":306,"missed":8673,"extra":0},"ml30":{"found":73,"missed":0,"extra":42},"ours-30":{"found":530,"missed":8449,"extra":0},"ml-30":{"found":96,"missed":10,"extra":0}}
FAIL  [worker] 3D terrain: the labels of a vector tile that arrives show in the same frame as its fills, also while the picture of the ground tile waits for more data (#4300) {"go":false,"bad":0,"frames":166,"last":[3522,768],"renderer":"worker","ms":3026}
FAIL  [worker] the icon of a polygon with a hole, of a U, of a convex polygon and of each polygon of a MultiPolygon is at the place of MapLibre GL JS, for GeoJSON and a vector tile (#5533) {"features":{"geojson 4":5,"geojson 7":1,"vector 4":5,"vector 7":1,"water":1,"building":1},"geojson 4":{"ours":[[443.5,200.5],[202.5,202.5],[269.5,304.5],[120.5,381.5],[368.5,412.5],[461.5,461.5]],"ml":[[443.5,200.5],[202.5,202.5],[269.5,304.5],[120.5,381.5],[368.5,411.5],[461.5,461.5]]},"geojson 7":{"ours":[[120.5,390.5]],"ml":[[120.5,390.5]]},"vector 4":{"ours":[[443.5,200.5],[202.5,202.5],[269.5,304.5],[120.5,381.5],[368.5,412.5],[461.5,461.5]],"ml":[[443.5,200.5],[202.5,202.5],[269.5,304.5],[120.5,381.5],[368.5,411.5],[461.5,461.5]]},"vector 7":{"ours":[[120.5,390.5]],"ml":[[120.5,390.5]]},"water":{"ours":[[255.5,255.5],[767.5,255.5],[896.5,638.5],[255.5,767.5]],"ml":[[255.5,255.5],[767.5,255.5],[896.5,638.5],[255.5,767.5]]},"building":{"ours":[[514.5,489.5]],"ml":[[433.5,433.5],[592.5,433.5],[433.5,567.5],[592.5,567.5]]}}
FAIL  [worker] compat: the text of a label whose icon-size is 0 and larger at the next level looks (#5874) as in MapLibre GL JS {"0 at this level, pitch 0":{"off":0,"dark":610},"0 at this level, pitch 60":{"off":0,"dark":611},"between two levels, pitch 0":{"off":0,"dark":612},"between two levels, pitch 60":{"off":0,"dark":613},"a size for each feature, pitch 0":{"off":0,"dark":610},"a size for each feature, pitch 60":{"off":0,"dark":611},"on a line, pitch 0":{"off":0,"dark":620},"on a line, pitch 60":{"off":0,"dark":308},"on a line on the globe, pitch 0":{"off":123,"dark":615},"on a line on the globe, pitch 60":{"off":80,"dark":313},"the box, pitch 0":{"off":0,"dark":392},"the box, pitch 60":{"off":0,"dark":392}}
FAIL  [worker] compat: a line with a color for each feature has its colors where its line-pattern has ended, and the image has no alpha of them (#5567) {"image":[[0,0,0],[0,0,0]],"color":[[255,0,0],[102,0,0]],"later":[[0,255,0],[0,255,0]],"far":{"far":[[255,0,0],[255,0,0],[255,0,0],[255,0,0],[255,0,0]],"y":43.79478917175945}}
FAIL  [worker] compat: line-offset keeps sharp corners, even dashes and the ends of a ring, from the data, after setPaintProperty and on the globe, as MapLibre GL JS (#5214) {"data":{"dark":5068,"ours":5083,"off":0},"zero":{"dark":4796,"ours":4809,"off":0},"set":{"dark":4247,"ours":4261,"off":0},"back":{"dark":4796,"ours":4809,"off":0},"globe":{"dark":5002,"ours":5059,"off":0.72}}
FAIL  [worker] maplibre-compat: load waits for the data of a setData before it (#5698) {"calls":1,"during":true,"load":[255,0],"idle":true}
FAIL  worker: 3D terrain: each point of the screen finds the fill that is drawn there, as in MapLibre GL JS (#5801) {"maplibre":{"exaggeration 1, zoom 12.5, pitch 30, bearing 0":"1111111111111111111111111111111111111111","exaggeration 3, zoom 12.5, pitch 60, bearing 0":"1111111111111111111111111111111111111111","exaggeration 3, zoom 13, pitch 60, bearing 40":"1111111111111111111111111111111111111111","exaggeration 1, zoom 11, pitch 80, bearing 0":"0000000000111111111111111111111111111111"},"compat":{"exaggeration 1, zoom 12.5, pitch 30, bearing 0":"1111111111111111111111111111111111111111","exaggeration 3, zoom 12.5, pitch 60, bearing 0":"1111111111111111111111111111111111111111","exaggeration 3, zoom 13, pitch 60, bearing 40":"1111111111111111111111111111111111111111","exaggeration 1, zoom 11, pitch 80, bearing 0":"0000000000111111111111111111111111111111","wrong":["exaggeration 1, zoom 14.5, pitch 80, bearing 40: 5,295 found true"]}}
FAIL  [worker] no page errors "Error: Program "circle":  ," {file: "blob:http://localhost:8080/02201487-48d2-4fd2-b4f1-37b7f82b9499" line: 173}]
```

### darwin-firefox-rest

```
FAIL  [worker] a color and an opacity that read the zoom and the feature blend each along its own curve (#2791) {"line":[204,102,153],"fill":[255,255,255],"circle":[204,102,153]}
FAIL  [worker] a tilted map draws buildings close in front of the camera, and of two far walls that nearly touch the nearer one (#5494) {"mercator 12":"red","mercator 24":"red","mercator 48":"none","vertical-perspective 12":"red","vertical-perspective 24":"red","vertical-perspective 48":"red","far":"red"}
FAIL  [main] a color and an opacity that read the zoom and the feature blend each along its own curve (#2791) {"line":[204,102,153],"fill":[255,255,255],"circle":[204,102,153]}
FAIL  [main] a tilted map draws buildings close in front of the camera, and of two far walls that nearly touch the nearer one (#5494) {"mercator 12":"red","mercator 24":"red","mercator 48":"none","vertical-perspective 12":"red","vertical-perspective 24":"red","vertical-perspective 48":"red","far":"red"}
FAIL  a raster tile whose reload answers 404 loses its old image, and a tile of a lower zoom stands in (#2124) {"first":"0,0,255","last":"255,0,0"}
FAIL  a circle behind the centre of a pitched map is smaller, and circle-pitch-scale: viewport keeps its size (#567) {"usual":[179,215],"viewport":[182,218]}
FAIL  circle-pitch-alignment: map draws the circle on the map, with either circle-pitch-scale (#567) {"flat":[179,205],"flatViewport":[183,206]}
FAIL  worker: the raster 0.5 on the globe fills the cap of the pole at [0, 85], zoom 3, once (#2664) {"n":0,"at":[],"cap":1970,"gray":1956,"twice":0}
FAIL  main: the raster on the globe fills the cap of the pole at [0, 85], zoom 3, once (#2664) {"n":0,"at":[],"cap":1970,"gray":1956,"twice":0}
FAIL  main: the raster 0.5 on the globe fills the cap of the pole at [0, 85], zoom 3, once (#2664) {"n":0,"at":[],"cap":1970,"gray":1956,"twice":0}
```

### darwin-webkit-interact

```
FAIL  [worker] maplibre-compat: the first render with loaded() true has the picture of the map at rest, after the globe, labels that fade, a filter, a new size, a TileJSON and a custom layer, and toBlob() has it too (#6095) {"globe":0,"mercator":0,"labels that fade in":9878,"fitBounds":0,"filter":0,"a new width":0,"the width of before":0,"toBlob() during a transition":0,"toBlob() during an ease":0,"TileJSON":0,"custom layer":0,"second custom layer":0}
```

### darwin-webkit-rest

```
(none)
```

### linux-chromium-interact

```
FAIL  [main] 3D terrain: a zoom or a tilt about a place in the sky or on a mountain as high as the camera moves the map as in MapLibre GL JS (#5963) {"wrong":["wheel on the slope: 401, not 260"],"got":{"wheel on the peak":0,"wheel on the slope":401,"wheel in the sky":0,"zoom in on the slope":0,"zoom out from the peak":0,"zoom out from the slope":0,"tilt about the slope":0,"zoom in on the lower slope":231,"the terrain goes away during a zoom":26}}
```

### linux-chromium-rest

```
(none)
```

### linux-firefox-interact

```
FAIL  [worker] maplibre-compat: a jumpTo in each of 60 frames fires about one render for each, and loaded() is true in them (#6094) {"renders":57,"loaded":0}
```

### linux-firefox-rest

```
(none)
```

### linux-webkit-interact

```
FAIL  [main] the globe: each kind of move ends at the smallest zoom that MapLibre GL JS has at the latitude, and the button to zoom out is disabled there (#5885) {"ml0":{"jump":0,"ease":0,"fly":0,"wheel":0,"raised":1,"mercator":0},"ml30":{"jump":-0.208,"ease":-0.208,"fly":-0.05,"wheel":-0.208,"raised":0.792,"mercator":0},"ml-60":{"jump":-1,"ease":-1,"fly":-0.208,"wheel":-1,"raised":0.5,"mercator":0},"jr0":{"jump":0,"off":true,"ease":0,"fly":0,"wheel":0,"raised":1,"mercator":0},"jr30":{"jump":-0.208,"off":true,"ease":-0.208,"fly":-0.05,"wheel":-0.208,"raised":0.792,"mercator":0},"jr-60":{"jump":-1,"off":true,"ease":-1,"fly":-0.208,"wheel":-1,"raised":0,"mercator":0}}
FAIL  [main] vertical-perspective: 3D terrain below sea level and far above it is drawn at zoom 16 to 18, as in MapLibre GL JS (#5301) [{"mjr":87928,"ml":87904,"missing":824,"off":1912},{"mjr":85905,"ml":83880,"missing":975,"off":4328},{"mjr":87928,"ml":87844,"missing":2072,"off":4232},{"mjr":87927,"ml":87932,"missing":5,"off":307}]
FAIL  [main] a hillshade over a plane has one color, also at the borders of elevation tiles that arrive one after the other, with and without 3D terrain (#5394) {"flat":{"idle":true,"lo":189,"hi":220,"most":1},"terrain":{"idle":true,"lo":200,"hi":212,"most":1},"pictures":{"quiet":true,"before":4,"idle":true,"again":1,"lo":216,"hi":230,"most":1}}
FAIL  [worker] vertical-perspective: 3D terrain below sea level and far above it is drawn at zoom 16 to 18, as in MapLibre GL JS (#5301) [{"mjr":87928,"ml":87904,"missing":824,"off":1912},{"mjr":85905,"ml":83880,"missing":975,"off":4328},{"mjr":87928,"ml":87844,"missing":2072,"off":4232},{"mjr":87927,"ml":87932,"missing":5,"off":307}]
FAIL  [worker] a hillshade over a plane has one color, also at the borders of elevation tiles that arrive one after the other, with and without 3D terrain (#5394) {"flat":{"idle":true,"lo":189,"hi":220,"most":1},"terrain":{"idle":true,"lo":200,"hi":212,"most":1},"pictures":{"idle":true,"again":4,"lo":216,"hi":230,"most":1}}
```

### linux-webkit-rest

```
FAIL  [main] queryFeatures finds a circle, a live circle and a line of a source with heightMode where they are drawn, and not on the ground under them (#5345) {"circle pitched":{"drawn":7,"wrong":0,"all":"1,false"},"circle turned":{"drawn":7,"wrong":4,"first":[300,120,1,0],"all":"1,false"},"circle flat":{"drawn":7,"wrong":0,"all":"1,false"},"ground pitched":{"drawn":3,"wrong":0,"all":"1,false"},"ground turned":{"drawn":5,"wrong":0,"all":"1,false"},"ground flat":{"drawn":9,"wrong":0,"all":"1,false"},"live pitched":{"drawn":7,"wrong":0,"all":"1,false"},"live turned":{"drawn":7,"wrong":0,"all":"1,false"},"live flat":{"drawn":7,"wrong":0,"all":"1,false"},"line pitched":{"drawn":2,"wrong":0,"all":"1,false"},"line turned":{"drawn":12,"wrong":0,"all":"1,false"},"line flat":{"drawn":5,"wrong":0,"all":"1,false"},"climb pitched":{"drawn":4,"wrong":0,"all":"1,false"},"climb turned":{"drawn":8,"wrong":0,"all":"1,false"},"climb flat":{"drawn":6,"wrong":0,"all":"1,false"}}
```

### win32-chromium-interact

```
(none)
```

### win32-chromium-rest

```
(none)
```

### win32-firefox-interact

```
FAIL  [worker] maplibre-compat: a jumpTo in each of 60 frames fires about one render for each, and loaded() is true in them (#6094) {"renders":57,"loaded":0}
```

### win32-firefox-rest

```
(none)
```

### win32-webkit-interact

```
FAIL  no check finished within 120 s after "[main] a turn right after the press that stops a fling has a movestart and a moveend of its own, as in MapLibre GL JS (#6024)"; the pages are closed and the suite moves on
FAIL  [main] a turn and a tilt with the mouse start 3 px from the press, with the whole way from there, as in MapLibre GL JS (#6042) {"ours":{"2 px":"40.0 20.0","2 px up":"40.0 20.0","there and back":"40.0 20.0","3 px":"42.4 20.0 movestart rotatestart rotateend moveend","3 px up":"40.0 21.5 movestart pitchstart pitchend moveend","in steps":"40.0 20.0","Ctrl, 2 px":"40.0 20.0 click","Ctrl, 3 px":"40.0 20.0"},"ml":"Error: page.evaluate: Target page, context or browser has been closed"}
FAIL  [main] compat: contextmenu comes once after mouseup, and not for a press that turns the map (#6043) {"error":"Error: page.evaluate: Target page, context or browser has been closed"}
FAIL  [main] main API: contextmenu comes once after mouseup, and not for a press that turns the map (#6043) {"error":"Error: page.evaluate: Target page, context or browser has been closed"}
FAIL  [main] the test run was completed (area camera-events) page.evaluate: Target page, context or browser has been closed
FAIL  [compat] CJK text in a column along a line with a section of another font-scale has the place of MapLibre GL JS, flat and on a tilted globe, and a query finds it where it is drawn, with both renderers (#6097) [{"ml":[{"ink":[-2.5,0.2],"found":[0,0],"n":134},{"ink":[-19,3.1],"found":[0,0],"n":134},{"ink":[3.9,-8.3],"found":[0,0],"n":142},{"ink":[-6.8,-2.7],"found":[0,0],"n":31},{"ink":[8.6,-1.7],"found":[0,0],"n":295},{"ink":[-2.5,-1],"found":[0,0],"n":142}],"main":[{"ink":[-3,-0.9],"found":[-3.7,0.6],"n":138},{"ink":[-19.6,2],"found":[-20.4,3.6],"n":138},{"ink":[4.2,-9.3],"found":[2.4,-8.8],"n":141},{"ink":[-7,-3.4],"found":[-5.9,0.6],"n":32},{"ink":[8,-2.8],"found":[8,-1.3],"n":297},{"ink":[-2.5,-2],"found":[-3.3,-1.4],"n":137}],"worker":[{"ink":[-3,-0.9],"found":[-3.7,0.6],"n":138},{"ink":[-19.6,2],"found":[-20.4,3.6],"n":138},{"ink":[4.2,-9.3],"found":[2.4,-8.8],"n":141},{"ink":[-7,-3.4],"found":[-5.9,0.6],"n":32},{"ink":[8,-2.8],"found":[8,-1.3],"n":297},{"ink":[-2.5,-2],"found":[-3.3,-1.4],"n":137}]},{"ml":[{"ink":[-2.8,1.4],"found":[-0.5,0.3],"n":78},{"ink":[-17.5,2.3],"found":[0.3,0.5],"n":79},{"ink":[1.4,-1.4],"found":[-0.2,1.3],"n":73},{"ink":[-6.1,-0.7],"found":[0.1,0.4],"n":30},{"ink":[9.8,0.3],"found":[0.1,0.9],"n":275},{"ink":[-3,0.9],"found":[-0.3,0.8],"n":127}],"main":[{"ink":[-3,1.3],"found":[-2,1.5],"n":84},{"ink":[-17.8,2.4],"found":[-17.7,1.3],"n":86},{"ink":[1.4,-1.8],"found":[2,-2],"n":76},{"ink":[-6.1,-1],"found":[-6,2],"n":30},{"ink":[9.1,0.1],"found":[9.9,-1],"n":285},{"ink":[-3.4,0.4],"found":[-3.6,-0.5],"n":130}],"worker":[{"ink":[-3,1.3],"found":[-2,1.5],"n":84},{"ink":[-17.8,2.4],"found":[-17.7,1.3],"n":86},{"ink":[1.4,-1.8],"found":[2,-2],"n":76},{"ink":[-6.1,-1],"found":[-6,2],"n":30},{"ink":[9.1,0.1],"found":[9.9,-1],"n":285},{"ink":[-3.4,0.4],"found":[-3.6,-0.5],"n":130}]}]
```

### win32-webkit-rest

```
FAIL  [main] on a tilted map, text and icons that are aligned with the map have the angle of the ground (#5495) {"text":-26.6,"icon of a tile":null,"placed icon":-26.6}
FAIL  [main] the test of the new URL of an image source was completed, compat entry (#5463) held.blue is not a function
```

