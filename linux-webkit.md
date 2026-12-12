### linux-webkit (webkit 27.2)

linux 7.0.0-1020-azure x64, Intel(R) Xeon(R) 6973P-C

GPU: Apple GPU · secure context: yes · screen pixel ratio 1 · map-jr-gl 0.13.0, commit unknown · MapLibre GL JS 6.21.0 · AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Safari/605.1.15

Runs of the page: 2 in 14.3 min.

- worker: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 1286 ms | 790–1781 | 2 |
| Load to idle | MapLibre GL JS | First frame | 146 ms | 84–207 | 2 |
| Load to idle | MapLibre GL JS | load event | 1228 ms | 739–1717 | 2 |
| Load to idle | This library, main thread | Load to idle | 722 ms | 648–796 | 2 |
| Load to idle | This library, main thread | First frame | 109 ms | 105–112 | 2 |
| Load to idle | This library, main thread | load event | 722 ms | 648–795 | 2 |
| Load to idle | This library, worker | Load to idle | 422 ms | 405–439 | 2 |
| Load to idle | This library, worker | First frame | 67 ms | 64–69 | 2 |
| Load to idle | This library, worker | load event | 422 ms | 405–439 | 2 |
| 3D terrain | MapLibre GL JS | Load to idle | 3214 ms | 3020–3408 | 2 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 7.8 fps | 7.1–8.6 | 2 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 48.3 ms | 48.0–48.5 | 2 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 348.0 ms | 285.0–411.0 | 2 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 610 ms | 563–656 | 2 |
| 3D terrain | This library, main thread | Load to idle | 1407 ms | 1372–1441 | 2 |
| 3D terrain | This library, main thread | Pan: frames per second | 19.0 fps | 18.7–19.4 | 2 |
| 3D terrain | This library, main thread | Pan: median frame gap | 48.5 ms | 47.5–49.5 | 2 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 74.0 ms | 73.0–75.0 | 2 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 101 ms | 94–108 | 2 |
| 3D terrain | This library, worker | Load to idle | 1161 ms | 1116–1205 | 2 |
| 3D terrain | This library, worker | Pan: frames per second | 18.3 fps | 17.0–19.5 | 2 |
| 3D terrain | This library, worker | Pan: median frame gap | 52.5 ms | 48.0–57.0 | 2 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 74.5 ms | 68.0–81.0 | 2 |
| 3D terrain | This library, worker | Pan: worst frame gap | 123 ms | 100–145 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 1135 ms | 1101–1168 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 11.5 fps | 10.6–12.4 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 74.0 ms | 72.0–76.0 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 135.5 ms | 121.0–150.0 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 190 ms | 176–203 | 2 |
| Pitch 85 with sky | This library, main thread | Load to idle | 882 ms | 861–902 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 12.4 fps | 11.9–12.9 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 77.5 ms | 73.0–82.0 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 92.5 ms | 87.0–98.0 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 124 ms | 122–125 | 2 |
| Pitch 85 with sky | This library, worker | Load to idle | 584 ms | 572–596 | 2 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 12.4 fps | 11.8–13.0 | 2 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 79.5 ms | 76.0–83.0 | 2 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 95.0 ms | 87.0–103.0 | 2 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 118 ms | 115–120 | 2 |
| Globe | MapLibre GL JS | Load to idle | 2105 ms | 1775–2435 | 2 |
| Globe | MapLibre GL JS | Turn: frames per second | 22.1 fps | 22.0–22.2 | 2 |
| Globe | MapLibre GL JS | Turn: median frame gap | 43.5 ms | 43.0–44.0 | 2 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 52.5 ms | 51.0–54.0 | 2 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 67 ms | 66–67 | 2 |
| Globe | This library, main thread | Load to idle | 786 ms | 609–962 | 2 |
| Globe | This library, main thread | Turn: frames per second | 61.3 fps | 61.1–61.6 | 2 |
| Globe | This library, main thread | Turn: median frame gap | 16.0 ms | 16.0–16.0 | 2 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 18.0 ms | 18.0–18.0 | 2 |
| Globe | This library, main thread | Turn: worst frame gap | 52 ms | 48–56 | 2 |
| Globe | This library, worker | Load to idle | 566 ms | 529–603 | 2 |
| Globe | This library, worker | Turn: frames per second | 61.0 fps | 60.7–61.3 | 2 |
| Globe | This library, worker | Turn: median frame gap | 16.0 ms | 16.0–16.0 | 2 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 18.5 ms | 18.0–19.0 | 2 |
| Globe | This library, worker | Turn: worst frame gap | 54 ms | 48–60 | 2 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 19.6 fps | 19.1–20.0 | 2 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 50.0 ms | 49.0–51.0 | 2 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 54.5 ms | 53.0–56.0 | 2 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 63 ms | 56–69 | 2 |
| Camera | MapLibre GL JS | Pan: frames per second | 17.0 fps | 16.9–17.1 | 2 |
| Camera | MapLibre GL JS | Pan: median frame gap | 54.3 ms | 54.0–54.5 | 2 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 80.0 ms | 79.0–81.0 | 2 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 104 ms | 91–116 | 2 |
| Camera | MapLibre GL JS | Rotation: frames per second | 16.6 fps | 16.5–16.6 | 2 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 59.5 ms | 59.0–60.0 | 2 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 69.0 ms | 68.0–70.0 | 2 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 70 ms | 70–70 | 2 |
| Camera | MapLibre GL JS | Zoom: frames per second | 26.6 fps | 26.5–26.7 | 2 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 28.3 ms | 28.0–28.5 | 2 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 64.0 ms | 64.0–64.0 | 2 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 109 ms | 95–122 | 2 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera | This library, main thread | Static repaint: frames per second | 19.3 fps | 18.4–20.1 | 2 |
| Camera | This library, main thread | Static repaint: median frame gap | 51.0 ms | 49.0–53.0 | 2 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 56.5 ms | 54.0–59.0 | 2 |
| Camera | This library, main thread | Static repaint: worst frame gap | 65 ms | 65–65 | 2 |
| Camera | This library, main thread | Pan: frames per second | 16.4 fps | 16.1–16.8 | 2 |
| Camera | This library, main thread | Pan: median frame gap | 59.0 ms | 57.5–60.5 | 2 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 75.5 ms | 73.0–78.0 | 2 |
| Camera | This library, main thread | Pan: worst frame gap | 93 ms | 92–93 | 2 |
| Camera | This library, main thread | Rotation: frames per second | 15.3 fps | 15.2–15.4 | 2 |
| Camera | This library, main thread | Rotation: median frame gap | 64.0 ms | 63.5–64.5 | 2 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 71.0 ms | 70.0–72.0 | 2 |
| Camera | This library, main thread | Rotation: worst frame gap | 82 ms | 80–84 | 2 |
| Camera | This library, main thread | Zoom: frames per second | 33.9 fps | 32.6–35.1 | 2 |
| Camera | This library, main thread | Zoom: median frame gap | 22.3 ms | 22.0–22.5 | 2 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 52.5 ms | 51.0–54.0 | 2 |
| Camera | This library, main thread | Zoom: worst frame gap | 81 ms | 67–94 | 2 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera | This library, worker | Static repaint: frames per second | 20.7 fps | 19.4–21.9 | 2 |
| Camera | This library, worker | Static repaint: median frame gap | 48.5 ms | 45.0–52.0 | 2 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 53.5 ms | 50.0–57.0 | 2 |
| Camera | This library, worker | Static repaint: worst frame gap | 58 ms | 53–62 | 2 |
| Camera | This library, worker | Pan: frames per second | 15.7 fps | 14.9–16.5 | 2 |
| Camera | This library, worker | Pan: median frame gap | 62.5 ms | 59.0–66.0 | 2 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 76.5 ms | 74.0–79.0 | 2 |
| Camera | This library, worker | Pan: worst frame gap | 96 ms | 95–97 | 2 |
| Camera | This library, worker | Rotation: frames per second | 15.0 fps | 14.7–15.2 | 2 |
| Camera | This library, worker | Rotation: median frame gap | 66.0 ms | 65.0–67.0 | 2 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 73.0 ms | 71.0–75.0 | 2 |
| Camera | This library, worker | Rotation: worst frame gap | 83 ms | 80–85 | 2 |
| Camera | This library, worker | Zoom: frames per second | 35.6 fps | 35.5–35.7 | 2 |
| Camera | This library, worker | Zoom: median frame gap | 22.0 ms | 22.0–22.0 | 2 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 46.5 ms | 46.0–47.0 | 2 |
| Camera | This library, worker | Zoom: worst frame gap | 72 ms | 66–77 | 2 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 11.1 fps | 10.6–11.6 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 89.5 ms | 86.0–93.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 100.0 ms | 98.0–102.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 114 ms | 107–120 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 9.6 fps | 9.2–10.1 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 101.0 ms | 97.0–105.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 145.5 ms | 135.0–156.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 166 ms | 152–180 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 10.6 fps | 10.4–10.9 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 92.0 ms | 90.0–94.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 106.0 ms | 102.0–110.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 112 ms | 107–117 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 14.8 fps | 14.4–15.1 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 52.0 ms | 50.0–54.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 107.0 ms | 104.0–110.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 135 ms | 133–137 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 14.7 fps | 14.5–15.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 66.5 ms | 66.0–67.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 73.5 ms | 71.0–76.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 88 ms | 79–97 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 11.8 fps | 11.5–12.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 81.5 ms | 81.0–82.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 107.0 ms | 102.0–112.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 125 ms | 122–128 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 11.2 fps | 11.1–11.3 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 87.3 ms | 86.0–88.5 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 107.0 ms | 101.0–113.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 114 ms | 106–122 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 22.1 fps | 21.7–22.4 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 35.3 ms | 35.0–35.5 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 73.0 ms | 71.0–75.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 88 ms | 85–91 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 15.1 fps | 15.1–15.2 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 65.3 ms | 65.0–65.5 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 70.5 ms | 68.0–73.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 77 ms | 77–77 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 12.0 fps | 11.4–12.5 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 83.0 ms | 79.0–87.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 103.5 ms | 96.0–111.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 125 ms | 111–139 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 12.1 fps | 12.0–12.1 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 82.3 ms | 81.5–83.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 91.5 ms | 88.0–95.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 104 ms | 104–104 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 22.8 fps | 22.8–22.8 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 35.5 ms | 35.0–36.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 70.5 ms | 70.0–71.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 87 ms | 85–88 | 2 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 7.4 fps | 7.1–7.7 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 134.8 ms | 133.5–136.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 150.5 ms | 141.0–160.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 153 ms | 144–161 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 6.5 fps | 6.3–6.7 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 146.5 ms | 144.0–149.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 201.5 ms | 196.0–207.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 219 ms | 214–224 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 7.5 fps | 7.4–7.6 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 132.5 ms | 131.0–134.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 142.5 ms | 141.0–144.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 166 ms | 158–173 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 9.4 fps | 9.4–9.4 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 93.5 ms | 87.0–100.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 166.5 ms | 155.0–178.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 194 ms | 192–195 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 10.0 fps | 10.0–10.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 98.3 ms | 97.5–99.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 106.5 ms | 103.0–110.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 117 ms | 111–122 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 8.5 fps | 8.5–8.6 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 110.0 ms | 109.0–111.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 170.5 ms | 158.0–183.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 184 ms | 180–187 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 8.5 fps | 8.4–8.7 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 112.5 ms | 111.0–114.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 152.5 ms | 148.0–157.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 170 ms | 161–179 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 14.8 fps | 14.4–15.2 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 56.5 ms | 54.0–59.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 105.0 ms | 100.0–110.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 114 ms | 114–114 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 9.8 fps | 9.6–10.1 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 100.0 ms | 98.0–102.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 117.5 ms | 114.0–121.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 129 ms | 122–136 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 8.4 fps | 8.1–8.6 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 116.3 ms | 112.5–120.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 167.0 ms | 164.0–170.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 183 ms | 175–191 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 8.6 fps | 8.6–8.6 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 111.8 ms | 111.5–112.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 150.5 ms | 149.0–152.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 157 ms | 156–158 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 14.0 fps | 13.6–14.5 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 63.0 ms | 63.0–63.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 109.0 ms | 100.0–118.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 127 ms | 126–128 | 2 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| 1,000 markers | MapLibre GL JS | Add the markers | 57 ms | 57–57 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 15.4 fps | 15.3–15.5 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 98.5 ms | 96.0–101.0 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 143 ms | 138–148 | 2 |
| 1,000 markers | This library, main thread | Add the markers | 4 ms | 3–4 | 2 |
| 1,000 markers | This library, main thread | Pan: frames per second | 27.0 fps | 26.7–27.2 | 2 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 59.5 ms | 58.0–61.0 | 2 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 86 ms | 82–89 | 2 |
| 1,000 markers | This library, worker | Add the markers | 1 ms | 1–1 | 2 |
| 1,000 markers | This library, worker | Pan: frames per second | 27.8 fps | 26.4–29.2 | 2 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 55.0 ms | 54.0–56.0 | 2 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 83 ms | 80–85 | 2 |
| 10,000 markers | MapLibre GL JS | Add the markers | 497 ms | 492–501 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 3.0 fps | 3.0–3.1 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 420.5 ms | 412.0–429.0 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 449 ms | 435–463 | 2 |
| 10,000 markers | This library, main thread | Add the markers | 3 ms | 2–3 | 2 |
| 10,000 markers | This library, main thread | Pan: frames per second | 25.0 fps | 25.0–25.1 | 2 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 66.5 ms | 63.0–70.0 | 2 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 109 ms | 107–110 | 2 |
| 10,000 markers | This library, worker | Add the markers | 2 ms | 1–3 | 2 |
| 10,000 markers | This library, worker | Pan: frames per second | 28.2 fps | 27.5–28.9 | 2 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 58.5 ms | 57.0–60.0 | 2 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 85 ms | 81–88 | 2 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 388 ms | 378–397 | 2 |
| GeoJSON setData | MapLibre GL JS | Frames per second during the updates | 11.6 fps | 11.6–11.6 | 2 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 12.3 /s | 12.1–12.5 | 2 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 101 ms | 97–104 | 2 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 171 ms | 168–173 | 2 |
| GeoJSON setData | This library, main thread | addSource to idle | 292 ms | 256–328 | 2 |
| GeoJSON setData | This library, main thread | Frames per second during the updates | 15.3 fps | 15.0–15.5 | 2 |
| GeoJSON setData | This library, main thread | setData calls per second | 15.8 /s | 15.4–16.3 | 2 |
| GeoJSON setData | This library, main thread | Worst frame gap | 102 ms | 91–112 | 2 |
| GeoJSON setData | This library, main thread | Last setData to idle | 211 ms | 182–240 | 2 |
| GeoJSON setData | This library, worker | addSource to idle | 201 ms | 191–210 | 2 |
| GeoJSON setData | This library, worker | Frames per second during the updates | 15.3 fps | 14.6–16.0 | 2 |
| GeoJSON setData | This library, worker | setData calls per second | 16.0 /s | 15.0–17.1 | 2 |
| GeoJSON setData | This library, worker | Worst frame gap | 103 ms | 102–104 | 2 |
| GeoJSON setData | This library, worker | Last setData to idle | 240 ms | 163–317 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 5959 ms | 5744–6173 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 0.5 ms | 0.0–1.0 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 397 ms | 387–406 | 2 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 1856 ms | 1844–1868 | 2 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 133 ms | 130–135 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 6012 ms | 5855–6169 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 1.0 ms | 1.0–1.0 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 383 ms | 358–408 | 2 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 1765 ms | 1709–1820 | 2 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 63 ms | 61–64 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 5770 ms | 5769–5770 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 0.5 ms | 0.0–1.0 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 378 ms | 374–382 | 2 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 1662 ms | 1618–1705 | 2 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 69 ms | 63–75 | 2 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 780 ms | 779–781 | 2 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 26961 ms | 26276–27645 | 2 |
| Images | MapLibre GL JS | Frames per second during the updates | 18.6 fps | 18.1–19.0 | 2 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 76 ms | 71–80 | 2 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 1.0 ms | 1.0–1.0 | 2 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 51 ms | 49–53 | 2 |
| Images | This library, main thread | addImage and the icon layer: to idle | 466 ms | 463–468 | 2 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 26636 ms | 26353–26918 | 2 |
| Images | This library, main thread | Frames per second during the updates | 18.8 fps | 18.6–19.0 | 2 |
| Images | This library, main thread | Worst frame gap during the updates | 80 ms | 76–83 | 2 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 0.0 ms | 0.0–0.0 | 2 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 52 ms | 51–53 | 2 |
| Images | This library, worker | addImage and the icon layer: to idle | 405 ms | 336–474 | 2 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 27285 ms | 26570–27999 | 2 |
| Images | This library, worker | Frames per second during the updates | 18.3 fps | 17.9–18.8 | 2 |
| Images | This library, worker | Worst frame gap during the updates | 78 ms | 74–82 | 2 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 1.0 ms | 1.0–1.0 | 2 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 61 ms | 57–64 | 2 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 738 ms | 723–753 | 2 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 5.5 ms | 5.0–6.0 | 2 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -2 | -2–-2 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 1193 ms | 1152–1233 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 11.4 fps | 11.4–11.4 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 121 ms | 114–128 | 2 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 390 ms | 389–392 | 2 |
| Lifecycle | This library, main thread | remove(), median of 8 | 0.5 ms | 0.5–0.5 | 2 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 | 0–0 | 2 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 955 ms | 946–963 | 2 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 12.8 fps | 12.8–12.9 | 2 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 132 ms | 131–132 | 2 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 404 ms | 376–432 | 2 |
| Lifecycle | This library, worker | remove(), median of 8 | 1.0 ms | 1.0–1.0 | 2 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -10 | -10–-10 | 2 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 1072 ms | 1050–1094 | 2 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 12.7 fps | 12.7–12.8 | 2 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 122 ms | 120–124 | 2 |
| Cold start | MapLibre GL JS | First tile request | 507 ms | 497–641 | 5 |
| Cold start | MapLibre GL JS | First frame | 391 ms | 386–529 | 5 |
| Cold start | MapLibre GL JS | Idle | 1357 ms | 1306–1517 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 9 | 9–9 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, main thread | First tile request | 452 ms | 441–482 | 5 |
| Cold start | This library, main thread | First frame | 489 ms | 479–516 | 5 |
| Cold start | This library, main thread | Idle | 1288 ms | 1221–1368 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 32 | 32–32 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, worker | First tile request | 686 ms | 663–699 | 5 |
| Cold start | This library, worker | First frame | 725 ms | 704–738 | 5 |
| Cold start | This library, worker | Idle | 1481 ms | 1438–1514 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 32 | 32–32 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
