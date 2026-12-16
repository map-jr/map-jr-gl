# Draw a flight track in the air

This example draws a flight that climbs out of LaGuardia to 1600 m as a line in the air, with a circle where the plane
is and the shadow of the track on the ground.

<!-- example:flight-track:start -->
**Map Jr**

```js [Map Jr]
// The module script of a page that has <div id="map" style="height:
// 500px"></div>. A flight track climbs out of LaGuardia to 1600 m, and its
// shadow lies on the ground under it.
import {createMap} from '@map-jr/map-jr-gl';

// The third coordinate of each point is its height in meters.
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

createMap(document.getElementById('map'), {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-73.85, 40.82], zoom: 11.5, pitch: 60, bearing: -20},
  // With heightMode 'absolute', the line and circle layers of the source draw
  // each point at its third coordinate above sea level. The source "shadow" has
  // no heightMode, so the same line lies on the ground.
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
// The module script of a page that has <div id="map" style="height:
// 500px"></div>. A flight track climbs out of LaGuardia to 1600 m, and its
// shadow lies on the ground under it.
import {Map} from '@map-jr/map-jr-gl/maplibre-compat';

// The third coordinate of each point is its height in meters.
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
  // With heightMode 'absolute' (a draft of the MapLibre style specification),
  // the line and circle layers of the source draw each point at its third
  // coordinate above sea level. MapLibre GL JS 6 does not know the option and
  // does not add this source.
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
// The map fills its parent element, so give the parent a height.
import {MapJr} from '@map-jr/map-jr-gl/vue';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
// The third coordinate of each point is its height in meters.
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
// With heightMode 'absolute', the line and circle layers of the source draw
// each point at its third coordinate above sea level. The source "shadow" has
// no heightMode, so the same line lies on the ground.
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
</template>
```

**React**

```jsx [React]
// The map fills its parent element, so give the parent a height.
import {MapJr} from '@map-jr/map-jr-gl/react';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
// The third coordinate of each point is its height in meters.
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
// With heightMode 'absolute', the line and circle layers of the source draw
// each point at its third coordinate above sea level. The source "shadow" has
// no heightMode, so the same line lies on the ground.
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
    <MapJr
      mapStyle={style}
      initialView={initialView}
      sources={sources}
      data={data}
      layers={layers}
      attribution={{compact: true}}
    />
  );
}
```

**Svelte**

```svelte [Svelte]
<script>
  import {mapJr} from '@map-jr/map-jr-gl/svelte';

  // The third coordinate of each point is its height in meters.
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
    // With heightMode 'absolute', the line and circle layers of the source draw
    // each point at its third coordinate above sea level. The source "shadow"
    // has no heightMode, so the same line lies on the ground.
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

<div use:mapJr={{description}} style="height: 500px"></div>
```

**`<map-jr>`**

```html [<map-jr>]
<!doctype html>
<meta charset="utf-8" />
<title>Draw a flight track in the air</title>
<!--
  A flight track climbs out of
  LaGuardia to 1600 m, and its
  shadow lies on the ground under
  it.
-->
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

  // The third coordinate of each
  // point is its height in
  // meters.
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
  // With heightMode 'absolute',
  // the line and circle layers of
  // the source draw each point at
  // its third coordinate above
  // sea level. The source
  // "shadow" has no heightMode,
  // so the same line lies on the
  // ground.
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

## How it works

- The third coordinate of each point is its height in meters. The source `flight` has
  [`heightMode: 'absolute'`](../reference/description.md#heightmode), so its `line` and `circle` layers draw each point
  at that height above sea level. A line keeps its width in pixels at any height.
- The source `shadow` has the same line and no `heightMode`, so it lies on the ground under the track.
- In the main API (`@map-jr/map-jr-gl`), `heightMode` goes on the source in
  [`sources`](../reference/description.md#sources), and the key of [`data`](../reference/description.md#data) with the
  same id gives its features. In the compat entry (`@map-jr/map-jr-gl/maplibre-compat`), `addSource` takes it.
- The circle layer has a filter for points: a `circle` layer also draws a circle at each point of a line.
- `heightMode` is a draft of the MapLibre style specification. MapLibre GL JS 6 does not know it: it does not load a
  style with it, and its `addSource` does not add the source.

## Variations

The fragments change the description of the `Map Jr` form.

### Measure the height from the terrain

With 3D terrain, `'ground'` puts each point its height above the terrain under it, so a track that follows a valley
stays above the ground:

```js
sources: {
  flight: {
    type: 'geojson',
    heightMode: 'ground',
  },
},
terrain: {
  source: 'terrarium',
  exaggeration: 1,
},
```

### A label at the height of the plane

A `symbol` layer stays on the ground. Give the feature its height as a property and lift the symbol by it:

```js
const plane = {
  type: 'Feature',
  properties: {h: 1600, name: 'AAL123'},
  geometry: {
    type: 'Point',
    coordinates: [-73.83, 40.87, 1600],
  },
};
// The layer, after "plane" in layers:
const callsign = {
  id: 'callsign',
  type: 'symbol',
  source: 'flight',
  filter: ['==', ['geometry-type'], 'Point'],
  layout: {
    'text-field': ['get', 'name'],
    'text-offset': [0, 1.5],
    'symbol-height-offset': ['get', 'h'],
    'symbol-height-anchor': 'absolute',
  },
};
```

## See also

- [`heightMode`](../reference/description.md#heightmode) for the values and what stays on the ground.
- [The trail of a live point](../reference/description.md#the-trail-of-a-live-point) for a track that grows as the
  plane moves.
- [The GeoJSON option `heightMode`](../reference/maplibre-differences.md#the-geojson-option-heightmode) for how this
  library differs from MapLibre GL JS.
