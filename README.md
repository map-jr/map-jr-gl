# Map Jr. GL

Map Jr. GL is a JavaScript library for interactive maps. It supports MapLibre styles, and it shows a map in about half
the time of MapLibre GL JS. The map draws in the background, so the rest of your page stays responsive.

You describe the map in JavaScript, Vue, React or Svelte, and you change the map by changing the description. To move an
app from MapLibre GL JS, you change the import, and most of your code stays as it is.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/map-jr/map-jr-gl/main/docs/images/lead-dark.jpg">
  <img src="https://raw.githubusercontent.com/map-jr/map-jr-gl/main/docs/images/lead-light.jpg" alt="A street map of downtown Los Angeles with road shields, zoom and compass buttons, a scale and an attribution">
</picture>

[Docs](https://map-jr.org/guide/getting-started) · [Examples](https://map-jr.org/examples) ·
[Playground](https://map-jr.org/play) · [Styles](https://map-jr.org/styles) · [Changelog](CHANGELOG.md)

## Show a map with your data

```bash
npm install @map-jr/map-jr-gl
```

This code shows a map of a city, with a red circle at the position of an office:

```js
// Needs <div id="map" style="height: 400px"></div> on the page.
import {createMap} from '@map-jr/map-jr-gl';

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.0065, 40.7085], zoom: 13.6},
  data: {office: {type: 'Point', coordinates: [-74.0131, 40.7053]}},
  layers: [
    {
      id: 'office',
      type: 'circle',
      source: 'office',
      paint: {'circle-radius': 8, 'circle-color': '#d6453d'},
    },
  ],
});
```

The library adds its own CSS, so there is no style sheet to import. To change the map later, pass the fields that change
to `patch`. This code moves the circle to another office:

```js
map.patch({
  data: {office: {type: 'Point', coordinates: [-74.006, 40.7128]}},
});
```

See the [quick start](docs/guide/getting-started.md) to move the map, and to load the library from a CDN.

## Use a framework

In Vue and React, the map is a component, and the same fields are its props. When a prop such as `data` or `layers`
changes, the map updates to match. This is a map in Vue:

```vue
<script setup>
import {MapJr} from '@map-jr/map-jr-gl/vue';
</script>

<template>
  <div style="height: 400px">
    <MapJr
      map-style="https://styles.map-jr.org/1/elevation-zero.json"
      :initial-view="{center: [-74.0065, 40.7085], zoom: 13.6}"
    />
  </div>
</template>
```

There is a guide for each framework, and for the HTML element:

- [Vue and Nuxt](docs/guide/vue.md)
- [React and Next.js](docs/guide/react.md)
- [Svelte](docs/guide/svelte.md)
- [HTML element](docs/guide/html.md), for a page without a framework or the content of a CMS

## Move an app from MapLibre GL JS

The MapLibre compat entry uses the same API as MapLibre GL JS. Change the import and remove the CSS file:

```diff
-import {Map, Marker} from 'maplibre-gl';
-import 'maplibre-gl/dist/maplibre-gl.css';
+import {Map, Marker} from '@map-jr/map-jr-gl/maplibre-compat';
```

A few methods work in another way, so some calls also need a change. See
[Move from MapLibre GL JS](docs/migrate/from-maplibre.md) to find these calls. Plugins such as mapbox-gl-draw and
terra-draw also work. See [Wrappers and plugins](docs/migrate/wrappers.md) to find the plugins that were tested.

## What you can build

- One layer can draw [50,000 markers](docs/examples/many-markers.md) from one SVG image, and each marker takes its color
  from your data.
- A bus or a delivery can [move smoothly](docs/guide/animation.md) from one position to the next, and the camera can
  follow it. The MapLibre compat entry does not have this feature.
- Your code can [find the features at a position](docs/guide/clicks-and-queries.md) on the map. It can also read map
  data in Node.js, without a map.
- The map can show [mountains in 3D, shaded hills and contour lines](docs/guide/terrain.md), all from the same elevation
  data.
- The map can show the world as a [globe with stars around it](docs/guide/globe.md).
- Your server can [draw the first view](docs/guide/server-rendering.md) as an image, so the user sees the map while the
  page loads. The server can also create images for emails.
- One style can have colors for [light mode and dark mode](docs/guide/color-scheme.md), and the map can follow the
  setting of the user.

## Size and speed

<!-- status:start -->
|  | Map Jr. GL | MapLibre GL JS 6.21.0 |
|---|---:|---:|
| Download with `createMap` | 176.3 KB | 456.0 KB |
| Download with the MapLibre compat entry | 186.3 KB | 456.0 KB |
| Time to show a complete map | 582 ms | 1,104 ms |
| Frames per second while the map moves | 16 | 20 |
| Frames per second with 10,000 markers | 27 | 4 |

Downloads are compressed with gzip. The components for Vue, React and Svelte add less than 5 KB. The speed is the median
of 8 test runs in Chromium, Firefox and WebKit on macOS, Linux and Windows. The Linux and Windows machines have no GPU,
so use these figures only to compare the two libraries.

Map Jr. GL draws 1,755 of 1,758 render tests of MapLibre GL JS the same or nearly the same. Of the browser tests with
plugins for MapLibre GL JS, 27 of 29 pass. See [Plugins that were run](docs/ecosystem.md#plugins-that-were-run) for the
list.
<!-- status:end -->

See [Size and speed](docs/reference/size-and-speed.md) to compare the figures of each browser. To measure the speed on
your own device, open the [benchmark page](https://map-jr.org/bench/).

## How this project is made

Map Jr. GL is a project of Sam Margulies and whatismyelevation.com. An AI coding assistant wrote almost all the code of
this project ("vibe coding"). A person gave the directions and reviewed the results. Nobody reviewed every line of the
code. Run your own tests before you use the library for important work. The version is 0.x, so a new release can still
change the API.

To build it yourself, see [Development](docs/development.md). To help, see [Contributing](CONTRIBUTING.md) and the
[open issues](https://github.com/map-jr/map-jr-gl/issues). To report a vulnerability, see [Security](SECURITY.md).

## License

[MIT](LICENSE). The library follows [MapLibre GL JS](https://github.com/maplibre/maplibre-gl-js) (BSD-3-Clause) and
contains none of its files. See [Acknowledgements](ACKNOWLEDGEMENTS.md) for every project that it uses or follows, and
[THIRD-PARTY-LICENSES.md](THIRD-PARTY-LICENSES.md) for their licenses.
