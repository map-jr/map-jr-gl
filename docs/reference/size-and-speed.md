# Size and speed

Compared with MapLibre GL JS, Map Jr. GL downloads less than half as much code. With popups or HTML markers, it
downloads about 80% as much. It shows a map in less than half the time. A map with 10,000 markers in a layer moves
several times more smoothly.

## Download size

<!-- sizes:start -->
Sizes in KB, compressed with gzip, next to MapLibre GL JS 6.23.1. The page script of MapLibre GL JS includes its CSS. The page script of Map Jr. GL is the file of the entry and the files that it imports when it loads.

| File | Map Jr. GL | MapLibre GL JS | Share |
|---|---:|---:|---:|
| Page script and worker file of `@map-jr/map-jr-gl` | 187.0 | 417.6 | 44.8% |
| Page script and worker file of `@map-jr/map-jr-gl/maplibre-compat` | 196.8 | 417.6 | 47.1% |
| Server renderer | 155.8 |  |  |
<!-- sizes:end -->

The components for Vue, React and Svelte add less than 5 KB. A few features load one more small file, such as 3D
terrain, the globe and PMTiles.

A popup, or a marker that is an HTML element, adds about 130 KB, because the map then draws on the main thread.
[`renderer: 'worker'`](description.md#renderer) avoids this.

## Speed in browsers

<!-- speed:start -->
The workflow [Browsers](https://github.com/map-jr/map-jr-gl/tree/bench-results) runs the same page with Map Jr. GL and MapLibre GL JS 6.23.1. The machines are virtual Macs that use the GPU of an Apple M1. These figures are from the run of 2026-12-25, for commit 8f1cdbf. Map Jr. GL uses the worker renderer where the browser has it. The ratio is the number of Map Jr. GL divided by the number of MapLibre GL JS.

Load to idle, in milliseconds. A ratio below 1 means that Map Jr. GL is faster.

| System, browser | MapLibre GL JS | Map Jr. GL | Ratio |
|---|---:|---:|---:|
| macOS, Chromium | 2057 | 633 | 0.31 |
| macOS, WebKit | 1403 | 670 | 0.48 |

Frames per second while the map moves. A ratio above 1 means that Map Jr. GL is faster.

| System, browser | MapLibre GL JS | Map Jr. GL | Ratio |
|---|---:|---:|---:|
| macOS, Chromium | 23 | 43 | 1.86 |
| macOS, WebKit | 58 | 55 | 0.95 |

Frames per second while a map with 10,000 markers moves. A ratio above 1 means that Map Jr. GL is faster.

| System, browser | MapLibre GL JS | Map Jr. GL | Ratio |
|---|---:|---:|---:|
| macOS, Chromium | 2 | 16 | 6.88 |
| macOS, WebKit | 5 | 55 | 12.10 |
<!-- speed:end -->

## What the numbers mean

Load to idle is the time until the map has drawn its first view completely. Each figure comes from one run on a virtual
machine, so it does not predict the speed on a real device.

## Measure on your device

Open the [benchmark page](https://map-jr.org/bench/) in the browser that you want to test, and select "Run all".
