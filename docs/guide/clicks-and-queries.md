# Clicks, hover and queries

People can click your data, and a layer can highlight what is under the pointer. Your code can also ask what is at a
position on the map, and it can read map data without a map.

## Respond to a click on your data

**Map Jr**

```js [Map Jr]
import {createMap, points} from '@map-jr/map-jr-gl';

const stations = [
  {id: 1, name: 'City Hall', bikes: 12, lngLat: [-74.006, 40.7128]},
  {id: 2, name: 'Union Square', bikes: 3, lngLat: [-73.9904, 40.7359]},
  {id: 3, name: 'Dumbo', bikes: 0, lngLat: [-73.9885, 40.7033]},
];
const data = {
  stations: points(stations, {
    lngLat: station => station.lngLat,
    id: station => station.id,
  }),
};

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-73.997, 40.72], zoom: 12},
  data,
  layers: [
    {
      id: 'stations',
      type: 'circle',
      source: 'stations',
      paint: {'circle-radius': 9, 'circle-color': '#2f7fd1'},
    },
  ],
  interactiveLayers: ['stations'],
  onClick: event => {
    const station = event.features[0];
    if (station) alert(`${station.properties.bikes} bikes`);
  },
});
```

**MapLibre**

```js [MapLibre]
import {Map} from '@map-jr/map-jr-gl/maplibre-compat';

const stations = [
  {id: 1, name: 'City Hall', bikes: 12, lngLat: [-74.006, 40.7128]},
  {id: 2, name: 'Union Square', bikes: 3, lngLat: [-73.9904, 40.7359]},
  {id: 3, name: 'Dumbo', bikes: 0, lngLat: [-73.9885, 40.7033]},
];
const data = {
  type: 'FeatureCollection',
  features: stations.map(({id, name, bikes, lngLat}) => ({
    type: 'Feature',
    id,
    properties: {name, bikes},
    geometry: {type: 'Point', coordinates: lngLat},
  })),
};

const map = new Map({
  container: 'map',
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [-73.997, 40.72],
  zoom: 12,
});

map.on('load', () => {
  map.addSource('stations', {type: 'geojson', data});
  map.addLayer({
    id: 'stations',
    type: 'circle',
    source: 'stations',
    paint: {'circle-radius': 9, 'circle-color': '#2f7fd1'},
  });
});

// Only a click on a feature of the layer stations calls this function.
map.on('click', 'stations', event => {
  alert(`${event.features[0].properties.bikes} bikes`);
});
```

**Vue**

```vue [Vue]
<script setup>
import {MapJr} from '@map-jr/map-jr-gl/vue';
import {points} from '@map-jr/map-jr-gl';

const stations = [
  {id: 1, name: 'City Hall', bikes: 12, lngLat: [-74.006, 40.7128]},
  {id: 2, name: 'Union Square', bikes: 3, lngLat: [-73.9904, 40.7359]},
  {id: 3, name: 'Dumbo', bikes: 0, lngLat: [-73.9885, 40.7033]},
];
const data = {
  stations: points(stations, {
    lngLat: station => station.lngLat,
    id: station => station.id,
  }),
};
const layers = [
  {
    id: 'stations',
    type: 'circle',
    source: 'stations',
    paint: {'circle-radius': 9, 'circle-color': '#2f7fd1'},
  },
];

function showBikes(event) {
  const station = event.features[0];
  if (station) alert(`${station.properties.bikes} bikes`);
}
</script>

<template>
  <div style="height: 400px">
    <MapJr
      map-style="https://styles.map-jr.org/1/elevation-zero.json"
      :initial-view="{center: [-73.997, 40.72], zoom: 12}"
      :data="data"
      :layers="layers"
      :interactive-layers="['stations']"
      @click="showBikes"
    />
  </div>
</template>
```

**React**

```jsx [React]
import {MapJr} from '@map-jr/map-jr-gl/react';
import {points} from '@map-jr/map-jr-gl';

const stations = [
  {id: 1, name: 'City Hall', bikes: 12, lngLat: [-74.006, 40.7128]},
  {id: 2, name: 'Union Square', bikes: 3, lngLat: [-73.9904, 40.7359]},
  {id: 3, name: 'Dumbo', bikes: 0, lngLat: [-73.9885, 40.7033]},
];
const data = {
  stations: points(stations, {
    lngLat: station => station.lngLat,
    id: station => station.id,
  }),
};
const layers = [
  {
    id: 'stations',
    type: 'circle',
    source: 'stations',
    paint: {'circle-radius': 9, 'circle-color': '#2f7fd1'},
  },
];

function showBikes(event) {
  const station = event.features[0];
  if (station) alert(`${station.properties.bikes} bikes`);
}

export default function Stations() {
  return (
    <div style={{height: 400}}>
      <MapJr
        mapStyle="https://styles.map-jr.org/1/elevation-zero.json"
        initialView={{center: [-73.997, 40.72], zoom: 12}}
        data={data}
        layers={layers}
        interactiveLayers={['stations']}
        onClick={showBikes}
      />
    </div>
  );
}
```

`event.features` lists the stations under the pointer, with the top station first. The fields of a station are in its
`properties`, and `event.lngLat` is the position of the click.

`interactiveLayers` lists the layers that people can click. A click that misses every station also calls the function,
with an empty `event.features`, so the code checks that there is a `station`.

## Highlight the feature under the pointer

A layer can draw a feature in a different way while the pointer is over it. This uses a state, which is a value that
your code sets on one feature without a change of the data. First, make the `paint` of the layer depend on a state with
the name `hover`:

```js
const paint = {
  'circle-radius': 9,
  'circle-color': [
    'case',
    ['boolean', ['feature-state', 'hover'], false],
    '#d6453d',
    '#2f7fd1',
  ],
};
```

Then turn the state `hover` on for the station under the pointer:

**Map Jr**

```js uses=map [Map Jr]
map.patch({hoverState: true});
```

**MapLibre**

```js uses=map [MapLibre]
// hoverState is an option of createMap. This code sets the state itself.
let hovered = null;

map.on('mousemove', 'stations', event => {
  setHovered(event.features[0].id);
});
map.on('mouseleave', 'stations', () => {
  setHovered(null);
});

function setHovered(id) {
  if (hovered !== null) {
    map.setFeatureState({source: 'stations', id: hovered}, {hover: false});
  }
  hovered = id;
  if (hovered !== null) {
    map.setFeatureState({source: 'stations', id: hovered}, {hover: true});
  }
}
```

**Vue**

```vue uses=MapJr,data,layers [Vue]
<MapJr
  :data="data"
  :layers="layers"
  :interactive-layers="['stations']"
  hover-state
/>
```

**React**

```jsx uses=MapJr,data,layers [React]
<MapJr
  data={data}
  layers={layers}
  interactiveLayers={['stations']}
  hoverState
/>
```

`hoverState` turns `hover` on for the feature under the pointer, in every layer that `interactiveLayers` lists. When the
pointer leaves the feature, `hoverState` turns `hover` off again.

A state belongs to the `id` of a feature, so each station needs an `id`. The first code on this page sets the `id` from
the record. When your GeoJSON has no `id`, set `promoteId` on the source to the name of the field to use instead, such
as `promoteId: 'name'`.

## Keep a feature selected

`setFeatureState` sets a state from your own code. This code selects the station that the user clicks, and deselects the
previous station:

```js uses=map
let selected = null;

function select(id) {
  if (selected !== null) {
    map.setFeatureState({source: 'stations', id: selected}, {selected: false});
  }
  selected = id;
  map.setFeatureState({source: 'stations', id}, {selected: true});
}

map.patch({
  interactiveLayers: ['stations'],
  onClick: event => {
    if (event.features[0]) select(event.features[0].id);
  },
});
```

You choose the name of the state. The layer reads `selected` with `['feature-state', 'selected']`, as it reads `hover`
with `['feature-state', 'hover']`. Feature state works in `paint` properties such as colors and opacities, and not in
`layout`. In Vue and React, call `setFeatureState` on the ref of the component.

If your source has clusters, see [Highlight a point from a list](../examples/clusters.md#highlight-a-point-from-a-list)
to highlight a point that is inside a cluster.

## Ask what is at a position

A query finds everything that the map draws at a position, including the roads and buildings of the style:

**Map Jr**

```js uses=map [Map Jr]
map.patch({
  onClick: async event => {
    const features = await map.queryFeatures(event.point, {radius: 8});
    console.log(features.map(feature => feature.layer.id));
  },
});
```

**MapLibre**

```js uses=map [MapLibre]
map.on('click', async event => {
  const {x, y} = event.point;
  const features = await map.queryRenderedFeatures([
    [x - 8, y - 8],
    [x + 8, y + 8],
  ]);
  console.log(features.map(feature => feature.layer.id));
});
```

The query searches 8 pixels around the click, because a thin line is hard to click exactly.

See [Query what is at a position](../examples/query.md) to run the same query in Vue, React and Svelte, and to search
data that no layer draws.

## Query without a map

The functions `querySource` and `queryElevation` read map data directly, so they do not need a map. You can call them in
a page, a worker or Node.js. This script prints the names of the mountain peaks near Zermatt, and the height of the
ground at the Matterhorn:

```js
import {queryElevation, querySource} from '@map-jr/map-jr-gl';

const peaks = await querySource(
  {url: 'https://tiles.openfreemap.org/planet'},
  [7.62, 45.96, 7.7, 46.0],
  {sourceLayers: ['mountain_peak'], zoom: 12},
);
console.log(peaks.map(peak => peak.properties.name));

const {height} = await queryElevation(
  {
    tiles: ['https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'],
    encoding: 'terrarium',
    tileSize: 512,
    maxzoom: 12,
  },
  [7.6586, 45.9763],
);
console.log(`${Math.round(height)} m`);
```

The second argument of both functions can be a position `[longitude, latitude]`. For `querySource`, the second argument
can also be a rectangle `[west, south, east, north]`, as in this script.

See [`querySource`](../reference/exports.md#querysource) and [`queryElevation`](../reference/exports.md#queryelevation)
to find every option. See [Draw the elevation profile of a route](../examples/route-profile.md) to use both functions
together.

## Example: ferry landings that respond to the pointer

Move the pointer over a landing to change its circle and the text below the map. The circle turns red because the layer
reads the state `hover`. The text is the name of the landing, which the code reads from the `properties` of the same
feature.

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
  <div style="height: 400px">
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
  </div>
  <p>
    {{ hover[0]?.properties.name ?? 'Move the pointer over a ferry landing.' }}
  </p>
</template>
```

**React**

```jsx [React]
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
      <div style={{height: 400}}>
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
      </div>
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
  {@attach mapJr({description, ready: instance => (map = instance)})}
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

## See also

- [Markers and popups](markers-and-popups.md), to open a popup on a click
- [Drag a feature of the map](../examples/drag-feature.md), to let people move a point of your data
- [`watchFeatures`](../reference/map.md#watchfeatures), to keep a list of what is in view while the map moves
