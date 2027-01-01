# Size and speed

Compared with MapLibre GL JS, Map Jr. GL downloads about half as much code. With popups or HTML markers, it
downloads about 80% as much. It shows a map in less than half the time. A map with 10,000 markers in a layer moves
several times more smoothly.

## Download size

<!-- sizes:start -->
Sizes in KB, compressed with gzip, next to MapLibre GL JS 6.23.1. The page script of MapLibre GL JS includes its CSS. The page script of Map Jr. GL is the file of the entry and the files that it imports when it loads.

| File | Map Jr. GL | MapLibre GL JS | Share |
|---|---:|---:|---:|
| Page script and worker file of `@map-jr/map-jr-gl` | 198.4 | 417.6 | 47.5% |
| Page script and worker file of `@map-jr/map-jr-gl/maplibre-compat` | 212.0 | 417.6 | 50.8% |
| Server renderer | 172.3 |  |  |
<!-- sizes:end -->

The components for Vue, React and Svelte add less than 6 KB. A few features load one more small file, such as 3D
terrain, the globe and PMTiles.

A popup, or a marker that is an HTML element, adds about 130 KB, because the map then draws on the main thread.
[`renderer: 'worker'`](description.md#renderer) avoids this.

## Speed in browsers

<!-- speed:start -->
The workflow [Browsers](https://github.com/map-jr/map-jr-gl/tree/bench-results) runs the same page with Map Jr. GL and MapLibre GL JS 6.23.1. The machines are virtual Macs with the GPU of an Apple M1. Each figure is the median of 10 runs from 2026-12-30 to 2027-01-01, the newest for commit 2811152. Map Jr. GL uses the worker renderer where the browser has it. The ratio is Map Jr. GL divided by MapLibre GL JS.

Load to idle, in milliseconds. A ratio below 1 means that Map Jr. GL is faster.

| System, browser | MapLibre GL JS | Map Jr. GL | Ratio |
|---|---:|---:|---:|
| macOS, Chromium | 1915 | 670 | 0.35 |
| macOS, WebKit | 1839 | 754 | 0.41 |

Frames per second while the map moves. A ratio above 1 means that Map Jr. GL is faster.

| System, browser | MapLibre GL JS | Map Jr. GL | Ratio |
|---|---:|---:|---:|
| macOS, Chromium | 24 | 24 | 1.01 |
| macOS, WebKit | 56 | 54 | 0.97 |

Frames per second while a map with 10,000 markers moves. A ratio above 1 means that Map Jr. GL is faster.

| System, browser | MapLibre GL JS | Map Jr. GL | Ratio |
|---|---:|---:|---:|
| macOS, Chromium | 3 | 18 | 6.67 |
| macOS, WebKit | 4 | 53 | 11.78 |
<!-- speed:end -->

## What the numbers mean

Load to idle is the time until the map has drawn its first view completely. Each figure comes from one run on a virtual
machine, so it does not predict the speed on a real device.

## Measure on your device

Open the [benchmark page](https://map-jr.org/bench/) in the browser that you want to test, and select "Run all".
