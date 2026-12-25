# Filter points with a slider

Let people choose which points the map shows, such as only the strong earthquakes. The map filters the points while the
user moves the slider, and a legend explains the colors.

<!-- example:filter-slider:start -->
**Map Jr**

```js [Map Jr]
// Needs <div id="map" style="height: 500px"></div> on the page.
import {createMap} from '@map-jr/map-jr-gl';

const earthquakes =
  'https://maplibre.org/maplibre-gl-js/docs/assets/earthquakes.geojson';

// The layer and the legend read the same list: each color starts at a
// magnitude.
const steps = [
  {from: 0, color: '#f6c85f'},
  {from: 2, color: '#ee8a3c'},
  {from: 4, color: '#d6453d'},
  {from: 6, color: '#7a1733'},
];
const layer = {
  id: 'earthquakes',
  type: 'circle',
  source: 'earthquakes',
  filter: ['>=', ['get', 'mag'], ['global-state', 'minimum']],
  paint: {
    'circle-color': [
      'step',
      ['get', 'mag'],
      steps[0].color,
      ...steps.slice(1).flatMap(step => [step.from, step.color]),
    ],
    'circle-radius': 5,
    'circle-stroke-color': '#fff',
    'circle-stroke-width': 1,
  },
};

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-103.6, 40.7], zoom: 3},
  attribution: {compact: true},
  data: {earthquakes},
  layers: [layer],
  globalState: {minimum: 0},
});

const label = document.createElement('label');
const slider = Object.assign(document.createElement('input'), {
  type: 'range',
  min: 0,
  max: 7,
  step: 0.5,
  value: 0,
});
label.append('Smallest magnitude', slider);
const legend = document.createElement('p');
for (const {from, color} of steps) {
  const dot = document.createElement('span');
  dot.style.color = color;
  dot.textContent = ' ● ';
  legend.append(dot, `from ${from}`);
}
map.container.after(label, legend);

slider.addEventListener('input', () =>
  map.patch({globalState: {minimum: Number(slider.value)}}),
);
```

**MapLibre**

```js [MapLibre]
// Needs <div id="map" style="height: 500px"></div> on the page.
import {Map} from '@map-jr/map-jr-gl/maplibre-compat';

const earthquakes =
  'https://maplibre.org/maplibre-gl-js/docs/assets/earthquakes.geojson';

// The layer and the legend read the same list: each color starts at a
// magnitude.
const steps = [
  {from: 0, color: '#f6c85f'},
  {from: 2, color: '#ee8a3c'},
  {from: 4, color: '#d6453d'},
  {from: 6, color: '#7a1733'},
];
const layer = {
  id: 'earthquakes',
  type: 'circle',
  source: 'earthquakes',
  filter: ['>=', ['get', 'mag'], ['global-state', 'minimum']],
  paint: {
    'circle-color': [
      'step',
      ['get', 'mag'],
      steps[0].color,
      ...steps.slice(1).flatMap(step => [step.from, step.color]),
    ],
    'circle-radius': 5,
    'circle-stroke-color': '#fff',
    'circle-stroke-width': 1,
  },
};

const map = new Map({
  container: 'map',
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [-103.6, 40.7],
  zoom: 3,
  attributionControl: {compact: true},
});

const label = document.createElement('label');
const slider = Object.assign(document.createElement('input'), {
  type: 'range',
  min: 0,
  max: 7,
  step: 0.5,
  value: 0,
});
label.append('Smallest magnitude', slider);
const legend = document.createElement('p');
for (const {from, color} of steps) {
  const dot = document.createElement('span');
  dot.style.color = color;
  dot.textContent = ' ● ';
  legend.append(dot, `from ${from}`);
}
map.getContainer().after(label, legend);

map.on('load', () => {
  map.setGlobalStateProperty('minimum', Number(slider.value));
  map.addSource('earthquakes', {type: 'geojson', data: earthquakes});
  map.addLayer(layer);
  slider.addEventListener('input', () =>
    map.setGlobalStateProperty('minimum', Number(slider.value)),
  );
});
```

**Vue**

```vue [Vue]
<script setup>
import {ref} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const earthquakes =
  'https://maplibre.org/maplibre-gl-js/docs/assets/earthquakes.geojson';

// The layer and the legend read the same list: each color starts at a
// magnitude.
const steps = [
  {from: 0, color: '#f6c85f'},
  {from: 2, color: '#ee8a3c'},
  {from: 4, color: '#d6453d'},
  {from: 6, color: '#7a1733'},
];
const layer = {
  id: 'earthquakes',
  type: 'circle',
  source: 'earthquakes',
  filter: ['>=', ['get', 'mag'], ['global-state', 'minimum']],
  paint: {
    'circle-color': [
      'step',
      ['get', 'mag'],
      steps[0].color,
      ...steps.slice(1).flatMap(step => [step.from, step.color]),
    ],
    'circle-radius': 5,
    'circle-stroke-color': '#fff',
    'circle-stroke-width': 1,
  },
};

const minimum = ref(0);
</script>

<template>
  <div style="height: 400px">
    <MapJr
      :map-style="style"
      :initial-view="{center: [-103.6, 40.7], zoom: 3}"
      :data="{earthquakes}"
      :layers="[layer]"
      :global-state="{minimum}"
      :attribution="{compact: true}"
    />
  </div>
  <label
    >Smallest magnitude
    <input v-model.number="minimum" type="range" min="0" max="7" step="0.5"
  /></label>
  <p>
    <template v-for="step in steps" :key="step.from">
      <span :style="{color: step.color}"> ● </span>from {{ step.from }}
    </template>
  </p>
</template>
```

**React**

```jsx [React]
import {useState} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const earthquakes =
  'https://maplibre.org/maplibre-gl-js/docs/assets/earthquakes.geojson';

// The layer and the legend read the same list: each color starts at a
// magnitude.
const steps = [
  {from: 0, color: '#f6c85f'},
  {from: 2, color: '#ee8a3c'},
  {from: 4, color: '#d6453d'},
  {from: 6, color: '#7a1733'},
];
const layer = {
  id: 'earthquakes',
  type: 'circle',
  source: 'earthquakes',
  filter: ['>=', ['get', 'mag'], ['global-state', 'minimum']],
  paint: {
    'circle-color': [
      'step',
      ['get', 'mag'],
      steps[0].color,
      ...steps.slice(1).flatMap(step => [step.from, step.color]),
    ],
    'circle-radius': 5,
    'circle-stroke-color': '#fff',
    'circle-stroke-width': 1,
  },
};

const data = {earthquakes};

export default function FilterSlider() {
  const [minimum, setMinimum] = useState(0);
  return (
    <>
      <div style={{height: 400}}>
        <MapJr
          mapStyle={style}
          initialView={{center: [-103.6, 40.7], zoom: 3}}
          data={data}
          layers={[layer]}
          globalState={{minimum}}
          attribution={{compact: true}}
        />
      </div>
      <label>
        Smallest magnitude{' '}
        <input
          type="range"
          min="0"
          max="7"
          step="0.5"
          value={minimum}
          onChange={e => setMinimum(Number(e.target.value))}
        />
      </label>
      <p>
        {steps.map(({from, color}) => (
          <span key={from}>
            <span style={{color}}> ● </span>from {from}
          </span>
        ))}
      </p>
    </>
  );
}
```

**Svelte**

```svelte [Svelte]
<script>
  import {mapJr} from '@map-jr/map-jr-gl/svelte';

  const earthquakes =
    'https://maplibre.org/maplibre-gl-js/docs/assets/earthquakes.geojson';

  // The layer and the legend read the same list: each color starts at a
  // magnitude.
  const steps = [
    {from: 0, color: '#f6c85f'},
    {from: 2, color: '#ee8a3c'},
    {from: 4, color: '#d6453d'},
    {from: 6, color: '#7a1733'},
  ];
  const layer = {
    id: 'earthquakes',
    type: 'circle',
    source: 'earthquakes',
    filter: ['>=', ['get', 'mag'], ['global-state', 'minimum']],
    paint: {
      'circle-color': [
        'step',
        ['get', 'mag'],
        steps[0].color,
        ...steps.slice(1).flatMap(step => [step.from, step.color]),
      ],
      'circle-radius': 5,
      'circle-stroke-color': '#fff',
      'circle-stroke-width': 1,
    },
  };

  let minimum = $state(0);
  const description = $derived({
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    initialView: {center: [-103.6, 40.7], zoom: 3},
    attribution: {compact: true},
    data: {earthquakes},
    layers: [layer],
    globalState: {minimum},
  });
</script>

<div {@attach mapJr({description})} style="height: 500px"></div>
<label
  >Smallest magnitude <input
    type="range"
    min="0"
    max="7"
    step="0.5"
    bind:value={minimum}
  /></label
>
<p>
  {#each steps as step}
    <span style:color={step.color}>&nbsp;●&nbsp;</span>from {step.from}
  {/each}
</p>
```

**`<map-jr>`**

```html [<map-jr>]
<!doctype html>
<meta charset="utf-8" />
<title>Filter points with a slider</title>
<map-jr
  id="map"
  map-style="https://styles.map-jr.org/1/elevation-zero.json"
  center="-103.6,40.7"
  zoom="3"
  attribution-compact
  style="height: 500px"
></map-jr>
<label
  >Smallest magnitude
  <input id="slider" type="range" min="0" max="7" step="0.5" value="0"
/></label>
<p id="legend"></p>
<script type="module">
  import '@map-jr/map-jr-gl/element';

  const earthquakes =
    'https://maplibre.org/maplibre-gl-js/docs/assets/earthquakes.geojson';

  // The layer and the legend read
  // the same list: each color
  // starts at a magnitude.
  const steps = [
    {from: 0, color: '#f6c85f'},
    {from: 2, color: '#ee8a3c'},
    {from: 4, color: '#d6453d'},
    {from: 6, color: '#7a1733'},
  ];
  const layer = {
    id: 'earthquakes',
    type: 'circle',
    source: 'earthquakes',
    filter: ['>=', ['get', 'mag'], ['global-state', 'minimum']],
    paint: {
      'circle-color': [
        'step',
        ['get', 'mag'],
        steps[0].color,
        ...steps.slice(1).flatMap(step => [step.from, step.color]),
      ],
      'circle-radius': 5,
      'circle-stroke-color': '#fff',
      'circle-stroke-width': 1,
    },
  };

  const map = document.getElementById('map');
  const slider = document.getElementById('slider');
  const legend = document.getElementById('legend');
  map.data = {earthquakes};
  map.layers = [layer];
  map.globalState = {minimum: 0};

  for (const {from, color} of steps) {
    const dot = document.createElement('span');
    dot.style.color = color;
    dot.textContent = ' ● ';
    legend.append(dot, `from ${from}`);
  }

  slider.addEventListener('input', () => {
    map.globalState = {minimum: Number(slider.value)};
  });
</script>
```
<!-- example:filter-slider:end -->

`global-state` reads a value that you set on the map. A new `minimum` changes the `filter` of the layer, so your code
does not change the layer or the data.

`step` gives each point the color of its magnitude. The first color is for the values below the first number of the
list, and each number starts the next color.

## Change the color without steps

To change the color gradually, use `interpolate` instead of `step`:

```js
const color = [
  'interpolate',
  ['linear'],
  ['get', 'mag'],
  0,
  '#f6c85f',
  7,
  '#7a1733',
];
```

## See also

- [Set the color and size from the data](../guide/data.md#set-the-color-and-size-from-the-data), to make a larger circle
  for a larger value
- [`globalState`](../reference/description.md#globalstate), to give the value a default in the style
- [Group points into clusters](clusters.md), to show fewer points when the map is zoomed out
