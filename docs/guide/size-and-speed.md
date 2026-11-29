# Size and speed

This page gives the download size of each built file and the speed of Map Jr. GL next to MapLibre GL JS. The
figures on this page are the only place in the docs that states them.

## Download size

<!-- sizes:start -->
Sizes in KB, compressed with gzip, next to MapLibre GL JS 6.20.0. The page script of MapLibre GL JS includes its CSS. The page script of Map Jr. GL is the file of the entry and the files that it imports when it loads.

| File | Map Jr. GL | MapLibre GL JS | Share |
|---|---:|---:|---:|
| Page script of `@map-jr/map-jr-gl` | 52.6 | 306.6 | 17.2% |
| Page script of `@map-jr/map-jr-gl/maplibre-compat` | 62.6 | 306.6 | 20.4% |
| Worker file | 89.6 | 156.6 | 57.2% |
| Page script and worker file of `@map-jr/map-jr-gl` | 142.3 | 463.2 | 30.7% |
| Page script and worker file of `@map-jr/map-jr-gl/maplibre-compat` | 152.2 | 463.2 | 32.8% |
| Hard line for the page script and the worker file | 154.4 | 463.2 | 33.3% |
| Server renderer | 86.2 |  |  |
<!-- sizes:end -->

- A usual map downloads the page script of its entry and the worker file. The [loading guide](loading.md#the-files-that-a-map-loads)
  says which other files a map loads and when.
- The server renderer is the file of `@map-jr/map-jr-gl/server`. A page in the browser does not load it.

The file `vue.js` of `@map-jr/map-jr-gl/vue` and what it imports up front are about 3.7 KB. The code of the map loads
when `MapJr` is mounted.

A server render of a city as SVG can be some hundred KB. Three overrides of the server render (no buildings, no
building outlines, no small roads) make a page of 245 KB into one of 115 KB. The export of the browser example in
[Server rendering](server-rendering.md#export-an-svg-in-the-browser) gives an SVG of 428 KB in 0.8 s in Chromium and
0.4 s in WebKit; Firefox and Safari on a device are not tested.

## Speed in browsers

<!-- speed:start -->
The workflow [Browsers](https://github.com/map-jr/map-jr-gl/tree/bench-results) runs the same page with both libraries after each change, next to MapLibre GL JS 6.20.0. These figures are from the run of 2026-11-29, for commit 35a8254. Map Jr. GL uses the worker renderer where the browser has it. The ratio is the number of Map Jr. GL divided by the number of MapLibre GL JS.

Load to idle, in milliseconds. A ratio below 1 means that Map Jr. GL is faster.

| System, browser | MapLibre GL JS | Map Jr. GL | Ratio |
|---|---:|---:|---:|
| macOS, Chromium | 1556 | 602 | 0.39 |
| macOS, WebKit | 2104 | 1068 | 0.51 |
| Linux, Firefox | 1144 | 604 | 0.53 |
| Linux, WebKit | 2706 | 887 | 0.33 |
| Windows, Chromium | 1026 | 705 | 0.69 |
| Windows, Firefox | 1184 | 851 | 0.72 |
| Windows, WebKit | 1713 | 1132 | 0.66 |

Frames per second while the map moves. A ratio above 1 means that Map Jr. GL is faster.

| System, browser | MapLibre GL JS | Map Jr. GL | Ratio |
|---|---:|---:|---:|
| macOS, Chromium | 29 | 18 | 0.63 |
| macOS, WebKit | 54 | 47 | 0.86 |
| Linux, Firefox | 17 | 48 | 2.79 |
| Linux, WebKit | 11 | 12 | 1.05 |
| Windows, Chromium | 25 | 18 | 0.72 |
| Windows, Firefox | 23 | 13 | 0.57 |
| Windows, WebKit | 13 | 11 | 0.87 |

Frames per second while a map with 10,000 markers moves. A ratio above 1 means that Map Jr. GL is faster.

| System, browser | MapLibre GL JS | Map Jr. GL | Ratio |
|---|---:|---:|---:|
| macOS, Chromium | 2 | 18 | 9.30 |
| macOS, WebKit | 2 | 54 | 33.79 |
| Linux, Firefox | 6 | 45 | 8.00 |
| Linux, WebKit | 2 | 16 | 7.90 |
| Windows, Chromium | 3 | 38 | 14.20 |
| Windows, Firefox | 5 | 28 | 5.35 |
| Windows, WebKit | 2 | 19 | 7.70 |
<!-- speed:end -->

Load to idle is the time from the start of the page until the map has drawn its first view completely. The
computers of the workflow are virtual machines, and those for Linux and Windows have no GPU: they draw WebGL in
software, which explains low frame rates such as those of Linux, Chromium. Use these tables to compare the two
libraries, not as the speed of a real device.

## Measure on your device

Open [the benchmark page](https://map-jr.org/bench/) in the browser that you
want to test. The page loads the same map with MapLibre GL JS and with each renderer of Map Jr. GL, and shows the
time to idle and the frames per second of each. It also shows the GPU that the browser reports.

## See also

- [Loading](loading.md) for the files that a map loads and how to preload them.
- [Browser support](browser-support.md) for the renderer that each browser uses.
