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
