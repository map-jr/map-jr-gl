# Map Jr. GL

Map Jr. GL is a small, fast WebGL map library that reads MapLibre styles. It has components for Vue and React, an action
for Svelte, and a compat entry that can replace MapLibre GL JS in an existing app.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/map-jr/map-jr-gl/main/docs/images/lead-dark.jpg">
  <img src="https://raw.githubusercontent.com/map-jr/map-jr-gl/main/docs/images/lead-light.jpg" alt="A street map of downtown Los Angeles with road shields, zoom and compass buttons, a scale and an attribution">
</picture>

[Docs](https://map-jr.org/) · [Playground](https://map-jr.org/play) · [Changelog](CHANGELOG.md)

## Get started

```bash
npm install @map-jr/map-jr-gl
```

```html
<div id="map" style="height: 400px"></div>
<script type="module">
  import {createMap} from '@map-jr/map-jr-gl';
  import {navigation, scale} from '@map-jr/map-jr-gl/controls';

  const map = createMap('map', {
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    initialView: {center: [-74.0065, 40.7085], zoom: 13.6},
    controls: [navigation(), scale()],
  });
</script>
```

The library adds its own styles, so there is no CSS file to import. To change the map later, pass the fields that change to
`map.patch`.

| You use | Start here |
|---|---|
| JavaScript or TypeScript | [Getting started](docs/guide/getting-started.md) |
| Vue or Nuxt | [Vue](docs/reference/vue.md), [Nuxt](docs/reference/nuxt.md) |
| React | [React](docs/reference/react.md) |
| Svelte | [Svelte](docs/reference/svelte.md) |
| Plain HTML, a CMS, or another framework | [`<map-jr>`](docs/reference/element.md) |
| MapLibre GL JS already | [Change the import](docs/migrate/from-maplibre.md) |

## Why use it

- **It is small.** A page downloads about 40% of what MapLibre GL JS needs. [Status](#status) has the size of each entry.
- **It keeps your page responsive.** The map draws in a worker, so your page can do other work while the map moves.
- **It handles many markers.** A symbol layer can draw
  [100,000 markers](docs/guide/markers-and-popups.md#keep-many-markers-fast) from one SVG image.
- **It includes terrain.** You do not need a plugin for 3D terrain, hillshade, contour lines or elevation queries.
- **It renders on a server.** Node.js and Cloudflare Workers can render the first view as
  [SVG or an image](docs/guide/server-rendering.md), without a browser.
- **It searches the source data.** [`querySource`](docs/recipes/query.md) finds features that no style layer draws.
- **It works with MapLibre plugins.** mapbox-gl-draw, terra-draw and others run without changes.
  [Plugins and frameworks](docs/ecosystem.md) lists the ones that were run.

The library is new. Read [what is not available](docs/reference/maplibre-differences.md#what-is-not-available) before
you use it in production.

## Status

<!-- status:start -->
These figures are written by `pnpm status`. They compare this library with MapLibre GL JS 6.21.0. The file [docs/status.json](docs/status.json) has the same figures.

Unit tests: 1648 pass and 0 fail.

Sizes, in KB (gzip). The page script of MapLibre GL JS includes its CSS. The page script of this library is the file of the entry and the files that it imports when it loads.

| File | Map Jr. GL | MapLibre GL JS | Share |
|---|---:|---:|---:|
| Page script and worker file of `@map-jr/map-jr-gl` | 176.3 | 456.0 | 38.7% |
| Page script and worker file of `@map-jr/map-jr-gl/maplibre-compat` | 186.3 | 456.0 | 40.8% |
| Server renderer | 145.4 |  |  |

Compatibility with MapLibre GL JS, tested with the entry `@map-jr/map-jr-gl/maplibre-compat`:

| Area | Map Jr. GL | MapLibre GL JS | Map Jr. GL / MapLibre GL JS | Details |
|---|---:|---:|---:|---|
| MapLibre expression tests | 582 of 583 | 582 of 583 | 100.0% | [Tests against MapLibre GL JS](docs/development.md#tests-against-maplibre-gl-js) |
| Methods of the MapLibre `Map` class | 139 of 139 | — | 100.0% | [Map methods](docs/reference/maplibre-differences.md#map-methods) |
| Properties of the MapLibre style specification | 242 of 247 | 233 of 247 | 100.0%, 10 more than MapLibre GL JS | [Tests against MapLibre GL JS](docs/development.md#tests-against-maplibre-gl-js) |
| MapLibre plugins, run in a browser | 27 of 29 | — | 93.1% | [Plugins that were run](docs/ecosystem.md#plugins-that-were-run) |
| Plugins and frameworks, read from npm | 65 of 69 | — | 94.2% | [Each package](docs/ecosystem.md#each-package) |
| Example pages of the MapLibre documentation | 138 of 142 | — | 97.2% | [Example pages](docs/ecosystem.md#the-example-pages-of-maplibre-gl-js) |
| MapLibre render tests, the same | 1671 of 1758 | 1758 of 1758 | 95.1% | [Render tests](docs/development.md#render-tests) |
| MapLibre render tests, the same or near | 1755 of 1758 | 1758 of 1758 | 99.8% | [Render tests](docs/development.md#render-tests) |
| Server render compared with the map | 982 of 1189 | — | 82.6% | [Server render compared with the map](docs/reference/server.md#server-render-compared-with-the-map) |

The column "Map Jr. GL / MapLibre GL JS" is the part of the items that MapLibre GL JS passes that this library also passes, and the text "N more" counts the items that this library passes and MapLibre GL JS does not. Where MapLibre GL JS has no figure, the list is measured against MapLibre GL JS already, and the column shows the share of all items. The scripts compute each figure; the style specification count follows `sdk-support` of the specification, with the exceptions that `test/conformance/spec.mjs` lists.

Map Jr. GL also reads 10 properties that MapLibre GL JS does not support: fill-layer-blend, fill-rounded-corner-distance, line-layer-blend, fill-extrusion-roof-shape, fill-extrusion-roof-direction, fill-extrusion-roof-color, fill-extrusion-roof-height, raster-layer-blend, font-faces, sparse.

MapLibre render tests, the same or near: 3 differ on purpose; MapLibre GL JS itself differs from the expected image in 3 tests where this library draws what the test means.

An expression test that expects a compile error passes when the development build gives the error of MapLibre GL JS. The production build does not check expressions.
<!-- status:end -->

## Speed

<!-- speed:start -->
Measured by the workflow [Browsers](https://github.com/map-jr/map-jr-gl/tree/bench-results) on 2026-12-13 (commit 55c5d4b), next to MapLibre GL JS 6.21.0. Map Jr. GL uses the worker renderer where the browser has it. The ratio is the number of Map Jr. GL divided by the number of MapLibre GL JS.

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

The tests run on virtual machines, and those for Linux and Windows have no GPU. Use the ratios to compare the two
libraries, and not the numbers as the speed of a real device. To measure your own device, open the
[benchmark page](https://map-jr.org/bench/).

## How this project is made

Map Jr. GL is a project of Sam Margulies and whatismyelevation.com. An AI coding assistant wrote almost all the code of
this project ("vibe coding"). A person gave the directions and reviewed the results. Nobody reviewed every line of the
code. Run your own tests before you use the library for important work.

To build it yourself, see [Development](docs/development.md). To help, see [Contributing](CONTRIBUTING.md) and the
[open issues](https://github.com/map-jr/map-jr-gl/issues). To report a vulnerability, see [Security](SECURITY.md).

## License

[MIT](LICENSE). The library follows [MapLibre GL JS](https://github.com/maplibre/maplibre-gl-js) (BSD-3-Clause) and
contains none of its files. [Acknowledgements](ACKNOWLEDGEMENTS.md) lists every project that it uses or follows, and
[THIRD-PARTY-LICENSES.md](THIRD-PARTY-LICENSES.md) has their licenses.
