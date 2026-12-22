# Size and speed

Compared with MapLibre GL JS, Map Jr. GL downloads less than half as much code and shows a map in about half the time. A
map with 10,000 markers also moves several times more smoothly.

## Download size

<!-- sizes:start -->
Sizes in KB, compressed with gzip, next to MapLibre GL JS 6.21.0. The page script of MapLibre GL JS includes its CSS.
The page script of Map Jr. GL is the file of the entry and the files that it imports when it loads.

| File | Map Jr. GL | MapLibre GL JS | Share |
|---|---:|---:|---:|
| Page script and worker file of `@map-jr/map-jr-gl` | 176.3 | 456.0 | 38.7% |
| Page script and worker file of `@map-jr/map-jr-gl/maplibre-compat` | 186.3 | 456.0 | 40.8% |
| Server renderer | 145.4 |  |  |
<!-- sizes:end -->

A page in the browser does not load the server renderer. The components for Vue, React and Svelte add less than 5 KB.

A few features load one more small file when a map uses them, such as 3D terrain, the globe and PMTiles.

## Speed in browsers

<!-- speed:start -->
The workflow [Browsers](https://github.com/map-jr/map-jr-gl/tree/bench-results) runs the same page with both libraries
after each change, next to MapLibre GL JS 6.21.0. These figures are from the run of 2026-12-13, for commit 55c5d4b. Map
Jr. GL uses the worker renderer where the browser has it. The ratio is the number of Map Jr. GL divided by the number of
MapLibre GL JS.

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

## What the numbers mean

Load to idle is the time until the map has drawn its first view completely. The tests run on virtual machines, and those
for Linux and Windows have no graphics card. Use these numbers to compare the two libraries, and not to predict the
speed on a real device.

## Measure on your device

Open the [benchmark page](https://map-jr.org/bench/) in the browser that you want to test, and select "Run all". The
page runs both libraries with the same maps, and shows the times and frames per second.
