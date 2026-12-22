# Draw the elevation profile of a route

An elevation profile shows how steep a route is before a hiker or a cyclist starts. `queryElevation` reads the heights along
a route from elevation tiles, and it calculates the length, the climb and the descent.

<!-- example:route-profile:start -->
**Map Jr**

```js [Map Jr]
// Needs <div id="map" style="height: 500px"></div> on the page.
import {createMap, queryElevation} from '@map-jr/map-jr-gl';

const elevation = {
  tiles: ['https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'],
  encoding: 'terrarium',
  tileSize: 512,
  maxzoom: 12,
};
const route = {
  type: 'LineString',
  coordinates: [
    [7.6, 46.0],
    [7.66, 45.99],
    [7.75, 45.98],
  ],
};

// The points of the chart, in a box of 100 by 30.
const chart = ({positions, distances}) => {
  const heights = positions.map(position => position[2]);
  const low = Math.min(...heights),
    high = Math.max(...heights);
  const line = heights.map(
    (height, i) =>
      `${(100 * distances[i]) / distances.at(-1)},${28 - (26 * (height - low)) / (high - low)}`,
  );
  return `0,30 ${line.join(' ')} 100,30`;
};
const summary = ({distances, ascent, descent}) =>
  `${(distances.at(-1) / 1000).toFixed(1)} km, ${Math.round(ascent)} m up, ${Math.round(descent)} m down. Elevation: © Mapterhorn`;

const container = document.getElementById('map');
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

container.insertAdjacentHTML(
  'afterend',
  `
  <svg viewBox="0 0 100 30" width="100%" height="90" preserveAspectRatio="none">
    <polygon id="profile" fill="#c04020" />
  </svg>
  <p id="summary"></p>
`,
);
queryElevation(elevation, route, {spacing: 50}).then(profile => {
  document.getElementById('profile').setAttribute('points', chart(profile));
  document.getElementById('summary').textContent = summary(profile);
});
```

**MapLibre**

```js [MapLibre]
// Needs <div id="map" style="height: 500px"></div> on the page.
import {queryElevation} from '@map-jr/map-jr-gl';
import {Map} from '@map-jr/map-jr-gl/maplibre-compat';

const elevation = {
  tiles: ['https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'],
  encoding: 'terrarium',
  tileSize: 512,
  maxzoom: 12,
};
const route = {
  type: 'LineString',
  coordinates: [
    [7.6, 46.0],
    [7.66, 45.99],
    [7.75, 45.98],
  ],
};

// The points of the chart, in a box of 100 by 30.
const chart = ({positions, distances}) => {
  const heights = positions.map(position => position[2]);
  const low = Math.min(...heights),
    high = Math.max(...heights);
  const line = heights.map(
    (height, i) =>
      `${(100 * distances[i]) / distances.at(-1)},${28 - (26 * (height - low)) / (high - low)}`,
  );
  return `0,30 ${line.join(' ')} 100,30`;
};
const summary = ({distances, ascent, descent}) =>
  `${(distances.at(-1) / 1000).toFixed(1)} km, ${Math.round(ascent)} m up, ${Math.round(descent)} m down. Elevation: © Mapterhorn`;

const container = document.getElementById('map');
const map = new Map({
  container,
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [7.675, 45.99],
  zoom: 11.5,
  attributionControl: {compact: true},
});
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

container.insertAdjacentHTML(
  'afterend',
  `
  <svg viewBox="0 0 100 30" width="100%" height="90" preserveAspectRatio="none">
    <polygon id="profile" fill="#c04020" />
  </svg>
  <p id="summary"></p>
`,
);
queryElevation(elevation, route, {spacing: 50}).then(profile => {
  document.getElementById('profile').setAttribute('points', chart(profile));
  document.getElementById('summary').textContent = summary(profile);
});
```

**Vue**

```vue [Vue]
<script setup>
// The map fills its parent element, so give the parent a height.
import {onMounted, shallowRef} from 'vue';
import {queryElevation} from '@map-jr/map-jr-gl';
import {MapJr} from '@map-jr/map-jr-gl/vue';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const elevation = {
  tiles: ['https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'],
  encoding: 'terrarium',
  tileSize: 512,
  maxzoom: 12,
};
const route = {
  type: 'LineString',
  coordinates: [
    [7.6, 46.0],
    [7.66, 45.99],
    [7.75, 45.98],
  ],
};
const data = {route: {type: 'Feature', properties: {}, geometry: route}};
const layers = [
  {
    id: 'route',
    type: 'line',
    source: 'route',
    paint: {'line-color': '#c04020', 'line-width': 4},
  },
];

// The points of the chart, in a box of 100 by 30.
const chart = ({positions, distances}) => {
  const heights = positions.map(position => position[2]);
  const low = Math.min(...heights),
    high = Math.max(...heights);
  const line = heights.map(
    (height, i) =>
      `${(100 * distances[i]) / distances.at(-1)},${28 - (26 * (height - low)) / (high - low)}`,
  );
  return `0,30 ${line.join(' ')} 100,30`;
};
const summary = ({distances, ascent, descent}) =>
  `${(distances.at(-1) / 1000).toFixed(1)} km, ${Math.round(ascent)} m up, ${Math.round(descent)} m down. Elevation: © Mapterhorn`;

const profile = shallowRef();
onMounted(async () => {
  profile.value = await queryElevation(elevation, route, {spacing: 50});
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
  <svg viewBox="0 0 100 30" width="100%" height="90" preserveAspectRatio="none">
    <polygon v-if="profile" :points="chart(profile)" fill="#c04020" />
  </svg>
  <p>{{ profile && summary(profile) }}</p>
</template>
```

**Nuxt**

```vue [Nuxt]
<script setup>
// A page of a Nuxt app whose nuxt.config.ts has modules:
// ['@map-jr/map-jr-gl/nuxt']. The map fills its parent element, so give the
// parent a height.
import {queryElevation} from '@map-jr/map-jr-gl';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const elevation = {
  tiles: ['https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'],
  encoding: 'terrarium',
  tileSize: 512,
  maxzoom: 12,
};
const route = {
  type: 'LineString',
  coordinates: [
    [7.6, 46.0],
    [7.66, 45.99],
    [7.75, 45.98],
  ],
};
const data = {route: {type: 'Feature', properties: {}, geometry: route}};
const layers = [
  {
    id: 'route',
    type: 'line',
    source: 'route',
    paint: {'line-color': '#c04020', 'line-width': 4},
  },
];

// The points of the chart, in a box of 100 by 30.
const chart = ({positions, distances}) => {
  const heights = positions.map(position => position[2]);
  const low = Math.min(...heights),
    high = Math.max(...heights);
  const line = heights.map(
    (height, i) =>
      `${(100 * distances[i]) / distances.at(-1)},${28 - (26 * (height - low)) / (high - low)}`,
  );
  return `0,30 ${line.join(' ')} 100,30`;
};
const summary = ({distances, ascent, descent}) =>
  `${(distances.at(-1) / 1000).toFixed(1)} km, ${Math.round(ascent)} m up, ${Math.round(descent)} m down. Elevation: © Mapterhorn`;

const {data: profile} = await useAsyncData('profile', () =>
  queryElevation(elevation, route, {spacing: 50}),
);
</script>

<template>
  <MapJr
    :map-style="style"
    :initial-view="{center: [7.675, 45.99], zoom: 11.5}"
    :data="data"
    :layers="layers"
    :attribution="{compact: true}"
  />
  <svg viewBox="0 0 100 30" width="100%" height="90" preserveAspectRatio="none">
    <polygon v-if="profile" :points="chart(profile)" fill="#c04020" />
  </svg>
  <p>{{ profile && summary(profile) }}</p>
</template>
```

**React**

```jsx [React]
// The map fills its parent element, so give the parent a height.
import {useEffect, useState} from 'react';
import {queryElevation} from '@map-jr/map-jr-gl';
import {MapJr} from '@map-jr/map-jr-gl/react';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const initialView = {center: [7.675, 45.99], zoom: 11.5};
const elevation = {
  tiles: ['https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'],
  encoding: 'terrarium',
  tileSize: 512,
  maxzoom: 12,
};
const route = {
  type: 'LineString',
  coordinates: [
    [7.6, 46.0],
    [7.66, 45.99],
    [7.75, 45.98],
  ],
};
const data = {route: {type: 'Feature', properties: {}, geometry: route}};
const layers = [
  {
    id: 'route',
    type: 'line',
    source: 'route',
    paint: {'line-color': '#c04020', 'line-width': 4},
  },
];

// The points of the chart, in a box of 100 by 30.
const chart = ({positions, distances}) => {
  const heights = positions.map(position => position[2]);
  const low = Math.min(...heights),
    high = Math.max(...heights);
  const line = heights.map(
    (height, i) =>
      `${(100 * distances[i]) / distances.at(-1)},${28 - (26 * (height - low)) / (high - low)}`,
  );
  return `0,30 ${line.join(' ')} 100,30`;
};
const summary = ({distances, ascent, descent}) =>
  `${(distances.at(-1) / 1000).toFixed(1)} km, ${Math.round(ascent)} m up, ${Math.round(descent)} m down. Elevation: © Mapterhorn`;

export default function RouteProfile() {
  const [profile, setProfile] = useState(null);
  useEffect(() => {
    queryElevation(elevation, route, {spacing: 50}).then(setProfile);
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
      <svg
        viewBox="0 0 100 30"
        width="100%"
        height="90"
        preserveAspectRatio="none"
      >
        {profile && <polygon points={chart(profile)} fill="#c04020" />}
      </svg>
      <p>{profile && summary(profile)}</p>
    </>
  );
}
```

**Svelte**

```svelte [Svelte]
<script>
  import {onMount} from 'svelte';
  import {queryElevation} from '@map-jr/map-jr-gl';
  import {mapJr} from '@map-jr/map-jr-gl/svelte';

  const elevation = {
    tiles: ['https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'],
    encoding: 'terrarium',
    tileSize: 512,
    maxzoom: 12,
  };
  const route = {
    type: 'LineString',
    coordinates: [
      [7.6, 46.0],
      [7.66, 45.99],
      [7.75, 45.98],
    ],
  };

  // The points of the chart, in a box of 100 by 30.
  const chart = ({positions, distances}) => {
    const heights = positions.map(position => position[2]);
    const low = Math.min(...heights),
      high = Math.max(...heights);
    const line = heights.map(
      (height, i) =>
        `${(100 * distances[i]) / distances.at(-1)},${28 - (26 * (height - low)) / (high - low)}`,
    );
    return `0,30 ${line.join(' ')} 100,30`;
  };
  const summary = ({distances, ascent, descent}) =>
    `${(distances.at(-1) / 1000).toFixed(1)} km, ${Math.round(ascent)} m up, ${Math.round(descent)} m down. Elevation: © Mapterhorn`;

  const description = {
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
  };

  let profile = $state.raw();
  onMount(async () => {
    profile = await queryElevation(elevation, route, {spacing: 50});
  });
</script>

<div use:mapJr={{description}} style="height: 500px"></div>
<svg viewBox="0 0 100 30" width="100%" height="90" preserveAspectRatio="none">
  {#if profile}<polygon points={chart(profile)} fill="#c04020" />{/if}
</svg>
<p>{profile ? summary(profile) : ''}</p>
```

**`<map-jr>`**

```html [<map-jr>]
<!doctype html>
<meta charset="utf-8" />
<title>Draw the elevation profile of a route</title>
<map-jr
  id="map"
  map-style="https://styles.map-jr.org/1/elevation-zero.json"
  center="7.675,45.99"
  zoom="11.5"
  style="height: 500px"
></map-jr>
<svg viewBox="0 0 100 30" width="100%" height="90" preserveAspectRatio="none">
  <polygon id="profile" fill="#c04020" />
</svg>
<p id="summary"></p>
<script type="module">
  import {queryElevation} from '@map-jr/map-jr-gl';
  import '@map-jr/map-jr-gl/element';

  const elevation = {
    tiles: ['https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'],
    encoding: 'terrarium',
    tileSize: 512,
    maxzoom: 12,
  };
  const route = {
    type: 'LineString',
    coordinates: [
      [7.6, 46.0],
      [7.66, 45.99],
      [7.75, 45.98],
    ],
  };

  // The points of the chart, in a
  // box of 100 by 30.
  const chart = ({positions, distances}) => {
    const heights = positions.map(position => position[2]);
    const low = Math.min(...heights),
      high = Math.max(...heights);
    const line = heights.map(
      (height, i) =>
        `${(100 * distances[i]) / distances.at(-1)},${28 - (26 * (height - low)) / (high - low)}`,
    );
    return `0,30 ${line.join(' ')} 100,30`;
  };
  const summary = ({distances, ascent, descent}) =>
    `${(distances.at(-1) / 1000).toFixed(1)} km, ${Math.round(ascent)} m up, ${Math.round(descent)} m down. Elevation: © Mapterhorn`;

  const map = document.getElementById('map');
  const polygon = document.getElementById('profile');
  const text = document.getElementById('summary');
  map.attribution = {compact: true};
  map.data = {route: {type: 'Feature', properties: {}, geometry: route}};
  map.layers = [
    {
      id: 'route',
      type: 'line',
      source: 'route',
      paint: {'line-color': '#c04020', 'line-width': 4},
    },
  ];

  queryElevation(elevation, route, {spacing: 50}).then(profile => {
    polygon.setAttribute('points', chart(profile));
    text.textContent = summary(profile);
  });
</script>
```
<!-- example:route-profile:end -->

`spacing` is the distance in meters between two heights. A smaller value finds smaller hills, so the climb and the descent
get larger.

## Read the elevation without a map

`queryElevation` does not need a map, so you can also call it on a server. The map in this example only shows where the
route is. To read the height of one place, pass a position:

```js
import {queryElevation} from '@map-jr/map-jr-gl';

const elevation = {
  tiles: ['https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'],
  encoding: 'terrarium',
  tileSize: 512,
  maxzoom: 12,
};
const {height} = await queryElevation(elevation, [7.6586, 45.9763]);
```

## See also

- [Query without a map](../guide/clicks-and-queries.md#query-without-a-map), to read other map data on a server
- [`queryElevation`](../reference/exports.md#queryelevation), to find every option and field
