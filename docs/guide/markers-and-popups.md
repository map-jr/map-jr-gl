# Markers and popups

Use a symbol layer for most markers. The map draws them itself, so it can handle 100,000 or more, and a click tells you
which marker was hit.

Use an HTML element for a marker that contains a button or a form, or that people can drag. Each one is an element of
your page, so keep them to a few hundred. The browser slows down with thousands.

## Draw markers with a symbol layer

A symbol layer needs an image and a GeoJSON source with a point for each marker. It draws the image at each point.

**Map Jr**

```js [Map Jr]
import {createMap, points} from '@map-jr/map-jr-gl';

// Each marker fills {{color}} from its own `color` property.
const pin =
  '<svg viewBox="0 0 24 31"><path fill="{{color}}" stroke="#fff" d="M12 30C12 30 2 17 2 11a10 10 0 0 1 20 0c0 6-10 19-10 19z"/></svg>';
const places = [
  {id: 1, name: 'City Hall', lng: -74.006, lat: 40.7128, color: '#d6453d'},
  {
    id: 2,
    name: 'Empire State Building',
    lng: -73.9857,
    lat: 40.7484,
    color: '#2f7fd1',
  },
];
const toPoints = records =>
  points(records, {lngLat: r => [r.lng, r.lat], id: r => r.id});

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-73.996, 40.73], zoom: 11.5},
  images: {pin},
  data: {places: toPoints(places)},
  layers: [
    {
      id: 'places',
      type: 'symbol',
      source: 'places',
      layout: {
        'icon-image': 'pin',
        'icon-anchor': 'bottom',
        'icon-allow-overlap': true,
        'icon-ignore-placement': true,
      },
    },
  ],
});
```

**MapLibre**

```js [MapLibre]
import {Map} from '@map-jr/map-jr-gl/maplibre-compat';

// Each marker fills {{color}} from its own `color` property.
const pin =
  '<svg viewBox="0 0 24 31"><path fill="{{color}}" stroke="#fff" d="M12 30C12 30 2 17 2 11a10 10 0 0 1 20 0c0 6-10 19-10 19z"/></svg>';
const places = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      id: 1,
      properties: {name: 'City Hall', color: '#d6453d'},
      geometry: {type: 'Point', coordinates: [-74.006, 40.7128]},
    },
    {
      type: 'Feature',
      id: 2,
      properties: {name: 'Empire State Building', color: '#2f7fd1'},
      geometry: {type: 'Point', coordinates: [-73.9857, 40.7484]},
    },
  ],
};

const map = new Map({
  container: 'map',
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [-73.996, 40.73],
  zoom: 11.5,
});

map.on('load', async () => {
  await map.addImage('pin', pin);
  map.addSource('places', {type: 'geojson', data: places});
  map.addLayer({
    id: 'places',
    type: 'symbol',
    source: 'places',
    layout: {
      'icon-image': 'pin',
      'icon-anchor': 'bottom',
      'icon-allow-overlap': true,
      'icon-ignore-placement': true,
    },
  });
});
```

**Vue**

```vue [Vue]
<script setup>
import {shallowRef} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';
import {points} from '@map-jr/map-jr-gl';

// Each marker fills {{color}} from its own `color` property.
const pin =
  '<svg viewBox="0 0 24 31"><path fill="{{color}}" stroke="#fff" d="M12 30C12 30 2 17 2 11a10 10 0 0 1 20 0c0 6-10 19-10 19z"/></svg>';
const places = [
  {id: 1, name: 'City Hall', lng: -74.006, lat: 40.7128, color: '#d6453d'},
  {
    id: 2,
    name: 'Empire State Building',
    lng: -73.9857,
    lat: 40.7484,
    color: '#2f7fd1',
  },
];
const data = shallowRef({
  places: points(places, {lngLat: r => [r.lng, r.lat], id: r => r.id}),
});
const layers = [
  {
    id: 'places',
    type: 'symbol',
    source: 'places',
    layout: {
      'icon-image': 'pin',
      'icon-anchor': 'bottom',
      'icon-allow-overlap': true,
      'icon-ignore-placement': true,
    },
  },
];
</script>

<template>
  <div style="height: 400px">
    <MapJr
      map-style="https://styles.map-jr.org/1/elevation-zero.json"
      :initial-view="{center: [-73.996, 40.73], zoom: 11.5}"
      :images="{pin}"
      :data="data"
      :layers="layers"
    />
  </div>
</template>
```

**React**

```jsx [React]
import {useMemo} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';
import {points} from '@map-jr/map-jr-gl';

// Each marker fills {{color}} from its own `color` property.
const pin =
  '<svg viewBox="0 0 24 31"><path fill="{{color}}" stroke="#fff" d="M12 30C12 30 2 17 2 11a10 10 0 0 1 20 0c0 6-10 19-10 19z"/></svg>';
const images = {pin};
const layers = [
  {
    id: 'places',
    type: 'symbol',
    source: 'places',
    layout: {
      'icon-image': 'pin',
      'icon-anchor': 'bottom',
      'icon-allow-overlap': true,
      'icon-ignore-placement': true,
    },
  },
];

// `places` is a list of records such as {id: 1, name: 'City Hall', lng:
// -74.006, lat: 40.7128, color: '#d6453d'}.
export function Places({places}) {
  const data = useMemo(
    () => ({
      places: points(places, {lngLat: r => [r.lng, r.lat], id: r => r.id}),
    }),
    [places],
  );

  return (
    <div style={{height: 400}}>
      <MapJr
        mapStyle="https://styles.map-jr.org/1/elevation-zero.json"
        initialView={{center: [-73.996, 40.73], zoom: 11.5}}
        images={images}
        data={data}
        layers={layers}
      />
    </div>
  );
}
```

[`points`](data.md#convert-records-to-points) converts your records to GeoJSON. The map draws an SVG at the size of its
`viewBox`. To set another size, pass an object such as `{image: pin, width: 36, height: 46}`.

These settings control how the markers behave:

| To | Set |
|---|---|
| Put the tip of the pin on the position | `'icon-anchor': 'bottom'` in `layout` |
| Show markers that overlap each other | `'icon-allow-overlap': true` in `layout` |
| Let markers cover the labels of the map | `'icon-ignore-placement': true` in `layout` |
| Show markers only when zoomed in | `minzoom` on the layer |

To add labels, draw them in a second symbol layer. When the text is in the same layer, a marker disappears if its label
has no room.

## Change the markers

To add, move or remove markers, pass new data for the source. Pass a new object each time, because the map does not see a
change inside the old one.

**Map Jr**

```js [Map Jr]
import {createMap, points} from '@map-jr/map-jr-gl';

let places = [
  {id: 1, lng: -74.006, lat: 40.7128},
  {id: 2, lng: -73.9857, lat: 40.7484},
];
const toPoints = records =>
  points(records, {lngLat: r => [r.lng, r.lat], id: r => r.id});

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-73.996, 40.73], zoom: 11.5},
  data: {places: toPoints(places)},
  layers: [
    {
      id: 'places',
      type: 'circle',
      source: 'places',
      paint: {'circle-radius': 7, 'circle-color': '#d6453d'},
    },
  ],
});

function movePlace(id, lng, lat) {
  places = places.map(place =>
    place.id === id ? {...place, lng, lat} : place,
  );
  map.patch({data: {places: toPoints(places)}});
}

function removePlaces() {
  map.patch({data: {places: null}, layers: []});
}
```

**MapLibre**

```js [MapLibre]
import {Map} from '@map-jr/map-jr-gl/maplibre-compat';

const places = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      id: 1,
      properties: {},
      geometry: {type: 'Point', coordinates: [-74.006, 40.7128]},
    },
    {
      type: 'Feature',
      id: 2,
      properties: {},
      geometry: {type: 'Point', coordinates: [-73.9857, 40.7484]},
    },
  ],
};

const map = new Map({
  container: 'map',
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [-73.996, 40.73],
  zoom: 11.5,
});

map.on('load', () => {
  map.addSource('places', {type: 'geojson', data: places});
  map.addLayer({
    id: 'places',
    type: 'circle',
    source: 'places',
    paint: {'circle-radius': 7, 'circle-color': '#d6453d'},
  });
});

function movePlace(id, lng, lat) {
  places.features.find(feature => feature.id === id).geometry.coordinates = [
    lng,
    lat,
  ];
  map.getSource('places').setData(places);
}

function removePlaces() {
  map.removeLayer('places');
  map.removeSource('places');
}
```

[`patch`](../reference/map.md#patch) changes only the sources that you name, and `null` removes a source.

To highlight a selected marker, give its record another `color` and pass the data again.

## Open a popup when the user clicks a marker

List the id of the layer in `interactiveLayers`. `onClick` then receives the markers at the click in `event.features`, with
the top one first.

**Map Jr**

```js [Map Jr]
import {createMap, points} from '@map-jr/map-jr-gl';

const pin =
  '<svg viewBox="0 0 24 31"><path fill="{{color}}" stroke="#fff" d="M12 30C12 30 2 17 2 11a10 10 0 0 1 20 0c0 6-10 19-10 19z"/></svg>';
const places = [
  {id: 1, name: 'City Hall', lng: -74.006, lat: 40.7128, color: '#d6453d'},
  {
    id: 2,
    name: 'Empire State Building',
    lng: -73.9857,
    lat: 40.7484,
    color: '#2f7fd1',
  },
];
let popup = null;

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-73.996, 40.73], zoom: 11.5},
  images: {pin},
  data: {places: points(places, {lngLat: r => [r.lng, r.lat], id: r => r.id})},
  layers: [
    {
      id: 'places',
      type: 'symbol',
      source: 'places',
      layout: {
        'icon-image': 'pin',
        'icon-anchor': 'bottom',
        'icon-allow-overlap': true,
        'icon-ignore-placement': true,
      },
    },
  ],
  interactiveLayers: ['places'],
  onClick: event => {
    popup?.remove();
    popup = null;
    const place = event.features[0];
    if (!place) return;
    const content = document.createElement('div');
    content.textContent = place.properties.name;
    popup = map.overlay(content, {
      lngLat: place.geometry.coordinates,
      popup: true,
      offset: [0, -30], // above the pin
      closeButton: true,
    });
  },
});
```

**MapLibre**

```js [MapLibre]
import {Map, Popup} from '@map-jr/map-jr-gl/maplibre-compat';

const pin =
  '<svg viewBox="0 0 24 31"><path fill="{{color}}" stroke="#fff" d="M12 30C12 30 2 17 2 11a10 10 0 0 1 20 0c0 6-10 19-10 19z"/></svg>';
const places = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      id: 1,
      properties: {name: 'City Hall', color: '#d6453d'},
      geometry: {type: 'Point', coordinates: [-74.006, 40.7128]},
    },
    {
      type: 'Feature',
      id: 2,
      properties: {name: 'Empire State Building', color: '#2f7fd1'},
      geometry: {type: 'Point', coordinates: [-73.9857, 40.7484]},
    },
  ],
};

const map = new Map({
  container: 'map',
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [-73.996, 40.73],
  zoom: 11.5,
});

map.on('load', async () => {
  await map.addImage('pin', pin);
  map.addSource('places', {type: 'geojson', data: places});
  map.addLayer({
    id: 'places',
    type: 'symbol',
    source: 'places',
    layout: {
      'icon-image': 'pin',
      'icon-anchor': 'bottom',
      'icon-allow-overlap': true,
      'icon-ignore-placement': true,
    },
  });
});

map.on('click', 'places', event => {
  const place = event.features[0];
  new Popup({offset: 30})
    .setLngLat(place.geometry.coordinates)
    .setText(place.properties.name)
    .addTo(map);
});
```

**Vue**

```vue [Vue]
<script setup>
import {shallowRef} from 'vue';
import {MapJr, MapOverlay} from '@map-jr/map-jr-gl/vue';
import {points} from '@map-jr/map-jr-gl';

const pin =
  '<svg viewBox="0 0 24 31"><path fill="{{color}}" stroke="#fff" d="M12 30C12 30 2 17 2 11a10 10 0 0 1 20 0c0 6-10 19-10 19z"/></svg>';
const places = [
  {id: 1, name: 'City Hall', lng: -74.006, lat: 40.7128, color: '#d6453d'},
  {
    id: 2,
    name: 'Empire State Building',
    lng: -73.9857,
    lat: 40.7484,
    color: '#2f7fd1',
  },
];
const data = shallowRef({
  places: points(places, {lngLat: r => [r.lng, r.lat], id: r => r.id}),
});
const layers = [
  {
    id: 'places',
    type: 'symbol',
    source: 'places',
    layout: {
      'icon-image': 'pin',
      'icon-anchor': 'bottom',
      'icon-allow-overlap': true,
      'icon-ignore-placement': true,
    },
  },
];
const selected = shallowRef(null);
</script>

<template>
  <div style="height: 400px">
    <MapJr
      map-style="https://styles.map-jr.org/1/elevation-zero.json"
      :initial-view="{center: [-73.996, 40.73], zoom: 11.5}"
      :images="{pin}"
      :data="data"
      :layers="layers"
      :interactive-layers="['places']"
      @click="event => (selected = event.features[0] ?? null)"
    >
      <MapOverlay
        v-if="selected"
        :lng-lat="selected.geometry.coordinates"
        :offset="[0, -30]"
        popup
        @close="selected = null"
      >
        {{ selected.properties.name }}
      </MapOverlay>
    </MapJr>
  </div>
</template>
```

**React**

```jsx [React]
import {useMemo, useState} from 'react';
import {MapJr, MapOverlay} from '@map-jr/map-jr-gl/react';
import {points} from '@map-jr/map-jr-gl';

const pin =
  '<svg viewBox="0 0 24 31"><path fill="{{color}}" stroke="#fff" d="M12 30C12 30 2 17 2 11a10 10 0 0 1 20 0c0 6-10 19-10 19z"/></svg>';
const images = {pin};
const layers = [
  {
    id: 'places',
    type: 'symbol',
    source: 'places',
    layout: {
      'icon-image': 'pin',
      'icon-anchor': 'bottom',
      'icon-allow-overlap': true,
      'icon-ignore-placement': true,
    },
  },
];
const interactiveLayers = ['places'];

export function Places({places}) {
  const data = useMemo(
    () => ({
      places: points(places, {lngLat: r => [r.lng, r.lat], id: r => r.id}),
    }),
    [places],
  );
  const [selected, setSelected] = useState(null);

  return (
    <div style={{height: 400}}>
      <MapJr
        mapStyle="https://styles.map-jr.org/1/elevation-zero.json"
        initialView={{center: [-73.996, 40.73], zoom: 11.5}}
        images={images}
        data={data}
        layers={layers}
        interactiveLayers={interactiveLayers}
        onClick={event => setSelected(event.features[0] ?? null)}
      >
        {selected && (
          <MapOverlay
            lngLat={selected.geometry.coordinates}
            offset={[0, -30]}
            popup
            onClose={() => setSelected(null)}
          >
            {selected.properties.name}
          </MapOverlay>
        )}
      </MapJr>
    </div>
  );
}
```

`offset` moves the popup away from the position, so that it does not cover the marker. It is `[right, down]` in pixels, or
one number for the distance.

If `event.features` is always empty, check that the layer is in `interactiveLayers`.

## Put an element of the page on the map, and let the user move it

[`overlay`](../reference/map.md#overlay) places an HTML element at a position on the map. In Vue and React, use the
component `MapOverlay`. With `draggable`, people can move the element with the mouse, a finger or the arrow keys.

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
// The map fills its parent element, so give the parent a height.
import {ref} from 'vue';
import {MapJr, MapOverlay} from '@map-jr/map-jr-gl/vue';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const pin = ref([-74.0065, 40.7085]);
const moving = ref(false);
</script>

<template>
  <MapJr
    :map-style="style"
    :initial-view="{center: pin, zoom: 14}"
    :attribution="{compact: true}"
  >
    <MapOverlay
      :lng-lat="pin"
      anchor="bottom"
      color="#d6453d"
      draggable
      @dragstart="moving = true"
      @dragend="
        p => {
          pin = p;
          moving = false;
        }
      "
    />
    <p class="note">
      {{
        moving ? 'Moving' : `Pin at ${pin[0].toFixed(5)}, ${pin[1].toFixed(5)}`
      }}
    </p>
  </MapJr>
</template>
```

**React**

```jsx [React]
// The map fills its parent element, so give the parent a height.
import {useState} from 'react';
import {MapJr, MapOverlay} from '@map-jr/map-jr-gl/react';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const NYC = [-74.0065, 40.7085];

export default function Draggable() {
  const [pin, setPin] = useState(NYC);
  const [moving, setMoving] = useState(false);
  return (
    <MapJr
      mapStyle={style}
      initialView={{center: NYC, zoom: 14}}
      attribution={{compact: true}}
    >
      <MapOverlay
        lngLat={pin}
        anchor="bottom"
        color="#d6453d"
        draggable
        onDragStart={() => setMoving(true)}
        onDragEnd={p => {
          setPin(p);
          setMoving(false);
        }}
      />
      <p className="note">
        {moving
          ? 'Moving'
          : `Pin at ${pin[0].toFixed(5)}, ${pin[1].toFixed(5)}`}
      </p>
    </MapJr>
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

<div use:mapJr={{description, ready}} style="height: 500px"></div>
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

`defaultPin()` returns a standard pin. To use your own design, pass another element.

People can also drag the points of a layer. See [Drag a feature](../recipes/drag-feature.md).

## Keep many markers fast

Set both `icon-allow-overlap` and `icon-ignore-placement` to `true`. The map then does not check the markers for overlap,
and 100,000 of them move as smoothly as 100. These settings make a large layer slow again:

- Text in the same layer. Put the labels in a second layer with a `minzoom`.
- An `icon-color` that differs between markers. Use `{{color}}` in the SVG instead.
- An `icon-anchor` or `icon-offset` that differs between markers. Use one layer for each value.
- A `symbol-sort-key`.

A source with 100,000 points needs several seconds to load.

This example has 50,000 markers. All of them are dots at first, and 500 become pins from zoom 12.

<!-- example:markers:start -->
**Map Jr**

```js [Map Jr]
// Needs <div id="map" style="height: 500px"></div> on the page.
import {createMap, points} from '@map-jr/map-jr-gl';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const NYC = [-74.0065, 40.7085];
const dot =
  '<svg viewBox="0 0 12 12"><circle cx="6" cy="6" r="4.5" fill="{{color}}" stroke="#fff" stroke-width="1.5"/></svg>';
const pin =
  '<svg viewBox="0 0 24 31"><path d="M12 30C12 30 2 19 2 11.5a10 10 0 1 1 20 0C22 19 12 30 12 30z" fill="{{color}}" stroke="#fff" stroke-width="1.5"/><circle cx="12" cy="11.5" r="4" fill="#fff"/></svg>';

const colors = ['#d6453d', '#2f7fd1', '#2e9d5b', '#8a4fd3', '#e08a1e'];
const places = Array.from({length: 50000}, (_, i) => {
  const r = Math.sqrt(Math.random()) * 0.35,
    a = Math.random() * 2 * Math.PI;
  return {
    lngLat: [NYC[0] + r * Math.cos(a) * 1.3, NYC[1] + r * Math.sin(a)],
    props: {color: colors[i % 5]},
  };
});
const some = places.slice(0, 500);
const pointsOf = list =>
  points(list, {lngLat: p => p.lngLat, properties: p => p.props});
const always = {
  'icon-image': 'dot',
  'icon-allow-overlap': true,
  'icon-ignore-placement': true,
};

const container = document.getElementById('map');
const readout = document.createElement('p');
container.after(readout);

let popup = null;
const map = createMap(container, {
  style,
  initialView: {center: NYC, zoom: 11.4},
  attribution: {compact: true},
  images: {dot, pin},
  data: {rest: pointsOf(places.slice(500)), some: pointsOf(some)},
  layers: [
    {id: 'dots', type: 'symbol', source: 'rest', layout: always},
    // Dots below zoom 12, pins from zoom 12.
    {
      id: 'dots-below-pins',
      type: 'symbol',
      source: 'some',
      maxzoom: 12,
      layout: always,
    },
    // Pins hide when they would overlap.
    {
      id: 'pins',
      type: 'symbol',
      source: 'some',
      minzoom: 12,
      layout: {'icon-image': 'pin', 'icon-anchor': 'bottom'},
    },
  ],
  interactiveLayers: ['pins', 'dots-below-pins', 'dots'],
  onClick: e => {
    popup?.remove();
    popup = null;
    const marker = e.features[0];
    if (!marker) return;
    const at = marker.geometry.coordinates,
      text = document.createElement('div');
    text.textContent = `Marker at ${at.map(v => v.toFixed(3)).join(', ')}`;
    popup = map.overlay(text, {
      lngLat: at,
      popup: true,
      offset: [0, marker.layer.id === 'pins' ? -30 : -6],
      onClose: () => {
        popup?.remove();
        popup = null;
      },
    });
  },
});

map.listen('stats', e => {
  readout.textContent = `50,000 markers, ${e.fps.toFixed(0)} frames per second. Past zoom 12, 500 of them become pins.`;
});
readout.textContent =
  '50,000 markers. Zoom in past 12: 500 of them become pins. Click one.';
```

**MapLibre**

```js [MapLibre]
// Needs <div id="map" style="height: 500px"></div> on the page.
import {Map, Popup} from '@map-jr/map-jr-gl/maplibre-compat';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const NYC = [-74.0065, 40.7085];
const dot =
  '<svg viewBox="0 0 12 12"><circle cx="6" cy="6" r="4.5" fill="{{color}}" stroke="#fff" stroke-width="1.5"/></svg>';
const pin =
  '<svg viewBox="0 0 24 31"><path d="M12 30C12 30 2 19 2 11.5a10 10 0 1 1 20 0C22 19 12 30 12 30z" fill="{{color}}" stroke="#fff" stroke-width="1.5"/><circle cx="12" cy="11.5" r="4" fill="#fff"/></svg>';

const colors = ['#d6453d', '#2f7fd1', '#2e9d5b', '#8a4fd3', '#e08a1e'];
const places = Array.from({length: 50000}, (_, i) => {
  const r = Math.sqrt(Math.random()) * 0.35,
    a = Math.random() * 2 * Math.PI;
  return {
    lngLat: [NYC[0] + r * Math.cos(a) * 1.3, NYC[1] + r * Math.sin(a)],
    props: {color: colors[i % 5]},
  };
});
const some = places.slice(0, 500);

const points = list => ({
  type: 'FeatureCollection',
  features: list.map((place, id) => ({
    type: 'Feature',
    id,
    properties: place.props,
    geometry: {type: 'Point', coordinates: place.lngLat},
  })),
});

const map = new Map({
  container: 'map',
  style,
  center: NYC,
  zoom: 11.4,
  attributionControl: {compact: true},
});
const readout = document.createElement('p');
map.getContainer().after(readout);

map.on('load', async () => {
  await map.addImage('dot', dot);
  await map.addImage('pin', pin);
  map.addSource('rest', {type: 'geojson', data: points(places.slice(500))});
  map.addSource('some', {type: 'geojson', data: points(some)});
  const always = {
    'icon-image': 'dot',
    'icon-allow-overlap': true,
    'icon-ignore-placement': true,
  };
  map.addLayer({id: 'dots', type: 'symbol', source: 'rest', layout: always});
  // Dots below zoom 12, pins from zoom 12.
  map.addLayer({
    id: 'dots-below-pins',
    type: 'symbol',
    source: 'some',
    maxzoom: 12,
    layout: always,
  });
  // Pins hide when they would overlap.
  map.addLayer({
    id: 'pins',
    type: 'symbol',
    source: 'some',
    minzoom: 12,
    layout: {'icon-image': 'pin', 'icon-anchor': 'bottom'},
  });
});

let popup = null;
for (const id of ['pins', 'dots-below-pins', 'dots'])
  map.on('click', id, e => {
    const at = e.features[0].geometry.coordinates;
    popup?.remove();
    popup = new Popup({offset: id === 'pins' ? 30 : 6})
      .setLngLat(at)
      .setText(`Marker at ${at.map(v => v.toFixed(3)).join(', ')}`)
      .addTo(map);
  });
map.on('stats', e => {
  const fps = e.fps.toFixed(0);
  readout.textContent = `50,000 markers, ${fps} frames per second.`;
});
```

**Vue**

```vue [Vue]
<script setup>
// The map fills its parent element, so give the parent a height.
import {shallowRef} from 'vue';
import {MapJr, MapOverlay} from '@map-jr/map-jr-gl/vue';
import {points} from '@map-jr/map-jr-gl';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const NYC = [-74.0065, 40.7085];
const dot =
  '<svg viewBox="0 0 12 12"><circle cx="6" cy="6" r="4.5" fill="{{color}}" stroke="#fff" stroke-width="1.5"/></svg>';
const pin =
  '<svg viewBox="0 0 24 31"><path d="M12 30C12 30 2 19 2 11.5a10 10 0 1 1 20 0C22 19 12 30 12 30z" fill="{{color}}" stroke="#fff" stroke-width="1.5"/><circle cx="12" cy="11.5" r="4" fill="#fff"/></svg>';

const colors = ['#d6453d', '#2f7fd1', '#2e9d5b', '#8a4fd3', '#e08a1e'];
const places = Array.from({length: 50000}, (_, i) => {
  const r = Math.sqrt(Math.random()) * 0.35,
    a = Math.random() * 2 * Math.PI;
  return {
    lngLat: [NYC[0] + r * Math.cos(a) * 1.3, NYC[1] + r * Math.sin(a)],
    props: {color: colors[i % 5]},
  };
});
const some = places.slice(0, 500);
const pointsOf = list =>
  points(list, {lngLat: p => p.lngLat, properties: p => p.props});
// A plain object, so that Vue doesn't make 50,000 points reactive.
const data = {rest: pointsOf(places.slice(500)), some: pointsOf(some)};
const always = {
  'icon-image': 'dot',
  'icon-allow-overlap': true,
  'icon-ignore-placement': true,
};
const layers = [
  {id: 'dots', type: 'symbol', source: 'rest', layout: always},
  // Dots below zoom 12, pins from zoom 12.
  {
    id: 'dots-below-pins',
    type: 'symbol',
    source: 'some',
    maxzoom: 12,
    layout: always,
  },
  // Pins hide when they would overlap.
  {
    id: 'pins',
    type: 'symbol',
    source: 'some',
    minzoom: 12,
    layout: {'icon-image': 'pin', 'icon-anchor': 'bottom'},
  },
];
const selected = shallowRef(null);
</script>

<template>
  <MapJr
    :map-style="style"
    :initial-view="{center: NYC, zoom: 11.4}"
    :images="{dot, pin}"
    :data="data"
    :layers="layers"
    :interactive-layers="['pins', 'dots-below-pins', 'dots']"
    @click="e => (selected = e.features[0] ?? null)"
  >
    <MapOverlay
      v-if="selected"
      :lng-lat="selected.geometry.coordinates"
      :offset="[0, selected.layer.id === 'pins' ? -30 : -6]"
      popup
      @close="selected = null"
    >
      Marker at
      {{ selected.geometry.coordinates.map(v => v.toFixed(3)).join(', ') }}
    </MapOverlay>
  </MapJr>
</template>
```

**React**

```jsx [React]
// The map fills its parent element, so give the parent a height.
import {useMemo, useState} from 'react';
import {MapJr, MapOverlay} from '@map-jr/map-jr-gl/react';
import {points} from '@map-jr/map-jr-gl';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const NYC = [-74.0065, 40.7085];
const dot =
  '<svg viewBox="0 0 12 12"><circle cx="6" cy="6" r="4.5" fill="{{color}}" stroke="#fff" stroke-width="1.5"/></svg>';
const pin =
  '<svg viewBox="0 0 24 31"><path d="M12 30C12 30 2 19 2 11.5a10 10 0 1 1 20 0C22 19 12 30 12 30z" fill="{{color}}" stroke="#fff" stroke-width="1.5"/><circle cx="12" cy="11.5" r="4" fill="#fff"/></svg>';

const colors = ['#d6453d', '#2f7fd1', '#2e9d5b', '#8a4fd3', '#e08a1e'];
const places = Array.from({length: 50000}, (_, i) => {
  const r = Math.sqrt(Math.random()) * 0.35,
    a = Math.random() * 2 * Math.PI;
  return {
    lngLat: [NYC[0] + r * Math.cos(a) * 1.3, NYC[1] + r * Math.sin(a)],
    props: {color: colors[i % 5]},
  };
});
const some = places.slice(0, 500);
const pointsOf = list =>
  points(list, {lngLat: p => p.lngLat, properties: p => p.props});
const always = {
  'icon-image': 'dot',
  'icon-allow-overlap': true,
  'icon-ignore-placement': true,
};
const layers = [
  {id: 'dots', type: 'symbol', source: 'rest', layout: always},
  // Dots below zoom 12, pins from zoom 12.
  {
    id: 'dots-below-pins',
    type: 'symbol',
    source: 'some',
    maxzoom: 12,
    layout: always,
  },
  // Pins hide when they would overlap.
  {
    id: 'pins',
    type: 'symbol',
    source: 'some',
    minzoom: 12,
    layout: {'icon-image': 'pin', 'icon-anchor': 'bottom'},
  },
];

export default function Markers() {
  const [selected, setSelected] = useState(null);
  const images = useMemo(() => ({dot, pin}), []);
  // Keep the same object between renders, or the map loads the data again.
  const data = useMemo(
    () => ({rest: pointsOf(places.slice(500)), some: pointsOf(some)}),
    [],
  );

  return (
    <MapJr
      mapStyle={style}
      initialView={{center: NYC, zoom: 11.4}}
      images={images}
      data={data}
      layers={layers}
      interactiveLayers={['pins', 'dots-below-pins', 'dots']}
      onClick={e => setSelected(e.features[0] ?? null)}
    >
      {selected && (
        <MapOverlay
          lngLat={selected.geometry.coordinates}
          offset={[0, selected.layer.id === 'pins' ? -30 : -6]}
          popup
          onClose={() => setSelected(null)}
        >
          Marker at{' '}
          {selected.geometry.coordinates.map(v => v.toFixed(3)).join(', ')}
        </MapOverlay>
      )}
    </MapJr>
  );
}
```

**Svelte**

```svelte [Svelte]
<script>
  import {mapJr} from '@map-jr/map-jr-gl/svelte';
  import {points} from '@map-jr/map-jr-gl';

  const NYC = [-74.0065, 40.7085];
  const dot =
    '<svg viewBox="0 0 12 12"><circle cx="6" cy="6" r="4.5" fill="{{color}}" stroke="#fff" stroke-width="1.5"/></svg>';
  const pin =
    '<svg viewBox="0 0 24 31"><path d="M12 30C12 30 2 19 2 11.5a10 10 0 1 1 20 0C22 19 12 30 12 30z" fill="{{color}}" stroke="#fff" stroke-width="1.5"/><circle cx="12" cy="11.5" r="4" fill="#fff"/></svg>';

  const colors = ['#d6453d', '#2f7fd1', '#2e9d5b', '#8a4fd3', '#e08a1e'];
  const places = Array.from({length: 50000}, (_, i) => {
    const r = Math.sqrt(Math.random()) * 0.35,
      a = Math.random() * 2 * Math.PI;
    return {
      lngLat: [NYC[0] + r * Math.cos(a) * 1.3, NYC[1] + r * Math.sin(a)],
      props: {color: colors[i % 5]},
    };
  });
  const some = places.slice(0, 500);
  const pointsOf = list =>
    points(list, {lngLat: p => p.lngLat, properties: p => p.props});
  const always = {
    'icon-image': 'dot',
    'icon-allow-overlap': true,
    'icon-ignore-placement': true,
  };

  let map = null,
    popup = null;
  let text = $state(
    '50,000 markers. Zoom in past 12: 500 of them become pins. Click one.',
  );
  // A plain object, so that Svelte doesn't make 50,000 points reactive.
  const description = {
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    initialView: {center: NYC, zoom: 11.4},
    attribution: {compact: true},
    images: {dot, pin},
    data: {rest: pointsOf(places.slice(500)), some: pointsOf(some)},
    layers: [
      {id: 'dots', type: 'symbol', source: 'rest', layout: always},
      // Dots below zoom 12, pins from zoom 12.
      {
        id: 'dots-below-pins',
        type: 'symbol',
        source: 'some',
        maxzoom: 12,
        layout: always,
      },
      // Pins hide when they would overlap.
      {
        id: 'pins',
        type: 'symbol',
        source: 'some',
        minzoom: 12,
        layout: {'icon-image': 'pin', 'icon-anchor': 'bottom'},
      },
    ],
    interactiveLayers: ['pins', 'dots-below-pins', 'dots'],
    onClick: e => {
      popup?.remove();
      popup = null;
      const marker = e.features[0];
      if (!marker) return;
      const at = marker.geometry.coordinates,
        content = document.createElement('div');
      content.textContent = `Marker at ${at.map(v => v.toFixed(3)).join(', ')}`;
      popup = map.overlay(content, {
        lngLat: at,
        popup: true,
        offset: [0, marker.layer.id === 'pins' ? -30 : -6],
        onClose: () => {
          popup?.remove();
          popup = null;
        },
      });
    },
  };

  function ready(instance) {
    map = instance;
    map.listen(
      'stats',
      e =>
        (text = `50,000 markers, ${e.fps.toFixed(0)} frames per second. Past zoom 12, 500 of them become pins.`),
    );
  }
</script>

<div use:mapJr={{description, ready}} style="height: 500px"></div>
<p>{text}</p>
```

**`<map-jr>`**

```html [<map-jr>]
<!doctype html>
<meta charset="utf-8" />
<title>Tens of thousands of markers, drawn on the canvas</title>
<map-jr
  id="map"
  map-style="https://styles.map-jr.org/1/elevation-zero.json"
  center="-74.0065,40.7085"
  zoom="11.4"
  interactive-layers="pins dots-below-pins dots"
  style="height: 500px"
></map-jr>
<p id="readout">
  50,000 markers. Zoom in past 12: 500 of them become pins. Click one.
</p>
<script type="module">
  import '@map-jr/map-jr-gl/element';
  import {points} from '@map-jr/map-jr-gl';

  const NYC = [-74.0065, 40.7085];
  const dot =
    '<svg viewBox="0 0 12 12"><circle cx="6" cy="6" r="4.5" fill="{{color}}" stroke="#fff" stroke-width="1.5"/></svg>';
  const pin =
    '<svg viewBox="0 0 24 31"><path d="M12 30C12 30 2 19 2 11.5a10 10 0 1 1 20 0C22 19 12 30 12 30z" fill="{{color}}" stroke="#fff" stroke-width="1.5"/><circle cx="12" cy="11.5" r="4" fill="#fff"/></svg>';

  const colors = ['#d6453d', '#2f7fd1', '#2e9d5b', '#8a4fd3', '#e08a1e'];
  const places = Array.from({length: 50000}, (_, i) => {
    const r = Math.sqrt(Math.random()) * 0.35,
      a = Math.random() * 2 * Math.PI;
    return {
      lngLat: [NYC[0] + r * Math.cos(a) * 1.3, NYC[1] + r * Math.sin(a)],
      props: {color: colors[i % 5]},
    };
  });
  const some = places.slice(0, 500);
  const pointsOf = list =>
    points(list, {lngLat: p => p.lngLat, properties: p => p.props});
  const always = {
    'icon-image': 'dot',
    'icon-allow-overlap': true,
    'icon-ignore-placement': true,
  };

  const map = document.getElementById('map');
  const readout = document.getElementById('readout');
  map.attribution = {compact: true};
  map.images = {dot, pin};
  map.data = {rest: pointsOf(places.slice(500)), some: pointsOf(some)};
  map.layers = [
    {id: 'dots', type: 'symbol', source: 'rest', layout: always},
    // Dots below zoom 12, pins
    // from zoom 12.
    {
      id: 'dots-below-pins',
      type: 'symbol',
      source: 'some',
      maxzoom: 12,
      layout: always,
    },
    // Pins hide when they would
    // overlap.
    {
      id: 'pins',
      type: 'symbol',
      source: 'some',
      minzoom: 12,
      layout: {'icon-image': 'pin', 'icon-anchor': 'bottom'},
    },
  ];
  let popup = null;
  map.addEventListener('map-click', event => {
    popup?.remove();
    popup = null;
    const marker = event.detail.features[0];
    if (!marker) return;
    const at = marker.geometry.coordinates,
      text = document.createElement('div');
    text.textContent = `Marker at ${at.map(v => v.toFixed(3)).join(', ')}`;
    popup = map.map.overlay(text, {
      lngLat: at,
      popup: true,
      offset: [0, marker.layer.id === 'pins' ? -30 : -6],
      onClose: () => {
        popup?.remove();
        popup = null;
      },
    });
  });
  map.addEventListener('map-stats', event => {
    readout.textContent = `50,000 markers, ${event.detail.fps.toFixed(0)} frames per second. Past zoom 12, 500 of them become pins.`;
  });
</script>
```
<!-- example:markers:end -->

When markers are too close together to read, [group them into clusters](data.md#group-points-into-clusters). A cluster is
one circle with a count.

## See also

- [Every option of `overlay`](../reference/map.md#overlayoptions)
- [SVG templates](../reference/description.md#an-image-that-is-a-template), for images that depend on the data
- [Query what is at a position](../recipes/query.md), for places that are not markers
