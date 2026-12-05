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
