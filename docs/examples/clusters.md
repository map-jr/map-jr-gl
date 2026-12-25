# Group points into clusters

A cluster replaces points that are close together with one circle that shows how many there are. The map stays readable
when the data has thousands of points. Clusters work as they do in MapLibre.

<!-- example:clusters:start -->
**Map Jr**

```js [Map Jr]
// Needs <div id="map" style="height: 500px"></div> on the page.
import {createMap} from '@map-jr/map-jr-gl';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const earthquakes =
  'https://maplibre.org/maplibre-gl-js/docs/assets/earthquakes.geojson';

const container = document.getElementById('map');
const readout = document.createElement('p');
container.after(readout);
readout.textContent = 'Click a cluster to zoom in to it.';

const map = createMap(container, {
  style,
  initialView: {center: [-103.6, 40.7], zoom: 3},
  attribution: {compact: true},
  sources: {
    earthquakes: {
      type: 'geojson',
      data: earthquakes,
      cluster: true,
      clusterRadius: 50,
    },
  },
  layers: [
    {
      id: 'clusters',
      type: 'circle',
      source: 'earthquakes',
      filter: ['has', 'point_count'],
      paint: {
        'circle-color': '#2f7fd1',
        'circle-radius': ['step', ['get', 'point_count'], 14, 100, 18, 750, 24],
        'circle-stroke-color': '#fff',
        'circle-stroke-width': 2,
      },
    },
    {
      id: 'cluster-count',
      type: 'symbol',
      source: 'earthquakes',
      filter: ['has', 'point_count'],
      layout: {
        'text-field': ['get', 'point_count_abbreviated'],
        'text-font': ['Noto Sans Bold'],
        'text-size': 12,
      },
      paint: {'text-color': '#fff'},
    },
    {
      id: 'earthquakes',
      type: 'circle',
      source: 'earthquakes',
      filter: ['!', ['has', 'point_count']],
      paint: {
        'circle-color': '#d6453d',
        'circle-radius': 4,
        'circle-stroke-color': '#fff',
        'circle-stroke-width': 1,
      },
    },
  ],
  interactiveLayers: ['clusters'],
  onClick: async e => {
    const cluster = e.features[0];
    if (!cluster) return;
    const zoom = await map.clusterExpansionZoom(
      'earthquakes',
      cluster.properties.cluster_id,
    );
    map.moveTo({center: cluster.geometry.coordinates, zoom, duration: 500});
    readout.textContent = `${cluster.properties.point_count} earthquakes. The cluster divides at zoom ${zoom}.`;
  },
});
```

**MapLibre**

```js [MapLibre]
// Needs <div id="map" style="height: 500px"></div> on the page.
import {Map} from '@map-jr/map-jr-gl/maplibre-compat';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const earthquakes =
  'https://maplibre.org/maplibre-gl-js/docs/assets/earthquakes.geojson';

const map = new Map({
  container: 'map',
  style,
  center: [-103.6, 40.7],
  zoom: 3,
  attributionControl: {compact: true},
});
const readout = document.createElement('p');
map.getContainer().after(readout);
readout.textContent = 'Click a cluster to zoom in to it.';

map.on('load', () => {
  map.addSource('earthquakes', {
    type: 'geojson',
    data: earthquakes,
    cluster: true,
    clusterRadius: 50,
  });
  map.addLayer({
    id: 'clusters',
    type: 'circle',
    source: 'earthquakes',
    filter: ['has', 'point_count'],
    paint: {
      'circle-color': '#2f7fd1',
      'circle-radius': ['step', ['get', 'point_count'], 14, 100, 18, 750, 24],
      'circle-stroke-color': '#fff',
      'circle-stroke-width': 2,
    },
  });
  map.addLayer({
    id: 'cluster-count',
    type: 'symbol',
    source: 'earthquakes',
    filter: ['has', 'point_count'],
    layout: {
      'text-field': ['get', 'point_count_abbreviated'],
      'text-font': ['Noto Sans Bold'],
      'text-size': 12,
    },
    paint: {'text-color': '#fff'},
  });
  map.addLayer({
    id: 'earthquakes',
    type: 'circle',
    source: 'earthquakes',
    filter: ['!', ['has', 'point_count']],
    paint: {
      'circle-color': '#d6453d',
      'circle-radius': 4,
      'circle-stroke-color': '#fff',
      'circle-stroke-width': 1,
    },
  });
});

map.on('click', 'clusters', async e => {
  const cluster = e.features[0];
  const zoom = await map
    .getSource('earthquakes')
    .getClusterExpansionZoom(cluster.properties.cluster_id);
  map.easeTo({center: cluster.geometry.coordinates, zoom, duration: 500});
  readout.textContent = `${cluster.properties.point_count} earthquakes. The cluster divides at zoom ${zoom}.`;
});
map.on('mouseenter', 'clusters', () => {
  map.getCanvas().style.cursor = 'pointer';
});
map.on('mouseleave', 'clusters', () => {
  map.getCanvas().style.cursor = '';
});
```

**Vue**

```vue [Vue]
<script setup>
import {ref, useTemplateRef} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const earthquakes =
  'https://maplibre.org/maplibre-gl-js/docs/assets/earthquakes.geojson';
const sources = {
  earthquakes: {
    type: 'geojson',
    data: earthquakes,
    cluster: true,
    clusterRadius: 50,
  },
};
const layers = [
  {
    id: 'clusters',
    type: 'circle',
    source: 'earthquakes',
    filter: ['has', 'point_count'],
    paint: {
      'circle-color': '#2f7fd1',
      'circle-radius': ['step', ['get', 'point_count'], 14, 100, 18, 750, 24],
      'circle-stroke-color': '#fff',
      'circle-stroke-width': 2,
    },
  },
  {
    id: 'cluster-count',
    type: 'symbol',
    source: 'earthquakes',
    filter: ['has', 'point_count'],
    layout: {
      'text-field': ['get', 'point_count_abbreviated'],
      'text-font': ['Noto Sans Bold'],
      'text-size': 12,
    },
    paint: {'text-color': '#fff'},
  },
  {
    id: 'earthquakes',
    type: 'circle',
    source: 'earthquakes',
    filter: ['!', ['has', 'point_count']],
    paint: {
      'circle-color': '#d6453d',
      'circle-radius': 4,
      'circle-stroke-color': '#fff',
      'circle-stroke-width': 1,
    },
  },
];

const map = useTemplateRef('map');
const message = ref('Click a cluster to zoom in to it.');

async function zoomIn(event) {
  const cluster = event.features[0];
  if (!cluster) return;
  const zoom = await map.value.clusterExpansionZoom(
    'earthquakes',
    cluster.properties.cluster_id,
  );
  map.value?.moveTo({
    center: cluster.geometry.coordinates,
    zoom,
    duration: 500,
  });
  message.value = `${cluster.properties.point_count} earthquakes. The cluster divides at zoom ${zoom}.`;
}
</script>

<template>
  <div style="height: 400px">
    <MapJr
      ref="map"
      :map-style="style"
      :initial-view="{center: [-103.6, 40.7], zoom: 3}"
      :sources="sources"
      :layers="layers"
      :interactive-layers="['clusters']"
      :attribution="{compact: true}"
      @click="zoomIn"
    />
  </div>
  <p>{{ message }}</p>
</template>
```

**React**

```jsx [React]
import {useRef, useState} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const earthquakes =
  'https://maplibre.org/maplibre-gl-js/docs/assets/earthquakes.geojson';
const sources = {
  earthquakes: {
    type: 'geojson',
    data: earthquakes,
    cluster: true,
    clusterRadius: 50,
  },
};
const layers = [
  {
    id: 'clusters',
    type: 'circle',
    source: 'earthquakes',
    filter: ['has', 'point_count'],
    paint: {
      'circle-color': '#2f7fd1',
      'circle-radius': ['step', ['get', 'point_count'], 14, 100, 18, 750, 24],
      'circle-stroke-color': '#fff',
      'circle-stroke-width': 2,
    },
  },
  {
    id: 'cluster-count',
    type: 'symbol',
    source: 'earthquakes',
    filter: ['has', 'point_count'],
    layout: {
      'text-field': ['get', 'point_count_abbreviated'],
      'text-font': ['Noto Sans Bold'],
      'text-size': 12,
    },
    paint: {'text-color': '#fff'},
  },
  {
    id: 'earthquakes',
    type: 'circle',
    source: 'earthquakes',
    filter: ['!', ['has', 'point_count']],
    paint: {
      'circle-color': '#d6453d',
      'circle-radius': 4,
      'circle-stroke-color': '#fff',
      'circle-stroke-width': 1,
    },
  },
];
const interactiveLayers = ['clusters'];

export default function Clusters() {
  const map = useRef(null);
  const [message, setMessage] = useState('Click a cluster to zoom in to it.');

  async function zoomIn(event) {
    const cluster = event.features[0];
    if (!cluster) return;
    const zoom = await map.current.clusterExpansionZoom(
      'earthquakes',
      cluster.properties.cluster_id,
    );
    map.current?.moveTo({
      center: cluster.geometry.coordinates,
      zoom,
      duration: 500,
    });
    setMessage(
      `${cluster.properties.point_count} earthquakes. The cluster divides at zoom ${zoom}.`,
    );
  }

  return (
    <>
      <div style={{height: 400}}>
        <MapJr
          ref={map}
          mapStyle={style}
          initialView={{center: [-103.6, 40.7], zoom: 3}}
          sources={sources}
          layers={layers}
          interactiveLayers={interactiveLayers}
          attribution={{compact: true}}
          onClick={zoomIn}
        />
      </div>
      <p>{message}</p>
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
  let map = null;
  let message = $state('Click a cluster to zoom in to it.');
  const description = {
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    initialView: {center: [-103.6, 40.7], zoom: 3},
    attribution: {compact: true},
    sources: {
      earthquakes: {
        type: 'geojson',
        data: earthquakes,
        cluster: true,
        clusterRadius: 50,
      },
    },
    layers: [
      {
        id: 'clusters',
        type: 'circle',
        source: 'earthquakes',
        filter: ['has', 'point_count'],
        paint: {
          'circle-color': '#2f7fd1',
          'circle-radius': [
            'step',
            ['get', 'point_count'],
            14,
            100,
            18,
            750,
            24,
          ],
          'circle-stroke-color': '#fff',
          'circle-stroke-width': 2,
        },
      },
      {
        id: 'cluster-count',
        type: 'symbol',
        source: 'earthquakes',
        filter: ['has', 'point_count'],
        layout: {
          'text-field': ['get', 'point_count_abbreviated'],
          'text-font': ['Noto Sans Bold'],
          'text-size': 12,
        },
        paint: {'text-color': '#fff'},
      },
      {
        id: 'earthquakes',
        type: 'circle',
        source: 'earthquakes',
        filter: ['!', ['has', 'point_count']],
        paint: {
          'circle-color': '#d6453d',
          'circle-radius': 4,
          'circle-stroke-color': '#fff',
          'circle-stroke-width': 1,
        },
      },
    ],
    interactiveLayers: ['clusters'],
    onClick: async e => {
      const cluster = e.features[0];
      if (!cluster) return;
      const zoom = await map.clusterExpansionZoom(
        'earthquakes',
        cluster.properties.cluster_id,
      );
      map.moveTo({center: cluster.geometry.coordinates, zoom, duration: 500});
      message = `${cluster.properties.point_count} earthquakes. The cluster divides at zoom ${zoom}.`;
    },
  };
</script>

<div
  {@attach mapJr({description, ready: instance => (map = instance)})}
  style="height: 500px"
></div>
<p>{message}</p>
```

**`<map-jr>`**

```html [<map-jr>]
<!doctype html>
<meta charset="utf-8" />
<title>Group points into clusters</title>
<map-jr
  id="map"
  map-style="https://styles.map-jr.org/1/elevation-zero.json"
  center="-103.6,40.7"
  zoom="3"
  interactive-layers="clusters"
  attribution-compact
  style="height: 500px"
></map-jr>
<p id="readout">Click a cluster to zoom in to it.</p>
<script type="module">
  import '@map-jr/map-jr-gl/element';

  const earthquakes =
    'https://maplibre.org/maplibre-gl-js/docs/assets/earthquakes.geojson';
  const map = document.getElementById('map');
  const readout = document.getElementById('readout');
  map.sources = {
    earthquakes: {
      type: 'geojson',
      data: earthquakes,
      cluster: true,
      clusterRadius: 50,
    },
  };
  map.layers = [
    {
      id: 'clusters',
      type: 'circle',
      source: 'earthquakes',
      filter: ['has', 'point_count'],
      paint: {
        'circle-color': '#2f7fd1',
        'circle-radius': ['step', ['get', 'point_count'], 14, 100, 18, 750, 24],
        'circle-stroke-color': '#fff',
        'circle-stroke-width': 2,
      },
    },
    {
      id: 'cluster-count',
      type: 'symbol',
      source: 'earthquakes',
      filter: ['has', 'point_count'],
      layout: {
        'text-field': ['get', 'point_count_abbreviated'],
        'text-font': ['Noto Sans Bold'],
        'text-size': 12,
      },
      paint: {'text-color': '#fff'},
    },
    {
      id: 'earthquakes',
      type: 'circle',
      source: 'earthquakes',
      filter: ['!', ['has', 'point_count']],
      paint: {
        'circle-color': '#d6453d',
        'circle-radius': 4,
        'circle-stroke-color': '#fff',
        'circle-stroke-width': 1,
      },
    },
  ];

  map.addEventListener('map-click', async event => {
    const cluster = event.detail.features[0];
    if (!cluster) return;
    // `map.map` is the map of the
    // element.
    const zoom = await map.map.clusterExpansionZoom(
      'earthquakes',
      cluster.properties.cluster_id,
    );
    map.map.moveTo({center: cluster.geometry.coordinates, zoom, duration: 500});
    readout.textContent = `${cluster.properties.point_count} earthquakes. The cluster divides at zoom ${zoom}.`;
  });
</script>
```
<!-- example:clusters:end -->

`cluster: true` on the source turns the clusters on, and `clusterRadius` is the distance in pixels within which points
form a cluster. A cluster has the property `point_count`, so the filters of the layers use it to tell clusters and
single points apart. `clusterExpansionZoom` returns the zoom at which a cluster divides.

## Highlight a point from a list

The map does not draw a point that is inside a cluster. To highlight such a point from a list beside the map, put a copy
of the point into a second source. The layer of this source goes on top of the clusters:

**Map Jr**

```js uses=map [Map Jr]
const quakes = [
  {name: 'Idaho, magnitude 5.0', lngLat: [-111.4155, 42.5629]},
  {name: 'Oklahoma, magnitude 4.3', lngLat: [-97.683, 36.6996]},
];

map.patch({
  data: {highlight: {type: 'FeatureCollection', features: []}},
  layers: [
    ...map.description.layers,
    {
      id: 'highlight',
      type: 'circle',
      source: 'highlight',
      paint: {'circle-radius': 10, 'circle-color': '#ffb000'},
    },
  ],
});

for (const quake of quakes) {
  const button = document.createElement('button');
  button.textContent = quake.name;
  button.addEventListener('click', () => {
    map.patch({data: {highlight: {type: 'Point', coordinates: quake.lngLat}}});
  });
  document.body.append(button);
}
```

**MapLibre**

```js uses=map [MapLibre]
const quakes = [
  {name: 'Idaho, magnitude 5.0', lngLat: [-111.4155, 42.5629]},
  {name: 'Oklahoma, magnitude 4.3', lngLat: [-97.683, 36.6996]},
];

map.on('load', () => {
  map.addSource('highlight', {
    type: 'geojson',
    data: {type: 'FeatureCollection', features: []},
  });
  map.addLayer({
    id: 'highlight',
    type: 'circle',
    source: 'highlight',
    paint: {'circle-radius': 10, 'circle-color': '#ffb000'},
  });
});

for (const quake of quakes) {
  const button = document.createElement('button');
  button.textContent = quake.name;
  button.addEventListener('click', () => {
    map
      .getSource('highlight')
      .setData({type: 'Point', coordinates: quake.lngLat});
  });
  document.body.append(button);
}
```

**Vue**

```vue uses=style,sources,layers [Vue]
<script setup>
import {ref} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';

const quakes = [
  {name: 'Idaho, magnitude 5.0', lngLat: [-111.4155, 42.5629]},
  {name: 'Oklahoma, magnitude 4.3', lngLat: [-97.683, 36.6996]},
];
const highlight = ref({type: 'FeatureCollection', features: []});
const allLayers = [
  ...layers,
  {
    id: 'highlight',
    type: 'circle',
    source: 'highlight',
    paint: {'circle-radius': 10, 'circle-color': '#ffb000'},
  },
];
</script>

<template>
  <div style="height: 400px">
    <MapJr
      :map-style="style"
      :initial-view="{center: [-103.6, 40.7], zoom: 3}"
      :sources="sources"
      :layers="allLayers"
      :data="{highlight}"
    />
  </div>
  <button
    v-for="quake in quakes"
    :key="quake.name"
    @click="highlight = {type: 'Point', coordinates: quake.lngLat}"
  >
    {{ quake.name }}
  </button>
</template>
```

**React**

```jsx uses=style,sources,layers [React]
import {useState} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';

const quakes = [
  {name: 'Idaho, magnitude 5.0', lngLat: [-111.4155, 42.5629]},
  {name: 'Oklahoma, magnitude 4.3', lngLat: [-97.683, 36.6996]},
];
const allLayers = [
  ...layers,
  {
    id: 'highlight',
    type: 'circle',
    source: 'highlight',
    paint: {'circle-radius': 10, 'circle-color': '#ffb000'},
  },
];

export default function QuakeList() {
  const [data, setData] = useState({
    highlight: {type: 'FeatureCollection', features: []},
  });
  return (
    <>
      <div style={{height: 400}}>
        <MapJr
          mapStyle={style}
          initialView={{center: [-103.6, 40.7], zoom: 3}}
          sources={sources}
          layers={allLayers}
          data={data}
        />
      </div>
      {quakes.map(quake => (
        <button
          key={quake.name}
          onClick={() =>
            setData({highlight: {type: 'Point', coordinates: quake.lngLat}})
          }
        >
          {quake.name}
        </button>
      ))}
    </>
  );
}
```

See [Show your data](../guide/data.md) to draw points, lines and areas from your own data.
