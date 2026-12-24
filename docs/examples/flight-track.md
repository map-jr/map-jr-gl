# Draw a flight track in the air

A line can rise above the ground to show the track of a flight or a power line. The third coordinate of each point is
its height in meters, and `heightMode` tells the map to draw the line at that height.

<!-- example:flight-track:start -->
**Map Jr**

```js [Map Jr]
// Needs <div id="map" style="height: 500px"></div> on the page.
import {createMap} from '@map-jr/map-jr-gl';

// Each point is [longitude, latitude, height in meters].
const track = {
  type: 'Feature',
  properties: {},
  geometry: {
    type: 'LineString',
    coordinates: [
      [-73.874, 40.777, 0],
      [-73.861, 40.785, 150],
      [-73.846, 40.795, 400],
      [-73.832, 40.81, 700],
      [-73.822, 40.83, 1000],
      [-73.821, 40.85, 1300],
      [-73.83, 40.87, 1600],
    ],
  },
};
const plane = {
  type: 'Feature',
  properties: {},
  geometry: {type: 'Point', coordinates: [-73.83, 40.87, 1600]},
};

const map = createMap(document.getElementById('map'), {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-73.85, 40.82], zoom: 11.5, pitch: 60, bearing: -20},
  sources: {flight: {type: 'geojson', heightMode: 'absolute'}},
  data: {
    flight: {type: 'FeatureCollection', features: [track, plane]},
    shadow: track,
  },
  layers: [
    {
      id: 'shadow',
      type: 'line',
      source: 'shadow',
      paint: {'line-color': '#000', 'line-opacity': 0.3, 'line-width': 3},
    },
    {
      id: 'track',
      type: 'line',
      source: 'flight',
      layout: {'line-cap': 'round', 'line-join': 'round'},
      paint: {'line-color': '#e55e5e', 'line-width': 4},
    },
    // A circle layer also draws the points of a line, so the filter keeps only
    // the plane.
    {
      id: 'plane',
      type: 'circle',
      source: 'flight',
      filter: ['==', ['geometry-type'], 'Point'],
      paint: {
        'circle-radius': 7,
        'circle-color': '#e55e5e',
        'circle-stroke-color': '#fff',
        'circle-stroke-width': 2,
      },
    },
  ],
  attribution: {compact: true},
});
```

**MapLibre**

```js [MapLibre]
// Needs <div id="map" style="height: 500px"></div> on the page.
import {Map} from '@map-jr/map-jr-gl/maplibre-compat';

// Each point is [longitude, latitude, height in meters].
const track = {
  type: 'Feature',
  properties: {},
  geometry: {
    type: 'LineString',
    coordinates: [
      [-73.874, 40.777, 0],
      [-73.861, 40.785, 150],
      [-73.846, 40.795, 400],
      [-73.832, 40.81, 700],
      [-73.822, 40.83, 1000],
      [-73.821, 40.85, 1300],
      [-73.83, 40.87, 1600],
    ],
  },
};
const plane = {
  type: 'Feature',
  properties: {},
  geometry: {type: 'Point', coordinates: [-73.83, 40.87, 1600]},
};

const map = new Map({
  container: 'map',
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [-73.85, 40.82],
  zoom: 11.5,
  pitch: 60,
  bearing: -20,
  attributionControl: {compact: true},
});

map.on('load', () => {
  map.addSource('flight', {
    type: 'geojson',
    heightMode: 'absolute',
    data: {type: 'FeatureCollection', features: [track, plane]},
  });
  map.addSource('shadow', {type: 'geojson', data: track});
  map.addLayer({
    id: 'shadow',
    type: 'line',
    source: 'shadow',
    paint: {'line-color': '#000', 'line-opacity': 0.3, 'line-width': 3},
  });
  map.addLayer({
    id: 'track',
    type: 'line',
    source: 'flight',
    layout: {'line-cap': 'round', 'line-join': 'round'},
    paint: {'line-color': '#e55e5e', 'line-width': 4},
  });
  // A circle layer also draws the points of a line, so the filter keeps only
  // the plane.
  map.addLayer({
    id: 'plane',
    type: 'circle',
    source: 'flight',
    filter: ['==', ['geometry-type'], 'Point'],
    paint: {
      'circle-radius': 7,
      'circle-color': '#e55e5e',
      'circle-stroke-color': '#fff',
      'circle-stroke-width': 2,
    },
  });
});
```

**Vue**

```vue [Vue]
<script setup>
import {MapJr} from '@map-jr/map-jr-gl/vue';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
// Each point is [longitude, latitude, height in meters].
const track = {
  type: 'Feature',
  properties: {},
  geometry: {
    type: 'LineString',
    coordinates: [
      [-73.874, 40.777, 0],
      [-73.861, 40.785, 150],
      [-73.846, 40.795, 400],
      [-73.832, 40.81, 700],
      [-73.822, 40.83, 1000],
      [-73.821, 40.85, 1300],
      [-73.83, 40.87, 1600],
    ],
  },
};
const plane = {
  type: 'Feature',
  properties: {},
  geometry: {type: 'Point', coordinates: [-73.83, 40.87, 1600]},
};
const sources = {flight: {type: 'geojson', heightMode: 'absolute'}};
const data = {
  flight: {type: 'FeatureCollection', features: [track, plane]},
  shadow: track,
};
const layers = [
  {
    id: 'shadow',
    type: 'line',
    source: 'shadow',
    paint: {'line-color': '#000', 'line-opacity': 0.3, 'line-width': 3},
  },
  {
    id: 'track',
    type: 'line',
    source: 'flight',
    layout: {'line-cap': 'round', 'line-join': 'round'},
    paint: {'line-color': '#e55e5e', 'line-width': 4},
  },
  // A circle layer also draws the points of a line, so the filter keeps only
  // the plane.
  {
    id: 'plane',
    type: 'circle',
    source: 'flight',
    filter: ['==', ['geometry-type'], 'Point'],
    paint: {
      'circle-radius': 7,
      'circle-color': '#e55e5e',
      'circle-stroke-color': '#fff',
      'circle-stroke-width': 2,
    },
  },
];
</script>

<template>
  <div style="height: 400px">
    <MapJr
      :map-style="style"
      :initial-view="{
        center: [-73.85, 40.82],
        zoom: 11.5,
        pitch: 60,
        bearing: -20,
      }"
      :sources="sources"
      :data="data"
      :layers="layers"
      :attribution="{compact: true}"
    />
  </div>
</template>
```

**React**

```jsx [React]
import {MapJr} from '@map-jr/map-jr-gl/react';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
// Each point is [longitude, latitude, height in meters].
const track = {
  type: 'Feature',
  properties: {},
  geometry: {
    type: 'LineString',
    coordinates: [
      [-73.874, 40.777, 0],
      [-73.861, 40.785, 150],
      [-73.846, 40.795, 400],
      [-73.832, 40.81, 700],
      [-73.822, 40.83, 1000],
      [-73.821, 40.85, 1300],
      [-73.83, 40.87, 1600],
    ],
  },
};
const plane = {
  type: 'Feature',
  properties: {},
  geometry: {type: 'Point', coordinates: [-73.83, 40.87, 1600]},
};
const sources = {flight: {type: 'geojson', heightMode: 'absolute'}};
const data = {
  flight: {type: 'FeatureCollection', features: [track, plane]},
  shadow: track,
};
const layers = [
  {
    id: 'shadow',
    type: 'line',
    source: 'shadow',
    paint: {'line-color': '#000', 'line-opacity': 0.3, 'line-width': 3},
  },
  {
    id: 'track',
    type: 'line',
    source: 'flight',
    layout: {'line-cap': 'round', 'line-join': 'round'},
    paint: {'line-color': '#e55e5e', 'line-width': 4},
  },
  // A circle layer also draws the points of a line, so the filter keeps only
  // the plane.
  {
    id: 'plane',
    type: 'circle',
    source: 'flight',
    filter: ['==', ['geometry-type'], 'Point'],
    paint: {
      'circle-radius': 7,
      'circle-color': '#e55e5e',
      'circle-stroke-color': '#fff',
      'circle-stroke-width': 2,
    },
  },
];
const initialView = {
  center: [-73.85, 40.82],
  zoom: 11.5,
  pitch: 60,
  bearing: -20,
};

export default function FlightTrack() {
  return (
    <div style={{height: 400}}>
      <MapJr
        mapStyle={style}
        initialView={initialView}
        sources={sources}
        data={data}
        layers={layers}
        attribution={{compact: true}}
      />
    </div>
  );
}
```

**Svelte**

```svelte [Svelte]
<script>
  import {mapJr} from '@map-jr/map-jr-gl/svelte';

  // Each point is [longitude, latitude, height in meters].
  const track = {
    type: 'Feature',
    properties: {},
    geometry: {
      type: 'LineString',
      coordinates: [
        [-73.874, 40.777, 0],
        [-73.861, 40.785, 150],
        [-73.846, 40.795, 400],
        [-73.832, 40.81, 700],
        [-73.822, 40.83, 1000],
        [-73.821, 40.85, 1300],
        [-73.83, 40.87, 1600],
      ],
    },
  };
  const plane = {
    type: 'Feature',
    properties: {},
    geometry: {type: 'Point', coordinates: [-73.83, 40.87, 1600]},
  };

  const description = {
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    initialView: {center: [-73.85, 40.82], zoom: 11.5, pitch: 60, bearing: -20},
    sources: {flight: {type: 'geojson', heightMode: 'absolute'}},
    data: {
      flight: {type: 'FeatureCollection', features: [track, plane]},
      shadow: track,
    },
    layers: [
      {
        id: 'shadow',
        type: 'line',
        source: 'shadow',
        paint: {'line-color': '#000', 'line-opacity': 0.3, 'line-width': 3},
      },
      {
        id: 'track',
        type: 'line',
        source: 'flight',
        layout: {'line-cap': 'round', 'line-join': 'round'},
        paint: {'line-color': '#e55e5e', 'line-width': 4},
      },
      // A circle layer also draws the points of a line, so the filter keeps
      // only the plane.
      {
        id: 'plane',
        type: 'circle',
        source: 'flight',
        filter: ['==', ['geometry-type'], 'Point'],
        paint: {
          'circle-radius': 7,
          'circle-color': '#e55e5e',
          'circle-stroke-color': '#fff',
          'circle-stroke-width': 2,
        },
      },
    ],
    attribution: {compact: true},
  };
</script>

<div {@attach mapJr({description})} style="height: 500px"></div>
```

**`<map-jr>`**

```html [<map-jr>]
<!doctype html>
<meta charset="utf-8" />
<title>Draw a flight track in the air</title>
<map-jr
  id="map"
  map-style="https://styles.map-jr.org/1/elevation-zero.json"
  center="-73.85,40.82"
  zoom="11.5"
  pitch="60"
  bearing="-20"
  style="height: 500px"
></map-jr>
<script type="module">
  import '@map-jr/map-jr-gl/element';

  // Each point is [longitude,
  // latitude, height in meters].
  const track = {
    type: 'Feature',
    properties: {},
    geometry: {
      type: 'LineString',
      coordinates: [
        [-73.874, 40.777, 0],
        [-73.861, 40.785, 150],
        [-73.846, 40.795, 400],
        [-73.832, 40.81, 700],
        [-73.822, 40.83, 1000],
        [-73.821, 40.85, 1300],
        [-73.83, 40.87, 1600],
      ],
    },
  };
  const plane = {
    type: 'Feature',
    properties: {},
    geometry: {type: 'Point', coordinates: [-73.83, 40.87, 1600]},
  };

  const map = document.getElementById('map');
  map.attribution = {compact: true};
  map.sources = {flight: {type: 'geojson', heightMode: 'absolute'}};
  map.data = {
    flight: {type: 'FeatureCollection', features: [track, plane]},
    shadow: track,
  };
  map.layers = [
    {
      id: 'shadow',
      type: 'line',
      source: 'shadow',
      paint: {'line-color': '#000', 'line-opacity': 0.3, 'line-width': 3},
    },
    {
      id: 'track',
      type: 'line',
      source: 'flight',
      layout: {'line-cap': 'round', 'line-join': 'round'},
      paint: {'line-color': '#e55e5e', 'line-width': 4},
    },
    // A circle layer also draws
    // the points of a line, so
    // the filter keeps only the
    // plane.
    {
      id: 'plane',
      type: 'circle',
      source: 'flight',
      filter: ['==', ['geometry-type'], 'Point'],
      paint: {
        'circle-radius': 7,
        'circle-color': '#e55e5e',
        'circle-stroke-color': '#fff',
        'circle-stroke-width': 2,
      },
    },
  ];
</script>
```
<!-- example:flight-track:end -->

The example draws the track a second time from a source that has no `heightMode`. This line lies on the ground and looks
like the shadow of the track.

## Measure the height from the terrain

`heightMode: 'absolute'` measures the height from sea level. A drone usually flies at a fixed height above the ground.
On a map with [3D terrain](../guide/terrain.md), use `'ground'` to measure the height from the terrain below each point:

```js
const sources = {flight: {type: 'geojson', heightMode: 'ground'}};
```

## Add a label to the plane

A label stays on the ground by default. To draw it next to the plane, store the height in the properties of the feature,
and raise the label by that height:

```js
const plane = {
  type: 'Feature',
  properties: {height: 1600, name: 'AAL123'},
  geometry: {type: 'Point', coordinates: [-73.83, 40.87, 1600]},
};
const label = {
  id: 'plane-label',
  type: 'symbol',
  source: 'flight',
  filter: ['==', ['geometry-type'], 'Point'],
  layout: {
    'text-field': ['get', 'name'],
    'text-offset': [0, 1.5],
    'symbol-height-offset': ['get', 'height'],
    'symbol-height-anchor': 'absolute',
  },
};
```

See [Draw the path behind the point](../guide/animation.md#draw-the-path-behind-the-point) to draw a track that grows
while the plane moves.
