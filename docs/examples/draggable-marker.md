# Drag a marker

A draggable marker lets the user choose a position on the map, such as a meeting point. The user moves the marker with
the mouse, a finger or the arrow keys.

<!-- example:draggable:start -->
**Map Jr**

```js [Map Jr]
// Needs <div id="map" style="height: 500px"></div> on the page.
import {createMap, defaultPin} from '@map-jr/map-jr-gl';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const NYC = [-74.0065, 40.7085];

const container = document.getElementById('map');
const readout = document.createElement('p');
container.after(readout);
const show = text => {
  readout.textContent = text;
};
const at = ([lng, lat]) => `${lng.toFixed(5)}, ${lat.toFixed(5)}`;

const map = createMap(container, {
  style,
  initialView: {center: NYC, zoom: 14},
  attribution: {compact: true},
});

map.overlay(defaultPin({color: '#d6453d'}), {
  lngLat: NYC,
  anchor: 'bottom',
  draggable: true,
  onDrag: lngLat => show(`Moving: ${at(lngLat)}`),
  onDragEnd: lngLat => show(`Dropped at ${at(lngLat)}`),
});
show(`Drag the pin. It is at ${at(NYC)}`);
```

**MapLibre**

```js [MapLibre]
// Needs <div id="map" style="height: 500px"></div> on the page.
import {Map, Marker} from '@map-jr/map-jr-gl/maplibre-compat';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const NYC = [-74.0065, 40.7085];

const at = ({lng, lat}) => `${lng.toFixed(5)}, ${lat.toFixed(5)}`;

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

const marker = new Marker({color: '#d6453d', draggable: true})
  .setLngLat(NYC)
  .addTo(map);
marker.on('drag', () => show(`Moving: ${at(marker.getLngLat())}`));
marker.on('dragend', () => show(`Dropped at ${at(marker.getLngLat())}`));
show(`Drag the pin. It is at ${at(marker.getLngLat())}`);
```

**Vue**

```vue [Vue]
<script setup>
import {ref} from 'vue';
import {MapJr, MapOverlay} from '@map-jr/map-jr-gl/vue';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const NYC = [-74.0065, 40.7085];
const position = ref(NYC);
const moving = ref(false);

function move(lngLat, dragging) {
  position.value = lngLat;
  moving.value = dragging;
}
</script>

<template>
  <div style="height: 400px">
    <MapJr
      :map-style="style"
      :initial-view="{center: NYC, zoom: 14}"
      :attribution="{compact: true}"
    >
      <MapOverlay
        :lng-lat="position"
        anchor="bottom"
        color="#d6453d"
        draggable
        @drag="move($event, true)"
        @dragend="move($event, false)"
      />
    </MapJr>
  </div>
  <p>
    {{ moving ? 'Moving:' : 'Drag the pin. It is at' }}
    {{ position[0].toFixed(5) }}, {{ position[1].toFixed(5) }}
  </p>
</template>
```

**React**

```jsx [React]
import {useState} from 'react';
import {MapJr, MapOverlay} from '@map-jr/map-jr-gl/react';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const NYC = [-74.0065, 40.7085];

export default function Draggable() {
  const [position, setPosition] = useState(NYC);
  const [moving, setMoving] = useState(false);

  function move(lngLat, dragging) {
    setPosition(lngLat);
    setMoving(dragging);
  }

  return (
    <>
      <div style={{height: 400}}>
        <MapJr
          mapStyle={style}
          initialView={{center: NYC, zoom: 14}}
          attribution={{compact: true}}
        >
          <MapOverlay
            lngLat={position}
            anchor="bottom"
            color="#d6453d"
            draggable
            onDrag={p => move(p, true)}
            onDragEnd={p => move(p, false)}
          />
        </MapJr>
      </div>
      <p>
        {moving ? 'Moving:' : 'Drag the pin. It is at'} {position[0].toFixed(5)}
        , {position[1].toFixed(5)}
      </p>
    </>
  );
}
```

**Svelte**

```svelte [Svelte]
<script>
  import {mapJr} from '@map-jr/map-jr-gl/svelte';
  import {defaultPin} from '@map-jr/map-jr-gl';

  const NYC = [-74.0065, 40.7085];
  const description = {
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    initialView: {center: NYC, zoom: 14},
    attribution: {compact: true},
  };
  const at = ([lng, lat]) => `${lng.toFixed(5)}, ${lat.toFixed(5)}`;
  let text = $state(`Drag the pin. It is at ${at(NYC)}`);

  function ready(map) {
    map.overlay(defaultPin({color: '#d6453d'}), {
      lngLat: NYC,
      anchor: 'bottom',
      draggable: true,
      onDrag: lngLat => (text = `Moving: ${at(lngLat)}`),
      onDragEnd: lngLat => (text = `Dropped at ${at(lngLat)}`),
    });
  }
</script>

<div {@attach mapJr({description, ready})} style="height: 500px"></div>
<p>{text}</p>
```

**`<map-jr>`**

```html [<map-jr>]
<!doctype html>
<meta charset="utf-8" />
<title>A draggable pin</title>
<map-jr
  id="map"
  map-style="https://styles.map-jr.org/1/elevation-zero.json"
  center="-74.0065,40.7085"
  zoom="14"
  style="height: 500px"
></map-jr>
<p id="readout"></p>
<script type="module">
  import '@map-jr/map-jr-gl/element';
  import {defaultPin} from '@map-jr/map-jr-gl';

  const NYC = [-74.0065, 40.7085];
  const map = document.getElementById('map');
  const readout = document.getElementById('readout');
  const at = ([lng, lat]) => `${lng.toFixed(5)}, ${lat.toFixed(5)}`;
  map.attribution = {compact: true};

  map.addEventListener('map-ready', event => {
    event.detail.overlay(defaultPin({color: '#d6453d'}), {
      lngLat: NYC,
      anchor: 'bottom',
      draggable: true,
      onDrag: lngLat => {
        readout.textContent = `Moving: ${at(lngLat)}`;
      },
      onDragEnd: lngLat => {
        readout.textContent = `Dropped at ${at(lngLat)}`;
      },
    });
  });
  readout.textContent = `Drag the pin. It is at ${at(NYC)}`;
</script>
```
<!-- example:draggable:end -->

`onDrag` receives the position during the drag, and `onDragEnd` receives the position where the user drops the marker.

## See also

- [Drag a feature](drag-feature.md), to move a point that a layer draws
- [`overlay`](../reference/map.md#overlayoptions), to find every option of a marker
