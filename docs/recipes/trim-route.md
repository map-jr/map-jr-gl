# Show the progress along a route

This example draws only the first part of a route, such as the part that a delivery driver has completed. The slider sets
how much of the route the map draws.

<!-- example:trim-route:start -->
**Map Jr**

```js [Map Jr]
// Needs <div id="map" style="height: 500px"></div> on the page.
import {createMap} from '@map-jr/map-jr-gl';

const route = {
  type: 'Feature',
  properties: {},
  geometry: {
    type: 'LineString',
    coordinates: [
      [-74.0134, 40.7033],
      [-74.0105, 40.7048],
      [-74.0079, 40.7061],
      [-74.0062, 40.7092],
      [-74.0041, 40.7119],
      [-74.0012, 40.7131],
      [-73.9985, 40.7108],
      [-73.9969, 40.7061],
    ],
  },
};

// `line-progress` is 0 at the start of the line and 1 at its end. The line is
// transparent after `progress`.
const routeLayer = progress => ({
  id: 'route',
  type: 'line',
  source: 'route',
  layout: {'line-cap': 'round', 'line-join': 'round'},
  paint: {
    'line-width': 6,
    'line-gradient': [
      'step',
      ['line-progress'],
      '#3887be',
      progress,
      'rgba(0, 0, 0, 0)',
    ],
  },
});

const container = document.getElementById('map');
const slider = Object.assign(document.createElement('input'), {
  type: 'range',
  min: 0,
  max: 1,
  step: 0.01,
  value: 1,
  ariaLabel: 'Progress',
});
container.after(slider);

const map = createMap(container, {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.0052, 40.7082], zoom: 13.6},
  data: {route},
  layers: [routeLayer(1)],
  attribution: {compact: true},
});

slider.addEventListener('input', () =>
  map.patch({layers: [routeLayer(Number(slider.value))]}),
);
```

**MapLibre**

```js [MapLibre]
// Needs <div id="map" style="height: 500px"></div> on the page.
import {Map} from '@map-jr/map-jr-gl/maplibre-compat';

const route = {
  type: 'Feature',
  properties: {},
  geometry: {
    type: 'LineString',
    coordinates: [
      [-74.0134, 40.7033],
      [-74.0105, 40.7048],
      [-74.0079, 40.7061],
      [-74.0062, 40.7092],
      [-74.0041, 40.7119],
      [-74.0012, 40.7131],
      [-73.9985, 40.7108],
      [-73.9969, 40.7061],
    ],
  },
};

// `line-progress` is 0 at the start of the line and 1 at its end. The line is
// transparent after `progress`.
const gradient = progress => [
  'step',
  ['line-progress'],
  '#3887be',
  progress,
  'rgba(0, 0, 0, 0)',
];

const map = new Map({
  container: 'map',
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [-74.0052, 40.7082],
  zoom: 13.6,
  attributionControl: {compact: true},
});
const slider = Object.assign(document.createElement('input'), {
  type: 'range',
  min: 0,
  max: 1,
  step: 0.01,
  value: 1,
  ariaLabel: 'Progress',
});
map.getContainer().after(slider);

map.on('load', () => {
  map.addSource('route', {type: 'geojson', lineMetrics: true, data: route});
  map.addLayer({
    id: 'route',
    type: 'line',
    source: 'route',
    layout: {'line-cap': 'round', 'line-join': 'round'},
    paint: {'line-width': 6, 'line-gradient': gradient(1)},
  });
});

slider.addEventListener('input', () =>
  map.setPaintProperty(
    'route',
    'line-gradient',
    gradient(Number(slider.value)),
  ),
);
```

**Vue**

```vue [Vue]
<script setup>
// The map fills its parent element, so give the parent a height.
import {computed, ref} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const route = {
  type: 'Feature',
  properties: {},
  geometry: {
    type: 'LineString',
    coordinates: [
      [-74.0134, 40.7033],
      [-74.0105, 40.7048],
      [-74.0079, 40.7061],
      [-74.0062, 40.7092],
      [-74.0041, 40.7119],
      [-74.0012, 40.7131],
      [-73.9985, 40.7108],
      [-73.9969, 40.7061],
    ],
  },
};
const data = {route};
const progress = ref(1);
// `line-progress` is 0 at the start of the line and 1 at its end. The line is
// transparent after `progress`.
const layers = computed(() => [
  {
    id: 'route',
    type: 'line',
    source: 'route',
    layout: {'line-cap': 'round', 'line-join': 'round'},
    paint: {
      'line-width': 6,
      'line-gradient': [
        'step',
        ['line-progress'],
        '#3887be',
        progress.value,
        'rgba(0, 0, 0, 0)',
      ],
    },
  },
]);
</script>

<template>
  <MapJr
    :map-style="style"
    :initial-view="{center: [-74.0052, 40.7082], zoom: 13.6}"
    :data="data"
    :layers="layers"
    :attribution="{compact: true}"
  />
  <input
    v-model.number="progress"
    type="range"
    min="0"
    max="1"
    step="0.01"
    aria-label="Progress"
  />
</template>
```

**React**

```jsx [React]
// The map fills its parent element, so give the parent a height.
import {useMemo, useState} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const route = {
  type: 'Feature',
  properties: {},
  geometry: {
    type: 'LineString',
    coordinates: [
      [-74.0134, 40.7033],
      [-74.0105, 40.7048],
      [-74.0079, 40.7061],
      [-74.0062, 40.7092],
      [-74.0041, 40.7119],
      [-74.0012, 40.7131],
      [-73.9985, 40.7108],
      [-73.9969, 40.7061],
    ],
  },
};
const data = {route};
const initialView = {center: [-74.0052, 40.7082], zoom: 13.6};

export default function TrimRoute() {
  const [progress, setProgress] = useState(1);
  // `line-progress` is 0 at the start of the line and 1 at its end. The line is
  // transparent after `progress`.
  const layers = useMemo(
    () => [
      {
        id: 'route',
        type: 'line',
        source: 'route',
        layout: {'line-cap': 'round', 'line-join': 'round'},
        paint: {
          'line-width': 6,
          'line-gradient': [
            'step',
            ['line-progress'],
            '#3887be',
            progress,
            'rgba(0, 0, 0, 0)',
          ],
        },
      },
    ],
    [progress],
  );
  return (
    <>
      <MapJr
        mapStyle={style}
        initialView={initialView}
        data={data}
        layers={layers}
        attribution={{compact: true}}
      />
      <input
        type="range"
        min="0"
        max="1"
        step="0.01"
        aria-label="Progress"
        value={progress}
        onChange={e => setProgress(Number(e.target.value))}
      />
    </>
  );
}
```

**Svelte**

```svelte [Svelte]
<script>
  import {mapJr} from '@map-jr/map-jr-gl/svelte';

  const route = {
    type: 'Feature',
    properties: {},
    geometry: {
      type: 'LineString',
      coordinates: [
        [-74.0134, 40.7033],
        [-74.0105, 40.7048],
        [-74.0079, 40.7061],
        [-74.0062, 40.7092],
        [-74.0041, 40.7119],
        [-74.0012, 40.7131],
        [-73.9985, 40.7108],
        [-73.9969, 40.7061],
      ],
    },
  };
  let progress = $state(1);

  // `line-progress` is 0 at the start of the line and 1 at its end. The line is
  // transparent after `progress`.
  const description = $derived({
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    initialView: {center: [-74.0052, 40.7082], zoom: 13.6},
    data: {route},
    layers: [
      {
        id: 'route',
        type: 'line',
        source: 'route',
        layout: {'line-cap': 'round', 'line-join': 'round'},
        paint: {
          'line-width': 6,
          'line-gradient': [
            'step',
            ['line-progress'],
            '#3887be',
            progress,
            'rgba(0, 0, 0, 0)',
          ],
        },
      },
    ],
    attribution: {compact: true},
  });
</script>

<div use:mapJr={{description}} style="height: 500px"></div>
<input
  type="range"
  min="0"
  max="1"
  step="0.01"
  aria-label="Progress"
  bind:value={progress}
/>
```

**`<map-jr>`**

```html [<map-jr>]
<!doctype html>
<meta charset="utf-8" />
<title>Trim a route by its progress</title>
<map-jr
  id="map"
  map-style="https://styles.map-jr.org/1/elevation-zero.json"
  center="-74.0052,40.7082"
  zoom="13.6"
  style="height: 500px"
></map-jr>
<input
  id="progress"
  type="range"
  min="0"
  max="1"
  step="0.01"
  value="1"
  aria-label="Progress"
/>
<script type="module">
  import '@map-jr/map-jr-gl/element';

  const route = {
    type: 'Feature',
    properties: {},
    geometry: {
      type: 'LineString',
      coordinates: [
        [-74.0134, 40.7033],
        [-74.0105, 40.7048],
        [-74.0079, 40.7061],
        [-74.0062, 40.7092],
        [-74.0041, 40.7119],
        [-74.0012, 40.7131],
        [-73.9985, 40.7108],
        [-73.9969, 40.7061],
      ],
    },
  };

  // `line-progress` is 0 at the
  // start of the line and 1 at
  // its end. The line is
  // transparent after `progress`.
  const routeLayer = progress => ({
    id: 'route',
    type: 'line',
    source: 'route',
    layout: {'line-cap': 'round', 'line-join': 'round'},
    paint: {
      'line-width': 6,
      'line-gradient': [
        'step',
        ['line-progress'],
        '#3887be',
        progress,
        'rgba(0, 0, 0, 0)',
      ],
    },
  });

  const map = document.getElementById('map');
  const slider = document.getElementById('progress');
  map.attribution = {compact: true};
  map.data = {route};
  map.layers = [routeLayer(1)];

  slider.addEventListener('input', () => {
    map.layers = [routeLayer(Number(slider.value))];
  });
</script>
```
<!-- example:trim-route:end -->

`line-gradient` sets the color along the line, and `step` changes the color at `progress`. To show the rest of the route in
another color, replace `'rgba(0, 0, 0, 0)'` with that color.

See [Move a point smoothly](../guide/animation.md#move-a-point-smoothly) to show the driver on the route.
