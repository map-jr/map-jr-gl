# Draw the elevation profile of a route

This example draws a route on a map and shows a line of text with the length of the route, the climb and the descent,
a row of bars with the elevation profile, and the highest peaks near the route.

It uses two functions of `@map-jr/map-jr-gl` that need no map and run in a page, in a worker and on a server:
[`queryElevation`](../reference/exports.md#queryelevation) reads the heights along the route from the elevation tiles
of a `raster-dem` source, and [`querySource`](../reference/exports.md#querysource) reads the `mountain_peak` features
of the vector tiles of the style in a rectangle around the route. The map only shows where the route is. The Nuxt form
runs both queries on the server when it renders the page.

`spacing: 50` samples the route every 50 m between its vertices. A smaller `spacing` finds more of the small rises, so
the climb and the descent grow as `spacing` shrinks. The call reads the tiles of the source's `maxzoom` (12 here). A
sample whose tile the server does not have is read from the nearest ancestor tile that exists, and `zooms` of the
profile gives the zoom that each sample was read from, so that a page can show where the finer zoom has no data.

The result of each function contains the source's attribution, which a page that shows the result shows. The source of
the peaks has the option `attribution`, which wins over the attribution of its TileJSON, as on a map.

For the height of one place, pass a position in place of the route: `await queryElevation(dem, [7.66, 45.98])`
resolves to `{height, attribution, errors}`, and `height` is `null` where the tile has no data.

A map of `@map-jr/map-jr-gl` gives the same profile from a `raster-dem` source of its style:
`await map.queryElevation(route, {spacing: 50})` resolves to the same `ElevationProfile`, and the option `source`
names the source (default the first `raster-dem` source of the style). See
[Elevation profile of a route](../reference/map.md#elevation-profile-of-a-route).

<!-- example:route-profile:start -->
**Map Jr**

```js [Map Jr]
// The module script of a page that has <div id="map" style="height:
// 500px"></div>. The map shows a route, and a line of text below it has the
// elevation profile of the route and the highest peaks near it. Both queries
// need no map: they read the elevation tiles and the vector tiles themselves,
// so the map only shows where the route is.
import {createMap, queryElevation, querySource} from '@map-jr/map-jr-gl';

const dem = {
  tiles: ['https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'],
  encoding: 'terrarium',
  maxzoom: 12,
  tileSize: 512,
  attribution: '© Mapterhorn',
};
// The vector tiles of the style, with the attribution as plain text. The option
// of the source wins over the TileJSON's.
const places = {
  url: 'https://tiles.openfreemap.org/planet',
  attribution: '© OpenStreetMap contributors',
};
const route = {
  type: 'LineString',
  coordinates: [
    [7.6, 46.0],
    [7.66, 45.99],
    [7.75, 45.98],
  ],
};
// The rectangle of the route and 0.02 degrees around it: [west, south, east,
// north].
const around = [7.58, 45.96, 7.77, 46.02];

// The profile as a row of 40 bars, from the lowest height of the route to the
// highest.
const bars = '▁▂▃▄▅▆▇█';
const spark = profile => {
  const heights = profile.positions.map(p => p[2] ?? 0),
    low = Math.min(...heights),
    span = Math.max(...heights) - low || 1;
  return Array.from(
    {length: 40},
    (_, i) =>
      bars[
        Math.round(
          ((heights[Math.round((i * (heights.length - 1)) / 39)] - low) /
            span) *
            7,
        )
      ],
  ).join('');
};
// The line of text: the length, the climb, the profile, the highest peaks near
// the route and the attributions.
const summary = (profile, peaks) => {
  const names = peaks
    .filter(f => f.properties.name)
    .sort((a, b) => b.properties.ele - a.properties.ele)
    .slice(0, 5)
    .map(f => `${f.properties.name} (${f.properties.ele} m)`);
  return (
    `${(profile.distances.at(-1) / 1000).toFixed(1)} km, ${Math.round(profile.ascent)} m up, ${Math.round(profile.descent)} m down. ` +
    `${spark(profile)} Peaks near the route: ${names.join(', ') || 'none'}. ${[...profile.attribution, ...peaks.attribution].join(', ')}`
  );
};

const container = document.getElementById('map');
const readout = document.createElement('p');
container.after(readout);

// A key of `data` makes a GeoJSON source with that id.
const map = createMap(container, {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [7.675, 45.99], zoom: 11.5},
  data: {route: {type: 'Feature', properties: {}, geometry: route}},
  layers: [
    {
      id: 'route',
      type: 'line',
      source: 'route',
      paint: {'line-color': '#c04020', 'line-width': 4},
    },
  ],
  attribution: {compact: true},
});

Promise.all([
  // One sample at each vertex and every 50 m between them, and the peaks in the
  // rectangle around the route at zoom 11.
  queryElevation(dem, route, {spacing: 50}),
  querySource(places, around, {zoom: 11, sourceLayers: ['mountain_peak']}),
]).then(
  ([profile, peaks]) => {
    readout.textContent = summary(profile, peaks);
  },
  error => {
    readout.textContent = error.message;
  },
);
```

**MapLibre**

```js [MapLibre]
// The module script of a page that has <div id="map" style="height:
// 500px"></div>. The map shows a route, and a line of text below it has the
// elevation profile of the route and the highest peaks near it. The compat
// entry has no such functions (MapLibre GL JS has none): a page that uses the
// compat entry imports them from the main entry, which shares its files with
// the compat entry. They need no map.
import {Map} from '@map-jr/map-jr-gl/maplibre-compat';
import {queryElevation, querySource} from '@map-jr/map-jr-gl';

const dem = {
  tiles: ['https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'],
  encoding: 'terrarium',
  maxzoom: 12,
  tileSize: 512,
  attribution: '© Mapterhorn',
};
// The vector tiles of the style, with the attribution as plain text. The option
// of the source wins over the TileJSON's.
const places = {
  url: 'https://tiles.openfreemap.org/planet',
  attribution: '© OpenStreetMap contributors',
};
const route = {
  type: 'LineString',
  coordinates: [
    [7.6, 46.0],
    [7.66, 45.99],
    [7.75, 45.98],
  ],
};
// The rectangle of the route and 0.02 degrees around it: [west, south, east,
// north].
const around = [7.58, 45.96, 7.77, 46.02];

// The profile as a row of 40 bars, from the lowest height of the route to the
// highest.
const bars = '▁▂▃▄▅▆▇█';
const spark = profile => {
  const heights = profile.positions.map(p => p[2] ?? 0),
    low = Math.min(...heights),
    span = Math.max(...heights) - low || 1;
  return Array.from(
    {length: 40},
    (_, i) =>
      bars[
        Math.round(
          ((heights[Math.round((i * (heights.length - 1)) / 39)] - low) /
            span) *
            7,
        )
      ],
  ).join('');
};
// The line of text: the length, the climb, the profile, the highest peaks near
// the route and the attributions.
const summary = (profile, peaks) => {
  const names = peaks
    .filter(f => f.properties.name)
    .sort((a, b) => b.properties.ele - a.properties.ele)
    .slice(0, 5)
    .map(f => `${f.properties.name} (${f.properties.ele} m)`);
  return (
    `${(profile.distances.at(-1) / 1000).toFixed(1)} km, ${Math.round(profile.ascent)} m up, ${Math.round(profile.descent)} m down. ` +
    `${spark(profile)} Peaks near the route: ${names.join(', ') || 'none'}. ${[...profile.attribution, ...peaks.attribution].join(', ')}`
  );
};

const map = new Map({
  container: 'map',
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [7.675, 45.99],
  zoom: 11.5,
  attributionControl: {compact: true},
});
const readout = document.createElement('p');
map.getContainer().after(readout);

map.on('load', () => {
  map.addSource('route', {
    type: 'geojson',
    data: {type: 'Feature', properties: {}, geometry: route},
  });
  map.addLayer({
    id: 'route',
    type: 'line',
    source: 'route',
    paint: {'line-color': '#c04020', 'line-width': 4},
  });
});

Promise.all([
  // One sample at each vertex and every 50 m between them, and the peaks in the
  // rectangle around the route at zoom 11.
  queryElevation(dem, route, {spacing: 50}),
  querySource(places, around, {zoom: 11, sourceLayers: ['mountain_peak']}),
]).then(
  ([profile, peaks]) => {
    readout.textContent = summary(profile, peaks);
  },
  error => {
    readout.textContent = error.message;
  },
);
```

**Vue**

```vue [Vue]
<script setup>
// The map fills its parent element, so give the parent a height. The map shows
// a route, and a line of text below it has the elevation profile of the route
// and the highest peaks near it. Both queries need no map.
import {ref, onMounted} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';
import {queryElevation, querySource} from '@map-jr/map-jr-gl';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const dem = {
  tiles: ['https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'],
  encoding: 'terrarium',
  maxzoom: 12,
  tileSize: 512,
  attribution: '© Mapterhorn',
};
// The vector tiles of the style, with the attribution as plain text. The option
// of the source wins over the TileJSON's.
const places = {
  url: 'https://tiles.openfreemap.org/planet',
  attribution: '© OpenStreetMap contributors',
};
const route = {
  type: 'LineString',
  coordinates: [
    [7.6, 46.0],
    [7.66, 45.99],
    [7.75, 45.98],
  ],
};
// The rectangle of the route and 0.02 degrees around it: [west, south, east,
// north].
const around = [7.58, 45.96, 7.77, 46.02];

// A key of `data` makes a GeoJSON source with that id.
const data = {route: {type: 'Feature', properties: {}, geometry: route}};
const layers = [
  {
    id: 'route',
    type: 'line',
    source: 'route',
    paint: {'line-color': '#c04020', 'line-width': 4},
  },
];
const text = ref('');

// The profile as a row of 40 bars, from the lowest height of the route to the
// highest.
const bars = '▁▂▃▄▅▆▇█';
const spark = profile => {
  const heights = profile.positions.map(p => p[2] ?? 0),
    low = Math.min(...heights),
    span = Math.max(...heights) - low || 1;
  return Array.from(
    {length: 40},
    (_, i) =>
      bars[
        Math.round(
          ((heights[Math.round((i * (heights.length - 1)) / 39)] - low) /
            span) *
            7,
        )
      ],
  ).join('');
};
// The line of text: the length, the climb, the profile, the highest peaks near
// the route and the attributions.
const summary = (profile, peaks) => {
  const names = peaks
    .filter(f => f.properties.name)
    .sort((a, b) => b.properties.ele - a.properties.ele)
    .slice(0, 5)
    .map(f => `${f.properties.name} (${f.properties.ele} m)`);
  return (
    `${(profile.distances.at(-1) / 1000).toFixed(1)} km, ${Math.round(profile.ascent)} m up, ${Math.round(profile.descent)} m down. ` +
    `${spark(profile)} Peaks near the route: ${names.join(', ') || 'none'}. ${[...profile.attribution, ...peaks.attribution].join(', ')}`
  );
};

onMounted(async () => {
  try {
    const [profile, peaks] = await Promise.all([
      // One sample at each vertex and every 50 m between them, and the peaks in
      // the rectangle around the route at zoom 11.
      queryElevation(dem, route, {spacing: 50}),
      querySource(places, around, {zoom: 11, sourceLayers: ['mountain_peak']}),
    ]);
    text.value = summary(profile, peaks);
  } catch (error) {
    text.value = error.message;
  }
});
</script>

<template>
  <MapJr
    :map-style="style"
    :initial-view="{center: [7.675, 45.99], zoom: 11.5}"
    :data="data"
    :layers="layers"
    :attribution="{compact: true}"
  />
  <p>{{ text }}</p>
</template>
```

**Nuxt**

```vue [Nuxt]
<script setup>
// A page of a Nuxt app whose nuxt.config.ts has modules:
// ['@map-jr/map-jr-gl/nuxt']. The map fills its parent element, so give the
// parent a height. The server reads the heights along the route and the peaks
// near it when it renders the page, and the page arrives with the line of text:
// in Node, the built-in decoder reads the WebP tiles of the source.
import {queryElevation, querySource} from '@map-jr/map-jr-gl';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const dem = {
  tiles: ['https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'],
  encoding: 'terrarium',
  maxzoom: 12,
  tileSize: 512,
  attribution: '© Mapterhorn',
};
// The vector tiles of the style, with the attribution as plain text. The option
// of the source wins over the TileJSON's.
const places = {
  url: 'https://tiles.openfreemap.org/planet',
  attribution: '© OpenStreetMap contributors',
};
const route = {
  type: 'LineString',
  coordinates: [
    [7.6, 46.0],
    [7.66, 45.99],
    [7.75, 45.98],
  ],
};
// The rectangle of the route and 0.02 degrees around it: [west, south, east,
// north].
const around = [7.58, 45.96, 7.77, 46.02];

// A key of `data` makes a GeoJSON source with that id.
const data = {route: {type: 'Feature', properties: {}, geometry: route}};
const layers = [
  {
    id: 'route',
    type: 'line',
    source: 'route',
    paint: {'line-color': '#c04020', 'line-width': 4},
  },
];

// The profile as a row of 40 bars, from the lowest height of the route to the
// highest.
const bars = '▁▂▃▄▅▆▇█';
const spark = profile => {
  const heights = profile.positions.map(p => p[2] ?? 0),
    low = Math.min(...heights),
    span = Math.max(...heights) - low || 1;
  return Array.from(
    {length: 40},
    (_, i) =>
      bars[
        Math.round(
          ((heights[Math.round((i * (heights.length - 1)) / 39)] - low) /
            span) *
            7,
        )
      ],
  ).join('');
};
// The line of text: the length, the climb, the profile, the highest peaks near
// the route and the attributions.
const summary = (profile, peaks) => {
  const names = peaks
    .filter(f => f.properties.name)
    .sort((a, b) => b.properties.ele - a.properties.ele)
    .slice(0, 5)
    .map(f => `${f.properties.name} (${f.properties.ele} m)`);
  return (
    `${(profile.distances.at(-1) / 1000).toFixed(1)} km, ${Math.round(profile.ascent)} m up, ${Math.round(profile.descent)} m down. ` +
    `${spark(profile)} Peaks near the route: ${names.join(', ') || 'none'}. ${[...profile.attribution, ...peaks.attribution].join(', ')}`
  );
};

const {data: text} = await useAsyncData('route-profile', async () => {
  const [profile, peaks] = await Promise.all([
    // One sample at each vertex and every 50 m between them, and the peaks in
    // the rectangle around the route at zoom 11.
    queryElevation(dem, route, {spacing: 50}),
    querySource(places, around, {zoom: 11, sourceLayers: ['mountain_peak']}),
  ]);
  return summary(profile, peaks);
});
</script>

<template>
  <MapJr
    :map-style="style"
    :initial-view="{center: [7.675, 45.99], zoom: 11.5}"
    :data="data"
    :layers="layers"
    :attribution="{compact: true}"
  />
  <p>{{ text }}</p>
</template>
```

**React**

```jsx [React]
// The map fills its parent element, so give the parent a height. The map shows
// a route, and a line of text below it has the elevation profile of the route
// and the highest peaks near it. Both queries need no map.
import {useEffect, useState} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';
import {queryElevation, querySource} from '@map-jr/map-jr-gl';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const dem = {
  tiles: ['https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'],
  encoding: 'terrarium',
  maxzoom: 12,
  tileSize: 512,
  attribution: '© Mapterhorn',
};
// The vector tiles of the style, with the attribution as plain text. The option
// of the source wins over the TileJSON's.
const places = {
  url: 'https://tiles.openfreemap.org/planet',
  attribution: '© OpenStreetMap contributors',
};
const route = {
  type: 'LineString',
  coordinates: [
    [7.6, 46.0],
    [7.66, 45.99],
    [7.75, 45.98],
  ],
};
// The rectangle of the route and 0.02 degrees around it: [west, south, east,
// north].
const around = [7.58, 45.96, 7.77, 46.02];

// A key of `data` makes a GeoJSON source with that id.
const data = {route: {type: 'Feature', properties: {}, geometry: route}};
const layers = [
  {
    id: 'route',
    type: 'line',
    source: 'route',
    paint: {'line-color': '#c04020', 'line-width': 4},
  },
];
const initialView = {center: [7.675, 45.99], zoom: 11.5};

// The profile as a row of 40 bars, from the lowest height of the route to the
// highest.
const bars = '▁▂▃▄▅▆▇█';
const spark = profile => {
  const heights = profile.positions.map(p => p[2] ?? 0),
    low = Math.min(...heights),
    span = Math.max(...heights) - low || 1;
  return Array.from(
    {length: 40},
    (_, i) =>
      bars[
        Math.round(
          ((heights[Math.round((i * (heights.length - 1)) / 39)] - low) /
            span) *
            7,
        )
      ],
  ).join('');
};
// The line of text: the length, the climb, the profile, the highest peaks near
// the route and the attributions.
const summary = (profile, peaks) => {
  const names = peaks
    .filter(f => f.properties.name)
    .sort((a, b) => b.properties.ele - a.properties.ele)
    .slice(0, 5)
    .map(f => `${f.properties.name} (${f.properties.ele} m)`);
  return (
    `${(profile.distances.at(-1) / 1000).toFixed(1)} km, ${Math.round(profile.ascent)} m up, ${Math.round(profile.descent)} m down. ` +
    `${spark(profile)} Peaks near the route: ${names.join(', ') || 'none'}. ${[...profile.attribution, ...peaks.attribution].join(', ')}`
  );
};

export default function RouteProfile() {
  const [text, setText] = useState('');
  // The signal stops the requests when the component goes away first.
  useEffect(() => {
    const ac = new AbortController();
    Promise.all([
      // One sample at each vertex and every 50 m between them, and the peaks in
      // the rectangle around the route at zoom 11.
      queryElevation(dem, route, {spacing: 50, signal: ac.signal}),
      querySource(places, around, {
        zoom: 11,
        sourceLayers: ['mountain_peak'],
        signal: ac.signal,
      }),
    ]).then(
      ([profile, peaks]) => setText(summary(profile, peaks)),
      () => {},
    );
    return () => ac.abort();
  }, []);
  return (
    <>
      <MapJr
        mapStyle={style}
        initialView={initialView}
        data={data}
        layers={layers}
        attribution={{compact: true}}
      />
      <p>{text}</p>
    </>
  );
}
```

**Svelte**

```svelte [Svelte]
<script>
  // The map shows a route, and a line of text below it has the elevation
  // profile of the route and the highest peaks near it. Both queries need no
  // map.
  import {mapJr} from '@map-jr/map-jr-gl/svelte';
  import {queryElevation, querySource} from '@map-jr/map-jr-gl';

  const dem = {
    tiles: ['https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'],
    encoding: 'terrarium',
    maxzoom: 12,
    tileSize: 512,
    attribution: '© Mapterhorn',
  };
  // The vector tiles of the style, with the attribution as plain text. The
  // option of the source wins over the TileJSON's.
  const places = {
    url: 'https://tiles.openfreemap.org/planet',
    attribution: '© OpenStreetMap contributors',
  };
  const route = {
    type: 'LineString',
    coordinates: [
      [7.6, 46.0],
      [7.66, 45.99],
      [7.75, 45.98],
    ],
  };
  // The rectangle of the route and 0.02 degrees around it: [west, south, east,
  // north].
  const around = [7.58, 45.96, 7.77, 46.02];

  // The profile as a row of 40 bars, from the lowest height of the route to the
  // highest.
  const bars = '▁▂▃▄▅▆▇█';
  const spark = profile => {
    const heights = profile.positions.map(p => p[2] ?? 0),
      low = Math.min(...heights),
      span = Math.max(...heights) - low || 1;
    return Array.from(
      {length: 40},
      (_, i) =>
        bars[
          Math.round(
            ((heights[Math.round((i * (heights.length - 1)) / 39)] - low) /
              span) *
              7,
          )
        ],
    ).join('');
  };
  // The line of text: the length, the climb, the profile, the highest peaks
  // near the route and the attributions.
  const summary = (profile, peaks) => {
    const names = peaks
      .filter(f => f.properties.name)
      .sort((a, b) => b.properties.ele - a.properties.ele)
      .slice(0, 5)
      .map(f => `${f.properties.name} (${f.properties.ele} m)`);
    return (
      `${(profile.distances.at(-1) / 1000).toFixed(1)} km, ${Math.round(profile.ascent)} m up, ${Math.round(profile.descent)} m down. ` +
      `${spark(profile)} Peaks near the route: ${names.join(', ') || 'none'}. ${[...profile.attribution, ...peaks.attribution].join(', ')}`
    );
  };

  let text = $state('');
  // The signal stops the requests when the component goes away first.
  $effect(() => {
    const ac = new AbortController();
    Promise.all([
      // One sample at each vertex and every 50 m between them, and the peaks in
      // the rectangle around the route at zoom 11.
      queryElevation(dem, route, {spacing: 50, signal: ac.signal}),
      querySource(places, around, {
        zoom: 11,
        sourceLayers: ['mountain_peak'],
        signal: ac.signal,
      }),
    ]).then(
      ([profile, peaks]) => {
        text = summary(profile, peaks);
      },
      () => {},
    );
    return () => ac.abort();
  });

  const description = {
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    initialView: {center: [7.675, 45.99], zoom: 11.5},
    // A key of `data` makes a GeoJSON source with that id.
    data: {route: {type: 'Feature', properties: {}, geometry: route}},
    layers: [
      {
        id: 'route',
        type: 'line',
        source: 'route',
        paint: {'line-color': '#c04020', 'line-width': 4},
      },
    ],
    attribution: {compact: true},
  };
</script>

<div use:mapJr={{description}} style="height: 500px"></div>
<p>{text}</p>
```

**`<map-jr>`**

```html [<map-jr>]
<!doctype html>
<meta charset="utf-8" />
<title>Draw the elevation profile of a route</title>
<!--
  The map shows a route, and the
  line of text below it has the
  elevation profile of the route
  and the highest peaks near it.
  Both queries need no map: they
  read the elevation tiles and the
  vector tiles themselves.
-->
<map-jr
  id="map"
  map-style="https://styles.map-jr.org/1/elevation-zero.json"
  center="7.675,45.99"
  zoom="11.5"
  style="height: 500px"
></map-jr>
<p id="profile"></p>
<script type="module">
  import '@map-jr/map-jr-gl/element';
  import {queryElevation, querySource} from '@map-jr/map-jr-gl';

  const dem = {
    tiles: ['https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'],
    encoding: 'terrarium',
    maxzoom: 12,
    tileSize: 512,
    attribution: '© Mapterhorn',
  };
  // The vector tiles of the
  // style, with the attribution
  // as plain text. The option of
  // the source wins over the
  // TileJSON's.
  const places = {
    url: 'https://tiles.openfreemap.org/planet',
    attribution: '© OpenStreetMap contributors',
  };
  const route = {
    type: 'LineString',
    coordinates: [
      [7.6, 46.0],
      [7.66, 45.99],
      [7.75, 45.98],
    ],
  };
  // The rectangle of the route
  // and 0.02 degrees around it:
  // [west, south, east, north].
  const around = [7.58, 45.96, 7.77, 46.02];

  // The profile as a row of 40
  // bars, from the lowest height
  // of the route to the highest.
  const bars = '▁▂▃▄▅▆▇█';
  const spark = profile => {
    const heights = profile.positions.map(p => p[2] ?? 0),
      low = Math.min(...heights),
      span = Math.max(...heights) - low || 1;
    return Array.from(
      {length: 40},
      (_, i) =>
        bars[
          Math.round(
            ((heights[Math.round((i * (heights.length - 1)) / 39)] - low) /
              span) *
              7,
          )
        ],
    ).join('');
  };
  // The line of text: the length,
  // the climb, the profile, the
  // highest peaks near the route
  // and the attributions.
  const summary = (profile, peaks) => {
    const names = peaks
      .filter(f => f.properties.name)
      .sort((a, b) => b.properties.ele - a.properties.ele)
      .slice(0, 5)
      .map(f => `${f.properties.name} (${f.properties.ele} m)`);
    return (
      `${(profile.distances.at(-1) / 1000).toFixed(1)} km, ${Math.round(profile.ascent)} m up, ${Math.round(profile.descent)} m down. ` +
      `${spark(profile)} Peaks near the route: ${names.join(', ') || 'none'}. ${[...profile.attribution, ...peaks.attribution].join(', ')}`
    );
  };

  const map = document.getElementById('map');
  map.attribution = {compact: true};
  // A key of `data` makes a
  // GeoJSON source with that id.
  map.data = {route: {type: 'Feature', properties: {}, geometry: route}};
  map.layers = [
    {
      id: 'route',
      type: 'line',
      source: 'route',
      paint: {'line-color': '#c04020', 'line-width': 4},
    },
  ];

  const readout = document.getElementById('profile');
  Promise.all([
    // One sample at each vertex
    // and every 50 m between
    // them, and the peaks in the
    // rectangle around the route
    // at zoom 11.
    queryElevation(dem, route, {spacing: 50}),
    querySource(places, around, {zoom: 11, sourceLayers: ['mountain_peak']}),
  ]).then(
    ([profile, peaks]) => {
      readout.textContent = summary(profile, peaks);
    },
    error => {
      readout.textContent = error.message;
    },
  );
</script>
```
<!-- example:route-profile:end -->

The compat entry `@map-jr/map-jr-gl/maplibre-compat` has no such function, because MapLibre GL JS has none. A page that
uses the compat entry imports `queryElevation` from `@map-jr/map-jr-gl`, which shares its files with the compat entry.
