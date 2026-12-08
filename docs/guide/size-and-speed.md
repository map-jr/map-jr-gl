# Size and speed

This page gives the download size of each built file and the speed of Map Jr. GL next to MapLibre GL JS. The
figures on this page are the only place in the docs that states them.

## Download size

<!-- sizes:start -->
Sizes in KB, compressed with gzip, next to MapLibre GL JS 6.20.0. The page script of MapLibre GL JS includes its CSS. The page script of Map Jr. GL is the file of the entry and the files that it imports when it loads.

| File | Map Jr. GL | MapLibre GL JS | Share |
|---|---:|---:|---:|
| Page script of `@map-jr/map-jr-gl` | 57.1 | 306.6 | 18.6% |
| Page script of `@map-jr/map-jr-gl/maplibre-compat` | 66.9 | 306.6 | 21.8% |
| Worker file | 104.6 | 156.6 | 66.8% |
| Page script and worker file of `@map-jr/map-jr-gl` | 161.6 | 463.2 | 34.9% |
| Page script and worker file of `@map-jr/map-jr-gl/maplibre-compat` | 171.5 | 463.2 | 37.0% |
| Target for the page script and the worker file (a third of MapLibre GL JS) | 154.4 | 463.2 | 33.3% |
| Server renderer | 135.2 |  |  |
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

 Three overrides of the server render (no buildings, no
building outlines, no small roads) make a page of 245 KB into one of 115 KB. The export of the browser example in
[Server rendering](server-rendering.md#export-an-svg-in-the-browser) gives an SVG of 428 KB in 0.8 s in Chromium and
0.4 s in WebKit; Firefox and Safari on a device are not tested.

The server render draws a [`hillshade` layer](../reference/server.md#hillshade) as one PNG image for each elevation
tile in a flat view, and as one PNG image of the view with `pitch`, with 3D terrain and on the globe, embedded in the
SVG as base64. `simplify` of the layer is the size of a shaded pixel in pixels of the view. It is
1 by default in `renderToSVG` and `renderToImage`, and 3 in `renderFirstView`, whose bytes are in the page.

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
The workflow [Browsers](https://github.com/map-jr/map-jr-gl/tree/bench-results) runs the same page with both libraries after each change, next to MapLibre GL JS 6.20.0. These figures are from the run of 2026-12-08, for commit 9a82370. Map Jr. GL uses the worker renderer where the browser has it. The ratio is the number of Map Jr. GL divided by the number of MapLibre GL JS.

Load to idle, in milliseconds. A ratio below 1 means that Map Jr. GL is faster.

| System, browser | MapLibre GL JS | Map Jr. GL | Ratio |
|---|---:|---:|---:|
| macOS, Chromium | 894 | 276 | 0.31 |
| macOS, WebKit | 1925 | 764 | 0.40 |
| Linux, Chromium | 678 | 384 | 0.57 |
| Linux, Firefox | 1889 | 558 | 0.30 |
| Linux, WebKit | 1264 | 414 | 0.33 |
| Windows, Chromium | 940 | 540 | 0.57 |
| Windows, Firefox | 1522 | 1041 | 0.68 |
| Windows, WebKit | 1635 | 832 | 0.51 |

Frames per second while the map moves. A ratio above 1 means that Map Jr. GL is faster.

| System, browser | MapLibre GL JS | Map Jr. GL | Ratio |
|---|---:|---:|---:|
| macOS, Chromium | 25 | 17 | 0.68 |
| macOS, WebKit | 47 | 54 | 1.14 |
| Linux, Chromium | 8 | 10 | 1.14 |
| Linux, Firefox | 14 | 57 | 4.13 |
| Linux, WebKit | 16 | 16 | 0.99 |
| Windows, Chromium | 24 | 19 | 0.76 |
| Windows, Firefox | 18 | 7 | 0.40 |
| Windows, WebKit | 12 | 8 | 0.66 |

Frames per second while a map with 10,000 markers moves. A ratio above 1 means that Map Jr. GL is faster.

| System, browser | MapLibre GL JS | Map Jr. GL | Ratio |
|---|---:|---:|---:|
| macOS, Chromium | 6 | 16 | 2.72 |
| macOS, WebKit | 3 | 53 | 18.61 |
| Linux, Chromium | 2 | 10 | 4.18 |
| Linux, Firefox | 5 | 45 | 8.93 |
| Linux, WebKit | 3 | 28 | 9.25 |
| Windows, Chromium | 3 | 40 | 14.82 |
| Windows, Firefox | 5 | 25 | 4.99 |
| Windows, WebKit | 2 | 20 | 8.10 |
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
