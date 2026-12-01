# Size and speed

This page gives the download size of each built file and the speed of Map Jr. GL next to MapLibre GL JS. The
figures on this page are the only place in the docs that states them.

## Download size

<!-- sizes:start -->
Sizes in KB, compressed with gzip, next to MapLibre GL JS 6.20.0. The page script of MapLibre GL JS includes its CSS. The page script of Map Jr. GL is the file of the entry and the files that it imports when it loads.

| File | Map Jr. GL | MapLibre GL JS | Share |
|---|---:|---:|---:|
| Page script of `@map-jr/map-jr-gl` | 53.7 | 306.6 | 17.5% |
| Page script of `@map-jr/map-jr-gl/maplibre-compat` | 63.9 | 306.6 | 20.8% |
| Worker file | 92.5 | 156.6 | 59.0% |
| Page script and worker file of `@map-jr/map-jr-gl` | 146.2 | 463.2 | 31.6% |
| Page script and worker file of `@map-jr/map-jr-gl/maplibre-compat` | 156.4 | 463.2 | 33.8% |
| Hard line for the page script and the worker file | 154.4 | 463.2 | 33.3% |
| Server renderer | 89.1 |  |  |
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
The workflow [Browsers](https://github.com/map-jr/map-jr-gl/tree/bench-results) runs the same page with both libraries after each change, next to MapLibre GL JS 6.20.0. These figures are from the run of 2026-12-01, for commit bae3bbe. Map Jr. GL uses the worker renderer where the browser has it. The ratio is the number of Map Jr. GL divided by the number of MapLibre GL JS.

Load to idle, in milliseconds. A ratio below 1 means that Map Jr. GL is faster.

| System, browser | MapLibre GL JS | Map Jr. GL | Ratio |
|---|---:|---:|---:|
| macOS, Chromium | 1392 | 647 | 0.47 |
| Linux, Chromium | 910 | 744 | 0.82 |
| Linux, Firefox | 1868 | 872 | 0.47 |
| Linux, WebKit | 1237 | 650 | 0.53 |
| Windows, Chromium | 1220 | 990 | 0.81 |
| Windows, Firefox | 1539 | 1099 | 0.71 |
| Windows, WebKit | 1366 | 876 | 0.64 |

Frames per second while the map moves. A ratio above 1 means that Map Jr. GL is faster.

| System, browser | MapLibre GL JS | Map Jr. GL | Ratio |
|---|---:|---:|---:|
| macOS, Chromium | 32 | 26 | 0.80 |
| Linux, Chromium | 6 | 4 | 0.73 |
| Linux, Firefox | 14 | 61 | 4.25 |
| Linux, WebKit | 17 | 16 | 0.96 |
| Windows, Chromium | 20 | 16 | 0.80 |
| Windows, Firefox | 18 | 11 | 0.61 |
| Windows, WebKit | 16 | 15 | 0.94 |

Frames per second while a map with 10,000 markers moves. A ratio above 1 means that Map Jr. GL is faster.

| System, browser | MapLibre GL JS | Map Jr. GL | Ratio |
|---|---:|---:|---:|
| macOS, Chromium | 2 | 17 | 8.95 |
| Linux, Chromium | 2 | 7 | 3.76 |
| Linux, Firefox | 5 | 42 | 8.13 |
| Linux, WebKit | 3 | 26 | 8.75 |
| Windows, Chromium | 2 | 34 | 20.74 |
| Windows, Firefox | 4 | 23 | 5.80 |
| Windows, WebKit | 3 | 22 | 7.01 |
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
