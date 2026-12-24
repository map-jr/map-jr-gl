# Drag a feature

A draggable feature lets the user correct the position of a point in your data, such as the entrance of a building.

<!-- example:drag-feature:start -->
**Map Jr**

```js [Map Jr]
// Needs <div id="map" style="height: 500px"></div> on the page.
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
  interactiveLayers: [{layer: 'dot', draggable: true}],
  // The map reports the drag, and this code moves the dot.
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
// Needs <div id="map" style="height: 500px"></div> on the page.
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

  for (const type of ['mousedown', 'touchstart']) {
    map.on(type, 'dot', event => {
      // The map does not pan while the dot moves.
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
      show(`Dropped at ${at(event.lngLat)}`);
    });
  }
});
show('Drag the dot. It is at -74.00650, 40.70850');
```

**Vue**

```vue [Vue]
<script setup>
import {computed, ref} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const NYC = [-74.0065, 40.7085];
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
const interactiveLayers = [{layer: 'dot', draggable: true}];

const position = ref(NYC);
const dragging = ref(false);
const data = computed(() => ({
  dot: {
    type: 'Feature',
    id: 1,
    properties: {},
    geometry: {type: 'Point', coordinates: position.value},
  },
}));

// The map reports the drag, and this code moves the dot.
function drag(event) {
  position.value = event.lngLat;
  dragging.value = event.phase !== 'end';
}
</script>

<template>
  <div style="height: 400px">
    <MapJr
      :map-style="style"
      :initial-view="{center: NYC, zoom: 14}"
      :attribution="{compact: true}"
      :data="data"
      :layers="layers"
      :interactive-layers="interactiveLayers"
      @featuredrag="drag"
    />
  </div>
  <p>
    {{ dragging ? 'Moving:' : 'Drag the dot. It is at' }}
    {{ position[0].toFixed(5) }}, {{ position[1].toFixed(5) }}
  </p>
</template>
```

**React**

```jsx [React]
import {useMemo, useState} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const NYC = [-74.0065, 40.7085];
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
const interactiveLayers = [{layer: 'dot', draggable: true}];

export default function DragFeature() {
  const [position, setPosition] = useState(NYC);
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

  // The map reports the drag, and this code moves the dot.
  function drag(event) {
    setPosition(event.lngLat);
    setDragging(event.phase !== 'end');
  }

  return (
    <>
      <div style={{height: 400}}>
        <MapJr
          mapStyle={style}
          initialView={{center: NYC, zoom: 14}}
          attribution={{compact: true}}
          data={data}
          layers={layers}
          interactiveLayers={interactiveLayers}
          onFeatureDrag={drag}
        />
      </div>
      <p>
        {dragging ? 'Moving:' : 'Drag the dot. It is at'}{' '}
        {position[0].toFixed(5)}, {position[1].toFixed(5)}
      </p>
    </>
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
  let dragging = $state(false);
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
    interactiveLayers: [{layer: 'dot', draggable: true}],
    // The map reports the drag, and this code moves the dot.
    onFeatureDrag: event => {
      position = event.lngLat;
      dragging = event.phase !== 'end';
      map?.patch({data: {dot: dot(event.lngLat)}});
    },
  };
</script>

<div
  {@attach mapJr({
    description,
    ready: m => {
      map = m;
    },
  })}
  style="height: 500px"
></div>
<p>
  {dragging ? 'Moving:' : 'Drag the dot. It is at'}
  {position[0].toFixed(5)}, {position[1].toFixed(5)}
</p>
```

**`<map-jr>`**

```html [<map-jr>]
<!doctype html>
<meta charset="utf-8" />
<title>A dot that the user moves</title>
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

  // The map reports the drag, and
  // this code moves the dot.
  map.addEventListener('map-featuredrag', ({detail: event}) => {
    map.data = {dot: dot(event.lngLat)};
    const [lng, lat] = event.lngLat;
    readout.textContent = `${event.phase === 'end' ? 'Dropped at' : 'Moving:'} ${lng.toFixed(5)}, ${lat.toFixed(5)}`;
  });
</script>
```
<!-- example:drag-feature:end -->

`draggable: true` in `interactiveLayers` makes the features of a layer draggable. During the drag, the map calls
`onFeatureDrag` with the new position in `lngLat`. The map does not change your data, so the example writes each
position into `data`.

`phase` is `'start'`, `'move'` or `'end'`. Save the position to your server when `phase` is `'end'`, which is when the
user drops the feature.

The keyboard cannot move a feature. To let the user move a point with the arrow keys too, use a
[draggable marker](draggable-marker.md).

See [`onFeatureDrag`](../reference/description.md#onfeaturedrag) to find every field of the event.
