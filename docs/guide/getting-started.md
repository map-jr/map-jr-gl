# Quick start

An interactive map can be the slowest part of a page. Map Jr. GL shows a map in
[less than half the time](../reference/size-and-speed.md) of MapLibre GL JS. It draws in the background, so the rest of
your page stays responsive.

A few lines of code show a city. A few more add [3D mountains](terrain.md), a [globe](globe.md) or
[50,000 markers](../examples/many-markers.md). You describe the map in JavaScript, Vue, React or Svelte, and you change
the map by changing the description.

## Install

**npm**

```sh [npm]
npm install @map-jr/map-jr-gl
```

**pnpm**

```sh [pnpm]
pnpm add @map-jr/map-jr-gl
```

**yarn**

```sh [yarn]
yarn add @map-jr/map-jr-gl
```

**bun**

```sh [bun]
bun add @map-jr/map-jr-gl
```

The library adds its own CSS, so there is no style sheet to import.

## Show a map

A map needs three things: an element with a height, a style, and the place to show first. A style is a JSON file that
says which data the map shows and how to draw it. Map Jr. supports MapLibre styles.

The code under "Map Jr" uses the main API. The code under "MapLibre" uses the MapLibre compat entry, which uses the same
API as MapLibre GL JS. Use this entry to move an app from MapLibre GL JS.

<!-- example:first-map:start -->
**Map Jr**

```js [Map Jr]
// Needs <div id="map" style="height: 400px"></div> on the page.
import {createMap} from '@map-jr/map-jr-gl';

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.0065, 40.7085], zoom: 13.6},
});
```

**MapLibre**

```js [MapLibre]
// Needs <div id="map" style="height: 400px"></div> on the page.
import {Map} from '@map-jr/map-jr-gl/maplibre-compat';

const map = new Map({
  container: 'map',
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [-74.0065, 40.7085],
  zoom: 13.6,
});
```

**Vue**

```vue [Vue]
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

**React**

```jsx [React]
import {MapJr} from '@map-jr/map-jr-gl/react';

export default function CityMap() {
  return (
    <div style={{height: 400}}>
      <MapJr
        mapStyle="https://styles.map-jr.org/1/elevation-zero.json"
        initialView={{center: [-74.0065, 40.7085], zoom: 13.6}}
      />
    </div>
  );
}
```

**Svelte**

```svelte [Svelte]
<script>
  import {mapJr} from '@map-jr/map-jr-gl/svelte';

  const description = {
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    initialView: {center: [-74.0065, 40.7085], zoom: 13.6},
  };
</script>

<div {@attach mapJr({description})} style="height: 400px"></div>
```

**`<map-jr>`**

```html [<map-jr>]
<!doctype html>
<meta charset="utf-8" />
<title>A first map</title>
<map-jr
  map-style="https://styles.map-jr.org/1/elevation-zero.json"
  center="-74.0065,40.7085"
  zoom="13.6"
  style="height: 400px"
></map-jr>
<script type="module">
  import '@map-jr/map-jr-gl/element';
</script>
```
<!-- example:first-map:end -->

If the page stays blank, check the height of the map's container. The container is the element with the id `map`, or the
parent element of `MapJr` in Vue and React. An element with no height shows nothing.

The `style` is the URL of any MapLibre style. See the [styles page](https://map-jr.org/styles) for styles that are ready
to use. The `center` is `[longitude, latitude]`, with the longitude first.

## Add your data

This adds a point, and a layer that draws the point as a red circle:

**Map Jr**

```js uses=map [Map Jr]
map.patch({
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

**MapLibre**

```js uses=map [MapLibre]
map.on('load', () => {
  map.addSource('office', {
    type: 'geojson',
    data: {type: 'Point', coordinates: [-74.0131, 40.7053]},
  });
  map.addLayer({
    id: 'office',
    type: 'circle',
    source: 'office',
    paint: {'circle-radius': 8, 'circle-color': '#d6453d'},
  });
});
```

With the main API, `patch` changes the fields that you pass and keeps everything else. The same fields work in
`createMap`, so data that you have at the start can go there. See [the description](../reference/description.md) for
every field.

## Move the map

**Map Jr**

```js uses=map [Map Jr]
map.moveTo({center: [-74.0131, 40.7053], zoom: 16, duration: 800});
```

**MapLibre**

```js uses=map [MapLibre]
map.easeTo({center: [-74.0131, 40.7053], zoom: 16, duration: 800});
```

The `duration` is in milliseconds. `moveTo` without a `duration` jumps to the new view.

## Use a framework

Map Jr. has a component for Vue and for React, a module for Nuxt, an attachment for Svelte, and an HTML element for other
pages. The main API is designed for frameworks: one description holds everything that the map shows. When your state
changes, you pass the new description, and the map updates to match.

- [Vue and Nuxt](vue.md)
- [React and Next.js](react.md)
- [Svelte](svelte.md)
- [HTML element](html.md), for a page without a framework or the content of a CMS

## Move an app from MapLibre GL JS

The MapLibre compat entry uses the same API as MapLibre GL JS, such as `new Map()`, `addLayer` and `Marker`. To move an
app, change the import and remove the CSS file:

```diff
-import {Map, Marker} from 'maplibre-gl';
-import 'maplibre-gl/dist/maplibre-gl.css';
+import {Map, Marker} from '@map-jr/map-jr-gl/maplibre-compat';
```

A few calls work in another way: see [Move from MapLibre GL JS](../migrate/from-maplibre.md). For a new app, use the
main API or the component of your framework. Both APIs can run in the same app, so you can move an app one map at a
time.

## Load the library from a CDN

A page without a build step can load the library from a URL.

**Map Jr**

```html [Map Jr]
<!doctype html>
<meta charset="utf-8" />
<link
  rel="modulepreload"
  href="https://unpkg.com/@map-jr/map-jr-gl@0.17.0/dist/map-jr-gl-host-DCVZreQx.js"
/>
<link
  rel="modulepreload"
  href="https://unpkg.com/@map-jr/map-jr-gl@0.17.0/dist/map-jr-gl-map-DzmMqOpv.js"
/>
<div id="map" style="height: 400px"></div>
<script type="module">
  const {createMap} = await import(
    'https://unpkg.com/@map-jr/map-jr-gl@0.17.0/dist/map-jr-gl.js'
  );

  createMap('map', {
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    initialView: {center: [-74.0065, 40.7085], zoom: 13.6},
  });
</script>
```

**`<map-jr>`**

```html [<map-jr>]
<!doctype html>
<meta charset="utf-8" />
<script
  type="module"
  src="https://unpkg.com/@map-jr/map-jr-gl@0.17.0/dist/element.js"
></script>

<map-jr
  map-style="https://styles.map-jr.org/1/elevation-zero.json"
  center="-74.0065,40.7085"
  zoom="13.6"
  style="height: 400px"
></map-jr>
```

The two `modulepreload` links are optional. They let the browser load the files of the library at the same time, so the first
map appears sooner. The names of these files change with each version.

Keep the version in the URL, so that a new release cannot change your page. See
[npm](https://www.npmjs.com/package/@map-jr/map-jr-gl) for the latest version.

## Where to go next

- [Markers and popups](markers-and-popups.md)
- [Show your data](data.md)
- [Clicks, hover and queries](clicks-and-queries.md), with or without a map on the page
- [Move the map](view-and-camera.md)
- [Styles and dark mode](color-scheme.md)
- [Deploy your map](deploy.md), for a Content Security Policy, a CDN, older browsers and accessibility
