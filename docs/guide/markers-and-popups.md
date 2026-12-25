# Markers and popups

A marker can be an HTML element that sits on the map, or an image that the map draws from your data. Use an element for
one marker or a few. Use a layer for a list of places.

## Add a marker

**Map Jr**

```js [Map Jr]
import {createMap, defaultPin} from '@map-jr/map-jr-gl';

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-73.9857, 40.7484], zoom: 13},
});

map.overlay(defaultPin(), {
  lngLat: [-73.9857, 40.7484],
  anchor: 'bottom',
});
```

**MapLibre**

```js [MapLibre]
import {Map, Marker} from '@map-jr/map-jr-gl/maplibre-compat';

const map = new Map({
  container: 'map',
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [-73.9857, 40.7484],
  zoom: 13,
});

// The tip of the default pin is at the position. For your own design, pass an
// HTML element: new Marker({element}).
new Marker().setLngLat([-73.9857, 40.7484]).addTo(map);
```

**Vue**

```vue [Vue]
<script setup>
import {MapJr, MapOverlay} from '@map-jr/map-jr-gl/vue';
</script>

<template>
  <div style="height: 400px">
    <MapJr
      map-style="https://styles.map-jr.org/1/elevation-zero.json"
      :initial-view="{center: [-73.9857, 40.7484], zoom: 13}"
    >
      <!-- For your own design, put the content inside MapOverlay. -->
      <MapOverlay :lng-lat="[-73.9857, 40.7484]" anchor="bottom" />
    </MapJr>
  </div>
</template>
```

**React**

```jsx [React]
import {MapJr, MapOverlay} from '@map-jr/map-jr-gl/react';

export default function App() {
  return (
    <div style={{height: 400}}>
      <MapJr
        mapStyle="https://styles.map-jr.org/1/elevation-zero.json"
        initialView={{center: [-73.9857, 40.7484], zoom: 13}}
      >
        {/* For your own design, put the content inside MapOverlay. */}
        <MapOverlay lngLat={[-73.9857, 40.7484]} anchor="bottom" />
      </MapJr>
    </div>
  );
}
```

**`<map-jr>`**

```html [<map-jr>]
<map-jr
  map-style="https://styles.map-jr.org/1/elevation-zero.json"
  center="-73.9857,40.7484"
  zoom="13"
  style="height: 400px"
>
  <!-- For your own design, put the content inside map-jr-marker. -->
  <map-jr-marker lng-lat="-73.9857,40.7484"></map-jr-marker>
</map-jr>
```

Positions are `[longitude, latitude]`, with the longitude first. The `anchor` is the part of the marker that is at the
position. With `anchor: 'bottom'`, the tip of the pin is at the position.

For your own design, pass another HTML element instead of `defaultPin()`. To let people move the marker, set
[`draggable`](../examples/draggable-marker.md).

## Add a popup

`overlay` can also show an element in a popup, a box with a tip that points to the position. Set `popup: true`:

**Map Jr**

```js uses=map [Map Jr]
const text = document.createElement('p');
text.textContent = 'Empire State Building';

map.overlay(text, {
  lngLat: [-73.9857, 40.7484],
  popup: true,
  anchor: 'bottom',
  offset: [0, -41],
  closeButton: true,
});
```

**MapLibre**

```js uses=map,Marker [MapLibre]
import {Popup} from '@map-jr/map-jr-gl/maplibre-compat';

// setPopup places the popup above the pin. A click on the pin opens the popup.
new Marker()
  .setLngLat([-73.9857, 40.7484])
  .setPopup(new Popup().setText('Empire State Building'))
  .addTo(map);
```

**Vue**

```vue uses=MapOverlay [Vue]
<MapOverlay
  :lng-lat="[-73.9857, 40.7484]"
  popup
  anchor="bottom"
  :offset="[0, -41]"
  close-button
>
  Empire State Building
</MapOverlay>
```

**React**

```jsx uses=MapOverlay [React]
<MapOverlay
  lngLat={[-73.9857, 40.7484]}
  popup
  anchor="bottom"
  offset={[0, -41]}
  closeButton
>
  Empire State Building
</MapOverlay>
```

The default pin is 41 pixels tall, so an `offset` of `[0, -41]` places the popup above it. This popup is open from the
start. To open it on a click, call `map.overlay` in a `click` listener of the pin.

## Show a list of places

HTML elements slow the browser down when there are thousands of them. For a list of places, let the map draw the
markers. This takes three parts: the image of the marker, the places, and a layer that draws the image at each place.

**Map Jr**

```js [Map Jr]
import {createMap, points} from '@map-jr/map-jr-gl';

const places = [
  {name: 'The Met', color: '#8a4fd3', lngLat: [-73.9632, 40.7794]},
  {name: 'Bryant Park', color: '#2e9d5b', lngLat: [-73.9832, 40.7536]},
];

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-73.975, 40.765], zoom: 12},
  images: {pin: '/pin.svg'},
  data: {places: points(places, {lngLat: place => place.lngLat})},
  layers: [
    {
      id: 'pins',
      type: 'symbol',
      source: 'places',
      layout: {'icon-image': 'pin', 'icon-anchor': 'bottom'},
    },
  ],
});
```

**MapLibre**

```js uses=map [MapLibre]
const places = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      properties: {name: 'The Met', color: '#8a4fd3'},
      geometry: {type: 'Point', coordinates: [-73.9632, 40.7794]},
    },
    {
      type: 'Feature',
      properties: {name: 'Bryant Park', color: '#2e9d5b'},
      geometry: {type: 'Point', coordinates: [-73.9832, 40.7536]},
    },
  ],
};

map.on('load', async () => {
  await map.addImage('pin', '/pin.svg');
  map.addSource('places', {type: 'geojson', data: places});
  map.addLayer({
    id: 'pins',
    type: 'symbol',
    source: 'places',
    layout: {'icon-image': 'pin', 'icon-anchor': 'bottom'},
  });
});
```

**Vue**

```vue [Vue]
<script setup>
import {shallowRef} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';
import {points} from '@map-jr/map-jr-gl';

const places = [
  {name: 'The Met', color: '#8a4fd3', lngLat: [-73.9632, 40.7794]},
  {name: 'Bryant Park', color: '#2e9d5b', lngLat: [-73.9832, 40.7536]},
];
const data = shallowRef({
  places: points(places, {lngLat: place => place.lngLat}),
});
const layers = [
  {
    id: 'pins',
    type: 'symbol',
    source: 'places',
    layout: {'icon-image': 'pin', 'icon-anchor': 'bottom'},
  },
];
</script>

<template>
  <div style="height: 400px">
    <MapJr
      map-style="https://styles.map-jr.org/1/elevation-zero.json"
      :initial-view="{center: [-73.975, 40.765], zoom: 12}"
      :images="{pin: '/pin.svg'}"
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

const images = {pin: '/pin.svg'};
const layers = [
  {
    id: 'pins',
    type: 'symbol',
    source: 'places',
    layout: {'icon-image': 'pin', 'icon-anchor': 'bottom'},
  },
];

export default function Places({places}) {
  const data = useMemo(
    () => ({places: points(places, {lngLat: place => place.lngLat})}),
    [places],
  );
  return (
    <div style={{height: 400}}>
      <MapJr
        mapStyle="https://styles.map-jr.org/1/elevation-zero.json"
        initialView={{center: [-73.975, 40.765], zoom: 12}}
        images={images}
        data={data}
        layers={layers}
      />
    </div>
  );
}
```

`/pin.svg` is an image on your site. The places are GeoJSON, the format that map data uses.
[`points`](data.md#draw-points) turns a list of records into GeoJSON. The other fields of a record, such as `name` and
`color`, stay available to the layer and to your click handler.

### Color each marker

Write the image as an SVG string, with `{{color}}` where the color goes. Each marker then has the `color` of its record.

```js
const pin = `<svg viewBox="0 0 24 31">
  <path
    fill="{{color}}"
    d="M12 30C12 30 2 17 2 11a10 10 0 0 1 20 0c0 6-10 19-10 19z"
  />
</svg>`;
const images = {pin};
```

The `viewBox` sets the size of the marker, here 24 by 31 pixels. For another size, use
`{image: pin, width: 36, height: 46}`.

### Show every marker in a crowded area

The map hides a marker that would overlap another one. To show them all, add these two options to the layer:

```js
const layout = {
  'icon-image': 'pin',
  'icon-anchor': 'bottom',
  'icon-allow-overlap': true,
  'icon-ignore-placement': true,
};
```

`icon-allow-overlap` shows the markers that would overlap another marker. `icon-ignore-placement` shows the street and
place names that would overlap a marker.

### Add names

Add a second layer that draws text from the same places.

```js
const names = {
  id: 'names',
  type: 'symbol',
  source: 'places',
  layout: {
    'text-field': ['get', 'name'],
    'text-font': ['Noto Sans Regular'],
    'text-size': 12,
    'text-anchor': 'top',
  },
};
```

Keep `icon-allow-overlap` and `icon-ignore-placement` in the layer of the pins, as in the section above. Without these
options, a name hides its own pin.

## Keep HTML markers from overlapping

Markers that are HTML elements, such as buttons with a price, can cover each other. To show only the markers that have
space, add a layer with an invisible label for each marker. The map hides a label that would overlap another one:

```js
const slots = {
  id: 'slots',
  type: 'symbol',
  source: 'places',
  layout: {
    'text-field': ['concat', '$', ['get', 'price']],
    'text-font': ['Noto Sans Regular'],
    'text-size': 14,
    'text-padding': 12,
  },
  paint: {'text-opacity': 0},
};
```

Add `slots` to the `layers` of the map. This component then shows a button for each label that the map has
space for:

**Vue**

```vue [Vue]
<script setup>
import {MapOverlay, useMapFeatures} from '@map-jr/map-jr-gl/vue';

const places = useMapFeatures(undefined, {layers: ['slots']});
</script>

<template>
  <MapOverlay
    v-for="place in places"
    :key="place.id"
    :lng-lat="place.geometry.coordinates"
  >
    <button>${{ place.properties.price }}</button>
  </MapOverlay>
</template>
```

**React**

```jsx [React]
import {useEffect, useState} from 'react';
import {MapOverlay, useMap} from '@map-jr/map-jr-gl/react';

export default function PriceButtons() {
  const map = useMap();
  const [places, setPlaces] = useState([]);
  useEffect(() => map?.watchFeatures({layers: ['slots']}, setPlaces), [map]);
  return places.map(place => (
    <MapOverlay key={place.id} lngLat={place.geometry.coordinates}>
      <button>${place.properties.price}</button>
    </MapOverlay>
  ));
}
```

Put the component inside `MapJr`, and give each place an `id`. `text-padding` is the space around the label in pixels, so
increase it for a button that is larger than its label. On a map with a high pitch, a few buttons can still overlap.

## Open a popup on click

The click handler receives the markers that were clicked, with the top one first. List the layers that people can click
in `interactiveLayers`.

**Map Jr**

```js uses=map [Map Jr]
let popup = null;

map.patch({
  interactiveLayers: ['pins'],
  onClick: event => {
    popup?.remove();
    const place = event.features[0];
    if (!place) return;

    const text = document.createElement('p');
    text.textContent = place.properties.name;
    popup = map.overlay(text, {
      lngLat: place.geometry.coordinates,
      popup: true,
      anchor: 'bottom',
      offset: [0, -31],
    });
  },
});
```

**MapLibre**

```js uses=map [MapLibre]
import {Popup} from '@map-jr/map-jr-gl/maplibre-compat';

// Only a click on a marker of the layer pins calls this function. The next
// click on the map closes the popup.
map.on('click', 'pins', event => {
  const place = event.features[0];
  new Popup({anchor: 'bottom', offset: [0, -31]})
    .setLngLat(place.geometry.coordinates)
    .setText(place.properties.name)
    .addTo(map);
});
```

**Vue**

```vue uses=MapJr,MapOverlay,selected [Vue]
<MapJr
  :interactive-layers="['pins']"
  @click="selected = $event.features[0] ?? null"
>
  <MapOverlay
    v-if="selected"
    :lng-lat="selected.geometry.coordinates"
    popup
    anchor="bottom"
    :offset="[0, -31]"
    @close="selected = null"
  >
    {{ selected.properties.name }}
  </MapOverlay>
</MapJr>
```

**React**

```jsx uses=MapJr,MapOverlay,selected,setSelected [React]
<MapJr
  interactiveLayers={['pins']}
  onClick={event => setSelected(event.features[0] ?? null)}
>
  {selected && (
    <MapOverlay
      lngLat={selected.geometry.coordinates}
      popup
      anchor="bottom"
      offset={[0, -31]}
      onClose={() => setSelected(null)}
    >
      {selected.properties.name}
    </MapOverlay>
  )}
</MapJr>
```

`event.features` is empty when the click misses every marker, which is when the popup closes.

## Change the markers

To add, move, filter or remove markers, pass the new list of places. The map updates to match the new list.

**Map Jr**

```js uses=map,points,places [Map Jr]
const parks = places.filter(place => place.name.includes('Park'));

map.patch({
  data: {places: points(parks, {lngLat: place => place.lngLat})},
});
```

**MapLibre**

```js uses=map,places [MapLibre]
const parks = places.features.filter(place =>
  place.properties.name.includes('Park'),
);

map.getSource('places').setData({type: 'FeatureCollection', features: parks});
```

**Vue**

```js uses=data,points,places [Vue]
const parks = places.filter(place => place.name.includes('Park'));

data.value = {places: points(parks, {lngLat: place => place.lngLat})};
```

**React**

```jsx uses=Places,places [React]
<Places places={places.filter(place => place.name.includes('Park'))} />
```

Create a new object for each change, as `points` does. The map does not show a change inside the old object.

## Example: museums and parks with a filter

This example combines the steps above. Click a pin to open its popup, and use the button to show only the museums.

<!-- example:places:start -->
**Map Jr**

```js [Map Jr]
// Needs <div id="map" style="height: 500px"></div> on the page.
import {createMap, points} from '@map-jr/map-jr-gl';

const colors = {museum: '#8a4fd3', park: '#2e9d5b'};
const places = [
  {name: 'The Met', kind: 'museum', lngLat: [-73.9632, 40.7794]},
  {name: 'MoMA', kind: 'museum', lngLat: [-73.9776, 40.7614]},
  {name: 'Whitney Museum', kind: 'museum', lngLat: [-74.0089, 40.7396]},
  {name: 'Central Park', kind: 'park', lngLat: [-73.9712, 40.7747]},
  {name: 'Bryant Park', kind: 'park', lngLat: [-73.9832, 40.7536]},
  {name: 'Battery Park', kind: 'park', lngLat: [-74.0165, 40.7033]},
];
const toPoints = list =>
  points(list, {
    lngLat: place => place.lngLat,
    properties: ({name, kind}) => ({name, kind, color: colors[kind]}),
  });

const pin =
  '<svg viewBox="0 0 24 31"><path fill="{{color}}" stroke="#fff" d="M12 30C12 30 2 17 2 11a10 10 0 0 1 20 0c0 6-10 19-10 19z"/></svg>';
const layers = [
  {
    id: 'pins',
    type: 'symbol',
    source: 'places',
    layout: {
      'icon-image': 'pin',
      'icon-anchor': 'bottom',
      'icon-allow-overlap': true,
      'icon-ignore-placement': true,
    },
  },
  {
    id: 'names',
    type: 'symbol',
    source: 'places',
    layout: {
      'text-field': ['get', 'name'],
      'text-font': ['Noto Sans Regular'],
      'text-size': 12,
      'text-anchor': 'top',
      'text-offset': [0, 0.3],
    },
    paint: {'text-halo-color': '#fff', 'text-halo-width': 1.5},
  },
];

let popup = null;
const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-73.985, 40.742], zoom: 11.4},
  attribution: {compact: true},
  images: {pin},
  data: {places: toPoints(places)},
  layers,
  interactiveLayers: ['pins'],
  onClick: event => {
    popup?.remove();
    const place = event.features[0];
    if (!place) return;
    const text = document.createElement('div');
    text.textContent = `${place.properties.name} (${place.properties.kind})`;
    popup = map.overlay(text, {
      lngLat: place.geometry.coordinates,
      popup: true,
      anchor: 'bottom',
      offset: [0, -31],
      closeButton: true,
    });
  },
});

let museumsOnly = false;
const button = document.createElement('button');
button.textContent = 'Show only museums';
button.onclick = () => {
  museumsOnly = !museumsOnly;
  popup?.remove();
  map.patch({
    data: {
      places: toPoints(
        museumsOnly ? places.filter(place => place.kind === 'museum') : places,
      ),
    },
  });
  button.textContent = museumsOnly ? 'Show all places' : 'Show only museums';
};
document.getElementById('map').after(button);
```

**MapLibre**

```js [MapLibre]
// Needs <div id="map" style="height: 500px"></div> on the page.
import {Map, Popup} from '@map-jr/map-jr-gl/maplibre-compat';

const colors = {museum: '#8a4fd3', park: '#2e9d5b'};
const places = [
  {name: 'The Met', kind: 'museum', lngLat: [-73.9632, 40.7794]},
  {name: 'MoMA', kind: 'museum', lngLat: [-73.9776, 40.7614]},
  {name: 'Whitney Museum', kind: 'museum', lngLat: [-74.0089, 40.7396]},
  {name: 'Central Park', kind: 'park', lngLat: [-73.9712, 40.7747]},
  {name: 'Bryant Park', kind: 'park', lngLat: [-73.9832, 40.7536]},
  {name: 'Battery Park', kind: 'park', lngLat: [-74.0165, 40.7033]},
];
const toPoints = list => ({
  type: 'FeatureCollection',
  features: list.map(({name, kind, lngLat}) => ({
    type: 'Feature',
    properties: {name, kind, color: colors[kind]},
    geometry: {type: 'Point', coordinates: lngLat},
  })),
});

const pin =
  '<svg viewBox="0 0 24 31"><path fill="{{color}}" stroke="#fff" d="M12 30C12 30 2 17 2 11a10 10 0 0 1 20 0c0 6-10 19-10 19z"/></svg>';
const layers = [
  {
    id: 'pins',
    type: 'symbol',
    source: 'places',
    layout: {
      'icon-image': 'pin',
      'icon-anchor': 'bottom',
      'icon-allow-overlap': true,
      'icon-ignore-placement': true,
    },
  },
  {
    id: 'names',
    type: 'symbol',
    source: 'places',
    layout: {
      'text-field': ['get', 'name'],
      'text-font': ['Noto Sans Regular'],
      'text-size': 12,
      'text-anchor': 'top',
      'text-offset': [0, 0.3],
    },
    paint: {'text-halo-color': '#fff', 'text-halo-width': 1.5},
  },
];

const map = new Map({
  container: 'map',
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [-73.985, 40.742],
  zoom: 11.4,
  attributionControl: {compact: true},
});
map.on('load', async () => {
  await map.addImage('pin', pin);
  map.addSource('places', {type: 'geojson', data: toPoints(places)});
  for (const layer of layers) map.addLayer(layer);
});

const popup = new Popup({anchor: 'bottom', offset: [0, -31]});
map.on('click', 'pins', event => {
  const place = event.features[0];
  popup
    .setLngLat(place.geometry.coordinates)
    .setText(`${place.properties.name} (${place.properties.kind})`)
    .addTo(map);
});

let museumsOnly = false;
const button = document.createElement('button');
button.textContent = 'Show only museums';
button.onclick = () => {
  museumsOnly = !museumsOnly;
  popup.remove();
  map
    .getSource('places')
    ?.setData(
      toPoints(
        museumsOnly ? places.filter(place => place.kind === 'museum') : places,
      ),
    );
  button.textContent = museumsOnly ? 'Show all places' : 'Show only museums';
};
map.getContainer().after(button);
```

**Vue**

```vue [Vue]
<script setup>
import {computed, ref, shallowRef} from 'vue';
import {MapJr, MapOverlay} from '@map-jr/map-jr-gl/vue';
import {points} from '@map-jr/map-jr-gl';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';

const colors = {museum: '#8a4fd3', park: '#2e9d5b'};
const places = [
  {name: 'The Met', kind: 'museum', lngLat: [-73.9632, 40.7794]},
  {name: 'MoMA', kind: 'museum', lngLat: [-73.9776, 40.7614]},
  {name: 'Whitney Museum', kind: 'museum', lngLat: [-74.0089, 40.7396]},
  {name: 'Central Park', kind: 'park', lngLat: [-73.9712, 40.7747]},
  {name: 'Bryant Park', kind: 'park', lngLat: [-73.9832, 40.7536]},
  {name: 'Battery Park', kind: 'park', lngLat: [-74.0165, 40.7033]},
];
const toPoints = list =>
  points(list, {
    lngLat: place => place.lngLat,
    properties: ({name, kind}) => ({name, kind, color: colors[kind]}),
  });

const pin =
  '<svg viewBox="0 0 24 31"><path fill="{{color}}" stroke="#fff" d="M12 30C12 30 2 17 2 11a10 10 0 0 1 20 0c0 6-10 19-10 19z"/></svg>';
const layers = [
  {
    id: 'pins',
    type: 'symbol',
    source: 'places',
    layout: {
      'icon-image': 'pin',
      'icon-anchor': 'bottom',
      'icon-allow-overlap': true,
      'icon-ignore-placement': true,
    },
  },
  {
    id: 'names',
    type: 'symbol',
    source: 'places',
    layout: {
      'text-field': ['get', 'name'],
      'text-font': ['Noto Sans Regular'],
      'text-size': 12,
      'text-anchor': 'top',
      'text-offset': [0, 0.3],
    },
    paint: {'text-halo-color': '#fff', 'text-halo-width': 1.5},
  },
];

const museumsOnly = ref(false);
const selected = shallowRef(null);
const data = computed(() => ({
  places: toPoints(
    museumsOnly.value
      ? places.filter(place => place.kind === 'museum')
      : places,
  ),
}));

function toggle() {
  museumsOnly.value = !museumsOnly.value;
  selected.value = null;
}
</script>

<template>
  <div style="height: 400px">
    <MapJr
      :map-style="style"
      :initial-view="{center: [-73.985, 40.742], zoom: 11.4}"
      :attribution="{compact: true}"
      :images="{pin}"
      :data="data"
      :layers="layers"
      :interactive-layers="['pins']"
      @click="selected = $event.features[0] ?? null"
    >
      <MapOverlay
        v-if="selected"
        :lng-lat="selected.geometry.coordinates"
        popup
        anchor="bottom"
        :offset="[0, -31]"
        @close="selected = null"
      >
        {{ selected.properties.name }} ({{ selected.properties.kind }})
      </MapOverlay>
    </MapJr>
  </div>
  <button @click="toggle">
    {{ museumsOnly ? 'Show all places' : 'Show only museums' }}
  </button>
</template>
```

**React**

```jsx [React]
import {useMemo, useState} from 'react';
import {MapJr, MapOverlay} from '@map-jr/map-jr-gl/react';
import {points} from '@map-jr/map-jr-gl';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';

const colors = {museum: '#8a4fd3', park: '#2e9d5b'};
const places = [
  {name: 'The Met', kind: 'museum', lngLat: [-73.9632, 40.7794]},
  {name: 'MoMA', kind: 'museum', lngLat: [-73.9776, 40.7614]},
  {name: 'Whitney Museum', kind: 'museum', lngLat: [-74.0089, 40.7396]},
  {name: 'Central Park', kind: 'park', lngLat: [-73.9712, 40.7747]},
  {name: 'Bryant Park', kind: 'park', lngLat: [-73.9832, 40.7536]},
  {name: 'Battery Park', kind: 'park', lngLat: [-74.0165, 40.7033]},
];
const toPoints = list =>
  points(list, {
    lngLat: place => place.lngLat,
    properties: ({name, kind}) => ({name, kind, color: colors[kind]}),
  });

const pin =
  '<svg viewBox="0 0 24 31"><path fill="{{color}}" stroke="#fff" d="M12 30C12 30 2 17 2 11a10 10 0 0 1 20 0c0 6-10 19-10 19z"/></svg>';
const layers = [
  {
    id: 'pins',
    type: 'symbol',
    source: 'places',
    layout: {
      'icon-image': 'pin',
      'icon-anchor': 'bottom',
      'icon-allow-overlap': true,
      'icon-ignore-placement': true,
    },
  },
  {
    id: 'names',
    type: 'symbol',
    source: 'places',
    layout: {
      'text-field': ['get', 'name'],
      'text-font': ['Noto Sans Regular'],
      'text-size': 12,
      'text-anchor': 'top',
      'text-offset': [0, 0.3],
    },
    paint: {'text-halo-color': '#fff', 'text-halo-width': 1.5},
  },
];

export default function Places() {
  const [museumsOnly, setMuseumsOnly] = useState(false);
  const [selected, setSelected] = useState(null);
  const data = useMemo(
    () => ({
      places: toPoints(
        museumsOnly ? places.filter(place => place.kind === 'museum') : places,
      ),
    }),
    [museumsOnly],
  );

  function toggle() {
    setMuseumsOnly(!museumsOnly);
    setSelected(null);
  }

  return (
    <>
      <div style={{height: 400}}>
        <MapJr
          mapStyle={style}
          initialView={{center: [-73.985, 40.742], zoom: 11.4}}
          attribution={{compact: true}}
          images={{pin}}
          data={data}
          layers={layers}
          interactiveLayers={['pins']}
          onClick={event => setSelected(event.features[0] ?? null)}
        >
          {selected && (
            <MapOverlay
              lngLat={selected.geometry.coordinates}
              popup
              anchor="bottom"
              offset={[0, -31]}
              onClose={() => setSelected(null)}
            >
              {selected.properties.name} ({selected.properties.kind})
            </MapOverlay>
          )}
        </MapJr>
      </div>
      <button onClick={toggle}>
        {museumsOnly ? 'Show all places' : 'Show only museums'}
      </button>
    </>
  );
}
```

**Svelte**

```svelte [Svelte]
<script>
  import {mapJr} from '@map-jr/map-jr-gl/svelte';
  import {points} from '@map-jr/map-jr-gl';

  const colors = {museum: '#8a4fd3', park: '#2e9d5b'};
  const places = [
    {name: 'The Met', kind: 'museum', lngLat: [-73.9632, 40.7794]},
    {name: 'MoMA', kind: 'museum', lngLat: [-73.9776, 40.7614]},
    {name: 'Whitney Museum', kind: 'museum', lngLat: [-74.0089, 40.7396]},
    {name: 'Central Park', kind: 'park', lngLat: [-73.9712, 40.7747]},
    {name: 'Bryant Park', kind: 'park', lngLat: [-73.9832, 40.7536]},
    {name: 'Battery Park', kind: 'park', lngLat: [-74.0165, 40.7033]},
  ];
  const toPoints = list =>
    points(list, {
      lngLat: place => place.lngLat,
      properties: ({name, kind}) => ({name, kind, color: colors[kind]}),
    });

  const pin =
    '<svg viewBox="0 0 24 31"><path fill="{{color}}" stroke="#fff" d="M12 30C12 30 2 17 2 11a10 10 0 0 1 20 0c0 6-10 19-10 19z"/></svg>';
  const layers = [
    {
      id: 'pins',
      type: 'symbol',
      source: 'places',
      layout: {
        'icon-image': 'pin',
        'icon-anchor': 'bottom',
        'icon-allow-overlap': true,
        'icon-ignore-placement': true,
      },
    },
    {
      id: 'names',
      type: 'symbol',
      source: 'places',
      layout: {
        'text-field': ['get', 'name'],
        'text-font': ['Noto Sans Regular'],
        'text-size': 12,
        'text-anchor': 'top',
        'text-offset': [0, 0.3],
      },
      paint: {'text-halo-color': '#fff', 'text-halo-width': 1.5},
    },
  ];

  let map = null,
    popup = null;
  let museumsOnly = $state(false);
  const description = $derived({
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    initialView: {center: [-73.985, 40.742], zoom: 11.4},
    attribution: {compact: true},
    images: {pin},
    data: {
      places: toPoints(
        museumsOnly ? places.filter(place => place.kind === 'museum') : places,
      ),
    },
    layers,
    interactiveLayers: ['pins'],
    onClick: event => {
      popup?.remove();
      const place = event.features[0];
      if (!place) return;
      const text = document.createElement('div');
      text.textContent = `${place.properties.name} (${place.properties.kind})`;
      popup = map.overlay(text, {
        lngLat: place.geometry.coordinates,
        popup: true,
        anchor: 'bottom',
        offset: [0, -31],
        closeButton: true,
      });
    },
  });

  function toggle() {
    museumsOnly = !museumsOnly;
    popup?.remove();
  }
</script>

<div
  {@attach mapJr({description, ready: instance => (map = instance)})}
  style="height: 500px"
></div>
<button onclick={toggle}
  >{museumsOnly ? 'Show all places' : 'Show only museums'}</button
>
```

**`<map-jr>`**

```html [<map-jr>]
<!doctype html>
<meta charset="utf-8" />
<title>Places with popups</title>
<map-jr
  id="map"
  map-style="https://styles.map-jr.org/1/elevation-zero.json"
  center="-73.985,40.742"
  zoom="11.4"
  interactive-layers="pins"
  style="height: 500px"
></map-jr>
<button id="filter">Show only museums</button>
<script type="module">
  import '@map-jr/map-jr-gl/element';
  import {points} from '@map-jr/map-jr-gl';

  const colors = {museum: '#8a4fd3', park: '#2e9d5b'};
  const places = [
    {name: 'The Met', kind: 'museum', lngLat: [-73.9632, 40.7794]},
    {name: 'MoMA', kind: 'museum', lngLat: [-73.9776, 40.7614]},
    {name: 'Whitney Museum', kind: 'museum', lngLat: [-74.0089, 40.7396]},
    {name: 'Central Park', kind: 'park', lngLat: [-73.9712, 40.7747]},
    {name: 'Bryant Park', kind: 'park', lngLat: [-73.9832, 40.7536]},
    {name: 'Battery Park', kind: 'park', lngLat: [-74.0165, 40.7033]},
  ];
  const toPoints = list =>
    points(list, {
      lngLat: place => place.lngLat,
      properties: ({name, kind}) => ({name, kind, color: colors[kind]}),
    });

  const pin =
    '<svg viewBox="0 0 24 31"><path fill="{{color}}" stroke="#fff" d="M12 30C12 30 2 17 2 11a10 10 0 0 1 20 0c0 6-10 19-10 19z"/></svg>';

  const map = document.getElementById('map');
  map.attribution = {compact: true};
  map.images = {pin};
  map.data = {places: toPoints(places)};
  map.layers = [
    {
      id: 'pins',
      type: 'symbol',
      source: 'places',
      layout: {
        'icon-image': 'pin',
        'icon-anchor': 'bottom',
        'icon-allow-overlap': true,
        'icon-ignore-placement': true,
      },
    },
    {
      id: 'names',
      type: 'symbol',
      source: 'places',
      layout: {
        'text-field': ['get', 'name'],
        'text-font': ['Noto Sans Regular'],
        'text-size': 12,
        'text-anchor': 'top',
        'text-offset': [0, 0.3],
      },
      paint: {'text-halo-color': '#fff', 'text-halo-width': 1.5},
    },
  ];

  let popup = null;
  map.addEventListener('map-click', event => {
    popup?.remove();
    const place = event.detail.features[0];
    if (!place) return;
    const text = document.createElement('div');
    text.textContent = `${place.properties.name} (${place.properties.kind})`;
    popup = map.map.overlay(text, {
      lngLat: place.geometry.coordinates,
      popup: true,
      anchor: 'bottom',
      offset: [0, -31],
      closeButton: true,
    });
  });

  let museumsOnly = false;
  const button = document.getElementById('filter');
  button.onclick = () => {
    museumsOnly = !museumsOnly;
    popup?.remove();
    map.data = {
      places: toPoints(
        museumsOnly ? places.filter(place => place.kind === 'museum') : places,
      ),
    };
    button.textContent = museumsOnly ? 'Show all places' : 'Show only museums';
  };
</script>
```
<!-- example:places:end -->

## See also

- [Draw 50,000 markers](../examples/many-markers.md)
- [Group points into clusters](data.md#group-points-into-clusters)
- [Every option of an overlay](../reference/map.md#overlayoptions)
