# Trim a route by its progress

This example draws a route on a map and shows a slider below it. The slider sets how much of the route the map draws,
from its start, by moving the stop of a `step` expression in `line-gradient`.

<!-- example:trim-route:start -->
**Map Jr**

```js [Map Jr]
// The module script of a page that has <div id="map" style="height:
// 500px"></div>. A slider below the map sets how much of a route the map draws,
// from its start.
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

// `line-progress` is the distance along the line from 0 to 1. The step draws
// the line up to `progress` and nothing after it.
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

// A key of `data` makes a GeoJSON source with that id.
const map = createMap(container, {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.0052, 40.7082], zoom: 13.6},
  data: {route},
  layers: [routeLayer(1)],
  attribution: {compact: true},
});

// A new stop changes only the paint of the layer. The map does not build the
// tiles of the source again, so the slider can move the stop in every frame.
slider.addEventListener('input', () =>
  map.patch({layers: [routeLayer(Number(slider.value))]}),
);
```

**MapLibre**

```js [MapLibre]
// The module script of a page that has <div id="map" style="height:
// 500px"></div>. A slider below the map sets how much of a route the map draws,
// from its start.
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

// `line-progress` is the distance along the line from 0 to 1. The step draws
// the line up to `progress` and nothing after it.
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
  // MapLibre GL JS needs `lineMetrics: true` for `line-gradient`. Map Jr. GL
  // accepts it and does not need it.
  map.addSource('route', {type: 'geojson', lineMetrics: true, data: route});
  map.addLayer({
    id: 'route',
    type: 'line',
    source: 'route',
    layout: {'line-cap': 'round', 'line-join': 'round'},
    paint: {'line-width': 6, 'line-gradient': gradient(1)},
  });
});

// A new stop changes only the paint of the layer. The map does not build the
// tiles of the source again, so the slider can move the stop in every frame.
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
// A key of `data` makes a GeoJSON source with that id.
const data = {route};
const progress = ref(1);
// `line-progress` is the distance along the line from 0 to 1. The step draws
// the line up to `progress` and nothing after it.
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
  <!--
    A new stop changes only the paint of the layer. The map does not build the
    tiles of the source again.
  -->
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
// A key of `data` makes a GeoJSON source with that id.
const data = {route};
const initialView = {center: [-74.0052, 40.7082], zoom: 13.6};

export default function TrimRoute() {
  const [progress, setProgress] = useState(1);
  // `line-progress` is the distance along the line from 0 to 1. The step draws
  // the line up to `progress` and nothing after it. A new stop changes only the
  // paint of the layer. The map does not build the tiles of the source again.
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

  // `line-progress` is the distance along the line from 0 to 1. The step draws
  // the line up to `progress` and nothing after it. A new stop changes only the
  // paint of the layer. The map does not build the tiles of the source again.
  const description = $derived({
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    initialView: {center: [-74.0052, 40.7082], zoom: 13.6},
    // A key of `data` makes a GeoJSON source with that id.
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
<!--
  The slider below the map sets
  how much of a route the map
  draws, from its start.
-->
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

  // `line-progress` is the
  // distance along the line from
  // 0 to 1. The step draws the
  // line up to `progress` and
  // nothing after it.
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
  // A key of `data` makes a
  // GeoJSON source with that id.
  map.data = {route};
  map.layers = [routeLayer(1)];

  // A new stop changes only the
  // paint of the layer. The map
  // does not build the tiles of
  // the source again.
  slider.addEventListener('input', () => {
    map.layers = [routeLayer(Number(slider.value))];
  });
</script>
```
<!-- example:trim-route:end -->

## How it works

- [`line-progress`](https://maplibre.org/maplibre-style-spec/expressions/#line-progress) is the distance along the
  line, from 0 at its start to 1 at its end. A `step` on it gives the color up to the stop and a transparent color
  after it. `line-trim-offset` of Mapbox GL JS is not supported: this is the way to trim a line.
- In the main API (`@map-jr/map-jr-gl`), a key of [`data`](../reference/description.md#data) makes a GeoJSON source, and
  [`layers`](../reference/description.md#layers) adds the layer. `patch` and `update()` with a new stop change the
  paint of the layer.
- In the compat entry (`@map-jr/map-jr-gl/maplibre-compat`), `setPaintProperty` changes the stop. MapLibre GL JS needs
  `lineMetrics: true` on the source, so the example sets it. Map Jr. GL accepts the option and measures the line
  itself, so both entries draw the gradient without it and give no warning.
- A new stop does not build the tiles of the source again, so the slider can move it in every frame of an animation. To
  set `line-gradient` on a layer that has none, or to remove it, builds the tiles once.
- The step has no soft edge. To soften the cut, use `interpolate` with two stops that are near each other.

## See also

- [`line-gradient` and the GeoJSON option `lineMetrics`](../reference/maplibre-differences.md#line-gradient-and-the-geojson-option-linemetrics)
  for how this library differs from MapLibre GL JS.
- [Change paint values without a transition](sky.md#changes-of-paint-values-without-a-transition) to set the time over
  which a changed paint value moves.
