# Browser support

This page says what a browser needs to show a map, which renderer each browser uses, and which browsers the tests
run in. It applies to both entries, `@map-jr/map-jr-gl` and `@map-jr/map-jr-gl/maplibre-compat`.

## What a browser needs

| Requirement | Without it |
|---|---|
| WebGL2 | `supported()` returns `false`, and the map shows "This browser cannot show the map." in its container. With a first view from the server, the message is a bar over it. |
| ES modules | The library does not load. The package has no CommonJS build and no build for a classic script. |
| ES2022 syntax | The built files do not parse. A bundler can compile them for an older browser. |

To show other content in a browser without WebGL2, call `supported()` before you create the map:

```js
import {createMap, supported} from '@map-jr/map-jr-gl';

// The page has <div id="map" style="height: 400px"></div>.
const container = document.getElementById('map');
if (supported()) {
  createMap(container, {
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    initialView: {center: [-74.0065, 40.7085], zoom: 13.6},
  });
} else {
  container.textContent =
    'This browser cannot show the map. The office is at 1 Center Street, NYC.';
}
```

`@map-jr/map-jr-gl/maplibre-compat` exports `supported()` too. See
[A browser without WebGL2](../reference/create-map.md#a-browser-without-webgl2) to change the text that the map shows.

## What each renderer needs

The worker renderer draws the map in a worker, and the main-thread renderer draws it on the page. The option
`renderer` selects one of them. Its default, `'auto'`, selects the worker renderer when the browser has what it needs.
[Loading](loading.md#change-where-and-how-the-map-loads-its-files) says where each entry sets the option.

| Feature | What it needs | Without it |
|---|---|---|
| Worker renderer | `transferControlToOffscreen` on a canvas, `OffscreenCanvas` on the page, and WebGL2 in a worker | The map draws on the main thread. |
| Main-thread renderer | WebGL2 on the page | The container shows "This browser cannot show the map." (a bar over the first view, when the page has one). |
| Tile workers | A page that is allowed to start workers | The map builds the tiles on the main thread and writes a warning. |
| Elevation tiles (3D terrain, hillshade, color-relief, contours) | `OffscreenCanvas` in a worker | The tile workers load one more file, `map-jr-gl-worker-webp.js`, which decodes PNG and lossless WebP. An elevation tile in another format gives an `error` event, and the map draws no heights from it. |
| CSS color names, such as `"red"` in a style or in the properties of a feature | `OffscreenCanvas` with a 2d context in a worker | The tile workers load one more file, `map-jr-gl-worker-colors.js`. The colors are the same. |

The map also changes to the main thread after it started when the worker renderer fails, for example when it loses
its WebGL context twice within 10 seconds. See [A lost WebGL context](../reference/events.md#a-lost-webgl-context) for each case.

To read the renderer that the map uses, read `map.state.get().renderer` in `@map-jr/map-jr-gl`, or `map.renderer` in
`@map-jr/map-jr-gl/maplibre-compat`. The state has the value once the map has loaded, and `undefined` before. The
compat `map.renderer` is `undefined` directly after `new Map()` returns, and has its value before the map loads.

```js
import {createMap} from '@map-jr/map-jr-gl';

// The page has <div id="map" style="height: 400px"></div>.
const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.0065, 40.7085], zoom: 13.6},
});
map.state.subscribe(
  state => state.renderer,
  renderer => console.log(renderer),
);
```

## Browsers that the tests run in

The tests run after each change in the builds of Chromium, Firefox and WebKit that Playwright ships, on virtual
machines. The machines for Linux and Windows draw WebGL in software. The
[results](https://github.com/map-jr/map-jr-gl/tree/bench-results) list each test. The table shows the renderer that
each browser uses there.

| System | Chromium | Firefox | WebKit |
|---|---|---|---|
| macOS | Worker renderer | Worker renderer | Worker renderer |
| Linux | Worker renderer | Worker renderer | Main-thread renderer |
| Windows | Worker renderer | Worker renderer | Main-thread renderer, because WebKit has no `OffscreenCanvas` there |

> [!NOTE]
> The WebKit of Playwright is not Safari.

## Browsers that no test covers

No regular test runs in these browsers. Their support is not known:

- Safari on macOS and iOS, a real iPhone or iPad, and Android in any browser;
- Safari before 16.4, which has no `OffscreenCanvas` in workers;
- a real GPU on Linux or Windows;
- the released builds of Chrome, Edge and Firefox.

To try a browser of this list, open [the benchmark page](https://map-jr.org/bench/) in it. The page shows the GPU that the browser reports, and loads the map with each renderer.

## A page over plain http on iOS

Every browser on iOS 27 runs the JavaScript of a page that is not a secure context without the JIT compiler. A page
that you open over plain http at the network address of your computer is such a page, and the map draws fewer frames
per second there than over https. To test on a phone, serve the page over https.

## See also

- [Loading](loading.md) for the option `renderer` and what happens when a worker cannot start.
- [Size and speed](size-and-speed.md) for the speed of each browser of the workflow.
- [Getting started](getting-started.md) to show a first map.
