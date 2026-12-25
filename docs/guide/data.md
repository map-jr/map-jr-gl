# Show your data

The map draws your points, lines and areas from GeoJSON, the usual format for places on a map. Each set of data has a name,
and one or more layers draw the data with that name.

## Draw points

**Map Jr**

```js [Map Jr]
import {createMap, points} from '@map-jr/map-jr-gl';

const stations = [
  {id: 1, name: 'City Hall', bikes: 12, lngLat: [-74.006, 40.7128]},
  {id: 2, name: 'Union Square', bikes: 3, lngLat: [-73.9904, 40.7359]},
  {id: 3, name: 'Dumbo', bikes: 0, lngLat: [-73.9885, 40.7033]},
];

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-73.997, 40.72], zoom: 12},
  data: {stations: points(stations, {lngLat: station => station.lngLat})},
  layers: [
    {
      id: 'stations',
      type: 'circle',
      source: 'stations',
      paint: {'circle-radius': 8, 'circle-color': '#d6453d'},
    },
  ],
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
    paint: {'circle-radius': 8, 'circle-color': '#d6453d'},
  });
});
```

**Vue**

```vue [Vue]
<script setup>
import {shallowRef} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';
import {points} from '@map-jr/map-jr-gl';

const stations = [
  {id: 1, name: 'City Hall', bikes: 12, lngLat: [-74.006, 40.7128]},
  {id: 2, name: 'Union Square', bikes: 3, lngLat: [-73.9904, 40.7359]},
  {id: 3, name: 'Dumbo', bikes: 0, lngLat: [-73.9885, 40.7033]},
];
const data = shallowRef({
  stations: points(stations, {lngLat: station => station.lngLat}),
});
const layers = [
  {
    id: 'stations',
    type: 'circle',
    source: 'stations',
    paint: {'circle-radius': 8, 'circle-color': '#d6453d'},
  },
];
</script>

<template>
  <div style="height: 400px">
    <MapJr
      map-style="https://styles.map-jr.org/1/elevation-zero.json"
      :initial-view="{center: [-73.997, 40.72], zoom: 12}"
      :data="data"
      :layers="layers"
    />
  </div>
</template>
```

**React**

```jsx [React]
import {useState} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';
import {points} from '@map-jr/map-jr-gl';

const stations = [
  {id: 1, name: 'City Hall', bikes: 12, lngLat: [-74.006, 40.7128]},
  {id: 2, name: 'Union Square', bikes: 3, lngLat: [-73.9904, 40.7359]},
  {id: 3, name: 'Dumbo', bikes: 0, lngLat: [-73.9885, 40.7033]},
];
const layers = [
  {
    id: 'stations',
    type: 'circle',
    source: 'stations',
    paint: {'circle-radius': 8, 'circle-color': '#d6453d'},
  },
];

export default function Stations() {
  const [data, setData] = useState(() => ({
    stations: points(stations, {lngLat: station => station.lngLat}),
  }));
  return (
    <div style={{height: 400}}>
      <MapJr
        mapStyle="https://styles.map-jr.org/1/elevation-zero.json"
        initialView={{center: [-73.997, 40.72], zoom: 12}}
        data={data}
        layers={layers}
      />
    </div>
  );
}
```

The name of the data is `stations`, and the layer draws this data because the `source` of the layer is also `stations`.
In GeoJSON, each station has its position in `geometry` and its other fields in `properties`. The layer can read the
fields in `properties`.

[`points`](../reference/exports.md#points) from `@map-jr/map-jr-gl` turns a list of records into GeoJSON. If your server
already returns GeoJSON, pass the GeoJSON without `points`.

## Draw lines and areas

A `line` layer draws lines, and a `fill` layer fills areas. This code has one layer of each type:

```js
const data = {
  zone: {
    type: 'Feature',
    properties: {},
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [-74.012, 40.705],
          [-73.98, 40.712],
          [-73.985, 40.735],
          [-74.01, 40.73],
          [-74.012, 40.705],
        ],
      ],
    },
  },
  route: {
    type: 'Feature',
    properties: {},
    geometry: {
      type: 'LineString',
      coordinates: [
        [-74.006, 40.7128],
        [-73.997, 40.72],
        [-73.9904, 40.7359],
      ],
    },
  },
};
const layers = [
  {
    id: 'zone',
    type: 'fill',
    source: 'zone',
    before: 'water_name_line',
    paint: {'fill-color': '#2f7fd1', 'fill-opacity': 0.25},
  },
  {
    id: 'route',
    type: 'line',
    source: 'route',
    layout: {'line-cap': 'round', 'line-join': 'round'},
    paint: {'line-color': '#d6453d', 'line-width': 5},
  },
];
```

A polygon ends at the position where it starts. The layers are drawn in the order of the list, so the route is on top of
the zone.

A new layer covers the names on the map, unless you place the layer below them. In this code, `before` places the zone
below the layer `water_name_line` of the style. The names of streets and places are above `water_name_line`, so they
stay readable. With the MapLibre compat entry, pass the id `water_name_line` as the second argument of `addLayer`.

## Set the color and size from the data

A value in `paint` can be an expression that reads the `properties` of each feature. This layer draws a station without
bikes in gray, and it draws a larger circle for a station with more bikes:

```js
const stationLayer = {
  id: 'stations',
  type: 'circle',
  source: 'stations',
  paint: {
    'circle-color': ['case', ['>', ['get', 'bikes'], 0], '#2e9d5b', '#8a8a8a'],
    'circle-radius': [
      'interpolate',
      ['linear'],
      ['get', 'bikes'],
      0,
      5,
      20,
      16,
    ],
  },
};
```

`case` chooses between two values, which are green for a station with bikes and gray for an empty station. `interpolate`
increases the radius from 5 pixels for no bikes to 16 pixels for 20 bikes. See the
[MapLibre style specification](https://maplibre.org/maplibre-style-spec/expressions/) to find every expression.

To draw only a part of the data, add a `filter` to the layer. This layer draws only the stations that have bikes:

```js uses=stationLayer
const withBikes = {...stationLayer, filter: ['>', ['get', 'bikes'], 0]};
```

See [Filter points with a slider](../examples/filter-slider.md) to let the user change the filter, and to add a legend.

## Change the data

**Map Jr**

```js uses=map,points [Map Jr]
function showStations(stations) {
  map.patch({
    data: {stations: points(stations, {lngLat: station => station.lngLat})},
  });
}
```

**MapLibre**

```js uses=map [MapLibre]
function showStations(data) {
  map.getSource('stations').setData(data);
}
```

**Vue**

```vue uses=data,points [Vue]
<script setup>
function showStations(stations) {
  data.value = {
    stations: points(stations, {lngLat: station => station.lngLat}),
  };
}
</script>
```

**React**

```jsx uses=setData,points [React]
function showStations(stations) {
  setData({
    stations: points(stations, {lngLat: station => station.lngLat}),
  });
}
```

Create a new object for each change, as `points` does. The map does not show a change that you make inside the old
object, such as `features.push(station)`.

See [Animation](animation.md) to move a point, such as a bus, smoothly between two
positions.

## Load the data from a file

The data can also be the URL of a GeoJSON file:

```js
const data = {
  earthquakes:
    'https://maplibre.org/maplibre-gl-js/docs/assets/earthquakes.geojson',
};
```

With a URL, the browser downloads the whole file. For a file of many megabytes, convert the data to tiles, so that the
browser downloads only the area in view. See [PMTiles](../examples/pmtiles.md) to put the tiles in one file on your own
server.

## Group points into clusters

Thousands of points cover each other when people zoom out. With `cluster: true`, the map replaces points that are close
together with one cluster. The points stay in
`data`, and options such as `cluster` go into `sources` under the same name:

```js
const sources = {
  stations: {
    type: 'geojson',
    cluster: true,
    clusterRadius: 50,
    clusterMaxZoom: 14,
  },
};
```

Points within `clusterRadius` pixels of each other join into one cluster. Above zoom level `clusterMaxZoom`, the map
draws every point on its own. With the MapLibre compat entry, pass the same options to `addSource`.

The property `point_count` of a cluster is the number of its points. A single point does not have this property, so the
`filter` of a layer can choose either the clusters or the single points.

## Example: earthquakes in clusters

Three layers draw this data. The first two layers draw a circle for each cluster and the number of earthquakes on the
circle. The third layer draws a small red dot for each earthquake that is in no cluster. The `filter` of each layer
checks whether a feature has `point_count`.

Click a cluster to zoom in to it. The code finds the zoom level at which the cluster divides, and then moves the map to
the cluster at that zoom level.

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

## See also

- [Markers and popups](markers-and-popups.md), to draw an image at each point
- [Clicks, hover and queries](clicks-and-queries.md), to respond when people click your data
- [`data`](../reference/description.md#data) and [`sources`](../reference/description.md#sources), for every option
- [Video and canvas](../reference/description.md#video-and-canvas), to draw a video on the map
