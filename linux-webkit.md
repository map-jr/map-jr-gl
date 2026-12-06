### linux-webkit (webkit 27.2)

linux 7.0.0-1018-aws x64, Intel(R) Xeon(R) 6975P-C

GPU: Apple GPU · secure context: yes · screen pixel ratio 1 · map-jr-gl 0.12.0, commit unknown · MapLibre GL JS 6.20.0 · AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Safari/605.1.15

Runs of the page: 2 in 14.4 min.

- worker: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)
- main: loaded, renderer main, 4 features at the centre, terrain on (centre 8 m)

| Scenario | Library | Measure | Median | Range | Runs |
|---|---|---|---|---|---|
| Load to idle | MapLibre GL JS | Load to idle | 1282 ms | 828–1735 | 2 |
| Load to idle | MapLibre GL JS | First frame | 163 ms | 89–236 | 2 |
| Load to idle | MapLibre GL JS | load event | 1220 ms | 762–1678 | 2 |
| Load to idle | This library, main thread | Load to idle | 704 ms | 661–747 | 2 |
| Load to idle | This library, main thread | First frame | 90 ms | 89–90 | 2 |
| Load to idle | This library, main thread | load event | 704 ms | 660–747 | 2 |
| Load to idle | This library, worker | Load to idle | 437 ms | 427–447 | 2 |
| Load to idle | This library, worker | First frame | 57 ms | 56–58 | 2 |
| Load to idle | This library, worker | load event | 437 ms | 427–447 | 2 |
| 3D terrain | MapLibre GL JS | Load to idle | 3212 ms | 2817–3606 | 2 |
| 3D terrain | MapLibre GL JS | Pan: frames per second | 6.3 fps | 5.8–6.8 | 2 |
| 3D terrain | MapLibre GL JS | Pan: median frame gap | 87.5 ms | 58.0–117.0 | 2 |
| 3D terrain | MapLibre GL JS | Pan: 90th percentile frame gap | 348.5 ms | 319.0–378.0 | 2 |
| 3D terrain | MapLibre GL JS | Pan: worst frame gap | 568 ms | 555–581 | 2 |
| 3D terrain | This library, main thread | Load to idle | 1449 ms | 1430–1467 | 2 |
| 3D terrain | This library, main thread | Pan: frames per second | 15.6 fps | 15.5–15.8 | 2 |
| 3D terrain | This library, main thread | Pan: median frame gap | 58.8 ms | 57.5–60.0 | 2 |
| 3D terrain | This library, main thread | Pan: 90th percentile frame gap | 87.5 ms | 86.0–89.0 | 2 |
| 3D terrain | This library, main thread | Pan: worst frame gap | 159 ms | 148–170 | 2 |
| 3D terrain | This library, worker | Load to idle | 1333 ms | 1321–1345 | 2 |
| 3D terrain | This library, worker | Pan: frames per second | 15.8 fps | 15.5–16.1 | 2 |
| 3D terrain | This library, worker | Pan: median frame gap | 58.5 ms | 56.0–61.0 | 2 |
| 3D terrain | This library, worker | Pan: 90th percentile frame gap | 86.5 ms | 85.0–88.0 | 2 |
| 3D terrain | This library, worker | Pan: worst frame gap | 133 ms | 113–152 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Load to idle | 1206 ms | 1032–1380 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: frames per second | 10.7 fps | 10.4–11.1 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: median frame gap | 77.3 ms | 76.5–78.0 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: 90th percentile frame gap | 146.0 ms | 144.0–148.0 | 2 |
| Pitch 85 with sky | MapLibre GL JS | Turn: worst frame gap | 210 ms | 166–254 | 2 |
| Pitch 85 with sky | This library, main thread | Load to idle | 852 ms | 840–864 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: frames per second | 11.8 fps | 11.7–11.9 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: median frame gap | 79.8 ms | 79.0–80.5 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: 90th percentile frame gap | 102.0 ms | 99.0–105.0 | 2 |
| Pitch 85 with sky | This library, main thread | Turn: worst frame gap | 134 ms | 132–136 | 2 |
| Pitch 85 with sky | This library, worker | Load to idle | 558 ms | 534–581 | 2 |
| Pitch 85 with sky | This library, worker | Turn: frames per second | 12.2 fps | 12.2–12.2 | 2 |
| Pitch 85 with sky | This library, worker | Turn: median frame gap | 79.3 ms | 79.0–79.5 | 2 |
| Pitch 85 with sky | This library, worker | Turn: 90th percentile frame gap | 97.5 ms | 96.0–99.0 | 2 |
| Pitch 85 with sky | This library, worker | Turn: worst frame gap | 115 ms | 110–119 | 2 |
| Globe | MapLibre GL JS | Load to idle | 2136 ms | 1753–2519 | 2 |
| Globe | MapLibre GL JS | Turn: frames per second | 19.2 fps | 19.2–19.2 | 2 |
| Globe | MapLibre GL JS | Turn: median frame gap | 50.5 ms | 50.0–51.0 | 2 |
| Globe | MapLibre GL JS | Turn: 90th percentile frame gap | 58.5 ms | 58.0–59.0 | 2 |
| Globe | MapLibre GL JS | Turn: worst frame gap | 65 ms | 63–67 | 2 |
| Globe | This library, main thread | Load to idle | 753 ms | 578–928 | 2 |
| Globe | This library, main thread | Turn: frames per second | 61.5 fps | 61.1–61.9 | 2 |
| Globe | This library, main thread | Turn: median frame gap | 16.0 ms | 16.0–16.0 | 2 |
| Globe | This library, main thread | Turn: 90th percentile frame gap | 18.0 ms | 18.0–18.0 | 2 |
| Globe | This library, main thread | Turn: worst frame gap | 46 ms | 41–50 | 2 |
| Globe | This library, worker | Load to idle | 553 ms | 542–564 | 2 |
| Globe | This library, worker | Turn: frames per second | 61.8 fps | 61.5–62.0 | 2 |
| Globe | This library, worker | Turn: median frame gap | 16.0 ms | 16.0–16.0 | 2 |
| Globe | This library, worker | Turn: 90th percentile frame gap | 18.0 ms | 18.0–18.0 | 2 |
| Globe | This library, worker | Turn: worst frame gap | 40 ms | 32–48 | 2 |
| Camera | MapLibre GL JS | Static repaint: frames per second | 17.7 fps | 17.7–17.7 | 2 |
| Camera | MapLibre GL JS | Static repaint: median frame gap | 56.0 ms | 56.0–56.0 | 2 |
| Camera | MapLibre GL JS | Static repaint: 90th percentile frame gap | 61.0 ms | 60.0–62.0 | 2 |
| Camera | MapLibre GL JS | Static repaint: worst frame gap | 72 ms | 70–73 | 2 |
| Camera | MapLibre GL JS | Pan: frames per second | 15.8 fps | 15.7–15.9 | 2 |
| Camera | MapLibre GL JS | Pan: median frame gap | 58.3 ms | 57.5–59.0 | 2 |
| Camera | MapLibre GL JS | Pan: 90th percentile frame gap | 85.5 ms | 85.0–86.0 | 2 |
| Camera | MapLibre GL JS | Pan: worst frame gap | 106 ms | 104–107 | 2 |
| Camera | MapLibre GL JS | Rotation: frames per second | 14.7 fps | 14.4–15.0 | 2 |
| Camera | MapLibre GL JS | Rotation: median frame gap | 67.5 ms | 66.0–69.0 | 2 |
| Camera | MapLibre GL JS | Rotation: 90th percentile frame gap | 72.0 ms | 70.0–74.0 | 2 |
| Camera | MapLibre GL JS | Rotation: worst frame gap | 80 ms | 79–81 | 2 |
| Camera | MapLibre GL JS | Zoom: frames per second | 22.2 fps | 21.5–23.0 | 2 |
| Camera | MapLibre GL JS | Zoom: median frame gap | 34.0 ms | 32.0–36.0 | 2 |
| Camera | MapLibre GL JS | Zoom: 90th percentile frame gap | 74.0 ms | 73.0–75.0 | 2 |
| Camera | MapLibre GL JS | Zoom: worst frame gap | 101 ms | 87–114 | 2 |
| Camera | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | MapLibre GL JS | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera | This library, main thread | Static repaint: frames per second | 19.2 fps | 18.9–19.5 | 2 |
| Camera | This library, main thread | Static repaint: median frame gap | 51.0 ms | 50.0–52.0 | 2 |
| Camera | This library, main thread | Static repaint: 90th percentile frame gap | 56.5 ms | 55.0–58.0 | 2 |
| Camera | This library, main thread | Static repaint: worst frame gap | 69 ms | 67–71 | 2 |
| Camera | This library, main thread | Pan: frames per second | 15.2 fps | 15.2–15.3 | 2 |
| Camera | This library, main thread | Pan: median frame gap | 64.0 ms | 64.0–64.0 | 2 |
| Camera | This library, main thread | Pan: 90th percentile frame gap | 82.0 ms | 82.0–82.0 | 2 |
| Camera | This library, main thread | Pan: worst frame gap | 94 ms | 92–95 | 2 |
| Camera | This library, main thread | Rotation: frames per second | 14.1 fps | 14.1–14.2 | 2 |
| Camera | This library, main thread | Rotation: median frame gap | 69.0 ms | 69.0–69.0 | 2 |
| Camera | This library, main thread | Rotation: 90th percentile frame gap | 79.0 ms | 78.0–80.0 | 2 |
| Camera | This library, main thread | Rotation: worst frame gap | 87 ms | 84–89 | 2 |
| Camera | This library, main thread | Zoom: frames per second | 31.8 fps | 31.0–32.5 | 2 |
| Camera | This library, main thread | Zoom: median frame gap | 25.0 ms | 25.0–25.0 | 2 |
| Camera | This library, main thread | Zoom: 90th percentile frame gap | 47.5 ms | 46.0–49.0 | 2 |
| Camera | This library, main thread | Zoom: worst frame gap | 86 ms | 73–98 | 2 |
| Camera | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | This library, main thread | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera | This library, worker | Static repaint: frames per second | 19.2 fps | 19.1–19.3 | 2 |
| Camera | This library, worker | Static repaint: median frame gap | 51.0 ms | 51.0–51.0 | 2 |
| Camera | This library, worker | Static repaint: 90th percentile frame gap | 57.0 ms | 56.0–58.0 | 2 |
| Camera | This library, worker | Static repaint: worst frame gap | 65 ms | 62–67 | 2 |
| Camera | This library, worker | Pan: frames per second | 15.3 fps | 15.2–15.3 | 2 |
| Camera | This library, worker | Pan: median frame gap | 63.8 ms | 63.0–64.5 | 2 |
| Camera | This library, worker | Pan: 90th percentile frame gap | 80.0 ms | 77.0–83.0 | 2 |
| Camera | This library, worker | Pan: worst frame gap | 98 ms | 87–108 | 2 |
| Camera | This library, worker | Rotation: frames per second | 14.2 fps | 14.1–14.2 | 2 |
| Camera | This library, worker | Rotation: median frame gap | 70.0 ms | 70.0–70.0 | 2 |
| Camera | This library, worker | Rotation: 90th percentile frame gap | 76.5 ms | 75.0–78.0 | 2 |
| Camera | This library, worker | Rotation: worst frame gap | 87 ms | 84–90 | 2 |
| Camera | This library, worker | Zoom: frames per second | 31.5 fps | 31.2–31.8 | 2 |
| Camera | This library, worker | Zoom: median frame gap | 25.5 ms | 25.0–26.0 | 2 |
| Camera | This library, worker | Zoom: 90th percentile frame gap | 47.0 ms | 47.0–47.0 | 2 |
| Camera | This library, worker | Zoom: worst frame gap | 72 ms | 69–75 | 2 |
| Camera | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera | This library, worker | Pixel ratio of the drawing buffer | 1.00 | 1.00–1.00 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: frames per second | 10.9 fps | 10.8–11.1 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: median frame gap | 90.8 ms | 89.5–92.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 98.0 ms | 97.0–99.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Static repaint: worst frame gap | 113 ms | 105–120 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: frames per second | 9.4 fps | 9.4–9.4 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: median frame gap | 98.0 ms | 97.5–98.5 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: 90th percentile frame gap | 144.5 ms | 143.0–146.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pan: worst frame gap | 163 ms | 153–173 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: frames per second | 9.8 fps | 9.6–9.9 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: median frame gap | 102.0 ms | 101.0–103.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: 90th percentile frame gap | 121.0 ms | 115.0–127.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Rotation: worst frame gap | 133 ms | 129–137 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: frames per second | 13.5 fps | 13.5–13.6 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: median frame gap | 57.0 ms | 57.0–57.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: 90th percentile frame gap | 119.5 ms | 117.0–122.0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Zoom: worst frame gap | 161 ms | 148–174 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | MapLibre GL JS | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: frames per second | 13.5 fps | 13.1–13.9 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: median frame gap | 71.0 ms | 70.0–72.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: 90th percentile frame gap | 81.5 ms | 80.0–83.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Static repaint: worst frame gap | 105 ms | 84–126 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: frames per second | 10.9 fps | 10.7–11.2 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: median frame gap | 86.0 ms | 84.0–88.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: 90th percentile frame gap | 127.0 ms | 119.0–135.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pan: worst frame gap | 142 ms | 134–149 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: frames per second | 10.9 fps | 10.9–10.9 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: median frame gap | 90.5 ms | 90.0–91.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: 90th percentile frame gap | 107.0 ms | 105.0–109.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Rotation: worst frame gap | 120 ms | 116–123 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: frames per second | 20.8 fps | 20.5–21.2 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: median frame gap | 40.5 ms | 40.0–41.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: 90th percentile frame gap | 72.0 ms | 71.0–73.0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Zoom: worst frame gap | 92 ms | 87–97 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | This library, main thread | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: frames per second | 13.9 fps | 13.7–14.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: median frame gap | 70.0 ms | 70.0–70.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: 90th percentile frame gap | 81.5 ms | 81.0–82.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Static repaint: worst frame gap | 91 ms | 90–92 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: frames per second | 11.8 fps | 11.8–11.8 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: median frame gap | 81.8 ms | 79.5–84.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: 90th percentile frame gap | 113.5 ms | 105.0–122.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pan: worst frame gap | 146 ms | 131–160 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: frames per second | 11.3 fps | 11.1–11.5 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: median frame gap | 87.3 ms | 86.0–88.5 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: 90th percentile frame gap | 103.0 ms | 99.0–107.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Rotation: worst frame gap | 111 ms | 108–114 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: frames per second | 21.4 fps | 21.1–21.7 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: median frame gap | 40.3 ms | 39.5–41.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: 90th percentile frame gap | 72.0 ms | 71.0–73.0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Zoom: worst frame gap | 87 ms | 85–88 | 2 |
| Camera at pixel ratio 2 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 2 | This library, worker | Pixel ratio of the drawing buffer | 2.00 | 2.00–2.00 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: frames per second | 7.5 fps | 7.5–7.6 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: median frame gap | 131.8 ms | 130.0–133.5 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: 90th percentile frame gap | 144.0 ms | 139.0–149.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Static repaint: worst frame gap | 150 ms | 144–156 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: frames per second | 6.5 fps | 6.5–6.6 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: median frame gap | 140.5 ms | 137.0–144.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: 90th percentile frame gap | 195.0 ms | 193.0–197.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pan: worst frame gap | 239 ms | 211–267 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: frames per second | 6.8 fps | 6.6–7.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: median frame gap | 145.5 ms | 143.0–148.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: 90th percentile frame gap | 183.0 ms | 177.0–189.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Rotation: worst frame gap | 192 ms | 177–206 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: frames per second | 8.2 fps | 8.1–8.3 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: median frame gap | 115.8 ms | 107.5–124.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: 90th percentile frame gap | 207.0 ms | 197.0–217.0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Zoom: worst frame gap | 225 ms | 204–245 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | MapLibre GL JS | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: frames per second | 9.6 fps | 9.5–9.6 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: median frame gap | 103.8 ms | 103.0–104.5 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: 90th percentile frame gap | 128.0 ms | 127.0–129.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Static repaint: worst frame gap | 133 ms | 132–133 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: frames per second | 8.2 fps | 8.1–8.2 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: median frame gap | 112.5 ms | 111.0–114.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: 90th percentile frame gap | 191.5 ms | 186.0–197.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pan: worst frame gap | 206 ms | 202–209 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: frames per second | 8.3 fps | 8.2–8.5 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: median frame gap | 118.5 ms | 118.0–119.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: 90th percentile frame gap | 154.0 ms | 152.0–156.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Rotation: worst frame gap | 172 ms | 153–190 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: frames per second | 14.4 fps | 14.4–14.4 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: median frame gap | 60.0 ms | 59.0–61.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: 90th percentile frame gap | 104.0 ms | 99.0–109.0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Zoom: worst frame gap | 116 ms | 115–117 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | This library, main thread | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: frames per second | 9.4 fps | 9.3–9.6 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: median frame gap | 104.5 ms | 103.0–106.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: 90th percentile frame gap | 120.0 ms | 110.0–130.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Static repaint: worst frame gap | 128 ms | 112–144 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: frames per second | 8.3 fps | 8.3–8.4 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: median frame gap | 111.0 ms | 110.0–112.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: 90th percentile frame gap | 173.5 ms | 169.0–178.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pan: worst frame gap | 177 ms | 173–180 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: frames per second | 8.4 fps | 8.4–8.5 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: median frame gap | 117.0 ms | 115.0–119.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: 90th percentile frame gap | 147.0 ms | 143.0–151.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Rotation: worst frame gap | 165 ms | 161–168 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: frames per second | 14.2 fps | 13.8–14.5 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: median frame gap | 61.5 ms | 60.0–63.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: 90th percentile frame gap | 100.0 ms | 99.0–101.0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Zoom: worst frame gap | 116 ms | 113–118 | 2 |
| Camera at pixel ratio 3 | This library, worker | Main thread blocked (long tasks) in the pan | 0 ms | 0–0 | 2 |
| Camera at pixel ratio 3 | This library, worker | Pixel ratio of the drawing buffer | 3.00 | 3.00–3.00 | 2 |
| 1,000 markers | MapLibre GL JS | Add the markers | 59 ms | 57–60 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: frames per second | 14.6 fps | 14.4–14.7 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 105.5 ms | 100.0–111.0 | 2 |
| 1,000 markers | MapLibre GL JS | Pan: worst frame gap | 154 ms | 145–162 | 2 |
| 1,000 markers | This library, main thread | Add the markers | 3 ms | 2–3 | 2 |
| 1,000 markers | This library, main thread | Pan: frames per second | 25.2 fps | 24.5–25.9 | 2 |
| 1,000 markers | This library, main thread | Pan: 90th percentile frame gap | 59.5 ms | 57.0–62.0 | 2 |
| 1,000 markers | This library, main thread | Pan: worst frame gap | 88 ms | 83–93 | 2 |
| 1,000 markers | This library, worker | Add the markers | 1 ms | 1–1 | 2 |
| 1,000 markers | This library, worker | Pan: frames per second | 27.1 fps | 26.1–28.1 | 2 |
| 1,000 markers | This library, worker | Pan: 90th percentile frame gap | 55.5 ms | 54.0–57.0 | 2 |
| 1,000 markers | This library, worker | Pan: worst frame gap | 75 ms | 72–77 | 2 |
| 10,000 markers | MapLibre GL JS | Add the markers | 520 ms | 516–524 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: frames per second | 3.0 fps | 3.0–3.1 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: 90th percentile frame gap | 411.0 ms | 406.0–416.0 | 2 |
| 10,000 markers | MapLibre GL JS | Pan: worst frame gap | 438 ms | 426–450 | 2 |
| 10,000 markers | This library, main thread | Add the markers | 7 ms | 2–11 | 2 |
| 10,000 markers | This library, main thread | Pan: frames per second | 24.9 fps | 24.9–24.9 | 2 |
| 10,000 markers | This library, main thread | Pan: 90th percentile frame gap | 62.0 ms | 60.0–64.0 | 2 |
| 10,000 markers | This library, main thread | Pan: worst frame gap | 101 ms | 94–107 | 2 |
| 10,000 markers | This library, worker | Add the markers | 2 ms | 1–3 | 2 |
| 10,000 markers | This library, worker | Pan: frames per second | 26.4 fps | 24.8–27.9 | 2 |
| 10,000 markers | This library, worker | Pan: 90th percentile frame gap | 57.5 ms | 56.0–59.0 | 2 |
| 10,000 markers | This library, worker | Pan: worst frame gap | 85 ms | 79–90 | 2 |
| GeoJSON setData | MapLibre GL JS | addSource to idle | 377 ms | 308–446 | 2 |
| GeoJSON setData | MapLibre GL JS | Frames per second during the updates | 10.9 fps | 10.7–11.1 | 2 |
| GeoJSON setData | MapLibre GL JS | setData calls per second | 11.9 /s | 11.7–12.1 | 2 |
| GeoJSON setData | MapLibre GL JS | Worst frame gap | 123 ms | 118–128 | 2 |
| GeoJSON setData | MapLibre GL JS | Last setData to idle | 189 ms | 187–191 | 2 |
| GeoJSON setData | This library, main thread | addSource to idle | 314 ms | 259–369 | 2 |
| GeoJSON setData | This library, main thread | Frames per second during the updates | 14.9 fps | 14.5–15.2 | 2 |
| GeoJSON setData | This library, main thread | setData calls per second | 16.7 /s | 15.8–17.5 | 2 |
| GeoJSON setData | This library, main thread | Worst frame gap | 121 ms | 105–136 | 2 |
| GeoJSON setData | This library, main thread | Last setData to idle | 171 ms | 157–185 | 2 |
| GeoJSON setData | This library, worker | addSource to idle | 198 ms | 190–206 | 2 |
| GeoJSON setData | This library, worker | Frames per second during the updates | 15.6 fps | 15.3–15.9 | 2 |
| GeoJSON setData | This library, worker | setData calls per second | 16.9 /s | 16.3–17.5 | 2 |
| GeoJSON setData | This library, worker | Worst frame gap | 97 ms | 95–99 | 2 |
| GeoJSON setData | This library, worker | Last setData to idle | 164 ms | 154–173 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty, one per frame: first call to idle | 6306 ms | 6212–6399 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: the calls | 0.5 ms | 0.0–1.0 | 2 |
| Run-time edits | MapLibre GL JS | 100 × setPaintProperty in one task: first call to idle | 386 ms | 366–405 | 2 |
| Run-time edits | MapLibre GL JS | 30 hover steps of setFeatureState, one per frame: first step to idle | 1793 ms | 1710–1875 | 2 |
| Run-time edits | MapLibre GL JS | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 147 ms | 120–173 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty, one per frame: first call to idle | 6229 ms | 6065–6392 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: the calls | 0.0 ms | 0.0–0.0 | 2 |
| Run-time edits | This library, main thread | 100 × setPaintProperty in one task: first call to idle | 371 ms | 366–376 | 2 |
| Run-time edits | This library, main thread | 30 hover steps of setFeatureState, one per frame: first step to idle | 1733 ms | 1729–1736 | 2 |
| Run-time edits | This library, main thread | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 65 ms | 61–68 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty, one per frame: first call to idle | 5962 ms | 5874–6049 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: the calls | 0.0 ms | 0.0–0.0 | 2 |
| Run-time edits | This library, worker | 100 × setPaintProperty in one task: first call to idle | 359 ms | 353–365 | 2 |
| Run-time edits | This library, worker | 30 hover steps of setFeatureState, one per frame: first step to idle | 1776 ms | 1684–1868 | 2 |
| Run-time edits | This library, worker | Layer reorder (this library: update() of the main API; MapLibre GL JS: moveLayer): to idle | 58 ms | 46–70 | 2 |
| Images | MapLibre GL JS | addImage and the icon layer: to idle | 817 ms | 763–870 | 2 |
| Images | MapLibre GL JS | 500 × updateImage, one per frame: first call to idle | 29032 ms | 28481–29582 | 2 |
| Images | MapLibre GL JS | Frames per second during the updates | 17.2 fps | 16.9–17.6 | 2 |
| Images | MapLibre GL JS | Worst frame gap during the updates | 89 ms | 77–101 | 2 |
| Images | MapLibre GL JS | 500 × updateImage in one task: the calls | 0.5 ms | 0.0–1.0 | 2 |
| Images | MapLibre GL JS | 500 × updateImage in one task: first call to idle | 56 ms | 53–58 | 2 |
| Images | This library, main thread | addImage and the icon layer: to idle | 430 ms | 421–438 | 2 |
| Images | This library, main thread | 500 × updateImage, one per frame: first call to idle | 28038 ms | 27751–28324 | 2 |
| Images | This library, main thread | Frames per second during the updates | 17.8 fps | 17.7–18.0 | 2 |
| Images | This library, main thread | Worst frame gap during the updates | 74 ms | 71–77 | 2 |
| Images | This library, main thread | 500 × updateImage in one task: the calls | 1.0 ms | 1.0–1.0 | 2 |
| Images | This library, main thread | 500 × updateImage in one task: first call to idle | 59 ms | 53–64 | 2 |
| Images | This library, worker | addImage and the icon layer: to idle | 353 ms | 344–361 | 2 |
| Images | This library, worker | 500 × updateImage, one per frame: first call to idle | 28319 ms | 28240–28397 | 2 |
| Images | This library, worker | Frames per second during the updates | 17.7 fps | 17.6–17.7 | 2 |
| Images | This library, worker | Worst frame gap during the updates | 76 ms | 74–77 | 2 |
| Images | This library, worker | 500 × updateImage in one task: the calls | 0.5 ms | 0.0–1.0 | 2 |
| Images | This library, worker | 500 × updateImage in one task: first call to idle | 65 ms | 64–65 | 2 |
| Lifecycle | MapLibre GL JS | Create to idle, median of 8 | 723 ms | 719–728 | 2 |
| Lifecycle | MapLibre GL JS | remove(), median of 8 | 5.5 ms | 5.0–6.0 | 2 |
| Lifecycle | MapLibre GL JS | Workers started by the 8 maps and not ended | -2 | -2–-2 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: create both to both idle | 1171 ms | 1146–1195 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: frames per second of each in a pan | 10.8 fps | 10.7–10.9 | 2 |
| Lifecycle | MapLibre GL JS | Two maps: worst frame gap | 122 ms | 121–123 | 2 |
| Lifecycle | This library, main thread | Create to idle, median of 8 | 371 ms | 367–376 | 2 |
| Lifecycle | This library, main thread | remove(), median of 8 | 0.5 ms | 0.0–1.0 | 2 |
| Lifecycle | This library, main thread | Workers started by the 8 maps and not ended | 0 | 0–0 | 2 |
| Lifecycle | This library, main thread | Two maps: create both to both idle | 891 ms | 856–925 | 2 |
| Lifecycle | This library, main thread | Two maps: frames per second of each in a pan | 12.6 fps | 12.4–12.7 | 2 |
| Lifecycle | This library, main thread | Two maps: worst frame gap | 136 ms | 127–145 | 2 |
| Lifecycle | This library, worker | Create to idle, median of 8 | 345 ms | 338–353 | 2 |
| Lifecycle | This library, worker | remove(), median of 8 | 0.8 ms | 0.5–1.0 | 2 |
| Lifecycle | This library, worker | Workers started by the 8 maps and not ended | -10 | -10–-10 | 2 |
| Lifecycle | This library, worker | Two maps: create both to both idle | 975 ms | 927–1022 | 2 |
| Lifecycle | This library, worker | Two maps: frames per second of each in a pan | 12.4 fps | 12.3–12.5 | 2 |
| Lifecycle | This library, worker | Two maps: worst frame gap | 128 ms | 114–141 | 2 |
| Cold start | MapLibre GL JS | First tile request | 568 ms | 546–575 | 5 |
| Cold start | MapLibre GL JS | First frame | 458 ms | 434–461 | 5 |
| Cold start | MapLibre GL JS | Idle | 1374 ms | 1348–1403 | 5 |
| Cold start | MapLibre GL JS | Requests before idle (the page, and the workers of this library) | 9 | 9–9 | 5 |
| Cold start | MapLibre GL JS | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, main thread | First tile request | 542 ms | 521–560 | 5 |
| Cold start | This library, main thread | First frame | 575 ms | 554–593 | 5 |
| Cold start | This library, main thread | Idle | 1316 ms | 1250–1332 | 5 |
| Cold start | This library, main thread | Requests before idle (the page, and the workers of this library) | 31 | 31–31 | 5 |
| Cold start | This library, main thread | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
| Cold start | This library, worker | First tile request | 746 ms | 739–760 | 5 |
| Cold start | This library, worker | First frame | 783 ms | 776–797 | 5 |
| Cold start | This library, worker | Idle | 1512 ms | 1488–1519 | 5 |
| Cold start | This library, worker | Requests before idle (the page, and the workers of this library) | 31 | 31–31 | 5 |
| Cold start | This library, worker | Of these, answered from the HTTP cache | 0 | 0–0 | 5 |
