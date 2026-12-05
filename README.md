# Results in browsers

Commit cb618760f76e5a854250ddc98fd5eb9369b75ee8, 2026-12-05T16:22Z. The workflow "Browsers" writes this branch.

## Behaviour tests

| System and browser | Pass | Fail |
|---|---|---|
| darwin-chromium-interact | 849 | 8 |
| darwin-chromium-rest | 634 | 2 |
| darwin-firefox-interact | 780 | 14 |
| darwin-firefox-rest | 572 | 27 |
| darwin-webkit-interact | 792 | 3 |
| darwin-webkit-rest | 597 | 0 |
| linux-chromium-interact | 857 | 0 |
| linux-chromium-rest | 636 | 0 |
| linux-firefox-interact | 792 | 2 |
| linux-firefox-rest | 592 | 4 |
| linux-webkit-interact | 773 | 5 |
| linux-webkit-rest | 578 | 3 |
| win32-chromium-interact | 856 | 1 |
| win32-chromium-rest | 631 | 3 |
| win32-firefox-interact | 789 | 5 |
| win32-firefox-rest | 591 | 4 |
| win32-webkit-interact | 739 | 8 |
| win32-webkit-rest | 565 | 4 |

## Benchmarks

### darwin-chromium (chromium 159.0.8154.6)

darwin 25.6.0 arm64, Apple M1 (Virtual)

GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version) · secure context: yes · screen pixel ratio 1 · map-jr-gl 0.12.0, commit unknown · MapLibre GL JS 6.20.0 · AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/159.0.8154.6 Safari/537.36

Runs of the page: 2 in 14.2 min.

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 1772 ms | 948–2596 | 2 |
| Load to idle | MapLibre GL JS | First frame | 134 ms | 69–199 | 2 |
| Load to idle | MapLibre GL JS | load event | 1743 ms | 925–2560 | 2 |
| Load to idle | This library, main thread | Load to idle | 717 ms | 710–724 | 2 |
| Load to idle | This library, main thread | First frame | 183 ms | 176–190 | 2 |
| Load to idle | This library, main thread | load event | 717 ms | 710–724 | 2 |
| Load to idle | This library, worker | Load to idle | 674 ms | 494–853 | 2 |
| Load to idle | This library, worker | First frame | 118 ms | 85–150 | 2 |
| Load to idle | This library, worker | load event | 673 ms | 494–853 | 2 |
| 3D terrain | MapLibre GL JS | Load to idle | 2424 ms | 1189–3659 | 2 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 22.6 fps | 21.5–23.6 | 2 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 34.3 ms | 32.4–36.2 | 2 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 94.2 ms | 73.5–114.9 | 2 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 188 ms | 144–232 | 2 |
| 3D terrain | This library, main thread | Load to idle | 908 ms | 664–1151 | 2 |
| 3D terrain | This library, main thread | Pan: frames per second | 24.0 fps | 17.0–31.1 | 2 |
| 3D terrain | This library, main thread | Pan: median frame gap | 36.1 ms | 26.1–46.1 | 2 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 90.4 ms | 65.5–115.3 | 2 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 123 ms | 86–161 | 2 |
| 3D terrain | This library, worker | Load to idle | 752 ms | 649–856 | 2 |
| 3D terrain | This library, worker | Pan: frames per second | 28.6 fps | 18.3–39.0 | 2 |
| 3D terrain | This library, worker | Pan: median frame gap | 33.8 ms | 24.5–43.2 | 2 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 83.0 ms | 48.7–117.3 | 2 |
| 3D terrain | This library, worker | Pan: worst frame gap | 124 ms | 91–157 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 1077 ms | 968–1186 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 31.1 fps | 21.7–40.5 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 23.5 ms | 19.7–27.4 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 84.5 ms | 54.5–114.5 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 109 ms | 81–136 | 2 |
| Pitch 85 with sky | This library, main thread | Load to idle | 878 ms | 618–1137 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 37.6 fps | 35.0–40.2 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 18.7 ms | 15.3–22.1 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 67.1 ms | 50.2–84.0 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 106 ms | 71–141 | 2 |
| Pitch 85 with sky | This library, worker | Load to idle | 931 ms | 670–1192 | 2 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 31.5 fps | 30.0–33.0 | 2 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 21.1 ms | 16.8–25.4 | 2 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 82.5 ms | 67.5–97.5 | 2 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 114 ms | 83–144 | 2 |
| Globe | MapLibre GL JS | Load to idle | 1828 ms | 1117–2538 | 2 |
| Globe | MapLibre GL JS | Turn: frames per second | 28.8 fps | 18.7–38.8 | 2 |
| Globe | MapLibre GL JS | Turn: median frame gap | 36.1 ms | 25.3–46.9 | 2 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 77.0 ms | 49.4–104.6 | 2 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 115 ms | 82–148 | 2 |
| Globe | This library, main thread | Load to idle | 945 ms | 731–1159 | 2 |
| Globe | This library, main thread | Turn: frames per second | 26.3 fps | 19.0–33.7 | 2 |
| Globe | This library, main thread | Turn: median frame gap | 31.4 ms | 25.3–37.4 | 2 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 91.6 ms | 62.1–121.1 | 2 |
| Globe | This library, main thread | Turn: worst frame gap | 116 ms | 88–144 | 2 |
| Globe | This library, worker | Load to idle | 564 ms | 533–594 | 2 |
| Globe | This library, worker | Turn: frames per second | 27.8 fps | 19.0–36.6 | 2 |
| Globe | This library, worker | Turn: median frame gap | 29.7 ms | 19.8–39.6 | 2 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 94.3 ms | 62.4–126.1 | 2 |
| Globe | This library, worker | Turn: worst frame gap | 122 ms | 94–149 | 2 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 27.2 fps | 17.4–37.1 | 2 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 39.4 ms | 24.9–53.9 | 2 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 85.3 ms | 56.1–114.6 | 2 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 111 ms | 75–147 | 2 |
| Camera | MapLibre GL JS | Pan: frames per second | 29.7 fps | 19.6–39.7 | 2 |
| Camera | MapLibre GL JS | Pan: median frame gap | 31.9 ms | 23.7–40.2 | 2 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 83.1 ms | 41.0–125.2 | 2 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 114 ms | 79–149 | 2 |
| Camera | MapLibre GL JS | Rotation: frames per second | 29.5 fps | 20.9–38.1 | 2 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 31.8 ms | 24.4–39.3 | 2 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 73.9 ms | 53.8–94.0 | 2 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 109 ms | 79–139 | 2 |
| Camera | MapLibre GL JS | Zoom: frames per second | 31.4 fps | 17.8–44.9 | 2 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 36.6 ms | 19.5–53.8 | 2 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 77.6 ms | 41.3–114.0 | 2 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 98 ms | 74–123 | 2 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 28 ms | 0–56 | 2 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera | This library, main thread | Static repaint: frames per second | 25.6 fps | 15.7–35.4 | 2 |
| Camera | This library, main thread | Static repaint: median frame gap | 44.5 ms | 26.6–62.5 | 2 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 83.1 ms | 54.3–112.0 | 2 |
| Camera | This library, main thread | Static repaint: worst frame gap | 103 ms | 85–121 | 2 |
| Camera | This library, main thread | Pan: frames per second | 31.9 fps | 27.0–36.8 | 2 |
| Camera | This library, main thread | Pan: median frame gap | 21.8 ms | 19.3–24.3 | 2 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 72.1 ms | 52.1–92.0 | 2 |
| Camera | This library, main thread | Pan: worst frame gap | 103 ms | 74–133 | 2 |
| Camera | This library, main thread | Rotation: frames per second | 25.2 fps | 16.2–34.2 | 2 |
| Camera | This library, main thread | Rotation: median frame gap | 43.7 ms | 23.2–64.3 | 2 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 83.5 ms | 54.0–113.0 | 2 |
| Camera | This library, main thread | Rotation: worst frame gap | 102 ms | 75–130 | 2 |
| Camera | This library, main thread | Zoom: frames per second | 27.8 fps | 21.1–34.4 | 2 |
| Camera | This library, main thread | Zoom: median frame gap | 29.4 ms | 25.3–33.4 | 2 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 89.4 ms | 64.6–114.2 | 2 |
| Camera | This library, main thread | Zoom: worst frame gap | 115 ms | 88–141 | 2 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera | This library, worker | Static repaint: frames per second | 26.8 fps | 19.2–34.5 | 2 |
| Camera | This library, worker | Static repaint: median frame gap | 36.5 ms | 26.3–46.8 | 2 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 91.9 ms | 67.3–116.5 | 2 |
| Camera | This library, worker | Static repaint: worst frame gap | 111 ms | 77–145 | 2 |
| Camera | This library, worker | Pan: frames per second | 28.5 fps | 19.1–37.9 | 2 |
| Camera | This library, worker | Pan: median frame gap | 27.3 ms | 25.3–29.3 | 2 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 81.8 ms | 51.0–112.7 | 2 |
| Camera | This library, worker | Pan: worst frame gap | 149 ms | 71–227 | 2 |
| Camera | This library, worker | Rotation: frames per second | 23.7 fps | 21.2–26.2 | 2 |
| Camera | This library, worker | Rotation: median frame gap | 30.9 ms | 28.1–33.7 | 2 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 87.2 ms | 67.2–107.2 | 2 |
| Camera | This library, worker | Rotation: worst frame gap | 157 ms | 137–177 | 2 |
| Camera | This library, worker | Zoom: frames per second | 29.6 fps | 26.2–32.9 | 2 |
| Camera | This library, worker | Zoom: median frame gap | 29.0 ms | 21.5–36.5 | 2 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 72.7 ms | 66.3–79.1 | 2 |
| Camera | This library, worker | Zoom: worst frame gap | 114 ms | 95–133 | 2 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 30.6 fps | 25.0–36.2 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 24.8 ms | 24.0–25.5 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 77.8 ms | 58.7–96.8 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 99 ms | 77–122 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 28.8 fps | 21.9–35.7 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 30.9 ms | 26.3–35.5 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 77.8 ms | 53.2–102.4 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 100 ms | 73–127 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 28.6 fps | 21.6–35.7 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 30.7 ms | 24.8–36.6 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 77.6 ms | 53.4–101.9 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 110 ms | 90–129 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 28.7 fps | 19.7–37.6 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 31.0 ms | 25.6–36.5 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 86.3 ms | 54.2–118.3 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 112 ms | 78–146 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 27.9 fps | 19.6–36.2 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 33.6 ms | 25.6–41.7 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 79.5 ms | 54.7–104.3 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 104 ms | 74–134 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 27.7 fps | 16.7–38.7 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 35.1 ms | 22.9–47.3 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 92.5 ms | 55.3–129.8 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 123 ms | 79–168 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 28.1 fps | 19.2–36.9 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 34.7 ms | 25.7–43.7 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 82.3 ms | 52.6–112.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 112 ms | 79–145 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 23.0 fps | 18.8–27.3 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 38.1 ms | 25.9–50.4 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 103.2 ms | 86.5–119.8 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 144 ms | 138–151 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 17.4 fps | 16.7–18.1 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 40.3 ms | 39.6–40.9 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 125.3 ms | 116.4–134.2 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 180 ms | 147–213 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 18.8 fps | 15.5–22.1 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 36.3 ms | 28.0–44.7 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 134.9 ms | 120.3–149.5 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 145 ms | 134–155 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 22.6 fps | 17.2–28.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 44.9 ms | 18.7–71.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 109.8 ms | 105.9–113.7 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 144 ms | 138–150 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 25.1 fps | 22.4–27.8 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 21.2 ms | 19.0–23.5 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 105.9 ms | 100.6–111.1 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 135 ms | 132–139 | 2 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 22.4 fps | 20.7–24.1 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 32.7 ms | 27.5–37.9 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 99.4 ms | 96.0–102.8 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 137 ms | 129–144 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 23.5 fps | 20.0–27.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 26.2 ms | 22.4–30.1 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 112.1 ms | 97.9–126.3 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 150 ms | 147–154 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 17.8 fps | 16.1–19.5 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 46.6 ms | 39.2–54.1 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 118.7 ms | 116.2–121.3 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 140 ms | 138–143 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 24.2 fps | 19.9–28.5 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 34.0 ms | 18.6–49.4 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 99.6 ms | 99.1–100.2 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 139 ms | 134–144 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 24.1 fps | 20.8–27.3 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 27.3 ms | 24.8–29.9 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 98.5 ms | 88.2–108.7 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 130 ms | 115–146 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 23.2 fps | 22.1–24.4 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 29.5 ms | 27.5–31.4 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 105.1 ms | 95.6–114.7 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 143 ms | 142–144 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 21.0 fps | 18.0–24.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 39.5 ms | 27.6–51.3 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 100.9 ms | 98.4–103.4 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 132 ms | 114–150 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 25.1 fps | 18.6–31.6 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 33.4 ms | 24.1–42.7 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 89.1 ms | 64.5–113.7 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 147 ms | 139–154 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 21.6 fps | 13.3–30.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 51.0 ms | 24.8–77.1 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 106.0 ms | 82.0–129.9 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 149 ms | 140–158 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 21.6 fps | 18.6–24.6 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 34.9 ms | 29.8–40.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 102.0 ms | 86.7–117.4 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 144 ms | 141–146 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 17.4 fps | 15.8–19.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 55.3 ms | 41.1–69.5 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 123.0 ms | 121.9–124.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 139 ms | 137–141 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 17.1 fps | 16.2–18.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 54.2 ms | 51.8–56.7 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 118.9 ms | 107.1–130.7 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 157 ms | 148–165 | 2 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| 1,000 markers | MapLibre GL JS | Add the markers | 63 ms | 53–73 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 17.1 fps | 16.4–17.8 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 110.5 ms | 104.0–116.9 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 140 ms | 140–141 | 2 |
| 1,000 markers | This library, main thread | Add the markers | 3 ms | 2–4 | 2 |
| 1,000 markers | This library, main thread | Pan: frames per second | 24.3 fps | 14.4–34.2 | 2 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 104.4 ms | 83.8–124.9 | 2 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 144 ms | 134–154 | 2 |
| 1,000 markers | This library, worker | Add the markers | 1 ms | 1–1 | 2 |
| 1,000 markers | This library, worker | Pan: frames per second | 21.2 fps | 16.7–25.7 | 2 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 100.1 ms | 88.2–112.0 | 2 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 148 ms | 144–152 | 2 |
| 10,000 markers | MapLibre GL JS | Add the markers | 482 ms | 282–683 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 1.7 fps | 0.7–2.7 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 1137.8 ms | 568.7–1706.9 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 1232 ms | 758–1707 | 2 |
| 10,000 markers | This library, main thread | Add the markers | 3 ms | 1–5 | 2 |
| 10,000 markers | This library, main thread | Pan: frames per second | 18.7 fps | 17.0–20.5 | 2 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 118.9 ms | 113.8–124.0 | 2 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 148 ms | 142–155 | 2 |
| 10,000 markers | This library, worker | Add the markers | 1 ms | 1–2 | 2 |
| 10,000 markers | This library, worker | Pan: frames per second | 18.0 fps | 16.7–19.3 | 2 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 122.5 ms | 119.9–125.1 | 2 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 150 ms | 148–153 | 2 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 332 ms | 295–370 | 2 |
| GeoJSON setData | MapLibre GL JS | Frames per second during the updates | 16.2 fps | 15.5–16.8 | 2 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 20.6 /s | 20.4–20.8 | 2 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 165 ms | 145–186 | 2 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 48 ms | 30–65 | 2 |
| GeoJSON setData | This library, main thread | addSource to idle | 100 ms | 83–118 | 2 |
| GeoJSON setData | This library, main thread | Frames per second during the updates | 17.8 fps | 17.4–18.1 | 2 |
| GeoJSON setData | This library, main thread | setData calls per second | 21.3 /s | 20.4–22.1 | 2 |
| GeoJSON setData | This library, main thread | Worst frame gap | 138 ms | 128–148 | 2 |
| GeoJSON setData | This library, main thread | Last setData to idle | 22 ms | 2–43 | 2 |
| GeoJSON setData | This library, worker | addSource to idle | 336 ms | 327–345 | 2 |
| GeoJSON setData | This library, worker | Frames per second during the updates | 22.2 fps | 20.3–24.2 | 2 |
| GeoJSON setData | This library, worker | setData calls per second | 23.3 /s | 22.5–24.2 | 2 |
| GeoJSON setData | This library, worker | Worst frame gap | 143 ms | 128–157 | 2 |
| GeoJSON setData | This library, worker | Last setData to idle | 182 ms | 118–245 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 5476 ms | 4649–6302 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 0.8 ms | 0.7–0.9 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 428 ms | 412–444 | 2 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 1904 ms | 1522–2286 | 2 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 127 ms | 116–139 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 4816 ms | 3804–5828 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 0.7 ms | 0.5–0.9 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 352 ms | 308–396 | 2 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 1634 ms | 1543–1725 | 2 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 33 ms | 19–47 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 4894 ms | 3945–5843 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 0.3 ms | 0.2–0.4 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 356 ms | 334–377 | 2 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 1964 ms | 1928–2000 | 2 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 109 ms | 107–112 | 2 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 772 ms | 743–801 | 2 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 24794 ms | 24373–25215 | 2 |
| Images | MapLibre GL JS | Frames per second during the updates | 20.2 fps | 19.8–20.5 | 2 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 157 ms | 154–159 | 2 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 0.5 ms | 0.5–0.5 | 2 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 30 ms | 15–45 | 2 |
| Images | This library, main thread | addImage and the icon layer: to idle | 306 ms | 291–322 | 2 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 24972 ms | 24350–25595 | 2 |
| Images | This library, main thread | Frames per second during the updates | 20.0 fps | 19.5–20.5 | 2 |
| Images | This library, main thread | Worst frame gap during the updates | 162 ms | 159–164 | 2 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 1.2 ms | 1.1–1.4 | 2 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 120 ms | 103–137 | 2 |
| Images | This library, worker | addImage and the icon layer: to idle | 435 ms | 398–472 | 2 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 25640 ms | 25286–25995 | 2 |
| Images | This library, worker | Frames per second during the updates | 19.4 fps | 19.2–19.6 | 2 |
| Images | This library, worker | Worst frame gap during the updates | 159 ms | 156–162 | 2 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 2.4 ms | 2.1–2.7 | 2 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 144 ms | 139–150 | 2 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 632 ms | 599–666 | 2 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 39.1 ms | 27.3–50.8 | 2 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -1 | -1–-1 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 1193 ms | 1073–1314 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 20.7 fps | 20.0–21.5 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 149 ms | 143–154 | 2 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 428 ms | 427–430 | 2 |
| Lifecycle | This library, main thread | remove(), median of 8 | 27.4 ms | 27.2–27.5 | 2 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 | 0–0 | 2 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 972 ms | 959–984 | 2 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 21.1 fps | 20.3–21.8 | 2 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 134 ms | 133–136 | 2 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 460 ms | 449–470 | 2 |
| Lifecycle | This library, worker | remove(), median of 8 | 0.1 ms | 0.1–0.2 | 2 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -1 | -1–-1 | 2 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 1035 ms | 1011–1059 | 2 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 17.6 fps | 16.7–18.5 | 2 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 155 ms | 149–162 | 2 |
| Cold start | MapLibre GL JS | First tile request | 505 ms | 483–527 | 5 |
| Cold start | MapLibre GL JS | First frame | 394 ms | 370–420 | 5 |
| Cold start | MapLibre GL JS | Idle | 1282 ms | 1184–1402 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 7 | 7–7 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, main thread | First tile request | 488 ms | 466–492 | 5 |
| Cold start | This library, main thread | First frame | 508 ms | 487–512 | 5 |
| Cold start | This library, main thread | Idle | 1070 ms | 1059–1202 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 29 | 29–29 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, worker | First tile request | 481 ms | 471–516 | 5 |
| Cold start | This library, worker | First frame | 501 ms | 493–537 | 5 |
| Cold start | This library, worker | Idle | 1157 ms | 1057–1209 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 14 | 14–14 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
### darwin-firefox (firefox 159.0)

darwin 25.6.0 arm64, Apple M1 (Virtual)

GPU: Apple M1, or similar · secure context: yes · screen pixel ratio 1 · map-jr-gl 0.12.0, commit unknown · MapLibre GL JS 6.20.0 · Gecko/20100101 Firefox/159.0

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 6885 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 276 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 3459 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 5269 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 257 ms |  | 1 |
| Load to idle | This library, main thread | load event | 5269 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 2586 ms |  | 1 |
| Load to idle | This library, worker | First frame | 251 ms |  | 1 |
| Load to idle | This library, worker | load event | 2586 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 40551 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 0.2 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 630.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 24164.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 24164 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 19696 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 1.3 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 482.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 1840.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 1840 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 26229 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 0.7 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 2203.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 2287.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 2287 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 2693 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 1.5 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 613.5 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 1400.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 1400 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 2032 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 2.1 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 458.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 923.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 923 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 4353 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 3.0 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 30.5 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 2412.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 2412 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 17889 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 0.5 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 1752.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 3233.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 3233 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 5521 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 3.3 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 259.0 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 427.0 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 539 ms |  | 1 |
| Globe | This library, worker | Load to idle | 1365 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 19.6 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 16.5 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 27.0 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 2520 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 2.4 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 434.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 481.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 481 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 2.3 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 457.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 821.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 821 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 1.4 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 713.5 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 887.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 887 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 1.9 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 527.5 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 657.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 657 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 2.4 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 411.5 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 828.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 828 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 2.1 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 471.0 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 983.0 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 983 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 1.6 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 657.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 1169.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 1169 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 1.8 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 729.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 892.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 892 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 2.2 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 458.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 458.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 458 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 59.0 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 18.0 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 24.0 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 25 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 59.5 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 20.0 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 27.0 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 34 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 60.1 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 17.0 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 18.0 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 23 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 0.6 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 1571.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 2057.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 2057 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 1.3 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 718.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 991.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 991 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 0.9 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 1135.5 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 1364.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 1364 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 1.1 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 884.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 1419.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 1419 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 1.3 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 719.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 1555.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 1555 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 0.9 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 1098.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 1432.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 1432 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 1.2 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 811.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 811.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 811 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 1.1 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 926.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 940.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 940 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 0.0 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | n/a ms |  | 0 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 9.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 100.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 249.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 249 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 1.3 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 785.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 1450.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 1450 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 1.2 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 833.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 842.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 842 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 0.7 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 1346.5 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 1789.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 1789 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 1.0 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 1032.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 1338.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 1338 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 0.9 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 1054.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 1054.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 1054 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 0.9 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 1168.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 1816.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 1816 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 0.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 1598.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 1977.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 1977 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 0.7 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 1504.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 1901.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 1901 ms |  | 1 |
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
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 5.7 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 153.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 443.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 443 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 0.4 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 2384.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 2384.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 2384 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 0.9 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 1147.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 1147.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 1147 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 74 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 2.9 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 553.0 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 757 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 2 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 3.0 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 519.0 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 825 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 1 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 27.7 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 59.0 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 106 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 564 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 3.1 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 691.0 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 772 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 3 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 3.5 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 401.0 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 773 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 3 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 69.4 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 38.0 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 38 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 1509 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Frames per second during the updates | 2.5 fps |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 4.2 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 684 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 4 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 1243 ms |  | 1 |
| GeoJSON setData | This library, main thread | Frames per second during the updates | 2.4 fps |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 3.3 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 820 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 978 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 2600 ms |  | 1 |
| GeoJSON setData | This library, worker | Frames per second during the updates | 51.0 fps |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 60.4 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 34 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 1022 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 37870 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 702 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 9794 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 699 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 36973 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 402 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 11384 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 183 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 2457 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 0.0 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 372 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 555 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 105 ms |  | 1 |

Errors: bench: run 1 of the page did not end within 15 min; the page says: Running 35 of 39, run 1 of 1: Images: This library, main thread
### darwin-webkit (webkit 27.2)

darwin 25.6.0 arm64, Apple M1 (Virtual)

GPU: Apple GPU · secure context: yes · screen pixel ratio 1 · map-jr-gl 0.12.0, commit unknown · MapLibre GL JS 6.20.0 · AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Safari/605.1.15

Runs of the page: 2 in 12.4 min.

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 2209 ms | 1459–2958 | 2 |
| Load to idle | MapLibre GL JS | First frame | 269 ms | 250–288 | 2 |
| Load to idle | MapLibre GL JS | load event | 2155 ms | 1406–2903 | 2 |
| Load to idle | This library, main thread | Load to idle | 1010 ms | 791–1229 | 2 |
| Load to idle | This library, main thread | First frame | 194 ms | 152–236 | 2 |
| Load to idle | This library, main thread | load event | 1010 ms | 791–1228 | 2 |
| Load to idle | This library, worker | Load to idle | 737 ms | 669–804 | 2 |
| Load to idle | This library, worker | First frame | 123 ms | 109–137 | 2 |
| Load to idle | This library, worker | load event | 735 ms | 668–802 | 2 |
| 3D terrain | MapLibre GL JS | Load to idle | 3007 ms | 1591–4423 | 2 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 50.5 fps | 44.4–56.6 | 2 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 28.0 ms | 21.0–35.0 | 2 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 120 ms | 75–164 | 2 |
| 3D terrain | This library, main thread | Load to idle | 1672 ms | 1301–2043 | 2 |
| 3D terrain | This library, main thread | Pan: frames per second | 57.1 fps | 54.8–59.4 | 2 |
| 3D terrain | This library, main thread | Pan: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 23.5 ms | 20.0–27.0 | 2 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 55 ms | 42–67 | 2 |
| 3D terrain | This library, worker | Load to idle | 972 ms | 728–1216 | 2 |
| 3D terrain | This library, worker | Pan: frames per second | 55.2 fps | 52.4–58.0 | 2 |
| 3D terrain | This library, worker | Pan: median frame gap | 18.0 ms | 17.0–19.0 | 2 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 22.5 ms | 21.0–24.0 | 2 |
| 3D terrain | This library, worker | Pan: worst frame gap | 47 ms | 35–58 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 1357 ms | 1178–1535 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 47.7 fps | 44.6–50.8 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 17.5 ms | 17.0–18.0 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 35.0 ms | 29.0–41.0 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 101 ms | 82–120 | 2 |
| Pitch 85 with sky | This library, main thread | Load to idle | 805 ms | 731–878 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 58.3 fps | 57.8–58.7 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 21.5 ms | 21.0–22.0 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 56 ms | 52–60 | 2 |
| Pitch 85 with sky | This library, worker | Load to idle | 844 ms | 819–868 | 2 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 55.7 fps | 53.1–58.2 | 2 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 17.5 ms | 17.0–18.0 | 2 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 22.5 ms | 22.0–23.0 | 2 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 63 ms | 51–74 | 2 |
| Globe | MapLibre GL JS | Load to idle | 2127 ms | 1633–2621 | 2 |
| Globe | MapLibre GL JS | Turn: frames per second | 59.3 fps | 59.2–59.4 | 2 |
| Globe | MapLibre GL JS | Turn: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 20.0 ms | 20.0–20.0 | 2 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 59 ms | 55–63 | 2 |
| Globe | This library, main thread | Load to idle | 944 ms | 921–967 | 2 |
| Globe | This library, main thread | Turn: frames per second | 59.2 fps | 58.8–59.7 | 2 |
| Globe | This library, main thread | Turn: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 20.5 ms | 20.0–21.0 | 2 |
| Globe | This library, main thread | Turn: worst frame gap | 41 ms | 38–44 | 2 |
| Globe | This library, worker | Load to idle | 775 ms | 699–851 | 2 |
| Globe | This library, worker | Turn: frames per second | 55.3 fps | 52.2–58.4 | 2 |
| Globe | This library, worker | Turn: median frame gap | 18.0 ms | 17.0–19.0 | 2 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 22.0 ms | 20.0–24.0 | 2 |
| Globe | This library, worker | Turn: worst frame gap | 36 ms | 35–36 | 2 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 53.9 fps | 50.5–57.3 | 2 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 20.5 ms | 20.0–21.0 | 2 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 209 ms | 107–310 | 2 |
| Camera | MapLibre GL JS | Pan: frames per second | 53.8 fps | 53.5–54.2 | 2 |
| Camera | MapLibre GL JS | Pan: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 22.5 ms | 22.0–23.0 | 2 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 87 ms | 68–106 | 2 |
| Camera | MapLibre GL JS | Rotation: frames per second | 57.9 fps | 55.8–60.1 | 2 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 16.5 ms | 16.0–17.0 | 2 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 20.5 ms | 20.0–21.0 | 2 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 38 ms | 23–52 | 2 |
| Camera | MapLibre GL JS | Zoom: frames per second | 54.0 fps | 48.7–59.2 | 2 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 21.0 ms | 20.0–22.0 | 2 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 114 ms | 46–181 | 2 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera | This library, main thread | Static repaint: frames per second | 57.5 fps | 55.1–60.0 | 2 |
| Camera | This library, main thread | Static repaint: median frame gap | 16.8 ms | 16.5–17.0 | 2 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 20.0 ms | 20.0–20.0 | 2 |
| Camera | This library, main thread | Static repaint: worst frame gap | 110 ms | 25–195 | 2 |
| Camera | This library, main thread | Pan: frames per second | 56.1 fps | 52.9–59.2 | 2 |
| Camera | This library, main thread | Pan: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 21.5 ms | 21.0–22.0 | 2 |
| Camera | This library, main thread | Pan: worst frame gap | 96 ms | 28–163 | 2 |
| Camera | This library, main thread | Rotation: frames per second | 59.8 fps | 59.5–60.1 | 2 |
| Camera | This library, main thread | Rotation: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 20.0 ms | 20.0–20.0 | 2 |
| Camera | This library, main thread | Rotation: worst frame gap | 27 ms | 22–31 | 2 |
| Camera | This library, main thread | Zoom: frames per second | 59.2 fps | 58.3–60.0 | 2 |
| Camera | This library, main thread | Zoom: median frame gap | 16.5 ms | 16.0–17.0 | 2 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Camera | This library, main thread | Zoom: worst frame gap | 34 ms | 25–42 | 2 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera | This library, worker | Static repaint: frames per second | 56.7 fps | 56.3–57.2 | 2 |
| Camera | This library, worker | Static repaint: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 21.0 ms | 20.0–22.0 | 2 |
| Camera | This library, worker | Static repaint: worst frame gap | 68 ms | 42–94 | 2 |
| Camera | This library, worker | Pan: frames per second | 57.1 fps | 54.5–59.7 | 2 |
| Camera | This library, worker | Pan: median frame gap | 17.5 ms | 17.0–18.0 | 2 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 21.5 ms | 20.0–23.0 | 2 |
| Camera | This library, worker | Pan: worst frame gap | 34 ms | 29–38 | 2 |
| Camera | This library, worker | Rotation: frames per second | 56.3 fps | 55.1–57.6 | 2 |
| Camera | This library, worker | Rotation: median frame gap | 17.5 ms | 17.0–18.0 | 2 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 21.5 ms | 21.0–22.0 | 2 |
| Camera | This library, worker | Rotation: worst frame gap | 35 ms | 24–46 | 2 |
| Camera | This library, worker | Zoom: frames per second | 55.7 fps | 52.5–58.9 | 2 |
| Camera | This library, worker | Zoom: median frame gap | 18.0 ms | 17.0–19.0 | 2 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 21.5 ms | 20.0–23.0 | 2 |
| Camera | This library, worker | Zoom: worst frame gap | 27 ms | 27–27 | 2 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 59.7 fps | 59.6–59.9 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 30 ms | 27–32 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 54.7 fps | 51.3–58.1 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 21.0 ms | 20.0–22.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 91 ms | 50–131 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 60.1 fps | 60.0–60.2 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 18.5 ms | 18.0–19.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 25 ms | 23–26 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 52.1 fps | 50.0–54.2 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 21.0 ms | 21.0–21.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 124 ms | 62–186 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 59.7 fps | 59.6–59.9 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 27 ms | 23–30 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 59.1 fps | 58.8–59.3 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 51 ms | 47–55 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 60.0 fps | 59.9–60.1 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 24 ms | 23–24 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 60.0 fps | 59.9–60.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 25 ms | 22–28 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 58.3 fps | 57.0–59.5 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 19.0 ms | 18.0–20.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 48 ms | 32–64 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 57.3 fps | 55.5–59.1 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 21.5 ms | 20.0–23.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 40 ms | 38–42 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 58.3 fps | 56.5–60.1 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 16.5 ms | 16.0–17.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 20.5 ms | 20.0–21.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 24 ms | 22–25 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 57.7 fps | 56.9–58.4 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 20.0 ms | 19.0–21.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 41 ms | 35–46 | 2 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 59.0 fps | 58.8–59.1 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 41 ms | 36–46 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 51.8 fps | 50.7–53.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 26.5 ms | 25.0–28.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 105 ms | 85–124 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 59.1 fps | 59.0–59.2 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 16.5 ms | 16.0–17.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 23.0 ms | 21.0–25.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 52 ms | 39–64 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 49.2 fps | 48.7–49.8 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 23.5 ms | 23.0–24.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 148 ms | 144–151 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 59.0 fps | 58.6–59.5 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 20.0 ms | 19.0–21.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 53 ms | 43–62 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 57.6 fps | 57.2–58.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 22.0 ms | 22.0–22.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 79 ms | 43–115 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 59.2 fps | 58.3–60.1 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 16.5 ms | 16.0–17.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 33 ms | 22–43 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 58.5 fps | 57.1–60.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 38 ms | 30–46 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 42.3 fps | 31.3–53.3 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 24.5 ms | 17.0–32.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 35.0 ms | 24.0–46.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 49 ms | 47–51 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 34.1 fps | 29.1–39.1 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 24.5 ms | 22.0–27.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 47.0 ms | 39.0–55.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 100 ms | 85–115 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 47.2 fps | 44.0–50.5 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 19.5 ms | 19.0–20.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 31.5 ms | 28.0–35.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 52 ms | 42–62 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 49.3 fps | 44.9–53.8 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 18.5 ms | 18.0–19.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 29.5 ms | 24.0–35.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 61 ms | 46–76 | 2 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| 1,000 markers | MapLibre GL JS | Add the markers | 103 ms | 99–106 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 31.8 fps | 31.1–32.5 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 44.0 ms | 42.0–46.0 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 410 ms | 395–425 | 2 |
| 1,000 markers | This library, main thread | Add the markers | 43 ms | 39–47 | 2 |
| 1,000 markers | This library, main thread | Pan: frames per second | 58.5 fps | 57.8–59.2 | 2 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 20.0 ms | 19.0–21.0 | 2 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 74 ms | 52–95 | 2 |
| 1,000 markers | This library, worker | Add the markers | 3 ms | 2–3 | 2 |
| 1,000 markers | This library, worker | Pan: frames per second | 54.7 fps | 54.0–55.3 | 2 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 22.0 ms | 22.0–22.0 | 2 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 122 ms | 113–131 | 2 |
| 10,000 markers | MapLibre GL JS | Add the markers | 1126 ms | 914–1337 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 2.3 fps | 2.1–2.6 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 793.5 ms | 688.0–899.0 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 794 ms | 688–899 | 2 |
| 10,000 markers | This library, main thread | Add the markers | 4 ms | 2–5 | 2 |
| 10,000 markers | This library, main thread | Pan: frames per second | 58.9 fps | 58.1–59.8 | 2 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 20.0 ms | 20.0–20.0 | 2 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 50 ms | 36–63 | 2 |
| 10,000 markers | This library, worker | Add the markers | 4 ms | 2–6 | 2 |
| 10,000 markers | This library, worker | Pan: frames per second | 55.0 fps | 53.5–56.5 | 2 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 22.5 ms | 22.0–23.0 | 2 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 32 ms | 26–38 | 2 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 415 ms | 269–560 | 2 |
| GeoJSON setData | MapLibre GL JS | Frames per second during the updates | 22.0 fps | 18.8–25.3 | 2 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 44.6 /s | 43.8–45.4 | 2 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 108 ms | 108–108 | 2 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 64 ms | 59–69 | 2 |
| GeoJSON setData | This library, main thread | addSource to idle | 250 ms | 141–359 | 2 |
| GeoJSON setData | This library, main thread | Frames per second during the updates | 49.9 fps | 49.6–50.2 | 2 |
| GeoJSON setData | This library, main thread | setData calls per second | 56.0 /s | 55.4–56.7 | 2 |
| GeoJSON setData | This library, main thread | Worst frame gap | 90 ms | 80–100 | 2 |
| GeoJSON setData | This library, main thread | Last setData to idle | 70 ms | 68–71 | 2 |
| GeoJSON setData | This library, worker | addSource to idle | 211 ms | 194–228 | 2 |
| GeoJSON setData | This library, worker | Frames per second during the updates | 51.8 fps | 50.7–52.9 | 2 |
| GeoJSON setData | This library, worker | setData calls per second | 54.8 /s | 53.3–56.3 | 2 |
| GeoJSON setData | This library, worker | Worst frame gap | 94 ms | 56–132 | 2 |
| GeoJSON setData | This library, worker | Last setData to idle | 164 ms | 151–176 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 1997 ms | 1989–2004 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 0.5 ms | 0.0–1.0 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 323 ms | 314–332 | 2 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 562 ms | 494–629 | 2 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 34 ms | 33–35 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 2034 ms | 1965–2103 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 0.5 ms | 0.0–1.0 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 315 ms | 312–317 | 2 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 541 ms | 533–548 | 2 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 11 ms | 10–11 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 2097 ms | 2087–2106 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 0.0 ms | 0.0–0.0 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 363 ms | 356–370 | 2 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 585 ms | 556–613 | 2 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 69 ms | 32–105 | 2 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 654 ms | 633–675 | 2 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 8432 ms | 8326–8537 | 2 |
| Images | MapLibre GL JS | Frames per second during the updates | 59.3 fps | 58.6–60.1 | 2 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 68 ms | 30–105 | 2 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 0.5 ms | 0.0–1.0 | 2 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 12 ms | 9–15 | 2 |
| Images | This library, main thread | addImage and the icon layer: to idle | 308 ms | 307–308 | 2 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 8370 ms | 8355–8385 | 2 |
| Images | This library, main thread | Frames per second during the updates | 59.7 fps | 59.6–59.9 | 2 |
| Images | This library, main thread | Worst frame gap during the updates | 50 ms | 47–52 | 2 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 1.0 ms | 1.0–1.0 | 2 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 15 ms | 13–16 | 2 |
| Images | This library, worker | addImage and the icon layer: to idle | 332 ms | 311–352 | 2 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 8371 ms | 8370–8372 | 2 |
| Images | This library, worker | Frames per second during the updates | 59.6 fps | 59.3–59.8 | 2 |
| Images | This library, worker | Worst frame gap during the updates | 46 ms | 39–52 | 2 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 1.0 ms | 1.0–1.0 | 2 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 58 ms | 58–58 | 2 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 916 ms | 873–958 | 2 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 8.8 ms | 7.0–10.5 | 2 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -2 | -2–-2 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 1763 ms | 1499–2027 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 53.1 fps | 49.9–56.2 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 159 ms | 74–243 | 2 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 487 ms | 481–493 | 2 |
| Lifecycle | This library, main thread | remove(), median of 8 | 14.3 ms | 12.5–16.0 | 2 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 | 0–0 | 2 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 1111 ms | 1039–1183 | 2 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 58.5 fps | 58.2–58.8 | 2 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 51 ms | 49–52 | 2 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 600 ms | 568–633 | 2 |
| Lifecycle | This library, worker | remove(), median of 8 | 0.8 ms | 0.5–1.0 | 2 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -2 | -2–-2 | 2 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 1288 ms | 1200–1376 | 2 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 52.7 fps | 52.2–53.2 | 2 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 96 ms | 91–101 | 2 |
| Cold start | MapLibre GL JS | First tile request | 561 ms | 550–658 | 5 |
| Cold start | MapLibre GL JS | First frame | 418 ms | 406–472 | 5 |
| Cold start | MapLibre GL JS | Idle | 1500 ms | 1465–1675 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 9 | 9–9 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, main thread | First tile request | 510 ms | 494–542 | 5 |
| Cold start | This library, main thread | First frame | 539 ms | 521–571 | 5 |
| Cold start | This library, main thread | Idle | 1343 ms | 1215–1470 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 31 | 31–31 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, worker | First tile request | 540 ms | 530–550 | 5 |
| Cold start | This library, worker | First frame | 572 ms | 558–583 | 5 |
| Cold start | This library, worker | Idle | 1300 ms | 1250–1452 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 16 | 16–16 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
### linux-chromium (chromium 159.0.8154.6)

linux 7.0.0-1020-azure x64, AMD EPYC 9V74 80-Core Processor

GPU: ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver) · secure context: yes · screen pixel ratio 1 · map-jr-gl 0.12.0, commit unknown · MapLibre GL JS 6.20.0 · AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/159.0.8154.6 Safari/537.36

Runs of the page: 1 in 12.8 min.

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 631 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 78 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 617 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 529 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 65 ms |  | 1 |
| Load to idle | This library, main thread | load event | 529 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 372 ms |  | 1 |
| Load to idle | This library, worker | First frame | 54 ms |  | 1 |
| Load to idle | This library, worker | load event | 372 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 620 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 3.6 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 18.9 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 1389.2 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 1569 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 452 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 6.0 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 20.4 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 464.9 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 664 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 468 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 6.7 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 19.2 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 471.9 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 843 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 839 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 13.7 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 23.1 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 174.3 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 348 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 808 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 9.3 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 153.5 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 199.3 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 228 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 740 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 11.4 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 24.6 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 202.8 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 369 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 5118 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 7.9 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 134.8 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 153.1 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 571 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 701 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 33.3 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 30.9 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 40.0 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 56 ms |  | 1 |
| Globe | This library, worker | Load to idle | 454 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 42.6 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 16.8 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 51.8 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 105 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 18.2 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 17.6 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 118.9 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 224 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 8.9 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 111.8 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 186.1 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 195 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 9.0 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 110.3 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 132.3 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 142 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 6.3 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 138.1 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 161.1 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 546 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 14.7 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 17.2 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 141.7 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 270 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 6.8 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 141.9 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 249.7 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 280 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 6.6 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 137.8 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 266.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 295 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 6.5 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 157.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 193.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 339 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 17.9 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 18.5 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 137.3 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 263 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 10.5 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 127.8 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 220.1 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 255 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 7.1 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 139.2 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 274.8 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 281 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 8.9 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 14.8 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 299.8 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 318 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 14.6 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 17.5 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 204.9 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 391 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 4.1 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 199.8 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 380.5 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 381 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 4.9 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 204.4 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 402.7 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 403 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 4.0 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 223.6 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 416.4 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 416 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 12.4 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 16.7 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 267.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 507 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 3.4 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 265.4 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 436.3 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 436 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 4.5 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 257.4 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 263.7 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 264 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 3.3 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 271.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 522.3 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 522 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 14.1 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 21.1 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 276.1 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 313 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 5.6 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 259.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 281.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 378 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 5.2 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 27.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 504.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 514 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 3.2 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 288.3 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 523.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 523 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 12.4 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 16.6 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 329.9 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 659 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 2.7 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 330.1 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 433.1 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 433 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 3.0 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 331.8 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 339.8 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 340 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 2.6 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 328.1 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 931.2 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 931 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 8.7 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 16.9 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 455.2 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 879 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 2.1 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 451.1 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 601.4 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 601 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 1.7 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 447.9 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 880.1 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 880 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 2.8 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 446.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 459.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 460 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 12.8 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 431.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 432 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 2.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 446.9 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 851.2 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 851 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 4.4 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 224.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 453.9 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 454 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 2.3 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 437.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 877.8 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 878 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 51 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 12.6 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 129.5 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 375 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 4 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 11.7 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 167.7 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 269 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 0 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 12.4 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 232.1 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 271 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 343 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 2.6 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 487.6 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 632 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 1 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 9.4 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 155.2 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 305 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 1 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 10.3 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 265.4 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 428 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 220 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Frames per second during the updates | 11.3 fps |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 17.9 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 298 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 6 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 171 ms |  | 1 |
| GeoJSON setData | This library, main thread | Frames per second during the updates | 11.7 fps |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 13.8 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 293 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 2 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 424 ms |  | 1 |
| GeoJSON setData | This library, worker | Frames per second during the updates | 13.7 fps |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 17.1 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 302 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 191 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 8770 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 0.6 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 443 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 3392 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 128 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 11469 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 0.1 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 414 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 4102 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 21 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 7228 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 0.2 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 439 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 3465 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 36 ms |  | 1 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 742 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 57071 ms |  | 1 |
| Images | MapLibre GL JS | Frames per second during the updates | 8.8 fps |  | 1 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 358 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 2.3 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 116 ms |  | 1 |
| Images | This library, main thread | addImage and the icon layer: to idle | 418 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 68149 ms |  | 1 |
| Images | This library, main thread | Frames per second during the updates | 7.3 fps |  | 1 |
| Images | This library, main thread | Worst frame gap during the updates | 316 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 3.5 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 137 ms |  | 1 |
| Images | This library, worker | addImage and the icon layer: to idle | 558 ms |  | 1 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 57304 ms |  | 1 |
| Images | This library, worker | Frames per second during the updates | 7.7 fps |  | 1 |
| Images | This library, worker | Worst frame gap during the updates | 653 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 1.1 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 113 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 513 ms |  | 1 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 493.8 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | 0 |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 874 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 7.5 fps |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 334 ms |  | 1 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 295 ms |  | 1 |
| Lifecycle | This library, main thread | remove(), median of 8 | 436.8 ms |  | 1 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 |  | 1 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 753 ms |  | 1 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 5.5 fps |  | 1 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 308 ms |  | 1 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 887 ms |  | 1 |
| Lifecycle | This library, worker | remove(), median of 8 | 0.2 ms |  | 1 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 789 ms |  | 1 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 6.3 fps |  | 1 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 376 ms |  | 1 |
| Cold start | MapLibre GL JS | First tile request | 454 ms | 451–480 | 5 |
| Cold start | MapLibre GL JS | First frame | 363 ms | 360–381 | 5 |
| Cold start | MapLibre GL JS | Idle | 1061 ms | 1052–1071 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 7 | 7–7 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, main thread | First tile request | 448 ms | 438–461 | 5 |
| Cold start | This library, main thread | First frame | 457 ms | 446–469 | 5 |
| Cold start | This library, main thread | Idle | 1005 ms | 979–1036 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 30 | 30–30 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, worker | First tile request | 446 ms | 440–456 | 5 |
| Cold start | This library, worker | First frame | 454 ms | 448–466 | 5 |
| Cold start | This library, worker | Idle | 1002 ms | 988–1032 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 15 | 15–15 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
### linux-firefox (firefox 159.0)

linux 7.0.0-1020-azure x64, AMD EPYC 7763 64-Core Processor

GPU: llvmpipe, or similar · secure context: yes · screen pixel ratio 1 · map-jr-gl 0.12.0, commit unknown · MapLibre GL JS 6.20.0 · Gecko/20100101 Firefox/159.0

Runs of the page: 1 in 9.1 min.

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 1833 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 152 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 1707 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 1013 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 170 ms |  | 1 |
| Load to idle | This library, main thread | load event | 1013 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 550 ms |  | 1 |
| Load to idle | This library, worker | First frame | 150 ms |  | 1 |
| Load to idle | This library, worker | load event | 549 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 3514 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 8.3 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 55.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 346.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 639 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 1873 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 12.8 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 72.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 121.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 183 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 2289 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 13.8 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 13.5 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 28.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 1561 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 1417 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 12.1 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 80.5 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 132.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 172 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 980 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 9.7 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 96.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 200.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 209 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 1193 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 11.0 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 17.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 275.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 1116 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 1719 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 18.3 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 51.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 69.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 73 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 972 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 57.5 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 17.0 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 20.0 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 35 ms |  | 1 |
| Globe | This library, worker | Load to idle | 558 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 59.0 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 17.0 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 20.0 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 37 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 16.5 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 67.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 69.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 70 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 14.7 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 66.5 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 94.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 119 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 13.3 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 70.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 85.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 92 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 22.6 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 35.5 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 72.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 111 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 16.9 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 60.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 84.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 100 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 13.4 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 69.0 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 135.0 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 155 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 13.0 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 81.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 89.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 89 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 27.1 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 34.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 63.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 89 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 50.4 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 18.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 34.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 40 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 41.5 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 18.0 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 75.0 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 75 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 28.0 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 17.0 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 25.0 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 1275 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 58.6 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 17.0 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 24.0 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 58 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 10.8 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 99.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 104.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 104 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 9.0 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 102.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 145.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 188 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 9.4 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 105.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 117.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 121 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 12.3 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 82.5 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 136.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 165 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 11.0 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 85.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 113.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 122 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 9.1 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 102.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 187.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 211 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 9.4 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 103.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 118.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 124 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 15.1 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 67.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 97.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 105 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 59.0 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 16.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 23.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 41 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 54.5 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 15.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 45.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 45 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 10.2 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 15.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 27.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 1978 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 58.2 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 16.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 23.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 63 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 7.4 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 139.5 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 155.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 157 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 5.7 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 170.5 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 278.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 294 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 6.5 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 154.5 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 162.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 168 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 7.6 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 148.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 187.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 299 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 7.1 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 136.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 161.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 286 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 6.0 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 154.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 236.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 321 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 6.6 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 152.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 171.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 174 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 9.9 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 86.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 136.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 152 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 48.8 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 18.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 37.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 62 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 53.1 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 19.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 29.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 30 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 54.8 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 18.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 24.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 25 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 58.2 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 17.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 21.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 66 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 108 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 19.6 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 77.0 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 118 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 3 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 21.5 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 69.0 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 144 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 0 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 39.4 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 24.0 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 576 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 918 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 5.3 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 216.0 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 226 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 2 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 21.5 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 69.0 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 152 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 2 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 43.4 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 24.0 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 248 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 348 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Frames per second during the updates | 12.4 fps |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 14.2 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 117 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 223 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 541 ms |  | 1 |
| GeoJSON setData | This library, main thread | Frames per second during the updates | 11.1 fps |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 12.5 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 187 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 136 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 492 ms |  | 1 |
| GeoJSON setData | This library, worker | Frames per second during the updates | 12.9 fps |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 57.1 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 681 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 547 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 6417 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 0.0 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 372 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 1827 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 120 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 6620 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 369 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 2044 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 15 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 2041 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 354 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 631 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 130 ms |  | 1 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 655 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 30662 ms |  | 1 |
| Images | MapLibre GL JS | Frames per second during the updates | 16.3 fps |  | 1 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 87 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 0.0 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 50 ms |  | 1 |
| Images | This library, main thread | addImage and the icon layer: to idle | 370 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 29797 ms |  | 1 |
| Images | This library, main thread | Frames per second during the updates | 16.8 fps |  | 1 |
| Images | This library, main thread | Worst frame gap during the updates | 261 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 5.0 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 42 ms |  | 1 |
| Images | This library, worker | addImage and the icon layer: to idle | 629 ms |  | 1 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 8528 ms |  | 1 |
| Images | This library, worker | Frames per second during the updates | 58.8 fps |  | 1 |
| Images | This library, worker | Worst frame gap during the updates | 77 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 7.0 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 99 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 995 ms |  | 1 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 2.5 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 1654 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 10.6 fps |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 151 ms |  | 1 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 544 ms |  | 1 |
| Lifecycle | This library, main thread | remove(), median of 8 | 1.0 ms |  | 1 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 |  | 1 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 1028 ms |  | 1 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 10.1 fps |  | 1 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 251 ms |  | 1 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 666 ms |  | 1 |
| Lifecycle | This library, worker | remove(), median of 8 | 0.0 ms |  | 1 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 1330 ms |  | 1 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 27.3 fps |  | 1 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 1709 ms |  | 1 |
| Cold start | MapLibre GL JS | First tile request | 440 ms | 432–467 | 5 |
| Cold start | MapLibre GL JS | First frame | 354 ms | 336–375 | 5 |
| Cold start | MapLibre GL JS | Idle | 1414 ms | 1388–1467 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 7 | 7–7 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 6 | 6–6 | 5 |
| Cold start | This library, main thread | First tile request | 423 ms | 415–446 | 5 |
| Cold start | This library, main thread | First frame | 466 ms | 459–492 | 5 |
| Cold start | This library, main thread | Idle | 1169 ms | 1111–1299 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 30 | 30–30 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 7 | 7–7 | 5 |
| Cold start | This library, worker | First tile request | 443 ms | 410–450 | 5 |
| Cold start | This library, worker | First frame | 488 ms | 471–500 | 5 |
| Cold start | This library, worker | Idle | 1100 ms | 1056–1206 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 15 | 15–15 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 2 | 2–2 | 5 |
### linux-webkit (webkit 27.2)

linux 7.0.0-1020-azure x64, AMD EPYC 9V74 80-Core Processor

GPU: Apple GPU · secure context: yes · screen pixel ratio 1 · map-jr-gl 0.12.0, commit unknown · MapLibre GL JS 6.20.0 · AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Safari/605.1.15

Runs of the page: 2 in 15 min.

- worker: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 1460 ms | 973–1946 | 2 |
| Load to idle | MapLibre GL JS | First frame | 169 ms | 103–235 | 2 |
| Load to idle | MapLibre GL JS | load event | 1391 ms | 910–1872 | 2 |
| Load to idle | This library, main thread | Load to idle | 809 ms | 712–906 | 2 |
| Load to idle | This library, main thread | First frame | 102 ms | 95–108 | 2 |
| Load to idle | This library, main thread | load event | 809 ms | 712–905 | 2 |
| Load to idle | This library, worker | Load to idle | 584 ms | 505–663 | 2 |
| Load to idle | This library, worker | First frame | 62 ms | 60–63 | 2 |
| Load to idle | This library, worker | load event | 584 ms | 505–663 | 2 |
| 3D terrain | MapLibre GL JS | Load to idle | 4255 ms | 3840–4669 | 2 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 3.9 fps | 3.5–4.3 | 2 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 147.5 ms | 99.0–196.0 | 2 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 700.5 ms | 643.0–758.0 | 2 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 784 ms | 717–851 | 2 |
| 3D terrain | This library, main thread | Load to idle | 1659 ms | 1501–1816 | 2 |
| 3D terrain | This library, main thread | Pan: frames per second | 13.9 fps | 13.7–14.1 | 2 |
| 3D terrain | This library, main thread | Pan: median frame gap | 68.8 ms | 68.0–69.5 | 2 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 104.5 ms | 101.0–108.0 | 2 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 133 ms | 129–136 | 2 |
| 3D terrain | This library, worker | Load to idle | 1404 ms | 1258–1549 | 2 |
| 3D terrain | This library, worker | Pan: frames per second | 13.8 fps | 13.6–14.0 | 2 |
| 3D terrain | This library, worker | Pan: median frame gap | 66.8 ms | 65.5–68.0 | 2 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 108.0 ms | 107.0–109.0 | 2 |
| 3D terrain | This library, worker | Pan: worst frame gap | 166 ms | 157–174 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 1313 ms | 1258–1367 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 10.4 fps | 9.9–10.8 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 84.0 ms | 79.0–89.0 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 136.5 ms | 128.0–145.0 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 186 ms | 176–196 | 2 |
| Pitch 85 with sky | This library, main thread | Load to idle | 956 ms | 937–974 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 10.6 fps | 10.5–10.7 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 88.8 ms | 88.5–89.0 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 110.0 ms | 106.0–114.0 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 144 ms | 138–150 | 2 |
| Pitch 85 with sky | This library, worker | Load to idle | 703 ms | 701–704 | 2 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 11.0 fps | 11.0–11.0 | 2 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 86.0 ms | 86.0–86.0 | 2 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 107.5 ms | 107.0–108.0 | 2 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 140 ms | 137–143 | 2 |
| Globe | MapLibre GL JS | Load to idle | 2335 ms | 2024–2646 | 2 |
| Globe | MapLibre GL JS | Turn: frames per second | 17.1 fps | 16.9–17.2 | 2 |
| Globe | MapLibre GL JS | Turn: median frame gap | 56.0 ms | 56.0–56.0 | 2 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 67.5 ms | 65.0–70.0 | 2 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 87 ms | 78–96 | 2 |
| Globe | This library, main thread | Load to idle | 821 ms | 808–833 | 2 |
| Globe | This library, main thread | Turn: frames per second | 57.9 fps | 57.4–58.4 | 2 |
| Globe | This library, main thread | Turn: median frame gap | 16.0 ms | 16.0–16.0 | 2 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 22.0 ms | 21.0–23.0 | 2 |
| Globe | This library, main thread | Turn: worst frame gap | 86 ms | 81–90 | 2 |
| Globe | This library, worker | Load to idle | 608 ms | 599–617 | 2 |
| Globe | This library, worker | Turn: frames per second | 59.7 fps | 59.7–59.8 | 2 |
| Globe | This library, worker | Turn: median frame gap | 16.0 ms | 16.0–16.0 | 2 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 20.5 ms | 20.0–21.0 | 2 |
| Globe | This library, worker | Turn: worst frame gap | 36 ms | 31–41 | 2 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 15.5 fps | 15.4–15.5 | 2 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 64.0 ms | 64.0–64.0 | 2 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 70.5 ms | 69.0–72.0 | 2 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 78 ms | 72–84 | 2 |
| Camera | MapLibre GL JS | Pan: frames per second | 14.0 fps | 13.8–14.2 | 2 |
| Camera | MapLibre GL JS | Pan: median frame gap | 68.0 ms | 67.0–69.0 | 2 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 94.5 ms | 94.0–95.0 | 2 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 126 ms | 124–128 | 2 |
| Camera | MapLibre GL JS | Rotation: frames per second | 13.1 fps | 13.0–13.2 | 2 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 75.0 ms | 75.0–75.0 | 2 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 81.5 ms | 80.0–83.0 | 2 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 100 ms | 95–104 | 2 |
| Camera | MapLibre GL JS | Zoom: frames per second | 20.1 fps | 19.7–20.5 | 2 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 39.5 ms | 36.5–42.5 | 2 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 85.5 ms | 78.0–93.0 | 2 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 115 ms | 109–120 | 2 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera | This library, main thread | Static repaint: frames per second | 18.1 fps | 17.8–18.4 | 2 |
| Camera | This library, main thread | Static repaint: median frame gap | 54.0 ms | 53.5–54.5 | 2 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 61.5 ms | 58.0–65.0 | 2 |
| Camera | This library, main thread | Static repaint: worst frame gap | 70 ms | 64–75 | 2 |
| Camera | This library, main thread | Pan: frames per second | 14.0 fps | 13.9–14.1 | 2 |
| Camera | This library, main thread | Pan: median frame gap | 68.0 ms | 68.0–68.0 | 2 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 88.0 ms | 87.0–89.0 | 2 |
| Camera | This library, main thread | Pan: worst frame gap | 114 ms | 108–119 | 2 |
| Camera | This library, main thread | Rotation: frames per second | 13.2 fps | 12.8–13.7 | 2 |
| Camera | This library, main thread | Rotation: median frame gap | 74.0 ms | 73.0–75.0 | 2 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 82.0 ms | 79.0–85.0 | 2 |
| Camera | This library, main thread | Rotation: worst frame gap | 112 ms | 84–140 | 2 |
| Camera | This library, main thread | Zoom: frames per second | 27.2 fps | 25.8–28.7 | 2 |
| Camera | This library, main thread | Zoom: median frame gap | 30.5 ms | 29.0–32.0 | 2 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 58.0 ms | 54.0–62.0 | 2 |
| Camera | This library, main thread | Zoom: worst frame gap | 101 ms | 72–130 | 2 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera | This library, worker | Static repaint: frames per second | 17.1 fps | 16.9–17.4 | 2 |
| Camera | This library, worker | Static repaint: median frame gap | 57.0 ms | 56.0–58.0 | 2 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 64.0 ms | 63.0–65.0 | 2 |
| Camera | This library, worker | Static repaint: worst frame gap | 71 ms | 70–71 | 2 |
| Camera | This library, worker | Pan: frames per second | 14.5 fps | 14.4–14.5 | 2 |
| Camera | This library, worker | Pan: median frame gap | 67.0 ms | 67.0–67.0 | 2 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 92.0 ms | 90.0–94.0 | 2 |
| Camera | This library, worker | Pan: worst frame gap | 110 ms | 100–119 | 2 |
| Camera | This library, worker | Rotation: frames per second | 13.7 fps | 13.4–13.9 | 2 |
| Camera | This library, worker | Rotation: median frame gap | 72.0 ms | 71.0–73.0 | 2 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 82.5 ms | 81.0–84.0 | 2 |
| Camera | This library, worker | Rotation: worst frame gap | 89 ms | 87–91 | 2 |
| Camera | This library, worker | Zoom: frames per second | 29.4 fps | 28.4–30.4 | 2 |
| Camera | This library, worker | Zoom: median frame gap | 27.5 ms | 27.0–28.0 | 2 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 49.0 ms | 48.0–50.0 | 2 |
| Camera | This library, worker | Zoom: worst frame gap | 74 ms | 70–77 | 2 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 9.8 fps | 9.8–9.8 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 101.5 ms | 101.0–102.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 108.0 ms | 108.0–108.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 117 ms | 116–118 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 8.4 fps | 8.4–8.5 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 111.3 ms | 110.5–112.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 163.0 ms | 162.0–164.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 173 ms | 164–182 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 8.7 fps | 8.6–8.8 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 112.5 ms | 112.0–113.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 128.0 ms | 123.0–133.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 146 ms | 139–152 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 11.5 fps | 11.2–11.7 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 74.5 ms | 68.0–81.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 135.5 ms | 131.0–140.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 163 ms | 144–181 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 12.3 fps | 11.9–12.6 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 79.0 ms | 78.0–80.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 90.5 ms | 87.0–94.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 116 ms | 91–141 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 10.1 fps | 9.8–10.4 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 94.0 ms | 91.0–97.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 140.0 ms | 125.0–155.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 175 ms | 149–200 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 10.5 fps | 10.4–10.5 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 94.0 ms | 94.0–94.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 104.5 ms | 102.0–107.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 120 ms | 115–125 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 19.1 fps | 18.8–19.5 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 43.5 ms | 43.0–44.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 79.5 ms | 77.0–82.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 97 ms | 93–100 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 12.9 fps | 12.9–12.9 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 76.0 ms | 76.0–76.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 84.0 ms | 80.0–88.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 96 ms | 92–100 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 10.7 fps | 10.6–10.9 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 89.0 ms | 88.0–90.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 120.5 ms | 118.0–123.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 134 ms | 130–137 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 10.6 fps | 10.6–10.7 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 93.5 ms | 93.0–94.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 107.0 ms | 103.0–111.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 114 ms | 113–114 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 19.5 fps | 19.5–19.5 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 43.0 ms | 43.0–43.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 74.5 ms | 73.0–76.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 97 ms | 92–101 | 2 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 6.7 fps | 6.6–6.7 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 148.0 ms | 147.0–149.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 165.5 ms | 163.0–168.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 167 ms | 163–170 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 6.0 fps | 5.9–6.1 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 154.8 ms | 152.0–157.5 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 212.0 ms | 201.0–223.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 241 ms | 231–251 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 6.2 fps | 6.2–6.2 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 160.5 ms | 159.0–162.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 198.5 ms | 182.0–215.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 222 ms | 211–233 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 7.1 fps | 6.7–7.6 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 146.0 ms | 142.0–150.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 209.5 ms | 198.0–221.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 227 ms | 222–231 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 8.8 fps | 8.7–8.9 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 112.0 ms | 111.0–113.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 129.5 ms | 123.0–136.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 152 ms | 141–162 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 7.5 fps | 7.5–7.5 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 132.0 ms | 130.0–134.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 199.0 ms | 195.0–203.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 209 ms | 208–209 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 8.0 fps | 7.8–8.1 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 122.5 ms | 121.0–124.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 156.0 ms | 151.0–161.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 172 ms | 166–177 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 13.6 fps | 13.6–13.6 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 65.5 ms | 64.0–67.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 106.5 ms | 103.0–110.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 120 ms | 112–127 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 8.8 fps | 8.7–8.9 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 110.5 ms | 110.0–111.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 129.5 ms | 122.0–137.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 154 ms | 136–171 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 7.6 fps | 7.5–7.7 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 125.5 ms | 120.0–131.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 192.5 ms | 187.0–198.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 200 ms | 199–200 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 8.0 fps | 7.9–8.1 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 123.0 ms | 121.5–124.5 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 159.5 ms | 153.0–166.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 168 ms | 165–171 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 13.0 fps | 12.7–13.3 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 70.5 ms | 67.0–74.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 112.5 ms | 112.0–113.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 122 ms | 120–124 | 2 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| 1,000 markers | MapLibre GL JS | Add the markers | 79 ms | 77–81 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 12.5 fps | 12.5–12.6 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 117.5 ms | 114.0–121.0 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 147 ms | 137–156 | 2 |
| 1,000 markers | This library, main thread | Add the markers | 3 ms | 2–3 | 2 |
| 1,000 markers | This library, main thread | Pan: frames per second | 23.1 fps | 22.4–23.9 | 2 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 66.5 ms | 61.0–72.0 | 2 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 93 ms | 91–95 | 2 |
| 1,000 markers | This library, worker | Add the markers | 1 ms | 0–1 | 2 |
| 1,000 markers | This library, worker | Pan: frames per second | 24.4 fps | 24.1–24.8 | 2 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 60.5 ms | 60.0–61.0 | 2 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 81 ms | 78–83 | 2 |
| 10,000 markers | MapLibre GL JS | Add the markers | 638 ms | 624–651 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 2.3 fps | 2.2–2.3 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 619.5 ms | 561.0–678.0 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 620 ms | 561–678 | 2 |
| 10,000 markers | This library, main thread | Add the markers | 3 ms | 2–3 | 2 |
| 10,000 markers | This library, main thread | Pan: frames per second | 22.4 fps | 21.6–23.2 | 2 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 69.5 ms | 67.0–72.0 | 2 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 95 ms | 91–99 | 2 |
| 10,000 markers | This library, worker | Add the markers | 2 ms | 1–2 | 2 |
| 10,000 markers | This library, worker | Pan: frames per second | 23.4 fps | 23.0–23.9 | 2 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 63.0 ms | 60.0–66.0 | 2 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 95 ms | 85–105 | 2 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 370 ms | 345–394 | 2 |
| GeoJSON setData | MapLibre GL JS | Frames per second during the updates | 10.0 fps | 9.9–10.0 | 2 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 11.0 /s | 10.8–11.3 | 2 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 135 ms | 127–142 | 2 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 204 ms | 193–215 | 2 |
| GeoJSON setData | This library, main thread | addSource to idle | 406 ms | 345–466 | 2 |
| GeoJSON setData | This library, main thread | Frames per second during the updates | 13.7 fps | 13.6–13.8 | 2 |
| GeoJSON setData | This library, main thread | setData calls per second | 14.4 /s | 14.2–14.6 | 2 |
| GeoJSON setData | This library, main thread | Worst frame gap | 118 ms | 95–141 | 2 |
| GeoJSON setData | This library, main thread | Last setData to idle | 187 ms | 184–190 | 2 |
| GeoJSON setData | This library, worker | addSource to idle | 260 ms | 258–261 | 2 |
| GeoJSON setData | This library, worker | Frames per second during the updates | 13.0 fps | 12.5–13.4 | 2 |
| GeoJSON setData | This library, worker | setData calls per second | 14.4 /s | 13.8–15.0 | 2 |
| GeoJSON setData | This library, worker | Worst frame gap | 132 ms | 93–170 | 2 |
| GeoJSON setData | This library, worker | Last setData to idle | 203 ms | 183–223 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 6983 ms | 6978–6988 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 1.0 ms | 1.0–1.0 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 384 ms | 382–385 | 2 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 1939 ms | 1936–1941 | 2 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 135 ms | 133–136 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 6660 ms | 6657–6662 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 0.0 ms | 0.0–0.0 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 389 ms | 356–421 | 2 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 1889 ms | 1864–1914 | 2 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 62 ms | 60–64 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 6786 ms | 6725–6847 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 1.0 ms | 1.0–1.0 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 389 ms | 386–391 | 2 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 1847 ms | 1841–1853 | 2 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 58 ms | 57–59 | 2 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 880 ms | 851–909 | 2 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 32899 ms | 32638–33160 | 2 |
| Images | MapLibre GL JS | Frames per second during the updates | 15.2 fps | 15.1–15.3 | 2 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 112 ms | 100–124 | 2 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 1.0 ms | 0.0–2.0 | 2 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 64 ms | 63–64 | 2 |
| Images | This library, main thread | addImage and the icon layer: to idle | 491 ms | 410–571 | 2 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 29218 ms | 29072–29363 | 2 |
| Images | This library, main thread | Frames per second during the updates | 17.1 fps | 17.0–17.2 | 2 |
| Images | This library, main thread | Worst frame gap during the updates | 90 ms | 86–94 | 2 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 0.5 ms | 0.0–1.0 | 2 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 60 ms | 57–63 | 2 |
| Images | This library, worker | addImage and the icon layer: to idle | 412 ms | 384–440 | 2 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 29733 ms | 29548–29917 | 2 |
| Images | This library, worker | Frames per second during the updates | 16.8 fps | 16.7–16.9 | 2 |
| Images | This library, worker | Worst frame gap during the updates | 101 ms | 100–102 | 2 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 0.5 ms | 0.0–1.0 | 2 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 59 ms | 57–61 | 2 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 827 ms | 819–835 | 2 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 5.8 ms | 5.0–6.5 | 2 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -2 | -2–-2 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 1307 ms | 1289–1324 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 9.5 fps | 9.3–9.6 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 136 ms | 132–139 | 2 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 435 ms | 421–449 | 2 |
| Lifecycle | This library, main thread | remove(), median of 8 | 0.5 ms | 0.0–1.0 | 2 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 | 0–0 | 2 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 1066 ms | 1061–1070 | 2 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 11.2 fps | 11.0–11.3 | 2 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 151 ms | 138–164 | 2 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 400 ms | 399–401 | 2 |
| Lifecycle | This library, worker | remove(), median of 8 | 0.3 ms | 0.0–0.5 | 2 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -10 | -10–-10 | 2 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 1211 ms | 1111–1310 | 2 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 10.3 fps | 10.1–10.4 | 2 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 156 ms | 150–161 | 2 |
| Cold start | MapLibre GL JS | First tile request | 474 ms | 436–649 | 5 |
| Cold start | MapLibre GL JS | First frame | 366 ms | 354–540 | 5 |
| Cold start | MapLibre GL JS | Idle | 1348 ms | 1287–1522 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 9 | 9–9 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, main thread | First tile request | 418 ms | 414–457 | 5 |
| Cold start | This library, main thread | First frame | 457 ms | 451–495 | 5 |
| Cold start | This library, main thread | Idle | 1283 ms | 1144–1317 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 31 | 30–31 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, worker | First tile request | 652 ms | 641–655 | 4 |
| Cold start | This library, worker | First frame | 696 ms | 682–702 | 4 |
| Cold start | This library, worker | Idle | 1561 ms | 1526–1592 | 4 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 31 | 31–31 | 4 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 0 | 0–0 | 4 |

Errors: bench: the cold start stopped after 14 loads, at the deadline of 15 min
### win32-chromium (chromium 159.0.8154.6)

win32 10.0.26100 x64, AMD EPYC 9V74 80-Core Processor                

GPU: ANGLE (Microsoft, Microsoft Basic Render Driver (0x0000008C) Direct3D11 vs_5_0 ps_5_0, D3D11) · secure context: yes · screen pixel ratio 1 · map-jr-gl 0.12.0, commit unknown · MapLibre GL JS 6.20.0 · AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/159.0.8154.6 Safari/537.36

Runs of the page: 2 in 14.9 min.

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 960 ms | 829–1091 | 2 |
| Load to idle | MapLibre GL JS | First frame | 121 ms | 66–175 | 2 |
| Load to idle | MapLibre GL JS | load event | 880 ms | 774–986 | 2 |
| Load to idle | This library, main thread | Load to idle | 655 ms | 652–659 | 2 |
| Load to idle | This library, main thread | First frame | 75 ms | 73–76 | 2 |
| Load to idle | This library, main thread | load event | 655 ms | 651–659 | 2 |
| Load to idle | This library, worker | Load to idle | 637 ms | 590–685 | 2 |
| Load to idle | This library, worker | First frame | 59 ms | 58–60 | 2 |
| Load to idle | This library, worker | load event | 637 ms | 590–685 | 2 |
| 3D terrain | MapLibre GL JS | Load to idle | 4721 ms | 3721–5721 | 2 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 7.3 fps | 5.5–9.1 | 2 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 116.6 ms | 98.1–135.2 | 2 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 342.3 ms | 199.0–485.5 | 2 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 459 ms | 337–581 | 2 |
| 3D terrain | This library, main thread | Load to idle | 4242 ms | 2841–5642 | 2 |
| 3D terrain | This library, main thread | Pan: frames per second | 11.8 fps | 11.4–12.2 | 2 |
| 3D terrain | This library, main thread | Pan: median frame gap | 58.0 ms | 57.3–58.6 | 2 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 162.4 ms | 126.8–198.1 | 2 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 900 ms | 835–965 | 2 |
| 3D terrain | This library, worker | Load to idle | 4000 ms | 3168–4832 | 2 |
| 3D terrain | This library, worker | Pan: frames per second | 12.0 fps | 11.5–12.5 | 2 |
| 3D terrain | This library, worker | Pan: median frame gap | 51.9 ms | 49.0–54.9 | 2 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 154.4 ms | 106.2–202.7 | 2 |
| 3D terrain | This library, worker | Pan: worst frame gap | 777 ms | 567–987 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 1076 ms | 904–1247 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 25.7 fps | 24.3–27.1 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 35.2 ms | 33.5–36.9 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 59.8 ms | 52.9–66.7 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 205 ms | 178–233 | 2 |
| Pitch 85 with sky | This library, main thread | Load to idle | 1356 ms | 1340–1371 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 20.3 fps | 19.9–20.8 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 38.2 ms | 35.8–40.7 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 68.8 ms | 65.3–72.4 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 376 ms | 343–409 | 2 |
| Pitch 85 with sky | This library, worker | Load to idle | 1213 ms | 1148–1278 | 2 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 19.3 fps | 18.5–20.2 | 2 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 37.8 ms | 36.2–39.4 | 2 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 92.1 ms | 80.2–103.9 | 2 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 412 ms | 374–451 | 2 |
| Globe | MapLibre GL JS | Load to idle | 1968 ms | 1585–2351 | 2 |
| Globe | MapLibre GL JS | Turn: frames per second | 23.6 fps | 23.4–23.7 | 2 |
| Globe | MapLibre GL JS | Turn: median frame gap | 41.7 ms | 41.6–41.8 | 2 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 55.2 ms | 55.1–55.2 | 2 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 97 ms | 82–112 | 2 |
| Globe | This library, main thread | Load to idle | 836 ms | 768–904 | 2 |
| Globe | This library, main thread | Turn: frames per second | 60.1 fps | 60.1–60.2 | 2 |
| Globe | This library, main thread | Turn: median frame gap | 16.7 ms | 16.7–16.7 | 2 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 17.6 ms | 17.5–17.6 | 2 |
| Globe | This library, main thread | Turn: worst frame gap | 21 ms | 21–22 | 2 |
| Globe | This library, worker | Load to idle | 434 ms | 433–434 | 2 |
| Globe | This library, worker | Turn: frames per second | 60.1 fps | 60.1–60.1 | 2 |
| Globe | This library, worker | Turn: median frame gap | 16.5 ms | 16.5–16.6 | 2 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 17.5 ms | 17.5–17.6 | 2 |
| Globe | This library, worker | Turn: worst frame gap | 27 ms | 25–30 | 2 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 20.8 fps | 20.3–21.2 | 2 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 46.3 ms | 43.7–48.8 | 2 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 74.1 ms | 69.8–78.5 | 2 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 115 ms | 96–135 | 2 |
| Camera | MapLibre GL JS | Pan: frames per second | 23.9 fps | 23.8–24.0 | 2 |
| Camera | MapLibre GL JS | Pan: median frame gap | 37.9 ms | 37.8–38.0 | 2 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 63.6 ms | 61.0–66.2 | 2 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 97 ms | 84–110 | 2 |
| Camera | MapLibre GL JS | Rotation: frames per second | 18.1 fps | 17.7–18.6 | 2 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 52.9 ms | 50.6–55.1 | 2 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 81.6 ms | 76.7–86.5 | 2 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 112 ms | 112–113 | 2 |
| Camera | MapLibre GL JS | Zoom: frames per second | 35.7 fps | 35.5–36.0 | 2 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 22.8 ms | 22.5–23.0 | 2 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 41.2 ms | 40.1–42.3 | 2 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 118 ms | 85–150 | 2 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 1032 ms | 931–1132 | 2 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera | This library, main thread | Static repaint: frames per second | 18.3 fps | 18.1–18.6 | 2 |
| Camera | This library, main thread | Static repaint: median frame gap | 51.9 ms | 48.4–55.4 | 2 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 71.0 ms | 69.1–73.0 | 2 |
| Camera | This library, main thread | Static repaint: worst frame gap | 149 ms | 103–196 | 2 |
| Camera | This library, main thread | Pan: frames per second | 19.2 fps | 18.5–20.0 | 2 |
| Camera | This library, main thread | Pan: median frame gap | 48.3 ms | 46.6–49.9 | 2 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 78.3 ms | 77.8–78.7 | 2 |
| Camera | This library, main thread | Pan: worst frame gap | 121 ms | 105–137 | 2 |
| Camera | This library, main thread | Rotation: frames per second | 16.9 fps | 16.7–17.2 | 2 |
| Camera | This library, main thread | Rotation: median frame gap | 56.4 ms | 55.5–57.4 | 2 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 86.2 ms | 83.2–89.2 | 2 |
| Camera | This library, main thread | Rotation: worst frame gap | 105 ms | 103–107 | 2 |
| Camera | This library, main thread | Zoom: frames per second | 35.1 fps | 34.8–35.4 | 2 |
| Camera | This library, main thread | Zoom: median frame gap | 23.4 ms | 23.3–23.4 | 2 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 48.1 ms | 43.9–52.3 | 2 |
| Camera | This library, main thread | Zoom: worst frame gap | 69 ms | 69–70 | 2 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 1415 ms | 1409–1421 | 2 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera | This library, worker | Static repaint: frames per second | 17.9 fps | 17.8–18.0 | 2 |
| Camera | This library, worker | Static repaint: median frame gap | 54.5 ms | 54.0–55.0 | 2 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 73.8 ms | 72.6–74.9 | 2 |
| Camera | This library, worker | Static repaint: worst frame gap | 110 ms | 106–114 | 2 |
| Camera | This library, worker | Pan: frames per second | 19.5 fps | 19.3–19.8 | 2 |
| Camera | This library, worker | Pan: median frame gap | 45.3 ms | 44.9–45.7 | 2 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 80.0 ms | 76.5–83.4 | 2 |
| Camera | This library, worker | Pan: worst frame gap | 278 ms | 255–301 | 2 |
| Camera | This library, worker | Rotation: frames per second | 16.7 fps | 16.1–17.3 | 2 |
| Camera | This library, worker | Rotation: median frame gap | 58.3 ms | 57.3–59.3 | 2 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 85.7 ms | 82.7–88.7 | 2 |
| Camera | This library, worker | Rotation: worst frame gap | 200 ms | 109–292 | 2 |
| Camera | This library, worker | Zoom: frames per second | 35.4 fps | 34.8–36.1 | 2 |
| Camera | This library, worker | Zoom: median frame gap | 23.8 ms | 23.6–24.0 | 2 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 43.7 ms | 39.7–47.7 | 2 |
| Camera | This library, worker | Zoom: worst frame gap | 105 ms | 86–124 | 2 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 13.4 fps | 13.3–13.6 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 72.1 ms | 70.5–73.7 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 120.8 ms | 106.6–135.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 173 ms | 173–173 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 15.5 fps | 15.2–15.8 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 58.0 ms | 57.8–58.3 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 111.4 ms | 109.7–113.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 118 ms | 117–119 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 11.8 fps | 11.6–12.1 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 73.1 ms | 68.3–77.8 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 133.7 ms | 114.7–152.7 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 239 ms | 196–283 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 21.7 fps | 21.6–21.8 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 41.3 ms | 41.2–41.4 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 72.7 ms | 71.1–74.3 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 136 ms | 111–160 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 1906 ms | 1714–2098 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 15.4 fps | 14.8–15.9 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 58.1 ms | 53.5–62.7 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 86.8 ms | 86.7–86.9 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 375 ms | 221–528 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 8.8 fps | 7.9–9.7 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 74.2 ms | 71.0–77.3 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 196.3 ms | 104.7–287.9 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 795 ms | 739–850 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 11.2 fps | 10.2–12.1 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 88.3 ms | 82.8–93.8 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 123.0 ms | 123.0–123.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 244 ms | 166–321 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 20.9 fps | 20.2–21.7 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 46.5 ms | 44.7–48.3 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 72.4 ms | 69.8–74.9 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 102 ms | 101–104 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 978 ms | 763–1193 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 12.5 fps | 11.2–13.9 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 72.2 ms | 67.9–76.6 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 132.4 ms | 114.6–150.2 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 235 ms | 216–254 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 11.5 fps | 10.4–12.6 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 67.1 ms | 64.3–69.9 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 196.6 ms | 163.6–229.5 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 409 ms | 400–419 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 11.5 fps | 11.3–11.7 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 76.4 ms | 74.3–78.6 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 170.8 ms | 159.2–182.3 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 355 ms | 305–405 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 20.4 fps | 19.6–21.3 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 42.8 ms | 42.2–43.3 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 86.4 ms | 74.9–97.8 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 298 ms | 265–332 | 2 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 12.7 fps | 12.7–12.7 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 76.5 ms | 70.4–82.5 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 129.4 ms | 125.5–133.3 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 164 ms | 154–175 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 7.2 fps | 7.0–7.5 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 83.9 ms | 68.6–99.3 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 302.7 ms | 168.3–437.1 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 892 ms | 882–901 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 9.8 fps | 9.0–10.5 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 93.0 ms | 92.6–93.3 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 147.8 ms | 141.4–154.2 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 328 ms | 157–499 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 10.6 fps | 10.3–11.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 64.0 ms | 61.2–66.8 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 126.4 ms | 126.4–126.5 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 636 ms | 611–661 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 754 ms | 524–984 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 11.8 fps | 11.4–12.2 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 67.5 ms | 60.7–74.4 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 167.3 ms | 166.3–168.3 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 319 ms | 172–466 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 4.7 fps | 3.9–5.4 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 96.6 ms | 66.4–126.9 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 765.9 ms | 189.6–1342.2 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 1313 ms | 1283–1342 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 9.5 fps | 9.3–9.6 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 92.9 ms | 86.3–99.5 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 158.7 ms | 151.8–165.5 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 259 ms | 169–348 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 13.0 fps | 12.5–13.5 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 67.6 ms | 65.3–69.8 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 125.3 ms | 113.7–136.9 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 163 ms | 139–186 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 476 ms | 389–563 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 12.1 fps | 10.9–13.4 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 80.2 ms | 76.4–83.9 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 147.8 ms | 126.7–168.8 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 188 ms | 130–247 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 9.1 fps | 8.0–10.2 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 88.0 ms | 83.8–92.2 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 292.5 ms | 188.7–396.2 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 347 ms | 297–396 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 8.0 fps | 7.4–8.6 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 44.3 ms | 0.1–88.5 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 215.8 ms | 124.3–307.3 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 1296 ms | 482–2111 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 12.3 fps | 11.6–13.1 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 62.4 ms | 60.6–64.1 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 131.2 ms | 103.6–158.8 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 401 ms | 250–553 | 2 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| 1,000 markers | MapLibre GL JS | Add the markers | 70 ms | 66–73 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 16.9 fps | 16.7–17.1 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 76.0 ms | 75.1–77.0 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 98 ms | 96–100 | 2 |
| 1,000 markers | This library, main thread | Add the markers | 28 ms | 25–31 | 2 |
| 1,000 markers | This library, main thread | Pan: frames per second | 31.5 fps | 30.7–32.3 | 2 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 51.2 ms | 50.9–51.4 | 2 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 110 ms | 86–134 | 2 |
| 1,000 markers | This library, worker | Add the markers | 14 ms | 13–14 | 2 |
| 1,000 markers | This library, worker | Pan: frames per second | 34.6 fps | 34.6–34.7 | 2 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 51.9 ms | 45.9–58.0 | 2 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 145 ms | 110–181 | 2 |
| 10,000 markers | MapLibre GL JS | Add the markers | 364 ms | 362–366 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 2.6 fps | 2.6–2.7 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 509.9 ms | 497.8–521.9 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 584 ms | 537–631 | 2 |
| 10,000 markers | This library, main thread | Add the markers | 15 ms | 5–25 | 2 |
| 10,000 markers | This library, main thread | Pan: frames per second | 34.1 fps | 33.2–35.0 | 2 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 50.3 ms | 47.2–53.5 | 2 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 137 ms | 129–146 | 2 |
| 10,000 markers | This library, worker | Add the markers | 9 ms | 7–10 | 2 |
| 10,000 markers | This library, worker | Pan: frames per second | 38.8 fps | 38.8–38.8 | 2 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 50.6 ms | 47.9–53.2 | 2 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 101 ms | 92–109 | 2 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 632 ms | 588–676 | 2 |
| GeoJSON setData | MapLibre GL JS | Frames per second during the updates | 15.8 fps | 15.8–15.9 | 2 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 51.3 /s | 51.3–51.3 | 2 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 111 ms | 111–112 | 2 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 613 ms | 563–663 | 2 |
| GeoJSON setData | This library, main thread | addSource to idle | 643 ms | 570–715 | 2 |
| GeoJSON setData | This library, main thread | Frames per second during the updates | 15.0 fps | 14.8–15.2 | 2 |
| GeoJSON setData | This library, main thread | setData calls per second | 53.5 /s | 52.1–55.0 | 2 |
| GeoJSON setData | This library, main thread | Worst frame gap | 136 ms | 119–153 | 2 |
| GeoJSON setData | This library, main thread | Last setData to idle | 936 ms | 840–1032 | 2 |
| GeoJSON setData | This library, worker | addSource to idle | 772 ms | 745–799 | 2 |
| GeoJSON setData | This library, worker | Frames per second during the updates | 15.7 fps | 15.3–16.0 | 2 |
| GeoJSON setData | This library, worker | setData calls per second | 57.7 /s | 55.8–59.6 | 2 |
| GeoJSON setData | This library, worker | Worst frame gap | 112 ms | 99–125 | 2 |
| GeoJSON setData | This library, worker | Last setData to idle | 1511 ms | 1012–2010 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 5345 ms | 5328–5362 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 0.6 ms | 0.6–0.6 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 363 ms | 338–389 | 2 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 1528 ms | 1511–1545 | 2 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 93 ms | 84–103 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 6425 ms | 6304–6546 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 0.8 ms | 0.3–1.3 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 400 ms | 378–423 | 2 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 2251 ms | 2184–2319 | 2 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 23 ms | 15–32 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 2253 ms | 2188–2319 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 0.9 ms | 0.2–1.6 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 407 ms | 384–429 | 2 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 782 ms | 704–860 | 2 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 128 ms | 111–144 | 2 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 1043 ms | 844–1242 | 2 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 25535 ms | 25122–25949 | 2 |
| Images | MapLibre GL JS | Frames per second during the updates | 19.6 fps | 19.2–19.9 | 2 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 147 ms | 138–157 | 2 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 15.9 ms | 15.8–16.0 | 2 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 73 ms | 50–96 | 2 |
| Images | This library, main thread | addImage and the icon layer: to idle | 663 ms | 511–815 | 2 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 28097 ms | 27800–28395 | 2 |
| Images | This library, main thread | Frames per second during the updates | 17.8 fps | 17.6–18.0 | 2 |
| Images | This library, main thread | Worst frame gap during the updates | 140 ms | 106–174 | 2 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 7.9 ms | 6.8–9.0 | 2 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 81 ms | 52–111 | 2 |
| Images | This library, worker | addImage and the icon layer: to idle | 940 ms | 801–1078 | 2 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 12016 ms | 11040–12991 | 2 |
| Images | This library, worker | Frames per second during the updates | 17.3 fps | 17.1–17.6 | 2 |
| Images | This library, worker | Worst frame gap during the updates | 240 ms | 185–296 | 2 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 3.3 ms | 1.3–5.2 | 2 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 85 ms | 76–95 | 2 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 761 ms | 689–833 | 2 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 85.4 ms | 78.3–92.4 | 2 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -2 | -2–-2 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 1327 ms | 1129–1524 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 18.1 fps | 18.0–18.1 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 126 ms | 122–130 | 2 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 584 ms | 539–629 | 2 |
| Lifecycle | This library, main thread | remove(), median of 8 | 47.4 ms | 41.7–53.2 | 2 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 | 0–0 | 2 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 1156 ms | 1019–1293 | 2 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 15.0 fps | 14.8–15.3 | 2 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 135 ms | 125–144 | 2 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 675 ms | 671–679 | 2 |
| Lifecycle | This library, worker | remove(), median of 8 | 0.3 ms | 0.2–0.3 | 2 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -2 | -2–-2 | 2 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 1301 ms | 1277–1326 | 2 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 15.9 fps | 15.9–16.0 | 2 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 372 ms | 327–416 | 2 |
| Cold start | MapLibre GL JS | First tile request | 561 ms | 534–769 | 5 |
| Cold start | MapLibre GL JS | First frame | 449 ms | 421–656 | 5 |
| Cold start | MapLibre GL JS | Idle | 1399 ms | 1359–1535 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 7 | 7–7 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, main thread | First tile request | 518 ms | 506–524 | 4 |
| Cold start | This library, main thread | First frame | 528 ms | 517–535 | 4 |
| Cold start | This library, main thread | Idle | 1289 ms | 1265–1318 | 4 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 30 | 30–30 | 4 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 0 | 0–0 | 4 |
| Cold start | This library, worker | First tile request | 532 ms | 525–1843 | 4 |
| Cold start | This library, worker | First frame | 544 ms | 538–1855 | 4 |
| Cold start | This library, worker | Idle | 1380 ms | 1293–2617 | 4 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 15 | 15–15 | 4 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 0 | 0–0 | 4 |

Errors: bench: the cold start stopped after 13 loads, at the deadline of 15 min
### win32-firefox (firefox 159.0)

win32 10.0.26100 x64, AMD EPYC 9V45 96-Core Processor                

GPU: ANGLE (Microsoft, Microsoft Basic Render Driver (0x0000008C) Direct3D11 vs_5_0 ps_5_0), or similar · secure context: yes · screen pixel ratio 1 · map-jr-gl 0.12.0, commit unknown · MapLibre GL JS 6.20.0 · Gecko/20100101 Firefox/159.0

Runs of the page: 2 in 13.7 min.

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 916 ms | 858–973 | 2 |
| Load to idle | MapLibre GL JS | First frame | 78 ms | 77–78 | 2 |
| Load to idle | MapLibre GL JS | load event | 856 ms | 801–910 | 2 |
| Load to idle | This library, main thread | Load to idle | 784 ms | 730–837 | 2 |
| Load to idle | This library, main thread | First frame | 356 ms | 352–359 | 2 |
| Load to idle | This library, main thread | load event | 779 ms | 730–827 | 2 |
| Load to idle | This library, worker | Load to idle | 578 ms | 573–583 | 2 |
| Load to idle | This library, worker | First frame | 387 ms | 365–409 | 2 |
| Load to idle | This library, worker | load event | 578 ms | 573–582 | 2 |
| 3D terrain | MapLibre GL JS | Load to idle | 5238 ms | 5179–5297 | 2 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 6.4 fps | 6.3–6.6 | 2 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 115.5 ms | 105.0–126.0 | 2 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 323.0 ms | 313.0–333.0 | 2 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 586 ms | 440–732 | 2 |
| 3D terrain | This library, main thread | Load to idle | 1488 ms | 1361–1615 | 2 |
| 3D terrain | This library, main thread | Pan: frames per second | 12.9 fps | 12.8–13.1 | 2 |
| 3D terrain | This library, main thread | Pan: median frame gap | 72.3 ms | 70.5–74.0 | 2 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 107.0 ms | 106.0–108.0 | 2 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 169 ms | 167–170 | 2 |
| 3D terrain | This library, worker | Load to idle | 2383 ms | 2178–2587 | 2 |
| 3D terrain | This library, worker | Pan: frames per second | 14.0 fps | 13.9–14.0 | 2 |
| 3D terrain | This library, worker | Pan: median frame gap | 57.5 ms | 54.0–61.0 | 2 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 134.5 ms | 126.0–143.0 | 2 |
| 3D terrain | This library, worker | Pan: worst frame gap | 449 ms | 240–657 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 1047 ms | 1028–1065 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 27.3 fps | 27.2–27.4 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 36.0 ms | 36.0–36.0 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 50.5 ms | 49.0–52.0 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 71 ms | 70–71 | 2 |
| Pitch 85 with sky | This library, main thread | Load to idle | 1049 ms | 1044–1053 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 22.2 fps | 21.6–22.8 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 45.0 ms | 43.0–47.0 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 62.5 ms | 61.0–64.0 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 94 ms | 82–106 | 2 |
| Pitch 85 with sky | This library, worker | Load to idle | 888 ms | 778–997 | 2 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 25.3 fps | 22.8–27.8 | 2 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 33.8 ms | 28.0–39.5 | 2 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 69.5 ms | 66.0–73.0 | 2 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 182 ms | 100–264 | 2 |
| Globe | MapLibre GL JS | Load to idle | 1703 ms | 1326–2079 | 2 |
| Globe | MapLibre GL JS | Turn: frames per second | 29.5 fps | 28.9–30.1 | 2 |
| Globe | MapLibre GL JS | Turn: median frame gap | 34.0 ms | 33.0–35.0 | 2 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 36.0 ms | 35.0–37.0 | 2 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 50 ms | 43–56 | 2 |
| Globe | This library, main thread | Load to idle | 914 ms | 827–1000 | 2 |
| Globe | This library, main thread | Turn: frames per second | 55.9 fps | 55.1–56.6 | 2 |
| Globe | This library, main thread | Turn: median frame gap | 16.5 ms | 16.0–17.0 | 2 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 24.5 ms | 23.0–26.0 | 2 |
| Globe | This library, main thread | Turn: worst frame gap | 40 ms | 39–40 | 2 |
| Globe | This library, worker | Load to idle | 767 ms | 753–781 | 2 |
| Globe | This library, worker | Turn: frames per second | 54.1 fps | 53.3–54.9 | 2 |
| Globe | This library, worker | Turn: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 24.5 ms | 24.0–25.0 | 2 |
| Globe | This library, worker | Turn: worst frame gap | 38 ms | 37–38 | 2 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 25.5 fps | 24.9–26.1 | 2 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 40.0 ms | 39.0–41.0 | 2 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 41.5 ms | 41.0–42.0 | 2 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 45 ms | 43–47 | 2 |
| Camera | MapLibre GL JS | Pan: frames per second | 27.6 fps | 26.9–28.3 | 2 |
| Camera | MapLibre GL JS | Pan: median frame gap | 35.0 ms | 34.0–36.0 | 2 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 43.0 ms | 42.0–44.0 | 2 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 61 ms | 59–62 | 2 |
| Camera | MapLibre GL JS | Rotation: frames per second | 23.2 fps | 22.3–24.0 | 2 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 43.5 ms | 42.0–45.0 | 2 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 53.0 ms | 51.0–55.0 | 2 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 60 ms | 58–62 | 2 |
| Camera | MapLibre GL JS | Zoom: frames per second | 42.9 fps | 42.6–43.3 | 2 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 21.0 ms | 20.0–22.0 | 2 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 32.5 ms | 32.0–33.0 | 2 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 46 ms | 44–47 | 2 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera | This library, main thread | Static repaint: frames per second | 22.8 fps | 22.5–23.1 | 2 |
| Camera | This library, main thread | Static repaint: median frame gap | 43.5 ms | 43.0–44.0 | 2 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 46.0 ms | 46.0–46.0 | 2 |
| Camera | This library, main thread | Static repaint: worst frame gap | 71 ms | 63–79 | 2 |
| Camera | This library, main thread | Pan: frames per second | 21.7 fps | 21.4–21.9 | 2 |
| Camera | This library, main thread | Pan: median frame gap | 44.0 ms | 42.0–46.0 | 2 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 61.0 ms | 60.0–62.0 | 2 |
| Camera | This library, main thread | Pan: worst frame gap | 86 ms | 82–89 | 2 |
| Camera | This library, main thread | Rotation: frames per second | 21.6 fps | 21.5–21.6 | 2 |
| Camera | This library, main thread | Rotation: median frame gap | 46.0 ms | 46.0–46.0 | 2 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 59.5 ms | 58.0–61.0 | 2 |
| Camera | This library, main thread | Rotation: worst frame gap | 73 ms | 70–75 | 2 |
| Camera | This library, main thread | Zoom: frames per second | 42.9 fps | 42.9–42.9 | 2 |
| Camera | This library, main thread | Zoom: median frame gap | 20.5 ms | 20.0–21.0 | 2 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 34.5 ms | 34.0–35.0 | 2 |
| Camera | This library, main thread | Zoom: worst frame gap | 62 ms | 61–62 | 2 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera | This library, worker | Static repaint: frames per second | 25.6 fps | 24.9–26.3 | 2 |
| Camera | This library, worker | Static repaint: median frame gap | 39.8 ms | 38.0–41.5 | 2 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 55.0 ms | 54.0–56.0 | 2 |
| Camera | This library, worker | Static repaint: worst frame gap | 76 ms | 71–80 | 2 |
| Camera | This library, worker | Pan: frames per second | 20.7 fps | 20.6–20.7 | 2 |
| Camera | This library, worker | Pan: median frame gap | 45.0 ms | 45.0–45.0 | 2 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 74.5 ms | 73.0–76.0 | 2 |
| Camera | This library, worker | Pan: worst frame gap | 112 ms | 104–119 | 2 |
| Camera | This library, worker | Rotation: frames per second | 23.1 fps | 22.5–23.6 | 2 |
| Camera | This library, worker | Rotation: median frame gap | 41.8 ms | 40.5–43.0 | 2 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 61.0 ms | 60.0–62.0 | 2 |
| Camera | This library, worker | Rotation: worst frame gap | 77 ms | 74–79 | 2 |
| Camera | This library, worker | Zoom: frames per second | 43.4 fps | 42.4–44.4 | 2 |
| Camera | This library, worker | Zoom: median frame gap | 20.5 ms | 19.0–22.0 | 2 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 36.5 ms | 35.0–38.0 | 2 |
| Camera | This library, worker | Zoom: worst frame gap | 101 ms | 77–124 | 2 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 17.3 fps | 17.2–17.5 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 59.0 ms | 59.0–59.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 71.5 ms | 71.0–72.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 77 ms | 75–79 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 18.6 fps | 18.5–18.7 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 51.0 ms | 50.0–52.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 66.0 ms | 64.0–68.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 93 ms | 88–98 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 16.4 fps | 16.2–16.5 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 60.8 ms | 60.0–61.5 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 81.0 ms | 78.0–84.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 89 ms | 89–89 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 28.2 fps | 28.0–28.5 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 31.0 ms | 31.0–31.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 48.0 ms | 47.0–49.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 64 ms | 62–65 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 15.2 fps | 15.1–15.3 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 66.8 ms | 66.0–67.5 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 84.0 ms | 82.0–86.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 98 ms | 95–100 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 14.5 fps | 14.5–14.6 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 68.5 ms | 68.0–69.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 95.5 ms | 95.0–96.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 110 ms | 107–112 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 15.1 fps | 15.0–15.1 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 66.0 ms | 65.0–67.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 90.5 ms | 89.0–92.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 105 ms | 104–105 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 27.1 fps | 26.7–27.6 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 33.0 ms | 32.0–34.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 55.0 ms | 53.0–57.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 91 ms | 77–104 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 24.8 fps | 24.2–25.4 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 38.5 ms | 34.0–43.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 62.0 ms | 61.0–63.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 92 ms | 76–107 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 6.8 fps | 6.1–7.6 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 86.0 ms | 77.0–95.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 393.0 ms | 342.0–444.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 743 ms | 695–791 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 17.3 fps | 16.5–18.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 58.8 ms | 55.5–62.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 84.5 ms | 80.0–89.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 96 ms | 92–99 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 26.2 fps | 25.8–26.7 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 35.3 ms | 34.5–36.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 62.5 ms | 62.0–63.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 160 ms | 77–242 | 2 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 11.2 fps | 10.9–11.5 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 91.5 ms | 90.0–93.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 110.0 ms | 108.0–112.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 127 ms | 126–128 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 11.8 fps | 11.6–12.1 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 82.5 ms | 80.0–85.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 110.0 ms | 108.0–112.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 138 ms | 121–155 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 10.6 fps | 10.3–10.9 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 95.0 ms | 93.0–97.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 126.0 ms | 125.0–127.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 143 ms | 136–149 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 16.2 fps | 15.9–16.6 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 55.0 ms | 55.0–55.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 79.0 ms | 72.0–86.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 120 ms | 117–123 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 10.0 fps | 9.8–10.1 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 102.8 ms | 100.5–105.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 131.5 ms | 121.0–142.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 144 ms | 141–147 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 9.7 fps | 9.3–10.2 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 101.5 ms | 94.0–109.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 136.5 ms | 128.0–145.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 188 ms | 149–227 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 10.0 fps | 9.7–10.4 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 103.0 ms | 100.0–106.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 154.0 ms | 139.0–169.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 160 ms | 148–172 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 16.3 fps | 15.8–16.7 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 56.5 ms | 53.0–60.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 95.5 ms | 92.0–99.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 153 ms | 135–171 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 28.7 fps | 26.6–30.7 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 33.0 ms | 32.0–34.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 66.5 ms | 61.0–72.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 102 ms | 101–102 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 4.7 fps | 4.6–4.8 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 180.5 ms | 170.0–191.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 391.0 ms | 382.0–400.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 488 ms | 382–593 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 10.7 fps | 10.2–11.3 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 83.5 ms | 75.0–92.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 176.5 ms | 165.0–188.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 264 ms | 238–290 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 21.5 fps | 17.1–26.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 44.8 ms | 40.5–49.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 88.0 ms | 72.0–104.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 231 ms | 150–311 | 2 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| 1,000 markers | MapLibre GL JS | Add the markers | 49 ms | 46–51 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 26.3 fps | 25.1–27.5 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 52.5 ms | 50.0–55.0 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 74 ms | 71–76 | 2 |
| 1,000 markers | This library, main thread | Add the markers | 8 ms | 4–12 | 2 |
| 1,000 markers | This library, main thread | Pan: frames per second | 35.5 fps | 34.8–36.3 | 2 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 45.5 ms | 42.0–49.0 | 2 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 82 ms | 69–95 | 2 |
| 1,000 markers | This library, worker | Add the markers | 1 ms | 1–1 | 2 |
| 1,000 markers | This library, worker | Pan: frames per second | 37.2 fps | 36.7–37.8 | 2 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 48.0 ms | 45.0–51.0 | 2 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 95 ms | 90–99 | 2 |
| 10,000 markers | MapLibre GL JS | Add the markers | 450 ms | 436–464 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 6.4 fps | 6.2–6.6 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 185.0 ms | 182.0–188.0 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 194 ms | 188–200 | 2 |
| 10,000 markers | This library, main thread | Add the markers | 6 ms | 3–8 | 2 |
| 10,000 markers | This library, main thread | Pan: frames per second | 34.3 fps | 34.0–34.5 | 2 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 44.5 ms | 41.0–48.0 | 2 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 92 ms | 87–97 | 2 |
| 10,000 markers | This library, worker | Add the markers | 3 ms | 1–5 | 2 |
| 10,000 markers | This library, worker | Pan: frames per second | 36.2 fps | 35.0–37.3 | 2 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 46.5 ms | 45.0–48.0 | 2 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 98 ms | 81–114 | 2 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 450 ms | 444–456 | 2 |
| GeoJSON setData | MapLibre GL JS | Frames per second during the updates | 18.5 fps | 18.0–18.9 | 2 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 45.2 /s | 43.3–47.1 | 2 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 95 ms | 91–98 | 2 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 461 ms | 339–582 | 2 |
| GeoJSON setData | This library, main thread | addSource to idle | 455 ms | 355–554 | 2 |
| GeoJSON setData | This library, main thread | Frames per second during the updates | 16.9 fps | 16.5–17.3 | 2 |
| GeoJSON setData | This library, main thread | setData calls per second | 41.9 /s | 41.3–42.5 | 2 |
| GeoJSON setData | This library, main thread | Worst frame gap | 120 ms | 111–129 | 2 |
| GeoJSON setData | This library, main thread | Last setData to idle | 975 ms | 813–1136 | 2 |
| GeoJSON setData | This library, worker | addSource to idle | 541 ms | 525–556 | 2 |
| GeoJSON setData | This library, worker | Frames per second during the updates | 16.6 fps | 16.1–17.1 | 2 |
| GeoJSON setData | This library, worker | setData calls per second | 46.3 /s | 45.8–46.7 | 2 |
| GeoJSON setData | This library, worker | Worst frame gap | 122 ms | 111–133 | 2 |
| GeoJSON setData | This library, worker | Last setData to idle | 749 ms | 718–780 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 4334 ms | 4192–4475 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 0.5 ms | 0.0–1.0 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 349 ms | 345–352 | 2 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 1154 ms | 1096–1212 | 2 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 81 ms | 77–85 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 5313 ms | 5201–5424 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 4.0 ms | 0.0–8.0 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 366 ms | 363–369 | 2 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 1466 ms | 1451–1480 | 2 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 13 ms | 10–15 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 2596 ms | 2479–2712 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 0.5 ms | 0.0–1.0 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 414 ms | 411–417 | 2 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 1330 ms | 1281–1378 | 2 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 92 ms | 79–104 | 2 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 782 ms | 705–858 | 2 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 19720 ms | 19015–20424 | 2 |
| Images | MapLibre GL JS | Frames per second during the updates | 25.4 fps | 24.5–26.3 | 2 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 178 ms | 69–287 | 2 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 1.0 ms | 0.0–2.0 | 2 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 32 ms | 30–34 | 2 |
| Images | This library, main thread | addImage and the icon layer: to idle | 507 ms | 441–572 | 2 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 22007 ms | 21377–22636 | 2 |
| Images | This library, main thread | Frames per second during the updates | 22.7 fps | 22.1–23.4 | 2 |
| Images | This library, main thread | Worst frame gap during the updates | 65 ms | 64–65 | 2 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 16.0 ms | 12.0–20.0 | 2 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 34 ms | 27–41 | 2 |
| Images | This library, worker | addImage and the icon layer: to idle | 453 ms | 448–457 | 2 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 11286 ms | 11149–11423 | 2 |
| Images | This library, worker | Frames per second during the updates | 25.8 fps | 25.7–25.8 | 2 |
| Images | This library, worker | Worst frame gap during the updates | 291 ms | 287–295 | 2 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 16.5 ms | 14.0–19.0 | 2 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 103 ms | 92–114 | 2 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 832 ms | 827–838 | 2 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 2.8 ms | 2.5–3.0 | 2 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -2 | -2–-2 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 1367 ms | 1314–1419 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 21.9 fps | 21.8–22.0 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 86 ms | 79–93 | 2 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 741 ms | 696–786 | 2 |
| Lifecycle | This library, main thread | remove(), median of 8 | 12.0 ms | 12.0–12.0 | 2 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 | 0–0 | 2 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 1439 ms | 1357–1521 | 2 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 17.2 fps | 16.4–17.9 | 2 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 107 ms | 94–120 | 2 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 658 ms | 646–671 | 2 |
| Lifecycle | This library, worker | remove(), median of 8 | 0.3 ms | 0.0–0.5 | 2 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -2 | -2–-2 | 2 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 1114 ms | 1058–1169 | 2 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 17.6 fps | 16.4–18.7 | 2 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 215 ms | 203–226 | 2 |
| Cold start | MapLibre GL JS | First tile request | 468 ms | 450–473 | 5 |
| Cold start | MapLibre GL JS | First frame | 374 ms | 359–381 | 5 |
| Cold start | MapLibre GL JS | Idle | 1372 ms | 1358–1391 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 7 | 7–7 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 6 | 6–6 | 5 |
| Cold start | This library, main thread | First tile request | 447 ms | 431–470 | 5 |
| Cold start | This library, main thread | First frame | 742 ms | 720–760 | 5 |
| Cold start | This library, main thread | Idle | 1139 ms | 1095–1218 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 29 | 29–30 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 7 | 7–7 | 5 |
| Cold start | This library, worker | First tile request | 466 ms | 456–480 | 5 |
| Cold start | This library, worker | First frame | 822 ms | 809–837 | 5 |
| Cold start | This library, worker | Idle | 1216 ms | 1041–1261 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 15 | 15–15 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 2 | 2–2 | 5 |
### win32-webkit (webkit 27.2)

win32 10.0.26100 x64, AMD EPYC 7763 64-Core Processor                

GPU: Apple GPU · secure context: yes · screen pixel ratio 1 · map-jr-gl 0.12.0, commit unknown · MapLibre GL JS 6.20.0 · AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Safari/605.1.15

Runs of the page: 1 in 9.2 min.

- worker: loaded, renderer main, 4 features at the centre, terrain on (centre 0 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 0 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 1675 ms |  | 1 |
| Load to idle | MapLibre GL JS | First frame | 229 ms |  | 1 |
| Load to idle | MapLibre GL JS | load event | 1581 ms |  | 1 |
| Load to idle | This library, main thread | Load to idle | 1222 ms |  | 1 |
| Load to idle | This library, main thread | First frame | 175 ms |  | 1 |
| Load to idle | This library, main thread | load event | 1222 ms |  | 1 |
| Load to idle | This library, worker | Load to idle | 895 ms |  | 1 |
| Load to idle | This library, worker | First frame | 78 ms |  | 1 |
| Load to idle | This library, worker | load event | 895 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Load to idle | 5921 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 2.4 fps |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 154.5 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 1053.0 ms |  | 1 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 1053 ms |  | 1 |
| 3D terrain | This library, main thread | Load to idle | 1278 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: frames per second | 6.8 fps |  | 1 |
| 3D terrain | This library, main thread | Pan: median frame gap | 137.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 197.0 ms |  | 1 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 216 ms |  | 1 |
| 3D terrain | This library, worker | Load to idle | 932 ms |  | 1 |
| 3D terrain | This library, worker | Pan: frames per second | 6.8 fps |  | 1 |
| 3D terrain | This library, worker | Pan: median frame gap | 135.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 194.0 ms |  | 1 |
| 3D terrain | This library, worker | Pan: worst frame gap | 208 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 2076 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 9.4 fps |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 75.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 184.0 ms |  | 1 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 242 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Load to idle | 1675 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 10.7 fps |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 82.5 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 116.0 ms |  | 1 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 216 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Load to idle | 1095 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 11.0 fps |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 81.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 117.0 ms |  | 1 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 217 ms |  | 1 |
| Globe | MapLibre GL JS | Load to idle | 3030 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: frames per second | 16.9 fps |  | 1 |
| Globe | MapLibre GL JS | Turn: median frame gap | 56.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 73.0 ms |  | 1 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 79 ms |  | 1 |
| Globe | This library, main thread | Load to idle | 1335 ms |  | 1 |
| Globe | This library, main thread | Turn: frames per second | 46.7 fps |  | 1 |
| Globe | This library, main thread | Turn: median frame gap | 20.0 ms |  | 1 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 25.0 ms |  | 1 |
| Globe | This library, main thread | Turn: worst frame gap | 56 ms |  | 1 |
| Globe | This library, worker | Load to idle | 1136 ms |  | 1 |
| Globe | This library, worker | Turn: frames per second | 48.4 fps |  | 1 |
| Globe | This library, worker | Turn: median frame gap | 19.0 ms |  | 1 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 23.0 ms |  | 1 |
| Globe | This library, worker | Turn: worst frame gap | 55 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 15.2 fps |  | 1 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 64.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 71.0 ms |  | 1 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 83 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: frames per second | 13.1 fps |  | 1 |
| Camera | MapLibre GL JS | Pan: median frame gap | 68.5 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 111.0 ms |  | 1 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 140 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: frames per second | 13.5 fps |  | 1 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 73.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 83.0 ms |  | 1 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 94 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: frames per second | 17.4 fps |  | 1 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 48.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 92.0 ms |  | 1 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 227 ms |  | 1 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, main thread | Static repaint: frames per second | 13.3 fps |  | 1 |
| Camera | This library, main thread | Static repaint: median frame gap | 72.5 ms |  | 1 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 86.0 ms |  | 1 |
| Camera | This library, main thread | Static repaint: worst frame gap | 88 ms |  | 1 |
| Camera | This library, main thread | Pan: frames per second | 11.3 fps |  | 1 |
| Camera | This library, main thread | Pan: median frame gap | 77.5 ms |  | 1 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 143.0 ms |  | 1 |
| Camera | This library, main thread | Pan: worst frame gap | 195 ms |  | 1 |
| Camera | This library, main thread | Rotation: frames per second | 12.3 fps |  | 1 |
| Camera | This library, main thread | Rotation: median frame gap | 80.5 ms |  | 1 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 93.0 ms |  | 1 |
| Camera | This library, main thread | Rotation: worst frame gap | 95 ms |  | 1 |
| Camera | This library, main thread | Zoom: frames per second | 26.1 fps |  | 1 |
| Camera | This library, main thread | Zoom: median frame gap | 32.5 ms |  | 1 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 61.0 ms |  | 1 |
| Camera | This library, main thread | Zoom: worst frame gap | 80 ms |  | 1 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera | This library, worker | Static repaint: frames per second | 13.6 fps |  | 1 |
| Camera | This library, worker | Static repaint: median frame gap | 72.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 81.0 ms |  | 1 |
| Camera | This library, worker | Static repaint: worst frame gap | 84 ms |  | 1 |
| Camera | This library, worker | Pan: frames per second | 11.7 fps |  | 1 |
| Camera | This library, worker | Pan: median frame gap | 79.0 ms |  | 1 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 107.0 ms |  | 1 |
| Camera | This library, worker | Pan: worst frame gap | 177 ms |  | 1 |
| Camera | This library, worker | Rotation: frames per second | 12.1 fps |  | 1 |
| Camera | This library, worker | Rotation: median frame gap | 81.0 ms |  | 1 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 93.0 ms |  | 1 |
| Camera | This library, worker | Rotation: worst frame gap | 101 ms |  | 1 |
| Camera | This library, worker | Zoom: frames per second | 26.0 fps |  | 1 |
| Camera | This library, worker | Zoom: median frame gap | 31.0 ms |  | 1 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 59.0 ms |  | 1 |
| Camera | This library, worker | Zoom: worst frame gap | 94 ms |  | 1 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 9.7 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 103.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 112.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 114 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 7.5 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 134.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 173.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 193 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 7.9 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 127.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 145.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 153 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 8.5 fps |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 106.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 193.0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 239 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 8.2 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 121.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 132.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 135 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 7.2 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 123.5 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 203.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 233 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 7.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 126.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 148.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 171 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 14.5 fps |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 64.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 96.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 118 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 8.5 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 115.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 127.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 135 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 7.7 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 121.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 171.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 206 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 7.8 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 123.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 150.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 169 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 14.2 fps |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 65.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 97.0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 119 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 5.4 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 182.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 224.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 263 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 5.3 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 166.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 253.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 256 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 5.4 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 182.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 215.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 216 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 4.1 fps |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 256.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 326.0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 326 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 4.3 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 228.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 256.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 270 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 3.5 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 246.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 443.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 443 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 4.1 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 229.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 318.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 318 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 6.4 fps |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 126.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 251.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 283 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 4.4 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 227.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 234.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 240 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 3.8 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 233.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 474.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 474 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 3.7 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 259.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 341.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 341 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 6.7 fps |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 140.5 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 187.0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 215 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms |  | 1 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 |  | 1 |
| 1,000 markers | MapLibre GL JS | Add the markers | 177 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 6.6 fps |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 223.0 ms |  | 1 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 254 ms |  | 1 |
| 1,000 markers | This library, main thread | Add the markers | 20 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: frames per second | 15.5 fps |  | 1 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 100.0 ms |  | 1 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 234 ms |  | 1 |
| 1,000 markers | This library, worker | Add the markers | 1 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: frames per second | 20.4 fps |  | 1 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 80.0 ms |  | 1 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 129 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Add the markers | 1116 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 2.4 fps |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 553.0 ms |  | 1 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 553 ms |  | 1 |
| 10,000 markers | This library, main thread | Add the markers | 18 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: frames per second | 19.2 fps |  | 1 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 81.0 ms |  | 1 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 176 ms |  | 1 |
| 10,000 markers | This library, worker | Add the markers | 2 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: frames per second | 20.1 fps |  | 1 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 80.0 ms |  | 1 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 149 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 409 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Frames per second during the updates | 7.7 fps |  | 1 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 8.3 /s |  | 1 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 141 ms |  | 1 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 170 ms |  | 1 |
| GeoJSON setData | This library, main thread | addSource to idle | 495 ms |  | 1 |
| GeoJSON setData | This library, main thread | Frames per second during the updates | 9.0 fps |  | 1 |
| GeoJSON setData | This library, main thread | setData calls per second | 9.2 /s |  | 1 |
| GeoJSON setData | This library, main thread | Worst frame gap | 145 ms |  | 1 |
| GeoJSON setData | This library, main thread | Last setData to idle | 296 ms |  | 1 |
| GeoJSON setData | This library, worker | addSource to idle | 335 ms |  | 1 |
| GeoJSON setData | This library, worker | Frames per second during the updates | 10.0 fps |  | 1 |
| GeoJSON setData | This library, worker | setData calls per second | 10.0 /s |  | 1 |
| GeoJSON setData | This library, worker | Worst frame gap | 128 ms |  | 1 |
| GeoJSON setData | This library, worker | Last setData to idle | 470 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 7058 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 2.0 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 399 ms |  | 1 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 2010 ms |  | 1 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 137 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 7970 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 376 ms |  | 1 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 2670 ms |  | 1 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 42 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 8216 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 1.0 ms |  | 1 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 382 ms |  | 1 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 2733 ms |  | 1 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 25 ms |  | 1 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 714 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 34733 ms |  | 1 |
| Images | MapLibre GL JS | Frames per second during the updates | 14.4 fps |  | 1 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 102 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 1.0 ms |  | 1 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 77 ms |  | 1 |
| Images | This library, main thread | addImage and the icon layer: to idle | 560 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 38382 ms |  | 1 |
| Images | This library, main thread | Frames per second during the updates | 13.0 fps |  | 1 |
| Images | This library, main thread | Worst frame gap during the updates | 112 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 9.0 ms |  | 1 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 82 ms |  | 1 |
| Images | This library, worker | addImage and the icon layer: to idle | 392 ms |  | 1 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 38266 ms |  | 1 |
| Images | This library, worker | Frames per second during the updates | 13.1 fps |  | 1 |
| Images | This library, worker | Worst frame gap during the updates | 118 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 1.0 ms |  | 1 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 64 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 1596 ms |  | 1 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 27.0 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 2500 ms |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 10.3 fps |  | 1 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 205 ms |  | 1 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 822 ms |  | 1 |
| Lifecycle | This library, main thread | remove(), median of 8 | 17.5 ms |  | 1 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 |  | 1 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 1929 ms |  | 1 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 9.1 fps |  | 1 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 246 ms |  | 1 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 750 ms |  | 1 |
| Lifecycle | This library, worker | remove(), median of 8 | 22.0 ms |  | 1 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -2 |  | 1 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 2023 ms |  | 1 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 9.1 fps |  | 1 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 224 ms |  | 1 |
| Cold start | MapLibre GL JS | First tile request | 582 ms | 566–776 | 5 |
| Cold start | MapLibre GL JS | First frame | 531 ms | 512–720 | 5 |
| Cold start | MapLibre GL JS | Idle | 2083 ms | 2058–2224 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 9 | 9–9 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, main thread | First tile request | 477 ms | 473–521 | 5 |
| Cold start | This library, main thread | First frame | 513 ms | 509–557 | 5 |
| Cold start | This library, main thread | Idle | 1770 ms | 1726–2272 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 33 | 33–33 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, worker | First tile request | 475 ms | 470–480 | 5 |
| Cold start | This library, worker | First frame | 511 ms | 503–517 | 5 |
| Cold start | This library, worker | Idle | 1805 ms | 1697–1862 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 33 | 33–33 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
## Failed behaviour tests

### darwin-chromium-interact

```
FAIL  [main] a pinch released while it turns goes on turning in its direction, around the fingers, and one released after a pause does not (#2650) {"fast":{"gesture":[-56.00000155267037,-0.8152235933559382],"inertia":[0,0,0],"center":[-0.8152235933559382,1.0350766919543588],"slip":4.196415108092822e-13},"still":{"gesture":[-56.00000155267037,-0.8152235933559382],"inertia":[0,0,0],"center":[-0.8152235933559382,1.0350766919543588],"slip":4.196415108092822e-13}}
FAIL  [main] a pinch released while its center moves goes on moving in its direction, and one released after a pause does not (#2650) {"fast":{"gesture":[0,-4.394531250000625],"inertia":[0,0,0],"center":[-4.394531250000625,0],"slip":0},"still":{"gesture":[0,-4.394531250000625],"inertia":[0,0,0],"center":[-4.394531250000625,0],"slip":0}}
FAIL  [main] on the globe a large icon on the ground far from the center has the width and the height of MapLibre GL JS within 1.5 pixels, with both renderers (#2297) {"ml main -60,20":[38,56],"ml main -75,30":[44,82],"mjr main -60,20":[41,60],"mjr main -75,30":[44,82],"mjr worker -60,20":[41,60],"mjr worker -75,30":[44,82]}
FAIL  [main] maplibre-compat: fitBounds flies with a duration from speed, and eases with linear, as in MapLibre GL JS (#1235) {"ml":{"fly":{"ms":921.6999999999534,"low":2.870078515188141,"end":[40,0,5.720378747282916]},"linear":{"ms":555.3999999999069,"low":5.720378747282916,"end":[0,0,5.720378747282916]}},"compat":{"fly":{"ms":946.6999999999534,"low":2.799526698280739,"end":[40.00000000000014,0,5.720378747282909]},"linear":{"ms":508.4000000001397,"low":5.720378747282909,"end":[0,0,5.720378747282909]}}}
FAIL  [main] maplibre-compat: the inertia of a fast and of a slow pan goes as far as in MapLibre GL JS (#479, #2151) {"ml16":4,"ml80":5,"compat16":9,"compat80":0}
FAIL  [worker] a pinch released while it turns goes on turning in its direction, around the fingers, and one released after a pause does not (#2650) {"fast":{"gesture":[-56.00000155267037,-0.8152235933559382],"inertia":[0,0,0],"center":[-0.8152235933559382,1.0350766919543588],"slip":4.196415108092822e-13},"still":{"gesture":[-56.00000155267037,-0.8152235933559382],"inertia":[0,0,0],"center":[-0.8152235933559382,1.0350766919543588],"slip":4.196415108092822e-13}}
FAIL  [worker] a pinch released while its center moves goes on moving in its direction, and one released after a pause does not (#2650) {"fast":{"gesture":[0,-4.394531250000625],"inertia":[0,0,0],"center":[-4.394531250000625,0],"slip":0},"still":{"gesture":[0,-4.394531250000625],"inertia":[0,0,0],"center":[-4.394531250000625,0],"slip":0}}
FAIL  [worker] maplibre-compat: the inertia of a fast and of a slow pan goes as far as in MapLibre GL JS (#479, #2151) {"ml16":2,"ml80":0,"compat16":19,"compat80":5}
```

### darwin-chromium-rest

```
FAIL  maps destroyed at once leave no worker 1 workers
FAIL  a pool that waits to end ends at once for a map with another tileWorkers, and a pool that a map with another workerUrl replaced ends at its last removal (#2998) {"n":1,"loaded":[true,true,true,true,true],"first":{"started":1,"ended":0},"reused":{"started":1,"ended":0},"kept":{"started":1,"ended":0},"later":{"started":1,"ended":1},"recount":{"started":2,"ended":1},"replaced":{"started":3,"ended":2}}
```

### darwin-firefox-interact

```
FAIL  [main] the globe: easeTo to the north without a zoom keeps the size of the globe, the zoom changes, and flyTo has the curve of MapLibre GL JS {"s0":4.022650811796211,"min":4.022650811793369,"max":4.0226508117953585,"frames":3,"zoom":-0.0478467995414924,"lat":70,"flyMin":1.167091884119756}
FAIL  [main] the globe: a line north of 85.05° N or south of 85.05° S has the width of MapLibre GL JS within 2%, and Mercator clips it at the edge of the world (#2307) {"ours globe 88":784,"ml globe 88":745,"ours globe -88":814,"ml globe -88":765,"ours globe 84":768,"ml globe 84":756,"ours mercator 88":300,"ml mercator 88":300}
FAIL  [main] Equal Earth: a drag of 200 px in one pointer move moves the map, and the place under the pointer follows it as far as the world allows (#2819) {"zoom 4 to 341,59":[341,167],"zoom 4 to 200,400":[200,400],"zoom 0 to 341,341":[355.2,200],"zoom 0 to 59,59":[44.8,200]}
FAIL  [main] compat: on a pitched map the soft edge of a line is as wide on the screen whichever way the line runs, as in MapLibre GL JS (#2064) {"line":{"across":0,"toward":0,"y":-1},"gap":{"across":0,"toward":0,"y":-1}}
FAIL  [main] compat: on a pitched map a line across a tile edge has each pixel drawn once, with no hole and no pixel drawn twice (#2443) [{"pitch":60,"bearing":-40,"inside":67224,"holes":0,"twice":0},{"pitch":60,"bearing":200,"inside":60913,"holes":12,"twice":0},{"pitch":60,"bearing":250,"inside":78714,"holes":0,"twice":0},{"pitch":50,"bearing":300,"inside":74809,"holes":0,"twice":0}]
FAIL  [main] maplibre-compat: a custom layer between two style layers draws in its place, with the matrix of MapLibre GL JS (flat, and with bearing and pitch) {"flat":{"inside":"red","covered":"blue","outside":"white","edgeIn":"red","edgeOut":"white","fillOnly":"blue"},"tilted":{"inside":["red","red","red","red"],"outside":["red","red","red","red"],"covered":"red"},"matrix":2.842170943040401e-14,"close":0.000008173728397421397}
FAIL  [main] maplibre-compat and createMap: renderWorldCopies: false keeps the view and markers in one world as MapLibre does (setRenderWorldCopies moves the view only at the next camera change), and draws and covers no other copy (#1710) {"ml":[[74.5312,0,0],[-153.6328,10,2],[166.8164,-20,3],[30,0,3],["project",3982.2222],[-166.8164,0],false,true,["kept",190],["moved",127.2656]],"compat":[[74.5312,0,0],[-153.6328,10,2],[166.8164,-20,3],[30,0,3],["project",3982.2222],[-166.8164,0],false,true,["kept",190],["moved",127.2656]],"drawn":[[false,"0,1"],[false,"0"]],"main":[[74.5312,0],0,190]}
FAIL  [main] no page errors [JavaScript Error: "downloadable font: rejected by sanitizer (font-family: "F1675" style:normal weight:400 width:100 src index:0) source: (invalid URI)"] | [JavaScript Error: "downloadable font: font load failed (font-family: "F1675" style:normal weight:400 width:100 src index:0) source: (invalid URI)"]
FAIL  [worker] the globe: a line north of 85.05° N or south of 85.05° S has the width of MapLibre GL JS within 2%, and Mercator clips it at the edge of the world (#2307) {"ours globe 88":784,"ml globe 88":792,"ours globe -88":811,"ml globe -88":717,"ours globe 84":768,"ml globe 84":756,"ours mercator 88":300,"ml mercator 88":300}
FAIL  [worker] Equal Earth: a drag of 200 px in one pointer move moves the map, and the place under the pointer follows it as far as the world allows (#2819) {"zoom 4 to 341,59":[341,167],"zoom 4 to 200,400":[200,400],"zoom 0 to 341,341":[355.2,200],"zoom 0 to 59,59":[44.8,200]}
FAIL  [worker] easeTo reaches target [39.961995087298874,14.999334914027731]
FAIL  [worker] touch: double-tap zooms in, two-finger tap zooms out, tap-and-drag zooms [15,14.053841764168231,14.999999999999996]
FAIL  [worker] 3D terrain: a drag moves the map over ground whose elevation has not arrived [0,0,0]
FAIL  [worker] a worker that stops after its first frame at its first start, with no lost context: the map goes to the main thread after 5 seconds, warns once, and load and idle fire {"step":null,"renderer":"main","lost":1,"seen":["load","idle"],"warnings":1,"waited":null,"toMain":107,"loaded":true,"layer":879}
```

### darwin-firefox-rest

```
FAIL  [worker] createMap: the map loads, and the state says so {"before":false,"loaded":true,"renderer":"main","zoom":14.3,"seen":["loaded:true","load:idle=false","idle"],"canvas":true,"fellBack":["[map-jr-gl] E798 Worker rendering unavailable, using the main thread: the WebGL context was lost"]}
FAIL  [worker] a color and an opacity that read the zoom and the feature blend each along its own curve (#2791) {"line":[204,102,153],"fill":[255,255,255],"circle":[204,102,153]}
FAIL  [worker] a question for drawn features finds a feature of a symbol layer where its icon is drawn: for each anchor, for an icon from a buffer and a placed icon, and for a larger icon {"bottom":"1010","top":"0100","placed":"1010","large":"111","own":"3,1|3,1|||2|"}
FAIL  [worker] an SVG image without a viewBox has the size of its width and height: 40×40 is not cropped, and 9×9 after it is centred on its anchor {"big":"423,462,280,319","small":"438,446,296,304"}
FAIL  [worker] an SVG file from a URL with only a viewBox has the size of its viewBox in images and in metadata["map-jr:images"] (#2828) {"fromUrl":"423,462,280,319","fromStyle":"438,446,296,304"}
FAIL  [main] a color and an opacity that read the zoom and the feature blend each along its own curve (#2791) {"line":[204,102,153],"fill":[255,255,255],"circle":[204,102,153]}
FAIL  [main] a question for drawn features finds a feature of a symbol layer where its icon is drawn: for each anchor, for an icon from a buffer and a placed icon, and for a larger icon {"bottom":"1010","top":"0100","placed":"1010","large":"111","own":"3,1|3,1|||2|"}
FAIL  [main] an SVG image without a viewBox has the size of its width and height: 40×40 is not cropped, and 9×9 after it is centred on its anchor {"big":"423,462,280,319","small":"438,446,296,304"}
FAIL  [main] an SVG file from a URL with only a viewBox has the size of its viewBox in images and in metadata["map-jr:images"] (#2828) {"fromUrl":"423,462,280,319","fromStyle":"438,446,296,304"}
FAIL  no check finished within 120 s after "textures that are filled in parts have defined contents first (no texSubImage2D into a texture made with null), with the worker and the main renderer (#3059)"; the pages are closed and the suite moves on
FAIL  text of one view that needs more than the glyph atlas: the test run was completed page.evaluate: Target page, context or browser has been closed
FAIL  no check finished within 120 s after "text of one view that needs more than the glyph atlas: the test run was completed"; the pages are closed and the suite moves on
FAIL  a slow zoom over text that needs more than the glyph atlas: the test run was completed page.evaluate: Target page, context or browser has been closed
FAIL  examples, fit example (element): the map starts with every landing in the view, and the button fits them again after a move {"atStart":true,"moved":true}
FAIL  examples, harness page: the svelte form of each example runs in the stage and reaches idle (#1115) basic:ok reactive:ok/2 markers:ok draggable:ok images:ok terrain:no/2 globe:ok query:ok hover:ok fit:ok/1 back:ok/1 pmtiles:ok styles:ok 
FAIL  examples, harness page: the element form of each example runs in the stage and reaches idle (#1115) basic:ok reactive:ok/2 markers:ok draggable:ok images:ok terrain:no/2 globe:ok query:ok hover:ok fit:ok/1 back:ok/1 pmtiles:ok styles:ok 
FAIL  a layer that takes over at a zoom: the background never shows on a zoom across it by easeTo (#3098) {"first":"0,0,255","samples":169,"last":13.5,"white":["13.24:255,255,255","13.45:255,255,255"]}
FAIL  a raster tile whose reload answers 404 loses its old image, and a tile of a lower zoom stands in (#2124) {"first":"0,0,255","last":"255,0,0"}
FAIL  a pool that waits to end ends at once for a map with another tileWorkers, and a pool that a map with another workerUrl replaced ends at its last removal (#2998) {"n":1,"loaded":[true,true,true,true,true],"first":{"started":1,"ended":0},"reused":{"started":1,"ended":0},"kept":{"started":1,"ended":0},"later":{"started":1,"ended":1},"recount":{"started":2,"ended":1},"replaced":{"started":3,"ended":2}}
FAIL  a circle behind the centre of a pitched map is smaller, and circle-pitch-scale: viewport keeps its size (#567) {"usual":[179,215],"viewport":[182,218]}
FAIL  circle-pitch-alignment: map draws the circle on the map, with either circle-pitch-scale (#567) {"flat":[179,205],"flatViewport":[183,206]}
FAIL  worker: the raster on the globe fills the cap of the pole at [0, 85], zoom 3, once (#2664) {"n":0,"at":[],"cap":1970,"gray":1966,"twice":0}
FAIL  worker: the raster 0.5 on the globe fills the cap of the pole at [0, 85], zoom 3, once (#2664) {"n":0,"at":[[250,19],[549,19]],"cap":1970,"gray":1966,"twice":0}
FAIL  main: the raster on the globe fills the cap of the pole at [0, 85], zoom 3, once (#2664) {"n":0,"at":[],"cap":1970,"gray":1966,"twice":0}
FAIL  main: the raster 0.5 on the globe fills the cap of the pole at [0, 85], zoom 3, once (#2664) {"n":0,"at":[[250,19],[549,19]],"cap":1970,"gray":1966,"twice":0}
FAIL  browser: v-model:view follows the map and moves it; the points of data, the layers and the images follow their props {"events":"moveend number","asked":16,"added":true,"image":true,"imageAfter":false,"followed":15,"moved":15,"field":14.2,"views":6,"pushed":1,"replaced":"0,1","before":1,"after":0}
FAIL  browser: the prop interactive takes an object of gestures: {scrollZoom: false} stops the wheel and keeps the drag, {dragPan: false} the reverse, and true turns both on (#2412) {"objectOff":{"wheel":false,"drag":true},"dragOff":{"wheel":false,"drag":true},"allOn":{"wheel":true,"drag":true}}
```

### darwin-webkit-interact

```
FAIL  [main] on the globe a large icon on the ground far from the center has the width and the height of MapLibre GL JS within 1.5 pixels, with both renderers (#2297) {"ml main -60,20":[38,56],"ml main -75,30":[44,82],"mjr main -60,20":[41,60],"mjr main -75,30":[44,82],"mjr worker -60,20":[41,60],"mjr worker -75,30":[44,82]}
FAIL  [main] compat: a video source draws its frames, and pause() keeps the frame that it shows; no idle while it plays (#1434) {"early":false,"whilePlaying":{"idles":0,"loaded":false,"moving":false},"afterPause":true,"loaded":false,"seen":["red","blue"],"isVideo":true,"wasPaused":true,"paused":[247,0,0,255],"still":[247,0,0,255],"stopped":true}
FAIL  [main] maplibre-compat: the inertia of a fast and of a slow pan goes as far as in MapLibre GL JS (#479, #2151) {"ml16":257,"ml80":14,"compat16":90,"compat80":15}
```

### darwin-webkit-rest

```
(none)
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
FAIL  [main] on the globe a large icon on the ground far from the center has the width and the height of MapLibre GL JS within 1.5 pixels, with both renderers (#2297) {"ml main -60,20":[38,56],"ml main -75,30":[44,82],"mjr main -60,20":[40,59],"mjr main -75,30":[44,82],"mjr worker -60,20":[40,59],"mjr worker -75,30":[44,82]}
FAIL  [main] no page errors [JavaScript Error: "downloadable font: rejected by sanitizer (font-family: "F1675" style:normal weight:400 width:100 src index:0) source: (invalid URI)"] | [JavaScript Error: "downloadable font: font load failed (font-family: "F1675" style:normal weight:400 width:100 src index:0) source: (invalid URI)"]
```

### linux-firefox-rest

```
FAIL  [main] a tile with max-age=2 is requested again while it is in view, and the map fires idle after reloads {"vector":2,"raster":2,"idles":0,"idle":false}
FAIL  no check finished within 120 s after "[compat] a failed reload of an expired tile fires one error for each tile, with its source, also after more failed reloads (#2072)"; the pages are closed and the suite moves on
FAIL  the test of elevation tiles that expire was completed page.evaluate: Target page, context or browser has been closed
FAIL  the globe shows no pinholes along the seam between tiles of zoom 2 and zoom 3 (#2558) {"n":2,"at":[[82,162],[717,162]],"gray":465235}
```

### linux-webkit-interact

```
FAIL  [main] on the globe a large icon on the ground far from the center has the width and the height of MapLibre GL JS within 1.5 pixels, with both renderers (#2297) {"ml main -60,20":[38,56],"ml main -75,30":[44,82],"mjr main -60,20":[40,59],"mjr main -75,30":[44,82],"mjr worker -60,20":[40,59],"mjr worker -75,30":[44,82]}
FAIL  [main] maplibre-compat: a context lost before the first frame after the move to the main thread for a custom layer restarts the map once more, and it draws (#1993) {"errors":[],"events":"","renderer":"main","renders":1}
FAIL  [worker] addProjection without a tile grid: Mollweide renders in the worker mode, draws its outline and a circle where project puts it, project gives the point of forward and unproject takes it back, also after setProjection in the compat entry (#2825) {"flat":{"renderer":"main","inside":[true,true,true],"outside":[false,false,false],"project":[0,0],"circle":[true,true,true,true,true],"back":[[0,0],[0,0],[0,0]],"compat":{"renderer":"main","events":["custom:mollweide"],"project":0},"moves":[["custom:no-definition","main",0],["custom:refused","main",0]],"broken":{"corner":true,"project":0}
FAIL  [worker] GeoJSON source: setData sends the bytes of its JSON to an engine worker, and data that JSON refuses gives an error (#2981) {"sent":[],"drawn":"bytes","errors":["[map-jr-gl] E242 https://map-jr.org/e/242 message=\"JSON.stri","[map-jr-gl] E242 https://map-jr.org/e/242 message=\"JSON.stri"],"after":"after"}
FAIL  [worker] maplibre-compat: setTransformCameraUpdate warns once when its function changes the camera, not when it returns an earlier camera, and the map goes to the camera that it returns when a movement ends (#1962) {"lagging":{"calls":3,"warnings":1},"zoomed":1,"limited":30,"warnings":1}
```

### linux-webkit-rest

```
FAIL  [main] a fast drag from the compass never turns back: not in getBearing(), in the needle or in the drawn map (#548) {"mouse 100":[0,0,0],"mouse 25":[1,1,0],"mouse 5":[0,0,0]}
FAIL  the globe shows no pinholes along the seam between tiles of zoom 2 and zoom 3 (#2558) {"n":2,"at":[[82,162],[717,162]],"gray":465234}
FAIL  browser: useMapFeatures gives what the style layers draw, and useMapSource the data of the source that a ref names {"first":{"drawn":1,"layer":"pts","raw":0},"other":{"drawn":1,"layer":"pts","raw":0}}
```

### win32-chromium-interact

```
FAIL  [main] on the globe a large icon on the ground far from the center has the width and the height of MapLibre GL JS within 1.5 pixels, with both renderers (#2297) {"ml main -60,20":[38,56],"ml main -75,30":[44,82],"mjr main -60,20":[41,60],"mjr main -75,30":[44,82],"mjr worker -60,20":[41,60],"mjr worker -75,30":[44,82]}
```

### win32-chromium-rest

```
FAIL  examples, hover, back and fit examples (svelte): the test run was completed page.waitForFunction: Timeout 30000ms exceeded.
FAIL  examples, harness page: the svelte form of each example runs in the stage and reaches idle (#1115) basic:no reactive:no markers:no draggable:no images:no terrain:no globe:no query:no hover:no fit:no back:no pmtiles:no styles:no 
FAIL  the script time of a frame with 100,000 icons from buffers is less than 5 times that with 1,000 icons (main thread) {"few":5.659259259235114,"many":38.30909090910361,"ratio":6.77}
```

### win32-firefox-interact

```
FAIL  [main] on the globe a large icon on the ground far from the center has the width and the height of MapLibre GL JS within 1.5 pixels, with both renderers (#2297) {"ml main -60,20":[38,56],"ml main -75,30":[44,82],"mjr main -60,20":[41,60],"mjr main -75,30":[44,82],"mjr worker -60,20":[41,60],"mjr worker -75,30":[44,82]}
FAIL  [main] maplibre-compat: the inertia of a fast and of a slow pan goes as far as in MapLibre GL JS (#479, #2151) {"ml16":9,"ml80":4,"compat16":4,"compat80":6}
FAIL  [main] no page errors [JavaScript Error: "downloadable font: rejected by sanitizer (font-family: "F1675" style:normal weight:400 width:100 src index:0) source: (invalid URI)"] | [JavaScript Error: "downloadable font: font load failed (font-family: "F1675" style:normal weight:400 width:100 src index:0) source: (invalid URI)"]
FAIL  maplibre-compat (worker): a triggerRepaint() in each frame of the page renders a frame in each (#3172) {"frames":104,"renders":95}
FAIL  [worker] maplibre-compat: the inertia of a fast and of a slow pan goes as far as in MapLibre GL JS (#479, #2151) {"ml16":9,"ml80":5,"compat16":24,"compat80":6}
```

### win32-firefox-rest

```
FAIL  [worker] the first idle of a map does not wait a fifth of a second for a camera that has just stopped (#436) [539,512,515]
FAIL  [main] the first idle of a map does not wait a fifth of a second for a camera that has just stopped (#436) [454,459,454]
FAIL  examples, hover, back and fit examples (svelte): the test run was completed page.waitForFunction: Timeout 30000ms exceeded.
FAIL  examples, harness page: the svelte form of each example runs in the stage and reaches idle (#1115) basic:no reactive:no markers:no draggable:no images:no terrain:no globe:no query:no hover:no fit:no back:no pmtiles:no styles:no 
```

### win32-webkit-interact

```
FAIL  [main] on the globe a large icon on the ground far from the center has the width and the height of MapLibre GL JS within 1.5 pixels, with both renderers (#2297) {"ml main -60,20":[38,56],"ml main -75,30":[44,82],"mjr main -60,20":[41,60],"mjr main -75,30":[44,82],"mjr worker -60,20":[41,60],"mjr worker -75,30":[44,82]}
FAIL  [main] maplibre-compat: a context lost before the first frame after the move to the main thread for a custom layer restarts the map once more, and it draws (#1993) {"errors":[],"events":"","renderer":"main","renders":2}
FAIL  [main] maplibre-compat: a drag ends at the camera that the function of setTransformCameraUpdate returns, no move event has a latitude past its limit, and the function runs as often as in MapLibre GL JS (#3154) {"limit":{"maxLat":0,"calls":0,"dragend":0,"callsAtEnd":5,"lat":0,"bearing":0,"drawn":[-0.5,-0.5]},"turn":{"maxLat":17.27547638976986,"calls":0,"dragend":17.27547638976986,"callsAtEnd":6,"lat":17.27547638976986,"bearing":6,"drawn":[-0.53,-0.49]},"ml":{"maxLat":17.308687886771224,"calls":20,"dragend":17.308687886771224,"callsAtEnd":2,"lat":17.30868788676935,"bearing":1.9097704973747
FAIL  [main] no page errors Error: [map-jr-gl] E2106 https://map-jr.org/e/2106 source="dem" Elevation tiles need a browser or decodeImage (http://localhost:8080/dist/map-jr-gl-map-CM-BchKl.js) | Error: [map-jr-gl] E2106 https://map-jr.org/e/2106 source="dem" Elevation tiles need a browser or decodeImage (http://localhost:8080/dist/map-jr-gl-map-CM-BchKl.js) | Error: [map-jr-gl] E2106 https://map-jr.org/e/2106 source="dem" Elevation tiles need a browser or decodeImage (http://localhost:8080/dist/map-jr-gl-map-CM-BchKl.js)
FAIL  [worker] addProjection without a tile grid: Mollweide renders in the worker mode, draws its outline and a circle where project puts it, project gives the point of forward and unproject takes it back, also after setProjection in the compat entry (#2825) {"flat":{"renderer":"main","inside":[true,true,true],"outside":[false,false,false],"project":[0,0],"circle":[true,true,true,true,true],"back":[[0,0],[0,0],[0,0]],"compat":{"renderer":"main","events":["custom:mollweide"],"project":0},"moves":[["custom:no-definition","main",0],["custom:refused","main",0]],"broken":{"corner":true,"project":0}
FAIL  [worker] addProjection without a tile grid: a projection without definition, or one that the handler refuses, moves a map in a worker to the main thread with E798 (#2825) {"moves":[["custom:no-definition","main",0],["custom:refused","main",0]],"said":["[map-jr-gl] E11729 https://map-jr.org/e/11729 projection=\"\\\"custom:mollweide\\\"\"","[map-jr-gl] E798 https://map-jr.org/e/798 why=\"the projection \\\"custom:no-definition\\\" has no \\\"definition\\\", from which a worker can make it\"","[map-jr-gl] E42825 https://map-jr.org/e/42825 projection=\"custom:broken\" compilerLog=\"ERROR: 0:
FAIL  [worker] GeoJSON source: setData sends the bytes of its JSON to an engine worker, and data that JSON refuses gives an error (#2981) {"sent":[],"drawn":"bytes","errors":["[map-jr-gl] E242 https://map-jr.org/e/242 message=\"JSON.stri","[map-jr-gl] E242 https://map-jr.org/e/242 message=\"JSON.stri"],"after":"after"}
FAIL  [worker] no page errors Can't find variable: OffscreenCanvas | Can't find variable: OffscreenCanvas | Error: [map-jr-gl] E2106 https://map-jr.org/e/2106 source="dem" Elevation tiles need a browser or decodeImage (http://localhost:8080/dist/map-jr-gl-map-CM-BchKl.js)
```

### win32-webkit-rest

```
FAIL  examples, hover, back and fit examples (svelte): the test run was completed page.waitForFunction: Timeout 30000ms exceeded.
FAIL  examples, harness page: the svelte form of each example runs in the stage and reaches idle (#1115) basic:no reactive:no markers:no draggable:no images:no terrain:no globe:no query:no hover:no fit:no back:no pmtiles:no styles:no 
FAIL  [main] a failed reload of an expired tile fires one error for each tile, with its source, also after more failed reloads (#2072) {"tiles":5,"requests":[3,3,3,3,3],"errors":5,"first":{"sourceId":"s","source":true}}
FAIL  [compat] a failed reload of an expired tile fires one error for each tile, with its source, also after more failed reloads (#2072) {"tiles":5,"requests":[4,4,4,4,3],"errors":5,"first":{"sourceId":"s","source":true}}
```

