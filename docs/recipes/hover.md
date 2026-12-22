# Highlight a feature under the pointer

A feature that changes its color under the pointer shows that the user can click it.

<!-- example:hover:start -->
**Map Jr**

```js [Map Jr]
// Needs <div id="map" style="height: 500px"></div> on the page.
import {createMap, points} from '@map-jr/map-jr-gl';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const NYC = [-74.0065, 40.7085];

const landings = [
  {id: 1, name: 'Whitehall Terminal', lngLat: [-74.0131, 40.7013]},
  {id: 2, name: 'Pier 11 / Wall St', lngLat: [-74.0067, 40.7034]},
  {id: 3, name: 'Battery Park City', lngLat: [-74.0181, 40.7147]},
  {id: 4, name: 'Dumbo', lngLat: [-73.9946, 40.7036]},
  {id: 5, name: 'Governors Island', lngLat: [-74.0189, 40.6928]},
  {id: 6, name: 'Corlears Hook', lngLat: [-73.9785, 40.7116]},
  {id: 7, name: 'Brooklyn Bridge Park Pier 6', lngLat: [-73.9997, 40.693]},
];
const data = {
  landings: points(landings, {
    lngLat: l => l.lngLat,
    id: l => l.id,
    properties: l => ({name: l.name}),
  }),
};
const hovered = ['boolean', ['feature-state', 'hover'], false];
const layers = [
  {
    id: 'landings',
    type: 'circle',
    source: 'landings',
    paint: {
      'circle-radius': ['case', hovered, 11, 7],
      'circle-color': ['case', hovered, '#d6453d', '#2f7fd1'],
      'circle-stroke-width': 2,
      'circle-stroke-color': '#fff',
    },
  },
];

const container = document.getElementById('map');
const readout = document.createElement('p');
container.after(readout);

const map = createMap(container, {
  style,
  initialView: {center: NYC, zoom: 13.6},
  attribution: {compact: true},
  data,
  layers,
  interactiveLayers: ['landings'],
  hoverState: true,
});

map.state.subscribe(
  state => state.hover,
  hover => {
    readout.textContent =
      hover[0]?.properties.name ?? 'Move the pointer over a ferry landing.';
  },
);
readout.textContent = 'Move the pointer over a ferry landing.';
```

**MapLibre**

```js [MapLibre]
// Needs <div id="map" style="height: 500px"></div> on the page.
import {Map} from '@map-jr/map-jr-gl/maplibre-compat';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const NYC = [-74.0065, 40.7085];

const landings = [
  {id: 1, name: 'Whitehall Terminal', lngLat: [-74.0131, 40.7013]},
  {id: 2, name: 'Pier 11 / Wall St', lngLat: [-74.0067, 40.7034]},
  {id: 3, name: 'Battery Park City', lngLat: [-74.0181, 40.7147]},
  {id: 4, name: 'Dumbo', lngLat: [-73.9946, 40.7036]},
  {id: 5, name: 'Governors Island', lngLat: [-74.0189, 40.6928]},
  {id: 6, name: 'Corlears Hook', lngLat: [-73.9785, 40.7116]},
  {id: 7, name: 'Brooklyn Bridge Park Pier 6', lngLat: [-73.9997, 40.693]},
];
const hovered = ['boolean', ['feature-state', 'hover'], false];
const layer = {
  id: 'landings',
  type: 'circle',
  source: 'landings',
  paint: {
    'circle-radius': ['case', hovered, 11, 7],
    'circle-color': ['case', hovered, '#d6453d', '#2f7fd1'],
    'circle-stroke-width': 2,
    'circle-stroke-color': '#fff',
  },
};

const map = new Map({
  container: 'map',
  style,
  center: NYC,
  zoom: 13.6,
  attributionControl: {compact: true},
});
const readout = document.createElement('p');
map.getContainer().after(readout);

map.on('load', () => {
  map.addSource('landings', {
    type: 'geojson',
    data: {
      type: 'FeatureCollection',
      features: landings.map(l => ({
        type: 'Feature',
        id: l.id,
        properties: {name: l.name},
        geometry: {type: 'Point', coordinates: l.lngLat},
      })),
    },
  });
  map.addLayer(layer);
});

let hoveredId = null;
const leave = () => {
  if (hoveredId !== null)
    map.setFeatureState({source: 'landings', id: hoveredId}, {hover: false});
  hoveredId = null;
};
map.on('mousemove', 'landings', e => {
  const feature = e.features[0];
  if (feature.id === hoveredId) return;
  leave();
  hoveredId = feature.id;
  map.setFeatureState({source: 'landings', id: hoveredId}, {hover: true});
  map.getCanvas().style.cursor = 'pointer';
  readout.textContent = feature.properties.name;
});
map.on('mouseleave', 'landings', () => {
  leave();
  map.getCanvas().style.cursor = '';
  readout.textContent = 'Move the pointer over a ferry landing.';
});
readout.textContent = 'Move the pointer over a ferry landing.';
```

**Vue**

```vue [Vue]
<script setup>
// The map fills its parent element, so give the parent a height.
import {ref} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';
import {points} from '@map-jr/map-jr-gl';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const NYC = [-74.0065, 40.7085];

const landings = [
  {id: 1, name: 'Whitehall Terminal', lngLat: [-74.0131, 40.7013]},
  {id: 2, name: 'Pier 11 / Wall St', lngLat: [-74.0067, 40.7034]},
  {id: 3, name: 'Battery Park City', lngLat: [-74.0181, 40.7147]},
  {id: 4, name: 'Dumbo', lngLat: [-73.9946, 40.7036]},
  {id: 5, name: 'Governors Island', lngLat: [-74.0189, 40.6928]},
  {id: 6, name: 'Corlears Hook', lngLat: [-73.9785, 40.7116]},
  {id: 7, name: 'Brooklyn Bridge Park Pier 6', lngLat: [-73.9997, 40.693]},
];
const data = {
  landings: points(landings, {
    lngLat: l => l.lngLat,
    id: l => l.id,
    properties: l => ({name: l.name}),
  }),
};
const hovered = ['boolean', ['feature-state', 'hover'], false];
const layers = [
  {
    id: 'landings',
    type: 'circle',
    source: 'landings',
    paint: {
      'circle-radius': ['case', hovered, 11, 7],
      'circle-color': ['case', hovered, '#d6453d', '#2f7fd1'],
      'circle-stroke-width': 2,
      'circle-stroke-color': '#fff',
    },
  },
];
const hover = ref([]);
</script>

<template>
  <MapJr
    :map-style="style"
    :initial-view="{center: NYC, zoom: 13.6}"
    :data="data"
    :layers="layers"
    :interactive-layers="['landings']"
    hover-state
    :attribution="{compact: true}"
    @hover="hover = $event.features"
  />
  <p>
    {{ hover[0]?.properties.name ?? 'Move the pointer over a ferry landing.' }}
  </p>
</template>
```

**React**

```jsx [React]
// The map fills its parent element, so give the parent a height.
import {useState} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';
import {points} from '@map-jr/map-jr-gl';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const NYC = [-74.0065, 40.7085];

const landings = [
  {id: 1, name: 'Whitehall Terminal', lngLat: [-74.0131, 40.7013]},
  {id: 2, name: 'Pier 11 / Wall St', lngLat: [-74.0067, 40.7034]},
  {id: 3, name: 'Battery Park City', lngLat: [-74.0181, 40.7147]},
  {id: 4, name: 'Dumbo', lngLat: [-73.9946, 40.7036]},
  {id: 5, name: 'Governors Island', lngLat: [-74.0189, 40.6928]},
  {id: 6, name: 'Corlears Hook', lngLat: [-73.9785, 40.7116]},
  {id: 7, name: 'Brooklyn Bridge Park Pier 6', lngLat: [-73.9997, 40.693]},
];
const data = {
  landings: points(landings, {
    lngLat: l => l.lngLat,
    id: l => l.id,
    properties: l => ({name: l.name}),
  }),
};
const hovered = ['boolean', ['feature-state', 'hover'], false];
const layers = [
  {
    id: 'landings',
    type: 'circle',
    source: 'landings',
    paint: {
      'circle-radius': ['case', hovered, 11, 7],
      'circle-color': ['case', hovered, '#d6453d', '#2f7fd1'],
      'circle-stroke-width': 2,
      'circle-stroke-color': '#fff',
    },
  },
];

export default function Hover() {
  const [hover, setHover] = useState([]);
  return (
    <>
      <MapJr
        mapStyle={style}
        initialView={{center: NYC, zoom: 13.6}}
        data={data}
        layers={layers}
        interactiveLayers={['landings']}
        hoverState
        attribution={{compact: true}}
        onHover={e => setHover(e.features)}
      />
      <p>
        {hover[0]?.properties.name ?? 'Move the pointer over a ferry landing.'}
      </p>
    </>
  );
}
```

**Svelte**

```svelte [Svelte]
<script>
  import {mapJr, mapState} from '@map-jr/map-jr-gl/svelte';
  import {points} from '@map-jr/map-jr-gl';

  const landings = [
    {id: 1, name: 'Whitehall Terminal', lngLat: [-74.0131, 40.7013]},
    {id: 2, name: 'Pier 11 / Wall St', lngLat: [-74.0067, 40.7034]},
    {id: 3, name: 'Battery Park City', lngLat: [-74.0181, 40.7147]},
    {id: 4, name: 'Dumbo', lngLat: [-73.9946, 40.7036]},
    {id: 5, name: 'Governors Island', lngLat: [-74.0189, 40.6928]},
    {id: 6, name: 'Corlears Hook', lngLat: [-73.9785, 40.7116]},
    {id: 7, name: 'Brooklyn Bridge Park Pier 6', lngLat: [-73.9997, 40.693]},
  ];
  const data = {
    landings: points(landings, {
      lngLat: l => l.lngLat,
      id: l => l.id,
      properties: l => ({name: l.name}),
    }),
  };
  const hovered = ['boolean', ['feature-state', 'hover'], false];
  const layers = [
    {
      id: 'landings',
      type: 'circle',
      source: 'landings',
      paint: {
        'circle-radius': ['case', hovered, 11, 7],
        'circle-color': ['case', hovered, '#d6453d', '#2f7fd1'],
        'circle-stroke-width': 2,
        'circle-stroke-color': '#fff',
      },
    },
  ];

  const description = {
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    initialView: {center: [-74.0065, 40.7085], zoom: 13.6},
    attribution: {compact: true},
    data,
    layers,
    interactiveLayers: ['landings'],
    hoverState: true,
  };
  let map = $state(null);
  const live = $derived(map && mapState(map));
</script>

<div
  use:mapJr={{description, ready: instance => (map = instance)}}
  style="height: 500px"
></div>
<p>
  {$live?.hover[0]?.properties.name ?? 'Move the pointer over a ferry landing.'}
</p>
```

**`<map-jr>`**

```html [<map-jr>]
<!doctype html>
<meta charset="utf-8" />
<title>Highlight the feature under the pointer</title>
<map-jr
  id="map"
  map-style="https://styles.map-jr.org/1/elevation-zero.json"
  center="-74.0065,40.7085"
  zoom="13.6"
  interactive-layers="landings"
  hover-state
  style="height: 500px"
></map-jr>
<p id="readout">Move the pointer over a ferry landing.</p>
<script type="module">
  import '@map-jr/map-jr-gl/element';
  import {points} from '@map-jr/map-jr-gl';

  const landings = [
    {id: 1, name: 'Whitehall Terminal', lngLat: [-74.0131, 40.7013]},
    {id: 2, name: 'Pier 11 / Wall St', lngLat: [-74.0067, 40.7034]},
    {id: 3, name: 'Battery Park City', lngLat: [-74.0181, 40.7147]},
    {id: 4, name: 'Dumbo', lngLat: [-73.9946, 40.7036]},
    {id: 5, name: 'Governors Island', lngLat: [-74.0189, 40.6928]},
    {id: 6, name: 'Corlears Hook', lngLat: [-73.9785, 40.7116]},
    {id: 7, name: 'Brooklyn Bridge Park Pier 6', lngLat: [-73.9997, 40.693]},
  ];
  const data = {
    landings: points(landings, {
      lngLat: l => l.lngLat,
      id: l => l.id,
      properties: l => ({name: l.name}),
    }),
  };
  const hovered = ['boolean', ['feature-state', 'hover'], false];
  const layers = [
    {
      id: 'landings',
      type: 'circle',
      source: 'landings',
      paint: {
        'circle-radius': ['case', hovered, 11, 7],
        'circle-color': ['case', hovered, '#d6453d', '#2f7fd1'],
        'circle-stroke-width': 2,
        'circle-stroke-color': '#fff',
      },
    },
  ];

  const map = document.getElementById('map');
  const readout = document.getElementById('readout');
  map.attribution = {compact: true};
  map.data = data;
  map.layers = layers;

  map.addEventListener('map-hover', event => {
    readout.textContent =
      event.detail.features[0]?.properties.name ??
      'Move the pointer over a ferry landing.';
  });
</script>
```
<!-- example:hover:end -->

`hoverState: true` sets the state `hover` on the feature under the pointer, and the paint properties read it with
`['feature-state', 'hover']`. Each feature needs an `id`. With the MapLibre compat entry, the example sets the state with
`setFeatureState`.

## See also

- [Clicks, hover and queries](../guide/clicks-and-queries.md), to respond to clicks and to keep a feature selected
- [Query what is at a position](query.md), to find the features of the style
