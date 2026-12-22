# Show a PMTiles file

[PMTiles](https://docs.protomaps.com/pmtiles/) is a format that stores all the tiles of a map in one file. You upload the
file to a file host such as Amazon S3 or Cloudflare R2, and you do not need a tile server.

<!-- example:pmtiles:start -->
**Map Jr**

```js [Map Jr]
// Needs <div id="map" style="height: 500px"></div> on the page.
import {createMap} from '@map-jr/map-jr-gl';

const container = document.getElementById('map');
const readout = document.createElement('p');
readout.textContent = 'Click the map to see the country and the state.';
container.after(readout);

const map = createMap(container, {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-98, 39], zoom: 3.2},
  attribution: {compact: true},
  sources: {
    admin: {
      type: 'vector',
      url: 'https://styles.map-jr.org/data/natural-earth-5.1.2.pmtiles',
    },
  },
  layers: [
    {
      id: 'states',
      type: 'line',
      source: 'admin',
      'source-layer': 'states',
      minzoom: 3,
      paint: {'line-color': '#7c66dc', 'line-width': 0.6},
    },
    {
      id: 'countries',
      type: 'line',
      source: 'admin',
      'source-layer': 'countries',
      paint: {'line-color': '#5746af', 'line-width': 2},
    },
  ],
  onClick: async event => {
    const features = await map.querySource('admin', event.lngLat);
    readout.textContent =
      features.map(f => f.properties.name).join(', ') ||
      'Click the map to see the country and the state.';
  },
});
```

**MapLibre**

```js [MapLibre]
// Needs <div id="map" style="height: 500px"></div> on the page.
import {Map} from '@map-jr/map-jr-gl/maplibre-compat';

const map = new Map({
  container: 'map',
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [-98, 39],
  zoom: 3.2,
  attributionControl: {compact: true},
});
const readout = document.createElement('p');
readout.textContent = 'Click the map to see the country and the state.';
map.getContainer().after(readout);

map.on('load', () => {
  // The compat entry reads the file without `addProtocol`.
  map.addSource('admin', {
    type: 'vector',
    url: 'https://styles.map-jr.org/data/natural-earth-5.1.2.pmtiles',
  });
  map.addLayer({
    id: 'states',
    type: 'line',
    source: 'admin',
    'source-layer': 'states',
    minzoom: 3,
    paint: {'line-color': '#7c66dc', 'line-width': 0.6},
  });
  map.addLayer({
    id: 'countries',
    type: 'line',
    source: 'admin',
    'source-layer': 'countries',
    paint: {'line-color': '#5746af', 'line-width': 2},
  });
});

map.on('click', async event => {
  const features = await map.querySource('admin', event.lngLat);
  readout.textContent =
    features.map(f => f.properties.name).join(', ') ||
    'Click the map to see the country and the state.';
});
```

**Vue**

```vue [Vue]
<script setup>
// The map fills its parent element, so give the parent a height.
import {ref, useTemplateRef} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const sources = {
  admin: {
    type: 'vector',
    url: 'https://styles.map-jr.org/data/natural-earth-5.1.2.pmtiles',
  },
};
const layers = [
  {
    id: 'states',
    type: 'line',
    source: 'admin',
    'source-layer': 'states',
    minzoom: 3,
    paint: {'line-color': '#7c66dc', 'line-width': 0.6},
  },
  {
    id: 'countries',
    type: 'line',
    source: 'admin',
    'source-layer': 'countries',
    paint: {'line-color': '#5746af', 'line-width': 2},
  },
];

const map = useTemplateRef('map');
const names = ref('');

async function showNames(event) {
  const features = await map.value.querySource('admin', event.lngLat);
  names.value = features.map(f => f.properties.name).join(', ');
}
</script>

<template>
  <MapJr
    ref="map"
    :map-style="style"
    :initial-view="{center: [-98, 39], zoom: 3.2}"
    :sources="sources"
    :layers="layers"
    :attribution="{compact: true}"
    @click="showNames"
  />
  <p>{{ names || 'Click the map to see the country and the state.' }}</p>
</template>
```

**React**

```jsx [React]
// The map fills its parent element, so give the parent a height.
import {useRef, useState} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const sources = {
  admin: {
    type: 'vector',
    url: 'https://styles.map-jr.org/data/natural-earth-5.1.2.pmtiles',
  },
};
const layers = [
  {
    id: 'states',
    type: 'line',
    source: 'admin',
    'source-layer': 'states',
    minzoom: 3,
    paint: {'line-color': '#7c66dc', 'line-width': 0.6},
  },
  {
    id: 'countries',
    type: 'line',
    source: 'admin',
    'source-layer': 'countries',
    paint: {'line-color': '#5746af', 'line-width': 2},
  },
];
const initialView = {center: [-98, 39], zoom: 3.2};

export default function Boundaries() {
  const map = useRef(null);
  const [names, setNames] = useState('');

  async function showNames(event) {
    const features = await map.current.querySource('admin', event.lngLat);
    setNames(features.map(f => f.properties.name).join(', '));
  }

  return (
    <>
      <MapJr
        ref={map}
        mapStyle={style}
        initialView={initialView}
        sources={sources}
        layers={layers}
        attribution={{compact: true}}
        onClick={showNames}
      />
      <p>{names || 'Click the map to see the country and the state.'}</p>
    </>
  );
}
```

**Svelte**

```svelte [Svelte]
<script>
  import {mapJr} from '@map-jr/map-jr-gl/svelte';

  let map;
  let names = $state('');
  const description = {
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    initialView: {center: [-98, 39], zoom: 3.2},
    attribution: {compact: true},
    sources: {
      admin: {
        type: 'vector',
        url: 'https://styles.map-jr.org/data/natural-earth-5.1.2.pmtiles',
      },
    },
    layers: [
      {
        id: 'states',
        type: 'line',
        source: 'admin',
        'source-layer': 'states',
        minzoom: 3,
        paint: {'line-color': '#7c66dc', 'line-width': 0.6},
      },
      {
        id: 'countries',
        type: 'line',
        source: 'admin',
        'source-layer': 'countries',
        paint: {'line-color': '#5746af', 'line-width': 2},
      },
    ],
    onClick: async event => {
      const features = await map.querySource('admin', event.lngLat);
      names = features.map(f => f.properties.name).join(', ');
    },
  };
</script>

<div
  use:mapJr={{
    description,
    ready: instance => {
      map = instance;
    },
  }}
  style="height: 500px"
></div>
<p>{names || 'Click the map to see the country and the state.'}</p>
```

**`<map-jr>`**

```html [<map-jr>]
<!doctype html>
<meta charset="utf-8" />
<title>Show a PMTiles file</title>
<map-jr
  id="map"
  map-style="https://styles.map-jr.org/1/elevation-zero.json"
  center="-98,39"
  zoom="3.2"
  style="height: 500px"
></map-jr>
<p id="names">Click the map to see the country and the state.</p>
<script type="module">
  import '@map-jr/map-jr-gl/element';

  const map = document.getElementById('map');
  const names = document.getElementById('names');
  map.attribution = {compact: true};
  map.sources = {
    admin: {
      type: 'vector',
      url: 'https://styles.map-jr.org/data/natural-earth-5.1.2.pmtiles',
    },
  };
  map.layers = [
    {
      id: 'states',
      type: 'line',
      source: 'admin',
      'source-layer': 'states',
      minzoom: 3,
      paint: {'line-color': '#7c66dc', 'line-width': 0.6},
    },
    {
      id: 'countries',
      type: 'line',
      source: 'admin',
      'source-layer': 'countries',
      paint: {'line-color': '#5746af', 'line-width': 2},
    },
  ];

  map.addEventListener('map-click', async event => {
    const features = await map.map.querySource('admin', event.detail.lngLat);
    names.textContent =
      features.map(f => f.properties.name).join(', ') ||
      'Click the map to see the country and the state.';
  });
</script>
```
<!-- example:pmtiles:end -->

A source whose `url` ends in `.pmtiles` reads the file, and each layer names a layer of the file in `source-layer`. This
file has the countries and states of [Natural Earth](https://www.naturalearthdata.com/), which are free to use.

## Host your own file

The file host must support HTTP range requests, so that the browser downloads only the parts of the file for the area in
view. When the file and your page are on different domains, the file host must also allow requests from your page with CORS
headers.

See [Create PMTiles](https://docs.protomaps.com/pmtiles/create) to make a file from your own data.

## See also

- [Query what is at a position](query.md), to find every option of `querySource`
- [Show your data](../guide/data.md), to draw data that is not in tiles
