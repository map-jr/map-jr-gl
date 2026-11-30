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
| Worker file | 90.6 | 156.6 | 57.8% |
| Page script and worker file of `@map-jr/map-jr-gl` | 143.3 | 463.2 | 30.9% |
| Page script and worker file of `@map-jr/map-jr-gl/maplibre-compat` | 153.2 | 463.2 | 33.1% |
| Hard line for the page script and the worker file | 154.4 | 463.2 | 33.3% |
| Server renderer | 87.2 |  |  |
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
The workflow [Browsers](https://github.com/map-jr/map-jr-gl/tree/bench-results) runs the same page with both libraries after each change, next to MapLibre GL JS 6.20.0. These figures are from the run of 2026-11-29, for commit 005f7af. Map Jr. GL uses the worker renderer where the browser has it. The ratio is the number of Map Jr. GL divided by the number of MapLibre GL JS.

Load to idle, in milliseconds. A ratio below 1 means that Map Jr. GL is faster.

| System, browser | MapLibre GL JS | Map Jr. GL | Ratio |
|---|---:|---:|---:|
| macOS, Chromium | 1307 | 793 | 0.61 |
| macOS, WebKit | 1435 | 694 | 0.48 |
| Linux, Chromium | 600 | 522 | 0.87 |
| Linux, Firefox | 1917 | 750 | 0.39 |
| Linux, WebKit | 1462 | 757 | 0.52 |
| Windows, Chromium | 702 | 609 | 0.87 |
| Windows, Firefox | 849 | 591 | 0.70 |
| Windows, WebKit | 1001 | 695 | 0.69 |

Frames per second while the map moves. A ratio above 1 means that Map Jr. GL is faster.

| System, browser | MapLibre GL JS | Map Jr. GL | Ratio |
|---|---:|---:|---:|
| macOS, Chromium | 28 | 24 | 0.86 |
| macOS, WebKit | 56 | 51 | 0.92 |
| Linux, Chromium | 8 | 8 | 0.95 |
| Linux, Firefox | 15 | 48 | 3.32 |
| Linux, WebKit | 14 | 13 | 0.97 |
| Windows, Chromium | 30 | 21 | 0.71 |
| Windows, Firefox | 28 | 20 | 0.69 |
| Windows, WebKit | 22 | 20 | 0.93 |

Frames per second while a map with 10,000 markers moves. A ratio above 1 means that Map Jr. GL is faster.

| System, browser | MapLibre GL JS | Map Jr. GL | Ratio |
|---|---:|---:|---:|
| macOS, Chromium | 2 | 18 | 11.25 |
| macOS, WebKit | 3 | 54 | 16.77 |
| Linux, Chromium | 3 | 12 | 3.94 |
| Linux, Firefox | 5 | 41 | 8.39 |
| Linux, WebKit | 2 | 23 | 9.76 |
| Windows, Chromium | 3 | 38 | 12.66 |
| Windows, Firefox | 7 | 36 | 5.35 |
| Windows, WebKit | 4 | 33 | 7.76 |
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
