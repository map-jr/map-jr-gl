# Drag a feature of the map

This example moves a point of a GeoJSON source with the mouse or a finger. The layer of the dot is a draggable entry of
`interactiveLayers`, and `onFeatureDrag` writes the new position into `data`.

<!-- example:drag-feature:start -->
**Map Jr**

```js [Map Jr]
// The module script of a page that has <div id="map" style="height:
// 500px"></div>. A line of text below the map gives the position of the dot.
import {createMap} from '@map-jr/map-jr-gl';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const NYC = [-74.0065, 40.7085];

const container = document.getElementById('map');
const readout = document.createElement('p');
container.after(readout);
const show = text => {
  readout.textContent = text;
};
const at = ([lng, lat]) => `${lng.toFixed(5)}, ${lat.toFixed(5)}`;
const dot = lngLat => ({
  type: 'Feature',
  id: 1,
  properties: {},
  geometry: {type: 'Point', coordinates: lngLat},
});

const map = createMap(container, {
  style,
  initialView: {center: NYC, zoom: 14},
  attribution: {compact: true},
  data: {dot: dot(NYC)},
  layers: [
    {
      id: 'dot',
      type: 'circle',
      source: 'dot',
      paint: {
        'circle-radius': 10,
        'circle-color': '#d6453d',
        'circle-stroke-width': 3,
        'circle-stroke-color': '#fff',
      },
    },
  ],
  // The user can drag the features of this layer. A press on the dot does not
  // pan the map.
  interactiveLayers: [{layer: 'dot', draggable: true}],
  // The map does not move the dot: the application writes the new position into
  // `data`.
  onFeatureDrag: event => {
    map.patch({data: {dot: dot(event.lngLat)}});
    show(
      event.phase === 'end'
        ? `Dropped at ${at(event.lngLat)}`
        : `Moving: ${at(event.lngLat)}`,
    );
  },
});
show(`Drag the dot. It is at ${at(NYC)}`);
```

**MapLibre**

```js [MapLibre]
// The module script of a page that has <div id="map" style="height:
// 500px"></div>. A line of text below the map gives the position of the dot.
import {Map} from '@map-jr/map-jr-gl/maplibre-compat';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const NYC = [-74.0065, 40.7085];

const map = new Map({
  container: 'map',
  style,
  center: NYC,
  zoom: 14,
  attributionControl: {compact: true},
});
const readout = document.createElement('p');
map.getContainer().after(readout);
const show = text => {
  readout.textContent = text;
};
const at = ({lng, lat}) => `${lng.toFixed(5)}, ${lat.toFixed(5)}`;
const dot = ({lng, lat}) => ({
  type: 'Feature',
  properties: {},
  geometry: {type: 'Point', coordinates: [lng, lat]},
});

let dragging = false;
map.on('load', () => {
  map.addSource('dot', {
    type: 'geojson',
    data: dot({lng: NYC[0], lat: NYC[1]}),
  });
  map.addLayer({
    id: 'dot',
    type: 'circle',
    source: 'dot',
    paint: {
      'circle-radius': 10,
      'circle-color': '#d6453d',
      'circle-stroke-width': 3,
      'circle-stroke-color': '#fff',
    },
  });

  // A press on the dot takes the gesture: with preventDefault(), the map does
  // not pan.
  for (const type of ['mousedown', 'touchstart']) {
    map.on(type, 'dot', event => {
      event.preventDefault();
      dragging = true;
    });
  }
  for (const type of ['mousemove', 'touchmove']) {
    map.on(type, event => {
      if (!dragging) return;
      map.getSource('dot').setData(dot(event.lngLat));
      show(`Moving: ${at(event.lngLat)}`);
    });
  }
  for (const type of ['mouseup', 'touchend', 'touchcancel']) {
    map.on(type, event => {
      if (!dragging) return;
      dragging = false;
      show(`Dropped at ${at(event.lngLat ?? map.getCenter())}`);
    });
  }
});
show('Drag the dot. It is at -74.00650, 40.70850');
```

**Vue**

```vue [Vue]
<script setup>
// The map fills its parent element, so give the parent a height.
import {computed, ref} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const layers = [
  {
    id: 'dot',
    type: 'circle',
    source: 'dot',
    paint: {
      'circle-radius': 10,
      'circle-color': '#d6453d',
      'circle-stroke-width': 3,
      'circle-stroke-color': '#fff',
    },
  },
];
// The user can drag the features of this layer. A press on the dot does not pan
// the map.
const interactiveLayers = [{layer: 'dot', draggable: true}];

const position = ref([-74.0065, 40.7085]);
const dragging = ref(false);
const data = computed(() => ({
  dot: {
    type: 'Feature',
    id: 1,
    properties: {},
    geometry: {type: 'Point', coordinates: position.value},
  },
}));

// The map does not move the dot: the new position goes into `data`.
function drag(event) {
  position.value = event.lngLat;
  dragging.value = event.phase !== 'end';
}
</script>

<template>
  <MapJr
    :map-style="style"
    :initial-view="{center: position, zoom: 14}"
    :attribution="{compact: true}"
    :data="data"
    :layers="layers"
    :interactive-layers="interactiveLayers"
    @featuredrag="drag"
  >
    <p class="note">
      {{ dragging ? 'Moving' : 'Drag the dot.' }} It is at
      {{ position[0].toFixed(5) }}, {{ position[1].toFixed(5) }}
    </p>
  </MapJr>
</template>
```

**React**

```jsx [React]
// The map fills its parent element, so give the parent a height.
import {useMemo, useState} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const layers = [
  {
    id: 'dot',
    type: 'circle',
    source: 'dot',
    paint: {
      'circle-radius': 10,
      'circle-color': '#d6453d',
      'circle-stroke-width': 3,
      'circle-stroke-color': '#fff',
    },
  },
];
// The user can drag the features of this layer. A press on the dot does not pan
// the map.
const interactiveLayers = [{layer: 'dot', draggable: true}];

export default function DragFeature() {
  const [position, setPosition] = useState([-74.0065, 40.7085]);
  const [dragging, setDragging] = useState(false);
  const data = useMemo(
    () => ({
      dot: {
        type: 'Feature',
        id: 1,
        properties: {},
        geometry: {type: 'Point', coordinates: position},
      },
    }),
    [position],
  );

  // The map does not move the dot: the new position goes into `data`.
  function drag(event) {
    setPosition(event.lngLat);
    setDragging(event.phase !== 'end');
  }

  return (
    <MapJr
      mapStyle={style}
      initialView={{center: position, zoom: 14}}
      attribution={{compact: true}}
      data={data}
      layers={layers}
      interactiveLayers={interactiveLayers}
      onFeatureDrag={drag}
    >
      <p className="note">
        {dragging ? 'Moving' : 'Drag the dot.'} It is at{' '}
        {position[0].toFixed(5)}, {position[1].toFixed(5)}
      </p>
    </MapJr>
  );
}
```

**Svelte**

```svelte [Svelte]
<script>
  import {mapJr} from '@map-jr/map-jr-gl/svelte';

  const dot = lngLat => ({
    type: 'Feature',
    id: 1,
    properties: {},
    geometry: {type: 'Point', coordinates: lngLat},
  });
  const START = [-74.0065, 40.7085];
  let position = $state(START);
  let map;

  const description = {
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    initialView: {center: START, zoom: 14},
    attribution: {compact: true},
    data: {dot: dot(START)},
    layers: [
      {
        id: 'dot',
        type: 'circle',
        source: 'dot',
        paint: {
          'circle-radius': 10,
          'circle-color': '#d6453d',
          'circle-stroke-width': 3,
          'circle-stroke-color': '#fff',
        },
      },
    ],
    // The user can drag the features of this layer. A press on the dot does not
    // pan the map.
    interactiveLayers: [{layer: 'dot', draggable: true}],
    // The map does not move the dot: the application writes the new position
    // into `data`.
    onFeatureDrag: event => {
      position = event.lngLat;
      map?.patch({data: {dot: dot(event.lngLat)}});
    },
  };
</script>

<div
  use:mapJr={{
    description,
    ready: m => {
      map = m;
    },
  }}
  style="height: 500px"
></div>
<p>Drag the dot. It is at {position[0].toFixed(5)}, {position[1].toFixed(5)}</p>
```

**`<map-jr>`**

```html [<map-jr>]
<!doctype html>
<meta charset="utf-8" />
<title>A dot that the user moves</title>
<!--
  A line of text below the map
  gives the position of the dot.
  The suffix ":draggable" lets the
  user drag the features of the
  layer "dot", and a press on the
  dot does not pan the map.
-->
<map-jr
  id="map"
  map-style="https://styles.map-jr.org/1/elevation-zero.json"
  center="-74.0065,40.7085"
  zoom="14"
  interactive-layers="dot:draggable"
  style="height: 500px"
></map-jr>
<p id="readout">Drag the dot. It is at -74.00650, 40.70850</p>
<script type="module">
  import '@map-jr/map-jr-gl/element';

  const map = document.getElementById('map');
  const readout = document.getElementById('readout');
  const dot = lngLat => ({
    type: 'Feature',
    id: 1,
    properties: {},
    geometry: {type: 'Point', coordinates: lngLat},
  });
  map.attribution = {compact: true};
  map.data = {dot: dot([-74.0065, 40.7085])};
  map.layers = [
    {
      id: 'dot',
      type: 'circle',
      source: 'dot',
      paint: {
        'circle-radius': 10,
        'circle-color': '#d6453d',
        'circle-stroke-width': 3,
        'circle-stroke-color': '#fff',
      },
    },
  ];

  // The map does not move the
  // dot: the application writes
  // the new position into `data`.
  map.addEventListener('map-featuredrag', ({detail: event}) => {
    map.data = {dot: dot(event.lngLat)};
    const [lng, lat] = event.lngLat;
    readout.textContent = `${event.phase === 'end' ? 'Dropped at' : 'Moving:'} ${lng.toFixed(5)}, ${lat.toFixed(5)}`;
  });
</script>
```
<!-- example:drag-feature:end -->

## How it works

- An entry `{layer: 'dot', draggable: true}` of `interactiveLayers` lets the user drag the features of that layer with
  the mouse or a finger. A press on such a feature does not pan the map, and a press beside it pans the map as usual.
  The element `<map-jr>` writes the entry as `dot:draggable` in its attribute `interactive-layers`.
- The drag starts when the pointer has moved 3 pixels, and a release before that is a click.
- `onFeatureDrag` (the event `featuredrag` in Vue, `map-featuredrag` of `<map-jr>`) gets `phase` `start`, `move` and
  `end`, with the `id`, the `source` and the `layer` of the feature and its new position `lngLat`. The map does not
  move the feature: the example writes the new position into `data`.
- The `@map-jr/map-jr-gl/maplibre-compat` form takes the press itself, as code for MapLibre GL JS does: a listener of
  the layer, `map.on('mousedown', 'dot', listener)`, calls `event.preventDefault()`, and the listeners of the moves
  call `setData`. The main API has the same lower-level way: a `mousedown` or `touchstart` listener of `listen` has
  the features under the press (see [`MapPressFeatures`](../reference/events.md#mappressfeatures)).
- The keyboard does not drag a feature. An element of `map.overlay` with `draggable` moves with the arrow keys.

## See also

- [`onFeatureDrag`](../reference/description.md#onfeaturedrag) for each step of a drag.
- [The events of `listen`](../reference/events.md#mappressfeatures) for the members of a press.
- [`interactiveLayers`](../reference/description.md#interactivelayers) and
  [`onClick`](../reference/description.md#onclick): a click reports the same features.
- [Markers and popups](../guide/markers-and-popups.md) for a pin or an element that the user moves, with `draggable`.
