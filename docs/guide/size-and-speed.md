# Size and speed

This page gives the download size of each built file and the speed of Map Jr. GL next to MapLibre GL JS.

## Download size

<!-- sizes:start -->
Sizes in KB, compressed with gzip, next to MapLibre GL JS 6.21.0. The page script of MapLibre GL JS includes its CSS. The page script of Map Jr. GL is the file of the entry and the files that it imports when it loads.

| File | Map Jr. GL | MapLibre GL JS | Share |
|---|---:|---:|---:|
| Page script and worker file of `@map-jr/map-jr-gl` | 176.3 | 456.0 | 38.7% |
| Page script and worker file of `@map-jr/map-jr-gl/maplibre-compat` | 186.3 | 456.0 | 40.8% |
| Server renderer | 145.4 |  |  |
<!-- sizes:end -->

- A usual map downloads the page script of its entry and the worker file. The [loading guide](loading.md#the-files-that-a-map-loads)
  says which other files a map loads and when.
- The server renderer is the file of `@map-jr/map-jr-gl/server`. A page in the browser does not load it.

The file `vue.js` of `@map-jr/map-jr-gl/vue` and what it imports up front are about 3.9 KB. The code of the map loads
when `MapJr` is mounted.

A server render of a city as SVG can be some hundred KB. `renderFirstView` draws fills and lines with coarser defaults
of `simplify` and `minSize` than `renderToSVG` (see [`overrides`](../reference/server.md#overrides)). On OpenFreeMap
Liberty at 1024 by 768 pixels, they make the first view smaller after gzip as follows:

| View | Before | With the defaults of `renderFirstView` |
|---|---|---|
| Innsbruck, zoom 10 | 189 KB | 120 KB (−36%) |
| Paris, zoom 13 | 291 KB | 214 KB (−27%) |
| Germany, zoom 5 | 345 KB | 193 KB (−44%) |

Three overrides of the server render (no buildings, no building outlines, no small roads) make a page of 245 KB into
one of 115 KB. The export of the browser example in
[Server rendering](server-rendering.md#export-an-svg-in-the-browser) gives an SVG of 428 KB in 0.8 s in Chromium and
0.4 s in WebKit; Firefox and Safari on a device are not tested.

The server render embeds a [`hillshade` layer](../reference/server.md#hillshade-and-color-relief) in the SVG as PNG images.
`simplify` of the layer is the size of a shaded pixel in pixels of the view. It is 1 by default in `renderToSVG` and
`renderToImage`, and 3 in `renderFirstView`, whose bytes are in the page.

The table gives the sizes for a view of 1024 by 768 pixels of Innsbruck at zoom 10 (center [11.4, 47.25]):
the style Liberty of OpenFreeMap with a `hillshade` layer of the terrain tiles of `demotiles.maplibre.org`, with
`hillshade-shadow-color: '#473B24'`. The view has 20 elevation tiles.

| `simplify` | The hillshade images | The SVG of `renderToSVG` |
|---|---:|---:|
| 1 (default of `renderToSVG` and `renderToImage`) | 2,488 KB | 3,117 KB |
| 2 | 722 KB | 1,350 KB |
| 3 (default of `renderFirstView`) | 351 KB | 980 KB |
| 4 | 206 KB | 834 KB |

`simplify: 1` gives the full detail of the elevation tiles.

## Speed in browsers

<!-- speed:start -->
The workflow [Browsers](https://github.com/map-jr/map-jr-gl/tree/bench-results) runs the same page with both libraries after each change, next to MapLibre GL JS 6.21.0. These figures are from the run of 2026-12-13, for commit 55c5d4b. Map Jr. GL uses the worker renderer where the browser has it. The ratio is the number of Map Jr. GL divided by the number of MapLibre GL JS.

Load to idle, in milliseconds. A ratio below 1 means that Map Jr. GL is faster.

| System, browser | MapLibre GL JS | Map Jr. GL | Ratio |
|---|---:|---:|---:|
| macOS, Chromium | 1009 | 231 | 0.23 |
| macOS, WebKit | 1620 | 615 | 0.38 |
| Linux, Chromium | 576 | 310 | 0.54 |
| Linux, Firefox | 846 | 361 | 0.43 |
| Linux, WebKit | 2272 | 634 | 0.28 |
| Windows, Chromium | 969 | 557 | 0.57 |
| Windows, Firefox | 1369 | 862 | 0.63 |
| Windows, WebKit | 1200 | 608 | 0.51 |

Frames per second while the map moves. A ratio above 1 means that Map Jr. GL is faster.

| System, browser | MapLibre GL JS | Map Jr. GL | Ratio |
|---|---:|---:|---:|
| macOS, Chromium | 29 | 32 | 1.10 |
| macOS, WebKit | 55 | 55 | 1.01 |
| Linux, Chromium | 10 | 10 | 0.98 |
| Linux, Firefox | 25 | 55 | 2.24 |
| Linux, WebKit | 12 | 12 | 0.98 |
| Windows, Chromium | 23 | 15 | 0.68 |
| Windows, Firefox | 18 | 11 | 0.60 |
| Windows, WebKit | 16 | 16 | 1.02 |

Frames per second while a map with 10,000 markers moves. A ratio above 1 means that Map Jr. GL is faster.

| System, browser | MapLibre GL JS | Map Jr. GL | Ratio |
|---|---:|---:|---:|
| macOS, Chromium | 6 | 23 | 3.88 |
| macOS, WebKit | 3 | 53 | 18.50 |
| Linux, Chromium | 3 | 13 | 4.06 |
| Linux, Firefox | 7 | 28 | 3.80 |
| Linux, WebKit | 2 | 20 | 8.59 |
| Windows, Chromium | 3 | 36 | 13.70 |
| Windows, Firefox | 5 | 27 | 5.17 |
| Windows, WebKit | 4 | 27 | 7.03 |
<!-- speed:end -->

Load to idle is the time from the start of the page until the map has drawn its first view completely. The
computers of the workflow are virtual machines, and those for Linux and Windows have no GPU: they draw WebGL in
software. Use these tables to compare the two
libraries, not as the speed of a real device.

## Measure on your device

Open [the benchmark page](https://map-jr.org/bench/) in the browser that you
want to test. The page loads the same map with MapLibre GL JS and with each renderer of Map Jr. GL, and shows the
time to idle and the frames per second of each. It also shows the GPU that the browser reports.

> [!WARNING]
> Test on a phone over https. On iOS, a page over plain http draws fewer frames per second: see
> [Browser support](browser-support.md#a-page-over-plain-http-on-ios).

## See also

- [Loading](loading.md) for the files that a map loads and how to preload them.
- [Browser support](browser-support.md) for the renderer that each browser uses.
