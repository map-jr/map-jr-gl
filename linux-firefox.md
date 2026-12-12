### linux-firefox (firefox 159.0)

linux 7.0.0-1020-azure x64, AMD EPYC 9V45 96-Core Processor

GPU: llvmpipe, or similar · secure context: yes · screen pixel ratio 1 · map-jr-gl 0.13.0, commit unknown · MapLibre GL JS 6.21.0 · Gecko/20100101 Firefox/159.0

Runs of the page: 2 in 13.4 min.

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 843 ms | 633–1053 | 2 |
| Load to idle | MapLibre GL JS | First frame | 69 ms | 54–83 | 2 |
| Load to idle | MapLibre GL JS | load event | 786 ms | 569–1002 | 2 |
| Load to idle | This library, main thread | Load to idle | 736 ms | 472–999 | 2 |
| Load to idle | This library, main thread | First frame | 122 ms | 109–135 | 2 |
| Load to idle | This library, main thread | load event | 735 ms | 472–998 | 2 |
| Load to idle | This library, worker | Load to idle | 379 ms | 372–385 | 2 |
| Load to idle | This library, worker | First frame | 95 ms | 94–96 | 2 |
| Load to idle | This library, worker | load event | 378 ms | 372–384 | 2 |
| 3D terrain | MapLibre GL JS | Load to idle | 2218 ms | 2175–2261 | 2 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 17.2 fps | 17.1–17.3 | 2 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 34.0 ms | 34.0–34.0 | 2 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 128.5 ms | 128.0–129.0 | 2 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 307 ms | 305–308 | 2 |
| 3D terrain | This library, main thread | Load to idle | 907 ms | 873–940 | 2 |
| 3D terrain | This library, main thread | Pan: frames per second | 23.0 fps | 21.3–24.8 | 2 |
| 3D terrain | This library, main thread | Pan: median frame gap | 35.0 ms | 35.0–35.0 | 2 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 71.0 ms | 59.0–83.0 | 2 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 130 ms | 91–168 | 2 |
| 3D terrain | This library, worker | Load to idle | 1060 ms | 1009–1110 | 2 |
| 3D terrain | This library, worker | Pan: frames per second | 35.0 fps | 32.9–37.1 | 2 |
| 3D terrain | This library, worker | Pan: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 24.0 ms | 24.0–24.0 | 2 |
| 3D terrain | This library, worker | Pan: worst frame gap | 758 ms | 734–782 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 2098 ms | 1848–2347 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 19.9 fps | 19.4–20.4 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 52.5 ms | 52.0–53.0 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 84.0 ms | 78.0–90.0 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 121 ms | 107–134 | 2 |
| Pitch 85 with sky | This library, main thread | Load to idle | 574 ms | 572–575 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 16.5 fps | 16.4–16.6 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 54.0 ms | 54.0–54.0 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 104.5 ms | 102.0–107.0 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 135 ms | 121–148 | 2 |
| Pitch 85 with sky | This library, worker | Load to idle | 701 ms | 621–780 | 2 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 26.6 fps | 21.4–31.8 | 2 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 33.5 ms | 27.0–40.0 | 2 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 703 ms | 341–1064 | 2 |
| Globe | MapLibre GL JS | Load to idle | 2557 ms | 1209–3905 | 2 |
| Globe | MapLibre GL JS | Turn: frames per second | 29.8 fps | 29.1–30.5 | 2 |
| Globe | MapLibre GL JS | Turn: median frame gap | 34.0 ms | 34.0–34.0 | 2 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 37.0 ms | 37.0–37.0 | 2 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 54 ms | 52–55 | 2 |
| Globe | This library, main thread | Load to idle | 637 ms | 527–747 | 2 |
| Globe | This library, main thread | Turn: frames per second | 59.2 fps | 59.2–59.2 | 2 |
| Globe | This library, main thread | Turn: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 18.0 ms | 18.0–18.0 | 2 |
| Globe | This library, main thread | Turn: worst frame gap | 22 ms | 21–22 | 2 |
| Globe | This library, worker | Load to idle | 452 ms | 443–460 | 2 |
| Globe | This library, worker | Turn: frames per second | 59.0 fps | 59.0–59.0 | 2 |
| Globe | This library, worker | Turn: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 18.0 ms | 18.0–18.0 | 2 |
| Globe | This library, worker | Turn: worst frame gap | 25 ms | 21–28 | 2 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 27.1 fps | 27.0–27.2 | 2 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 34.0 ms | 34.0–34.0 | 2 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 51.0 ms | 51.0–51.0 | 2 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 53 ms | 52–54 | 2 |
| Camera | MapLibre GL JS | Pan: frames per second | 24.7 fps | 24.6–24.8 | 2 |
| Camera | MapLibre GL JS | Pan: median frame gap | 34.5 ms | 34.0–35.0 | 2 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 59.0 ms | 57.0–61.0 | 2 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 81 ms | 80–81 | 2 |
| Camera | MapLibre GL JS | Rotation: frames per second | 22.9 fps | 22.6–23.3 | 2 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 47.5 ms | 46.0–49.0 | 2 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 52.5 ms | 52.0–53.0 | 2 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 63 ms | 58–67 | 2 |
| Camera | MapLibre GL JS | Zoom: frames per second | 39.4 fps | 39.1–39.6 | 2 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 19.0 ms | 19.0–19.0 | 2 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 45.0 ms | 44.0–46.0 | 2 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 65 ms | 54–75 | 2 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera | This library, main thread | Static repaint: frames per second | 27.4 fps | 27.2–27.7 | 2 |
| Camera | This library, main thread | Static repaint: median frame gap | 34.0 ms | 34.0–34.0 | 2 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 55.5 ms | 55.0–56.0 | 2 |
| Camera | This library, main thread | Static repaint: worst frame gap | 67 ms | 60–73 | 2 |
| Camera | This library, main thread | Pan: frames per second | 22.2 fps | 22.1–22.3 | 2 |
| Camera | This library, main thread | Pan: median frame gap | 47.0 ms | 45.5–48.5 | 2 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 64.0 ms | 63.0–65.0 | 2 |
| Camera | This library, main thread | Pan: worst frame gap | 93 ms | 88–98 | 2 |
| Camera | This library, main thread | Rotation: frames per second | 21.3 fps | 21.2–21.4 | 2 |
| Camera | This library, main thread | Rotation: median frame gap | 51.0 ms | 51.0–51.0 | 2 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 59.0 ms | 59.0–59.0 | 2 |
| Camera | This library, main thread | Rotation: worst frame gap | 75 ms | 63–86 | 2 |
| Camera | This library, main thread | Zoom: frames per second | 42.8 fps | 42.3–43.3 | 2 |
| Camera | This library, main thread | Zoom: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 41.0 ms | 39.0–43.0 | 2 |
| Camera | This library, main thread | Zoom: worst frame gap | 65 ms | 64–66 | 2 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera | This library, worker | Static repaint: frames per second | 54.8 fps | 53.9–55.6 | 2 |
| Camera | This library, worker | Static repaint: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 25.0 ms | 24.0–26.0 | 2 |
| Camera | This library, worker | Static repaint: worst frame gap | 41 ms | 39–43 | 2 |
| Camera | This library, worker | Pan: frames per second | 53.9 fps | 52.1–55.8 | 2 |
| Camera | This library, worker | Pan: median frame gap | 17.5 ms | 17.0–18.0 | 2 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 26.0 ms | 24.0–28.0 | 2 |
| Camera | This library, worker | Pan: worst frame gap | 27 ms | 26–28 | 2 |
| Camera | This library, worker | Rotation: frames per second | 49.1 fps | 48.0–50.2 | 2 |
| Camera | This library, worker | Rotation: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 24.0 ms | 24.0–24.0 | 2 |
| Camera | This library, worker | Rotation: worst frame gap | 416 ms | 374–457 | 2 |
| Camera | This library, worker | Zoom: frames per second | 58.3 fps | 58.0–58.7 | 2 |
| Camera | This library, worker | Zoom: median frame gap | 17.8 ms | 17.5–18.0 | 2 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 23.0 ms | 23.0–23.0 | 2 |
| Camera | This library, worker | Zoom: worst frame gap | 28 ms | 25–31 | 2 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 17.6 fps | 17.5–17.7 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 52.5 ms | 52.0–53.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 68.0 ms | 68.0–68.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 73 ms | 69–76 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 15.3 fps | 15.3–15.3 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 66.0 ms | 66.0–66.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 98.5 ms | 88.0–109.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 117 ms | 115–119 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 15.5 fps | 15.5–15.5 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 67.0 ms | 67.0–67.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 69.0 ms | 69.0–69.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 84 ms | 82–85 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 22.8 fps | 22.5–23.1 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 38.3 ms | 36.5–40.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 68.5 ms | 67.0–70.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 109 ms | 100–117 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 18.5 fps | 18.4–18.6 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 51.0 ms | 51.0–51.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 76.5 ms | 76.0–77.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 90 ms | 86–94 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 15.4 fps | 15.3–15.4 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 68.5 ms | 68.0–69.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 102.0 ms | 94.0–110.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 123 ms | 121–124 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 15.6 fps | 15.4–15.7 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 68.0 ms | 68.0–68.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 80.0 ms | 78.0–82.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 90 ms | 86–93 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 25.9 fps | 25.8–26.1 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 36.0 ms | 36.0–36.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 67.0 ms | 67.0–67.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 108 ms | 97–118 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 50.3 fps | 48.9–51.8 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 18.0 ms | 18.0–18.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 34.0 ms | 33.0–35.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 45 ms | 38–52 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 52.4 fps | 50.4–54.3 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 18.0 ms | 18.0–18.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 23.0 ms | 21.0–25.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 47 ms | 35–59 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 35.7 fps | 31.6–39.8 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 16.5 ms | 16.0–17.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 25.0 ms | 25.0–25.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 957 ms | 797–1117 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 57.1 fps | 56.5–57.7 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 16.5 ms | 16.0–17.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 23.0 ms | 23.0–23.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 47 ms | 34–60 | 2 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 11.9 fps | 11.8–12.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 85.5 ms | 85.0–86.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 98.0 ms | 97.0–99.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 103 ms | 100–106 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 10.6 fps | 10.5–10.7 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 90.3 ms | 86.5–94.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 136.0 ms | 133.0–139.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 175 ms | 174–176 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 10.6 fps | 10.5–10.8 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 92.8 ms | 92.5–93.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 103.5 ms | 103.0–104.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 127 ms | 105–149 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 14.1 fps | 14.0–14.1 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 56.3 ms | 52.5–60.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 108.0 ms | 100.0–116.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 180 ms | 164–196 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 12.6 fps | 12.4–12.8 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 85.0 ms | 85.0–85.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 102.5 ms | 98.0–107.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 116 ms | 115–117 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 10.6 fps | 10.5–10.6 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 91.3 ms | 90.5–92.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 144.0 ms | 143.0–145.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 183 ms | 173–193 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 11.0 fps | 10.9–11.1 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 87.5 ms | 86.0–89.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 113.0 ms | 108.0–118.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 127 ms | 121–133 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 16.3 fps | 16.1–16.6 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 52.5 ms | 52.0–53.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 87.5 ms | 87.0–88.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 129 ms | 126–131 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 49.4 fps | 48.6–50.2 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 17.3 ms | 17.0–17.5 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 36.0 ms | 35.0–37.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 43 ms | 42–44 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 55.3 fps | 52.6–58.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 16.5 ms | 16.0–17.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 26.0 ms | 23.0–29.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 29 ms | 24–34 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 16.0 fps | 14.4–17.7 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 15.8 ms | 15.5–16.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 27.5 ms | 27.0–28.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 1751 ms | 1679–1822 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 56.8 fps | 56.4–57.2 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 17.0 ms | 17.0–17.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 24.5 ms | 24.0–25.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 49 ms | 41–56 | 2 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| 1,000 markers | MapLibre GL JS | Add the markers | 40 ms | 39–41 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 31.0 fps | 30.2–31.8 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 52.0 ms | 52.0–52.0 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 76 ms | 73–79 | 2 |
| 1,000 markers | This library, main thread | Add the markers | 3 ms | 2–3 | 2 |
| 1,000 markers | This library, main thread | Pan: frames per second | 34.5 fps | 33.4–35.7 | 2 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 47.5 ms | 46.0–49.0 | 2 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 117 ms | 114–119 | 2 |
| 1,000 markers | This library, worker | Add the markers | 0 ms | 0–0 | 2 |
| 1,000 markers | This library, worker | Pan: frames per second | 35.3 fps | 34.4–36.2 | 2 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 24.0 ms | 24.0–24.0 | 2 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 668 ms | 657–679 | 2 |
| 10,000 markers | MapLibre GL JS | Add the markers | 414 ms | 388–440 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 7.3 fps | 7.1–7.5 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 161.0 ms | 160.0–162.0 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 171 ms | 168–173 | 2 |
| 10,000 markers | This library, main thread | Add the markers | 2 ms | 1–2 | 2 |
| 10,000 markers | This library, main thread | Pan: frames per second | 33.5 fps | 32.5–34.4 | 2 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 53.0 ms | 51.0–55.0 | 2 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 107 ms | 103–111 | 2 |
| 10,000 markers | This library, worker | Add the markers | 4 ms | 1–7 | 2 |
| 10,000 markers | This library, worker | Pan: frames per second | 26.9 fps | 25.4–28.4 | 2 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 26.0 ms | 25.0–27.0 | 2 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 1588 ms | 1397–1779 | 2 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 253 ms | 227–278 | 2 |
| GeoJSON setData | MapLibre GL JS | Frames per second during the updates | 18.7 fps | 18.4–19.0 | 2 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 19.0 /s | 18.8–19.2 | 2 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 105 ms | 89–120 | 2 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 140 ms | 139–141 | 2 |
| GeoJSON setData | This library, main thread | addSource to idle | 362 ms | 336–388 | 2 |
| GeoJSON setData | This library, main thread | Frames per second during the updates | 17.2 fps | 16.7–17.7 | 2 |
| GeoJSON setData | This library, main thread | setData calls per second | 20.4 /s | 19.2–21.7 | 2 |
| GeoJSON setData | This library, main thread | Worst frame gap | 127 ms | 120–134 | 2 |
| GeoJSON setData | This library, main thread | Last setData to idle | 117 ms | 112–122 | 2 |
| GeoJSON setData | This library, worker | addSource to idle | 411 ms | 339–482 | 2 |
| GeoJSON setData | This library, worker | Frames per second during the updates | 19.0 fps | 18.8–19.2 | 2 |
| GeoJSON setData | This library, worker | setData calls per second | 59.6 /s | 59.6–59.6 | 2 |
| GeoJSON setData | This library, worker | Worst frame gap | 192 ms | 149–234 | 2 |
| GeoJSON setData | This library, worker | Last setData to idle | 198 ms | 174–222 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 4090 ms | 4020–4159 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 1.0 ms | 1.0–1.0 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 356 ms | 353–358 | 2 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 1100 ms | 1080–1119 | 2 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 84 ms | 84–84 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 4494 ms | 4133–4855 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 0.5 ms | 0.0–1.0 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 330 ms | 308–352 | 2 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 1264 ms | 1254–1273 | 2 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 10 ms | 9–11 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 1966 ms | 1966–1966 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 0.5 ms | 0.0–1.0 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 314 ms | 313–315 | 2 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 508 ms | 502–513 | 2 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 26 ms | 24–28 | 2 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 765 ms | 665–865 | 2 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 18757 ms | 18664–18849 | 2 |
| Images | MapLibre GL JS | Frames per second during the updates | 26.6 fps | 26.5–26.7 | 2 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 143 ms | 73–212 | 2 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 0.5 ms | 0.0–1.0 | 2 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 42 ms | 33–51 | 2 |
| Images | This library, main thread | addImage and the icon layer: to idle | 287 ms | 285–288 | 2 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 18207 ms | 18151–18262 | 2 |
| Images | This library, main thread | Frames per second during the updates | 27.5 fps | 27.4–27.5 | 2 |
| Images | This library, main thread | Worst frame gap during the updates | 78 ms | 68–88 | 2 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 3.0 ms | 1.0–5.0 | 2 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 33 ms | 31–34 | 2 |
| Images | This library, worker | addImage and the icon layer: to idle | 239 ms | 238–239 | 2 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 8457 ms | 8456–8457 | 2 |
| Images | This library, worker | Frames per second during the updates | 58.9 fps | 58.9–58.9 | 2 |
| Images | This library, worker | Worst frame gap during the updates | 52 ms | 49–55 | 2 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 2.0 ms | 1.0–3.0 | 2 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 15 ms | 14–15 | 2 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 556 ms | 549–562 | 2 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 2.0 ms | 2.0–2.0 | 2 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -2 | -2–-2 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 904 ms | 885–923 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 17.9 fps | 17.8–17.9 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 105 ms | 104–106 | 2 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 377 ms | 370–385 | 2 |
| Lifecycle | This library, main thread | remove(), median of 8 | 0.8 ms | 0.5–1.0 | 2 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 | 0–0 | 2 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 819 ms | 802–835 | 2 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 17.9 fps | 17.7–18.1 | 2 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 137 ms | 118–156 | 2 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 422 ms | 416–428 | 2 |
| Lifecycle | This library, worker | remove(), median of 8 | 0.8 ms | 0.5–1.0 | 2 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -2 | -2–-2 | 2 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 784 ms | 783–784 | 2 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 46.0 fps | 45.1–46.8 | 2 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 586 ms | 485–687 | 2 |
| Cold start | MapLibre GL JS | First tile request | 469 ms | 460–496 | 5 |
| Cold start | MapLibre GL JS | First frame | 361 ms | 358–375 | 5 |
| Cold start | MapLibre GL JS | Idle | 1072 ms | 1055–1130 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 7 | 7–7 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 6 | 6–6 | 5 |
| Cold start | This library, main thread | First tile request | 468 ms | 452–471 | 5 |
| Cold start | This library, main thread | First frame | 491 ms | 475–497 | 5 |
| Cold start | This library, main thread | Idle | 959 ms | 936–973 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 31 | 31–31 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 7 | 7–7 | 5 |
| Cold start | This library, worker | First tile request | 476 ms | 460–495 | 5 |
| Cold start | This library, worker | First frame | 497 ms | 485–516 | 5 |
| Cold start | This library, worker | Idle | 932 ms | 920–1022 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 15 | 15–15 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 2 | 2–2 | 5 |
