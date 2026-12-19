# Drag a feature of the map

This example moves a point of a GeoJSON source with the mouse or a finger. A press on the dot takes the gesture, so the
map does not pan, and a press beside the dot pans the map as usual.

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
  // A press has the features of these layers under it.
  interactiveLayers: ['dot'],
});

let dragging = false;
// A press on the dot takes the gesture: with preventDefault(), the map does not
// pan. The map waits for `features` before it starts a drag.
for (const type of ['mousedown', 'touchstart']) {
  map.listen(type, event => {
    if (!event.features.length) return;
    event.preventDefault();
    dragging = true;
  });
}
for (const type of ['mousemove', 'touchmove']) {
  map.listen(type, event => {
    if (!dragging) return;
    map.patch({data: {dot: dot(event.lngLat)}});
    show(`Moving: ${at(event.lngLat)}`);
  });
}
for (const type of ['mouseup', 'touchend', 'touchcancel']) {
  map.listen(type, event => {
    if (!dragging) return;
    dragging = false;
    show(`Dropped at ${at(event.lngLat ?? NYC)}`);
  });
}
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

const position = ref([-74.0065, 40.7085]);
const dragging = ref(false);
const data = computed(() => ({
  dot: {
    type: 'Feature',
    properties: {},
    geometry: {type: 'Point', coordinates: position.value},
  },
}));

// A press on the dot takes the gesture: with preventDefault(), the map does not
// pan. The map waits for `features` before it starts a drag.
function press(event) {
  if (!event.features.length) return;
  event.preventDefault();
  dragging.value = true;
}
function move(event) {
  if (dragging.value) position.value = event.lngLat;
}
</script>

<template>
  <!-- A press has the features of the interactive layers under it. -->
  <MapJr
    :map-style="style"
    :initial-view="{center: position, zoom: 14}"
    :attribution="{compact: true}"
    :data="data"
    :layers="layers"
    :interactive-layers="['dot']"
    @mousedown="press"
    @touchstart="press"
    @mousemove="move"
    @touchmove="move"
    @mouseup="dragging = false"
    @touchend="dragging = false"
    @touchcancel="dragging = false"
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
const interactiveLayers = ['dot'];

export default function DragFeature() {
  const [position, setPosition] = useState([-74.0065, 40.7085]);
  const [dragging, setDragging] = useState(false);
  const data = useMemo(
    () => ({
      dot: {
        type: 'Feature',
        properties: {},
        geometry: {type: 'Point', coordinates: position},
      },
    }),
    [position],
  );

  // A press on the dot takes the gesture: with preventDefault(), the map does
  // not pan. The map waits for `features` before it starts a drag.
  function press(event) {
    if (!event.features.length) return;
    event.preventDefault();
    setDragging(true);
  }
  const move = event => {
    if (dragging) setPosition(event.lngLat);
  };
  const release = () => setDragging(false);

  return (
    <MapJr
      mapStyle={style}
      initialView={{center: position, zoom: 14}}
      attribution={{compact: true}}
      data={data}
      layers={layers}
      interactiveLayers={interactiveLayers}
      onMousedown={press}
      onTouchstart={press}
      onMousemove={move}
      onTouchmove={move}
      onMouseup={release}
      onTouchend={release}
      onTouchcancel={release}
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
    properties: {},
    geometry: {type: 'Point', coordinates: lngLat},
  });
  const START = [-74.0065, 40.7085];
  let position = $state(START);
  let dragging = false;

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
    interactiveLayers: ['dot'],
  };

  const ready = map => {
    // A press on the dot takes the gesture: with preventDefault(), the map does
    // not pan. The map waits for `features` before it starts a drag.
    for (const type of ['mousedown', 'touchstart'])
      map.listen(type, event => {
        if (!event.features.length) return;
        event.preventDefault();
        dragging = true;
      });
    for (const type of ['mousemove', 'touchmove'])
      map.listen(type, event => {
        if (!dragging) return;
        position = event.lngLat;
        map.patch({data: {dot: dot(START)}});
      });
    for (const type of ['mouseup', 'touchend', 'touchcancel'])
      map.listen(type, () => {
        dragging = false;
      });
  };
</script>

<div use:mapJr={{description, ready}} style="height: 500px"></div>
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
-->
<map-jr
  id="map"
  map-style="https://styles.map-jr.org/1/elevation-zero.json"
  center="-74.0065,40.7085"
  zoom="14"
  style="height: 500px"
></map-jr>
<p id="readout">Drag the dot. It is at -74.00650, 40.70850</p>
<script type="module">
  import '@map-jr/map-jr-gl/element';

  const map = document.getElementById('map');
  const readout = document.getElementById('readout');
  const dot = lngLat => ({
    type: 'Feature',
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
  // A press has the features of
  // these layers under it.
  map.interactiveLayers = ['dot'];

  let dragging = false;
  // A press on the dot takes the
  // gesture: with
  // preventDefault(), the map
  // does not pan. The map waits
  // for `features` before it
  // starts a drag.
  for (const type of ['mousedown', 'touchstart']) {
    map.addEventListener(`map-${type}`, ({detail: event}) => {
      if (!event.features.length) return;
      event.preventDefault();
      dragging = true;
    });
  }
  for (const type of ['mousemove', 'touchmove']) {
    map.addEventListener(`map-${type}`, ({detail: event}) => {
      if (!dragging) return;
      map.data = {dot: dot(event.lngLat)};
      const [lng, lat] = event.lngLat;
      readout.textContent = `Moving: ${lng.toFixed(5)}, ${lat.toFixed(5)}`;
    });
  }
  for (const type of ['mouseup', 'touchend', 'touchcancel'])
    map.addEventListener(`map-${type}`, () => {
      dragging = false;
    });
</script>
```
<!-- example:drag-feature:end -->

## How it works

- `interactiveLayers` names the style layers whose features a press reports. Without it, `features` of a press is empty.
- A `mousedown` or `touchstart` listener of `listen` has `features`: the features of `interactiveLayers` under the
  press, the top one first, as `onClick` has them. The map asks for them before it calls the listeners, and it waits for
  the answer for up to 300 ms. It holds the drag for that time, so that the first move of the drag does not pan the map
  before a listener has decided.
- `event.preventDefault()` in that listener keeps the map from panning, from rotating and from zooming with this
  press. The listeners of `mousemove` and `mouseup`, or of `touchmove` and `touchend`, still run, and the example
  reads `event.lngLat` there.
- A press that takes longer than 300 ms to answer has an empty `features`, and the map pans.
- The `@map-jr/map-jr-gl/maplibre-compat` form calls the listener of a layer, `map.on('mousedown', 'dot', listener)`,
  as MapLibre GL JS does.

## See also

- [The events of `listen`](../reference/events.md#mappressfeatures) for the members of a press.
- [`interactiveLayers`](../reference/description.md#interactivelayers) and
  [`onClick`](../reference/description.md#onclick): a click reports the same features.
- [Markers and popups](../guide/markers-and-popups.md) for a pin or an element that the user moves, with `draggable`.
