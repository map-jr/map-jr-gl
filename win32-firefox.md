### win32-firefox (firefox 159.0)

win32 10.0.26100 x64, AMD EPYC 9V74 80-Core Processor                

GPU: ANGLE (Microsoft, Microsoft Basic Render Driver (0x0000008C) Direct3D11 vs_5_0 ps_5_0), or similar · secure context: yes · screen pixel ratio 1 · map-jr-gl 0.12.0, commit unknown · MapLibre GL JS 6.20.0 · Gecko/20100101 Firefox/159.0

Runs of the page: 2 in 15 min.

- worker: loaded, renderer worker, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 1270 ms | 1171–1368 | 2 |
| Load to idle | MapLibre GL JS | First frame | 106 ms | 103–109 | 2 |
| Load to idle | MapLibre GL JS | load event | 1212 ms | 1093–1331 | 2 |
| Load to idle | This library, main thread | Load to idle | 1062 ms | 1036–1087 | 2 |
| Load to idle | This library, main thread | First frame | 517 ms | 491–542 | 2 |
| Load to idle | This library, main thread | load event | 1055 ms | 1025–1085 | 2 |
| Load to idle | This library, worker | Load to idle | 847 ms | 805–889 | 2 |
| Load to idle | This library, worker | First frame | 553 ms | 520–586 | 2 |
| Load to idle | This library, worker | load event | 845 ms | 802–888 | 2 |
| 3D terrain | MapLibre GL JS | Load to idle | 6403 ms | 6209–6596 | 2 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 6.3 fps | 6.0–6.6 | 2 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 64.0 ms | 63.5–64.5 | 2 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 435.5 ms | 413.0–458.0 | 2 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 676 ms | 663–688 | 2 |
| 3D terrain | This library, main thread | Load to idle | 2369 ms | 1954–2784 | 2 |
| 3D terrain | This library, main thread | Pan: frames per second | 10.0 fps | 10.0–10.1 | 2 |
| 3D terrain | This library, main thread | Pan: median frame gap | 97.3 ms | 96.0–98.5 | 2 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 147.0 ms | 147.0–147.0 | 2 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 211 ms | 165–256 | 2 |
| 3D terrain | This library, worker | Load to idle | 2590 ms | 2443–2737 | 2 |
| 3D terrain | This library, worker | Pan: frames per second | 11.0 fps | 10.2–11.8 | 2 |
| 3D terrain | This library, worker | Pan: median frame gap | 77.0 ms | 74.0–80.0 | 2 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 167.5 ms | 148.0–187.0 | 2 |
| 3D terrain | This library, worker | Pan: worst frame gap | 311 ms | 236–386 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 1662 ms | 1501–1822 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 21.6 fps | 20.7–22.4 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 46.0 ms | 44.0–48.0 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 65.5 ms | 62.0–69.0 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 89 ms | 87–91 | 2 |
| Pitch 85 with sky | This library, main thread | Load to idle | 1502 ms | 1441–1562 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 16.1 fps | 16.1–16.1 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 62.3 ms | 61.5–63.0 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 89.0 ms | 86.0–92.0 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 116 ms | 110–122 | 2 |
| Pitch 85 with sky | This library, worker | Load to idle | 1126 ms | 1070–1181 | 2 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 16.7 fps | 16.6–16.9 | 2 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 53.5 ms | 52.0–55.0 | 2 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 98.5 ms | 95.0–102.0 | 2 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 301 ms | 258–344 | 2 |
| Globe | MapLibre GL JS | Load to idle | 2217 ms | 2115–2318 | 2 |
| Globe | MapLibre GL JS | Turn: frames per second | 22.3 fps | 22.3–22.4 | 2 |
| Globe | MapLibre GL JS | Turn: median frame gap | 45.0 ms | 45.0–45.0 | 2 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 48.0 ms | 48.0–48.0 | 2 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 63 ms | 51–75 | 2 |
| Globe | This library, main thread | Load to idle | 1054 ms | 1034–1073 | 2 |
| Globe | This library, main thread | Turn: frames per second | 58.2 fps | 57.4–59.0 | 2 |
| Globe | This library, main thread | Turn: median frame gap | 16.5 ms | 16.0–17.0 | 2 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 21.5 ms | 21.0–22.0 | 2 |
| Globe | This library, main thread | Turn: worst frame gap | 31 ms | 29–33 | 2 |
| Globe | This library, worker | Load to idle | 942 ms | 926–957 | 2 |
| Globe | This library, worker | Turn: frames per second | 58.3 fps | 56.5–60.2 | 2 |
| Globe | This library, worker | Turn: median frame gap | 17.0 ms | 16.0–18.0 | 2 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 23.5 ms | 23.0–24.0 | 2 |
| Globe | This library, worker | Turn: worst frame gap | 46 ms | 45–47 | 2 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 19.2 fps | 19.1–19.3 | 2 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 53.0 ms | 53.0–53.0 | 2 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 57.5 ms | 54.0–61.0 | 2 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 66 ms | 60–71 | 2 |
| Camera | MapLibre GL JS | Pan: frames per second | 22.2 fps | 22.1–22.4 | 2 |
| Camera | MapLibre GL JS | Pan: median frame gap | 41.3 ms | 40.5–42.0 | 2 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 56.0 ms | 56.0–56.0 | 2 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 79 ms | 77–81 | 2 |
| Camera | MapLibre GL JS | Rotation: frames per second | 17.6 fps | 17.4–17.8 | 2 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 57.0 ms | 57.0–57.0 | 2 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 75.0 ms | 73.0–77.0 | 2 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 80 ms | 79–81 | 2 |
| Camera | MapLibre GL JS | Zoom: frames per second | 33.6 fps | 33.4–33.8 | 2 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 25.5 ms | 25.0–26.0 | 2 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 43.5 ms | 43.0–44.0 | 2 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 62 ms | 60–63 | 2 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera | This library, main thread | Static repaint: frames per second | 17.4 fps | 17.3–17.5 | 2 |
| Camera | This library, main thread | Static repaint: median frame gap | 57.5 ms | 57.0–58.0 | 2 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 67.5 ms | 66.0–69.0 | 2 |
| Camera | This library, main thread | Static repaint: worst frame gap | 90 ms | 86–94 | 2 |
| Camera | This library, main thread | Pan: frames per second | 16.1 fps | 16.0–16.2 | 2 |
| Camera | This library, main thread | Pan: median frame gap | 62.0 ms | 60.5–63.5 | 2 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 78.5 ms | 77.0–80.0 | 2 |
| Camera | This library, main thread | Pan: worst frame gap | 121 ms | 102–139 | 2 |
| Camera | This library, main thread | Rotation: frames per second | 15.9 fps | 15.8–15.9 | 2 |
| Camera | This library, main thread | Rotation: median frame gap | 63.5 ms | 63.0–64.0 | 2 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 77.5 ms | 77.0–78.0 | 2 |
| Camera | This library, main thread | Rotation: worst frame gap | 94 ms | 82–105 | 2 |
| Camera | This library, main thread | Zoom: frames per second | 34.5 fps | 34.2–34.8 | 2 |
| Camera | This library, main thread | Zoom: median frame gap | 24.0 ms | 24.0–24.0 | 2 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 47.0 ms | 46.0–48.0 | 2 |
| Camera | This library, main thread | Zoom: worst frame gap | 78 ms | 70–86 | 2 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera | This library, worker | Static repaint: frames per second | 23.7 fps | 22.3–25.2 | 2 |
| Camera | This library, worker | Static repaint: median frame gap | 38.8 ms | 36.5–41.0 | 2 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 60.0 ms | 56.0–64.0 | 2 |
| Camera | This library, worker | Static repaint: worst frame gap | 97 ms | 80–113 | 2 |
| Camera | This library, worker | Pan: frames per second | 12.0 fps | 10.8–13.2 | 2 |
| Camera | This library, worker | Pan: median frame gap | 67.5 ms | 58.0–77.0 | 2 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 166.5 ms | 131.0–202.0 | 2 |
| Camera | This library, worker | Pan: worst frame gap | 267 ms | 228–305 | 2 |
| Camera | This library, worker | Rotation: frames per second | 18.2 fps | 17.6–18.7 | 2 |
| Camera | This library, worker | Rotation: median frame gap | 54.0 ms | 53.0–55.0 | 2 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 77.5 ms | 71.0–84.0 | 2 |
| Camera | This library, worker | Rotation: worst frame gap | 132 ms | 114–150 | 2 |
| Camera | This library, worker | Zoom: frames per second | 34.0 fps | 33.1–34.8 | 2 |
| Camera | This library, worker | Zoom: median frame gap | 22.5 ms | 22.0–23.0 | 2 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 48.5 ms | 48.0–49.0 | 2 |
| Camera | This library, worker | Zoom: worst frame gap | 221 ms | 120–322 | 2 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 12.9 fps | 12.7–13.1 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 79.5 ms | 78.0–81.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 99.5 ms | 97.0–102.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 107 ms | 104–109 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 14.8 fps | 14.6–15.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 61.5 ms | 61.0–62.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 94.0 ms | 86.0–102.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 108 ms | 100–116 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 12.2 fps | 11.9–12.5 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 82.3 ms | 79.0–85.5 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 111.0 ms | 111.0–111.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 138 ms | 131–145 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 20.9 fps | 20.1–21.6 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 41.5 ms | 40.0–43.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 65.5 ms | 65.0–66.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 96 ms | 87–105 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 11.7 fps | 11.5–11.9 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 88.0 ms | 87.0–89.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 108.0 ms | 108.0–108.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 128 ms | 121–134 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 10.8 fps | 10.8–10.9 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 94.5 ms | 94.0–95.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 122.0 ms | 116.0–128.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 157 ms | 140–173 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 11.1 fps | 10.9–11.2 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 93.0 ms | 92.0–94.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 132.5 ms | 126.0–139.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 146 ms | 133–159 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 21.1 fps | 20.9–21.3 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 40.0 ms | 40.0–40.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 72.0 ms | 71.0–73.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 131 ms | 127–134 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 20.6 fps | 20.3–20.8 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 44.8 ms | 44.5–45.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 80.0 ms | 77.0–83.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 148 ms | 130–165 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 6.7 fps | 5.6–7.8 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 79.3 ms | 74.5–84.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 196.5 ms | 116.0–277.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 872 ms | 637–1106 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 13.0 fps | 11.6–14.4 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 59.5 ms | 51.0–68.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 109.5 ms | 90.0–129.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 348 ms | 302–394 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 22.8 fps | 17.0–28.6 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 36.0 ms | 32.0–40.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 73.5 ms | 67.0–80.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 449 ms | 179–719 | 2 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 8.8 fps | 8.7–8.9 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 115.5 ms | 115.0–116.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 165.0 ms | 161.0–169.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 172 ms | 168–175 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 9.9 fps | 9.8–10.1 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 90.5 ms | 88.0–93.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 160.5 ms | 148.0–173.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 185 ms | 177–193 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 8.4 fps | 8.4–8.5 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 120.3 ms | 117.5–123.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 172.0 ms | 170.0–174.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 180 ms | 175–184 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 13.1 fps | 13.0–13.2 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 70.8 ms | 70.0–71.5 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 118.0 ms | 114.0–122.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 139 ms | 129–148 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 7.9 fps | 7.9–7.9 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 128.5 ms | 127.0–130.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 166.5 ms | 153.0–180.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 174 ms | 156–191 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 7.7 fps | 7.5–7.8 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 134.5 ms | 131.0–138.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 188.5 ms | 184.0–193.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 204 ms | 195–212 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 7.6 fps | 7.4–7.8 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 131.0 ms | 126.0–136.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 223.5 ms | 209.0–238.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 253 ms | 214–292 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 13.1 fps | 13.0–13.1 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 65.3 ms | 64.0–66.5 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 127.0 ms | 114.0–140.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 191 ms | 175–206 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 27.9 fps | 27.8–28.1 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 28.5 ms | 27.0–30.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 74.0 ms | 73.0–75.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 112 ms | 101–123 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 4.4 fps | 4.1–4.7 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 105.5 ms | 82.5–128.5 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 990.0 ms | 374.0–1606.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 1247 ms | 888–1606 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 10.9 fps | 6.6–15.3 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 76.0 ms | 58.0–94.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 249.5 ms | 125.0–374.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 277 ms | 147–407 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 21.3 fps | 16.5–26.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 40.8 ms | 35.5–46.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 98.5 ms | 77.0–120.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 272 ms | 127–416 | 2 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| 1,000 markers | MapLibre GL JS | Add the markers | 70 ms | 69–70 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 21.6 fps | 21.2–22.1 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 63.5 ms | 62.0–65.0 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 87 ms | 82–92 | 2 |
| 1,000 markers | This library, main thread | Add the markers | 11 ms | 9–13 | 2 |
| 1,000 markers | This library, main thread | Pan: frames per second | 28.8 fps | 28.7–28.8 | 2 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 57.5 ms | 56.0–59.0 | 2 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 79 ms | 79–79 | 2 |
| 1,000 markers | This library, worker | Add the markers | 16 ms | 1–31 | 2 |
| 1,000 markers | This library, worker | Pan: frames per second | 30.1 fps | 29.6–30.6 | 2 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 60.5 ms | 60.0–61.0 | 2 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 106 ms | 96–116 | 2 |
| 10,000 markers | MapLibre GL JS | Add the markers | 624 ms | 601–647 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 5.1 fps | 5.1–5.1 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 231.0 ms | 226.0–236.0 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 246 ms | 238–253 | 2 |
| 10,000 markers | This library, main thread | Add the markers | 9 ms | 6–12 | 2 |
| 10,000 markers | This library, main thread | Pan: frames per second | 27.2 fps | 27.1–27.2 | 2 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 61.5 ms | 60.0–63.0 | 2 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 110 ms | 102–117 | 2 |
| 10,000 markers | This library, worker | Add the markers | 33 ms | 19–47 | 2 |
| 10,000 markers | This library, worker | Pan: frames per second | 28.6 fps | 28.0–29.2 | 2 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 62.0 ms | 62.0–62.0 | 2 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 114 ms | 109–118 | 2 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 456 ms | 431–481 | 2 |
| GeoJSON setData | MapLibre GL JS | Frames per second during the updates | 14.3 fps | 14.0–14.6 | 2 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 46.3 /s | 43.8–48.8 | 2 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 115 ms | 110–119 | 2 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 718 ms | 613–822 | 2 |
| GeoJSON setData | This library, main thread | addSource to idle | 414 ms | 405–422 | 2 |
| GeoJSON setData | This library, main thread | Frames per second during the updates | 14.0 fps | 13.6–14.4 | 2 |
| GeoJSON setData | This library, main thread | setData calls per second | 30.4 /s | 29.6–31.3 | 2 |
| GeoJSON setData | This library, main thread | Worst frame gap | 141 ms | 129–153 | 2 |
| GeoJSON setData | This library, main thread | Last setData to idle | 1097 ms | 1097–1097 | 2 |
| GeoJSON setData | This library, worker | addSource to idle | 710 ms | 682–738 | 2 |
| GeoJSON setData | This library, worker | Frames per second during the updates | 14.0 fps | 13.8–14.2 | 2 |
| GeoJSON setData | This library, worker | setData calls per second | 45.2 /s | 42.5–47.9 | 2 |
| GeoJSON setData | This library, worker | Worst frame gap | 121 ms | 116–126 | 2 |
| GeoJSON setData | This library, worker | Last setData to idle | 1077 ms | 1059–1094 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 5618 ms | 5599–5637 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 0.5 ms | 0.0–1.0 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 364 ms | 358–370 | 2 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 1558 ms | 1534–1581 | 2 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 108 ms | 106–110 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 6596 ms | 6522–6670 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 14.5 ms | 14.0–15.0 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 411 ms | 406–416 | 2 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 1970 ms | 1947–1993 | 2 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 31 ms | 21–40 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 2596 ms | 2586–2605 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 3.0 ms | 1.0–5.0 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 444 ms | 441–447 | 2 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 1524 ms | 1523–1524 | 2 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 122 ms | 100–143 | 2 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 682 ms | 649–714 | 2 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 25751 ms | 25654–25848 | 2 |
| Images | MapLibre GL JS | Frames per second during the updates | 19.4 fps | 19.4–19.5 | 2 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 204 ms | 124–284 | 2 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 5.0 ms | 1.0–9.0 | 2 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 40 ms | 38–41 | 2 |
| Images | This library, main thread | addImage and the icon layer: to idle | 827 ms | 574–1079 | 2 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 28171 ms | 28057–28284 | 2 |
| Images | This library, main thread | Frames per second during the updates | 17.8 fps | 17.7–17.8 | 2 |
| Images | This library, main thread | Worst frame gap during the updates | 93 ms | 90–95 | 2 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 19.0 ms | 14.0–24.0 | 2 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 42 ms | 36–47 | 2 |
| Images | This library, worker | addImage and the icon layer: to idle | 459 ms | 428–489 | 2 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 11443 ms | 10967–11918 | 2 |
| Images | This library, worker | Frames per second during the updates | 32.2 fps | 30.2–34.2 | 2 |
| Images | This library, worker | Worst frame gap during the updates | 363 ms | 328–397 | 2 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 28.5 ms | 28.0–29.0 | 2 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 147 ms | 134–159 | 2 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 1071 ms | 1071–1071 | 2 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 9.0 ms | 7.5–10.5 | 2 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | 0 | 0–0 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 1804 ms | 1666–1942 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 17.7 fps | 17.2–18.2 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 122 ms | 111–133 | 2 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 951 ms | 941–961 | 2 |
| Lifecycle | This library, main thread | remove(), median of 8 | 13.8 ms | 10.5–17.0 | 2 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 | 0–0 | 2 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 1910 ms | 1900–1919 | 2 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 13.4 fps | 13.3–13.4 | 2 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 133 ms | 128–137 | 2 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 855 ms | 826–884 | 2 |
| Lifecycle | This library, worker | remove(), median of 8 | 9.3 ms | 1.0–17.5 | 2 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -2 | -2–-2 | 2 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 1603 ms | 1511–1695 | 2 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 13.4 fps | 13.1–13.7 | 2 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 341 ms | 188–493 | 2 |
| Cold start | MapLibre GL JS | First tile request | 465 ms | 453–480 | 3 |
| Cold start | MapLibre GL JS | First frame | 385 ms | 373–399 | 3 |
| Cold start | MapLibre GL JS | Idle | 1605 ms | 1574–1646 | 3 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 7 | 7–7 | 3 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 6 | 6–6 | 3 |
| Cold start | This library, main thread | First tile request | 455 ms | 453–456 | 2 |
| Cold start | This library, main thread | First frame | 855 ms | 847–863 | 2 |
| Cold start | This library, main thread | Idle | 1372 ms | 1368–1375 | 2 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 30 | 30–30 | 2 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 7 | 7–7 | 2 |
| Cold start | This library, worker | First tile request | 451 ms | 448–453 | 2 |
| Cold start | This library, worker | First frame | 956 ms | 947–964 | 2 |
| Cold start | This library, worker | Idle | 1234 ms | 1223–1244 | 2 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 14 | 14–14 | 2 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 2 | 2–2 | 2 |

Errors: bench: the cold start stopped after 7 loads, at the deadline of 15 min
