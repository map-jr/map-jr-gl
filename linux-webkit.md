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
