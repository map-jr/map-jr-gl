# Size and speed

This page gives the download size of each built file and the speed of Map Jr. GL next to MapLibre GL JS. The
figures on this page are the only place in the docs that states them.

## Download size

<!-- sizes:start -->
Sizes in KB, compressed with gzip, next to MapLibre GL JS 6.20.0. The page script of MapLibre GL JS includes its CSS. The page script of Map Jr. GL is the file of the entry and the files that it imports when it loads.

| File | Map Jr. GL | MapLibre GL JS | Share |
|---|---:|---:|---:|
| Page script of `@map-jr/map-jr-gl` | 55.1 | 306.6 | 18.0% |
| Page script of `@map-jr/map-jr-gl/maplibre-compat` | 64.2 | 306.6 | 20.9% |
| Worker file | 99.9 | 156.6 | 63.8% |
| Page script and worker file of `@map-jr/map-jr-gl` | 155.0 | 463.2 | 33.5% |
| Page script and worker file of `@map-jr/map-jr-gl/maplibre-compat` | 164.1 | 463.2 | 35.4% |
| Target for the page script and the worker file (a third of MapLibre GL JS) | 154.4 | 463.2 | 33.3% |
| Server renderer | 94.4 |  |  |
<!-- sizes:end -->

- A usual map downloads the page script of its entry and the worker file. The [loading guide](loading.md#the-files-that-a-map-loads)
  says which other files a map loads and when.
- The server renderer is the file of `@map-jr/map-jr-gl/server`. A page in the browser does not load it.

The file `vue.js` of `@map-jr/map-jr-gl/vue` and what it imports up front are about 3.9 KB. The code of the map loads
when `MapJr` is mounted.

A server render of a city as SVG can be some hundred KB. Three overrides of the server render (no buildings, no
building outlines, no small roads) make a page of 245 KB into one of 115 KB. The export of the browser example in
[Server rendering](server-rendering.md#export-an-svg-in-the-browser) gives an SVG of 428 KB in 0.8 s in Chromium and
0.4 s in WebKit; Firefox and Safari on a device are not tested.

The server render draws a [`hillshade` layer](../reference/server.md#hillshade) as one PNG image for each elevation
tile, embedded in the SVG as base64. The table gives the size of the image of one tile of 256 pixels of mountains (the
tile 12/758/1608 of the render tests of MapLibre GL JS, in the Grand Canyon), and the SVG of a view of 1024 by 768
pixels at zoom 11, whose 20 tiles all have that relief. `simplify` of the layer is the size of a shaded pixel in pixels
of the view.

| `simplify` | One tile, default colors | One tile, a highlight color that is not gray | A view, default colors | A view, a highlight color that is not gray |
|---|---:|---:|---:|---:|
| 1 | 65 KB | 101 KB | 1,706 KB | 2,635 KB |
| 2 (default) | 19 KB | 30 KB | 495 KB | 777 KB |
| 4 | 5 KB | 8 KB | 132 KB | 222 KB |

With the default `simplify` of 2, such a view is about 495 KB, or 777 KB with a highlight color that is not gray.
`simplify: 1` gives full detail at about 1.7 MB. The render of such a view takes 350 to 650 ms in Node.

## Speed in browsers

<!-- speed:start -->
The workflow [Browsers](https://github.com/map-jr/map-jr-gl/tree/bench-results) runs the same page with both libraries after each change, next to MapLibre GL JS 6.20.0. These figures are from the run of 2026-12-04, for commit 8d64c37. Map Jr. GL uses the worker renderer where the browser has it. The ratio is the number of Map Jr. GL divided by the number of MapLibre GL JS.

Load to idle, in milliseconds. A ratio below 1 means that Map Jr. GL is faster.

| System, browser | MapLibre GL JS | Map Jr. GL | Ratio |
|---|---:|---:|---:|
| macOS, Chromium | 1425 | 618 | 0.43 |
| macOS, WebKit | 1688 | 679 | 0.40 |
| Linux, Chromium | 840 | 481 | 0.57 |
| Linux, Firefox | 1035 | 480 | 0.46 |
| Linux, WebKit | 1480 | 589 | 0.40 |
| Windows, Chromium | 785 | 565 | 0.72 |
| Windows, Firefox | 1261 | 827 | 0.66 |
| Windows, WebKit | 1308 | 612 | 0.47 |

Frames per second while the map moves. A ratio above 1 means that Map Jr. GL is faster.

| System, browser | MapLibre GL JS | Map Jr. GL | Ratio |
|---|---:|---:|---:|
| macOS, Chromium | 34 | 30 | 0.89 |
| macOS, WebKit | 53 | 56 | 1.07 |
| Linux, Chromium | 6 | 6 | 1.05 |
| Linux, Firefox | 21 | 57 | 2.71 |
| Linux, WebKit | 14 | 14 | 1.04 |
| Windows, Chromium | 30 | 24 | 0.80 |
| Windows, Firefox | 22 | 15 | 0.68 |
| Windows, WebKit | 16 | 15 | 0.95 |

Frames per second while a map with 10,000 markers moves. A ratio above 1 means that Map Jr. GL is faster.

| System, browser | MapLibre GL JS | Map Jr. GL | Ratio |
|---|---:|---:|---:|
| macOS, Chromium | 2 | 18 | 10.55 |
| macOS, WebKit | 3 | 55 | 21.40 |
| Linux, Chromium | 2 | 7 | 3.32 |
| Linux, Firefox | 6 | 45 | 7.34 |
| Linux, WebKit | 2 | 24 | 10.03 |
| Windows, Chromium | 4 | 40 | 11.38 |
| Windows, Firefox | 5 | 29 | 6.14 |
| Windows, WebKit | 3 | 23 | 7.22 |
<!-- speed:end -->

Load to idle is the time from the start of the page until the map has drawn its first view completely. The
computers of the workflow are virtual machines, and those for Linux and Windows have no GPU: they draw WebGL in
software, which explains low frame rates such as those of Linux, Chromium. Use these tables to compare the two
libraries, not as the speed of a real device.

## Measure on your device

Open [the benchmark page](https://map-jr.org/bench/) in the browser that you
want to test. The page loads the same map with MapLibre GL JS and with each renderer of Map Jr. GL, and shows the
time to idle and the frames per second of each. It also shows the GPU that the browser reports.

> [!WARNING]
> Test on a phone over https. Safari on iOS 27 runs the JavaScript of a page without the JIT compiler when the page is not a secure context, such as a page served over plain http from the network address of your computer. Every browser on iOS uses WebKit, so this applies to all of them. On such a page a map draws fewer frames per second. The same page served over https draws at the speed of a normal page. See [Browser support](browser-support.md#a-page-over-plain-http-on-ios).

## See also

- [Loading](loading.md) for the files that a map loads and how to preload them.
- [Browser support](browser-support.md) for the renderer that each browser uses.
