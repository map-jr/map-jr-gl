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
