# Draw the elevation profile of a route

This example reads the heights along a route from the elevation tiles of a `raster-dem` source and draws them as a
line, with the length of the route, the climb and the descent. It uses
[`queryElevation`](../reference/exports.md#queryelevation) of `@map-jr/map-jr-gl`, which needs no map: it runs in a
page, in a worker and on a server. The Nuxt form computes the profile on the server when it renders the page.

`spacing: 50` samples the route every 50 m between its vertices. A smaller `spacing` finds more of the small rises, so
the climb and the descent grow as `spacing` shrinks. The call reads the tiles of the source's `maxzoom` (12 here), and
the result has the attribution of the source, which a page that shows the result shows.

For the height of one place, pass a position in place of the route: `await queryElevation(dem, [7.66, 45.98])`
resolves to `{height, attribution, errors}`, and `height` is `null` where the tile has no data.

<!-- example:route-profile:start -->
**Map Jr**

```js [Map Jr]
// The module script of a page that has <p id="profile"></p> and <svg
// width="600" height="160"><polyline id="line" fill="none" stroke="#c04020"
// stroke-width="2"/></svg>. It reads the heights along a route from the
// elevation tiles of a raster-dem source, with no map, and draws them.
import {queryElevation} from '@map-jr/map-jr-gl';

const dem = {
  tiles: ['https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'],
  encoding: 'terrarium',
  maxzoom: 12,
  tileSize: 512,
  attribution: '© Mapterhorn',
};
const route = {
  type: 'LineString',
  coordinates: [
    [7.6, 46.0],
    [7.66, 45.99],
    [7.75, 45.98],
  ],
};

// One sample at each vertex and every 50 m between them. `distances` is the
// length from the start in meters.
const profile = await queryElevation(dem, route, {spacing: 50});
const heights = profile.positions.map(p => p[2] ?? 0),
  low = Math.min(...heights);
const span = Math.max(...heights) - low || 1;
const total = profile.distances.at(-1);
const points = profile.distances.map(
  (d, i) => `${(d / total) * 600},${150 - ((heights[i] - low) / span) * 140}`,
);
document.getElementById('line').setAttribute('points', points.join(' '));
// A page that shows the result shows the attribution of the source.
document.getElementById('profile').textContent =
  `${(total / 1000).toFixed(1)} km, ${Math.round(profile.ascent)} m up, ${Math.round(profile.descent)} m down. ${profile.attribution.join(', ')}`;
```

**MapLibre**

```js [MapLibre]
// The module script of a page that has <p id="profile"></p> and <svg
// width="600" height="160"><polyline id="line" fill="none" stroke="#c04020"
// stroke-width="2"/></svg>. It reads the heights along a route from the
// elevation tiles of a raster-dem source, with no map, and draws them. The
// compat entry has no such function (MapLibre GL JS has none): a page that uses
// the compat entry imports it from the main entry, which shares its files with
// the compat entry.
import {queryElevation} from '@map-jr/map-jr-gl';

const dem = {
  tiles: ['https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'],
  encoding: 'terrarium',
  maxzoom: 12,
  tileSize: 512,
  attribution: '© Mapterhorn',
};
const route = {
  type: 'LineString',
  coordinates: [
    [7.6, 46.0],
    [7.66, 45.99],
    [7.75, 45.98],
  ],
};

// One sample at each vertex and every 50 m between them. `distances` is the
// length from the start in meters.
const profile = await queryElevation(dem, route, {spacing: 50});
const heights = profile.positions.map(p => p[2] ?? 0),
  low = Math.min(...heights);
const span = Math.max(...heights) - low || 1;
const total = profile.distances.at(-1);
const points = profile.distances.map(
  (d, i) => `${(d / total) * 600},${150 - ((heights[i] - low) / span) * 140}`,
);
document.getElementById('line').setAttribute('points', points.join(' '));
// A page that shows the result shows the attribution of the source.
document.getElementById('profile').textContent =
  `${(total / 1000).toFixed(1)} km, ${Math.round(profile.ascent)} m up, ${Math.round(profile.descent)} m down. ${profile.attribution.join(', ')}`;
```

**Vue**

```vue [Vue]
<script setup>
// The profile of the heights along a route, read from the elevation tiles of a
// raster-dem source, with no map.
import {ref, onMounted} from 'vue';
import {queryElevation} from '@map-jr/map-jr-gl';

const dem = {
  tiles: ['https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'],
  encoding: 'terrarium',
  maxzoom: 12,
  tileSize: 512,
  attribution: '© Mapterhorn',
};
const route = {
  type: 'LineString',
  coordinates: [
    [7.6, 46.0],
    [7.66, 45.99],
    [7.75, 45.98],
  ],
};
const profile = ref(null);

// One sample at each vertex and every 50 m between them. `distances` is the
// length from the start in meters.
onMounted(async () => {
  profile.value = await queryElevation(dem, route, {spacing: 50});
});

const points = p => {
  const heights = p.positions.map(q => q[2] ?? 0),
    low = Math.min(...heights),
    span = Math.max(...heights) - low || 1;
  const total = p.distances.at(-1);
  return p.distances
    .map(
      (d, i) =>
        `${(d / total) * 600},${150 - ((heights[i] - low) / span) * 140}`,
    )
    .join(' ');
};
</script>

<template>
  <div v-if="profile">
    <svg width="600" height="160">
      <polyline
        fill="none"
        stroke="#c04020"
        stroke-width="2"
        :points="points(profile)"
      />
    </svg>
    <!-- A page that shows the result shows the attribution of the source. -->
    <p>
      {{ (profile.distances.at(-1) / 1000).toFixed(1) }} km,
      {{ Math.round(profile.ascent) }} m up, {{ Math.round(profile.descent) }} m
      down. {{ profile.attribution.join(', ') }}
    </p>
  </div>
</template>
```

**Nuxt**

```vue [Nuxt]
<script setup>
// A page of a Nuxt app whose nuxt.config.ts has modules:
// ['@map-jr/map-jr-gl/nuxt']. The server reads the heights along a route when
// it renders the page, and the page arrives with the profile: in Node, the
// built-in decoder reads the WebP tiles of this source.
import {queryElevation} from '@map-jr/map-jr-gl';

const dem = {
  tiles: ['https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'],
  encoding: 'terrarium',
  maxzoom: 12,
  tileSize: 512,
  attribution: '© Mapterhorn',
};
const route = {
  type: 'LineString',
  coordinates: [
    [7.6, 46.0],
    [7.66, 45.99],
    [7.75, 45.98],
  ],
};

// One sample at each vertex and every 50 m between them. `distances` is the
// length from the start in meters. The page keeps the fields that it shows: the
// errors of single tiles do not go into the payload of the page.
const {data: profile} = await useAsyncData('profile', async () => {
  const {positions, distances, ascent, descent, attribution} =
    await queryElevation(dem, route, {spacing: 50});
  return {positions, distances, ascent, descent, attribution};
});

const points = p => {
  const heights = p.positions.map(q => q[2] ?? 0),
    low = Math.min(...heights),
    span = Math.max(...heights) - low || 1;
  const total = p.distances.at(-1);
  return p.distances
    .map(
      (d, i) =>
        `${(d / total) * 600},${150 - ((heights[i] - low) / span) * 140}`,
    )
    .join(' ');
};
</script>

<template>
  <div v-if="profile">
    <svg width="600" height="160">
      <polyline
        fill="none"
        stroke="#c04020"
        stroke-width="2"
        :points="points(profile)"
      />
    </svg>
    <!-- A page that shows the result shows the attribution of the source. -->
    <p>
      {{ (profile.distances.at(-1) / 1000).toFixed(1) }} km,
      {{ Math.round(profile.ascent) }} m up, {{ Math.round(profile.descent) }} m
      down. {{ profile.attribution.join(', ') }}
    </p>
  </div>
</template>
```

**React**

```jsx [React]
// The profile of the heights along a route, read from the elevation tiles of a
// raster-dem source, with no map.
import {useEffect, useState} from 'react';
import {queryElevation} from '@map-jr/map-jr-gl';

const dem = {
  tiles: ['https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'],
  encoding: 'terrarium',
  maxzoom: 12,
  tileSize: 512,
  attribution: '© Mapterhorn',
};
const route = {
  type: 'LineString',
  coordinates: [
    [7.6, 46.0],
    [7.66, 45.99],
    [7.75, 45.98],
  ],
};

const points = p => {
  const heights = p.positions.map(q => q[2] ?? 0),
    low = Math.min(...heights),
    span = Math.max(...heights) - low || 1;
  const total = p.distances.at(-1);
  return p.distances
    .map(
      (d, i) =>
        `${(d / total) * 600},${150 - ((heights[i] - low) / span) * 140}`,
    )
    .join(' ');
};

export default function RouteProfile() {
  const [profile, setProfile] = useState(null);
  // One sample at each vertex and every 50 m between them. `distances` is the
  // length from the start in meters. The signal stops the requests when the
  // component goes away first.
  useEffect(() => {
    const ac = new AbortController();
    queryElevation(dem, route, {spacing: 50, signal: ac.signal}).then(
      setProfile,
      () => {},
    );
    return () => ac.abort();
  }, []);
  if (!profile) return null;
  const km = (profile.distances.at(-1) / 1000).toFixed(1);
  const up = Math.round(profile.ascent),
    down = Math.round(profile.descent);
  const climb = `${up} m up, ${down} m down`;
  return (
    <div>
      <svg width="600" height="160">
        <polyline
          fill="none"
          stroke="#c04020"
          strokeWidth="2"
          points={points(profile)}
        />
      </svg>
      {/* A page that shows the result shows the attribution of the source. */}
      <p>
        {km} km, {climb}. {profile.attribution.join(', ')}
      </p>
    </div>
  );
}
```

**Svelte**

```svelte [Svelte]
<script>
  // The profile of the heights along a route, read from the elevation tiles of
  // a raster-dem source, with no map.
  import {queryElevation} from '@map-jr/map-jr-gl';

  const dem = {
    tiles: ['https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'],
    encoding: 'terrarium',
    maxzoom: 12,
    tileSize: 512,
    attribution: '© Mapterhorn',
  };
  const route = {
    type: 'LineString',
    coordinates: [
      [7.6, 46.0],
      [7.66, 45.99],
      [7.75, 45.98],
    ],
  };

  // One sample at each vertex and every 50 m between them. `distances` is the
  // length from the start in meters.
  const profile = queryElevation(dem, route, {spacing: 50});

  const points = p => {
    const heights = p.positions.map(q => q[2] ?? 0),
      low = Math.min(...heights),
      span = Math.max(...heights) - low || 1;
    const total = p.distances.at(-1);
    return p.distances
      .map(
        (d, i) =>
          `${(d / total) * 600},${150 - ((heights[i] - low) / span) * 140}`,
      )
      .join(' ');
  };
</script>

{#await profile then p}
  <svg width="600" height="160"
    ><polyline
      fill="none"
      stroke="#c04020"
      stroke-width="2"
      points={points(p)}
    /></svg
  >
  <!-- A page that shows the result shows the attribution of the source. -->
  <p>
    {(p.distances.at(-1) / 1000).toFixed(1)} km,
    {Math.round(p.ascent)} m up, {Math.round(p.descent)} m down.
    {p.attribution.join(', ')}
  </p>
{/await}
```

**`<map-jr>`**

```html [<map-jr>]
<!doctype html>
<meta charset="utf-8" />
<title>Draw the elevation profile of a route</title>
<!--
  The map shows a route, and the
  profile below it has the heights
  along the route. queryElevation
  reads them from the elevation
  tiles of a raster-dem source and
  needs no map: the map only shows
  where the route is.
-->
<map-jr
  id="map"
  map-style="https://styles.map-jr.org/1/elevation-zero.json"
  center="7.675,45.99"
  zoom="11.5"
  style="height: 400px"
></map-jr>
<svg width="600" height="160">
  <polyline id="line" fill="none" stroke="#c04020" stroke-width="2" />
</svg>
<p id="profile"></p>
<script type="module">
  import '@map-jr/map-jr-gl/element';
  import {queryElevation} from '@map-jr/map-jr-gl';

  const dem = {
    tiles: ['https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'],
    encoding: 'terrarium',
    maxzoom: 12,
    tileSize: 512,
    attribution: '© Mapterhorn',
  };
  const route = {
    type: 'LineString',
    coordinates: [
      [7.6, 46.0],
      [7.66, 45.99],
      [7.75, 45.98],
    ],
  };

  // A key of `data` makes a
  // GeoJSON source with that id.
  const map = document.getElementById('map');
  map.data = {route: {type: 'Feature', properties: {}, geometry: route}};
  map.layers = [
    {
      id: 'route',
      type: 'line',
      source: 'route',
      paint: {'line-color': '#c04020', 'line-width': 4},
    },
  ];

  const line = document.getElementById('line'),
    text = document.getElementById('profile');
  // One sample at each vertex and
  // every 50 m between them.
  // `distances` is the length
  // from the start in meters.
  queryElevation(dem, route, {spacing: 50}).then(profile => {
    const heights = profile.positions.map(p => p[2] ?? 0),
      low = Math.min(...heights);
    const span = Math.max(...heights) - low || 1;
    const total = profile.distances.at(-1);
    const points = profile.distances.map(
      (d, i) =>
        `${(d / total) * 600},${150 - ((heights[i] - low) / span) * 140}`,
    );
    line.setAttribute('points', points.join(' '));
    // A page that shows the
    // result shows the
    // attribution of the source.
    text.textContent = `${(total / 1000).toFixed(1)} km, ${Math.round(profile.ascent)} m up, ${Math.round(profile.descent)} m down. ${profile.attribution.join(', ')}`;
  });
</script>
```
<!-- example:route-profile:end -->

The compat entry `@map-jr/map-jr-gl/maplibre-compat` has no such function, because MapLibre GL JS has none. A page that
uses the compat entry imports `queryElevation` from `@map-jr/map-jr-gl`, which shares its files with the compat entry.
