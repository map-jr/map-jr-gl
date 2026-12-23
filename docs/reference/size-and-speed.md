# Size and speed

Compared with MapLibre GL JS, Map Jr. GL downloads less than half as much code and shows a map in less than half the
time. A map with 10,000 markers also moves several times more smoothly.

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
The workflow [Browsers](https://github.com/map-jr/map-jr-gl/tree/bench-results) runs the same page with Map Jr. GL and
MapLibre GL JS 6.21.0. The machines are virtual Macs that use the GPU of an Apple M1. These figures are from the run of
2026-12-23, for commit ab66600. Map Jr. GL uses the worker renderer where the browser has it. The ratio is the number of
Map Jr. GL divided by the number of MapLibre GL JS.

Load to idle, in milliseconds. A ratio below 1 means that Map Jr. GL is faster.

| System, browser | MapLibre GL JS | Map Jr. GL | Ratio |
|---|---:|---:|---:|
| macOS, Chromium | 2262 | 673 | 0.30 |
| macOS, WebKit | 3028 | 736 | 0.24 |

Frames per second while the map moves. A ratio above 1 means that Map Jr. GL is faster.

| System, browser | MapLibre GL JS | Map Jr. GL | Ratio |
|---|---:|---:|---:|
| macOS, Chromium | 19 | 16 | 0.84 |
| macOS, WebKit | 50 | 56 | 1.13 |

Frames per second while a map with 10,000 markers moves. A ratio above 1 means that Map Jr. GL is faster.

| System, browser | MapLibre GL JS | Map Jr. GL | Ratio |
|---|---:|---:|---:|
| macOS, Chromium | 3 | 26 | 8.38 |
| macOS, WebKit | 3 | 53 | 16.63 |
<!-- speed:end -->

## What the numbers mean

Load to idle is the time until the map has drawn its first view completely. Each figure comes from one run on a virtual
machine. Use these numbers to compare the two libraries, and not to predict the speed on a real device.

## Measure on your device

Open the [benchmark page](https://map-jr.org/bench/) in the browser that you want to test, and select "Run all". The
page runs both libraries with the same maps, and shows the times and frames per second.
