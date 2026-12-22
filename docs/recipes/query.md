# Query what is at a position

`queryFeatures` returns the features that the map draws at a position, with the top one first. Use it to find out what
people clicked. To search all the data of a source, use `querySource`. `querySource` also finds features that no layer draws.

<!-- example:query:start -->
**Map Jr**

```js [Map Jr]
// Needs <div id="map" style="height: 500px"></div> on the page.
import {createMap} from '@map-jr/map-jr-gl';

const container = document.getElementById('map');
const output = document.createElement('p');
output.textContent = 'Click the map to list what is there.';
container.after(output);

let clicks = 0;
const map = createMap(container, {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.0065, 40.7085], zoom: 16.2},
  cursor: 'crosshair',
  onClick: async event => {
    const click = ++clicks;
    const features = await map.queryFeatures(event.point, {radius: 8});
    if (click !== clicks) return; // a newer click is waiting for its answer
    const list = features
      .map(f => `${f.sourceLayer} ${f.properties.name ?? ''}`.trim())
      .join(', ');
    output.textContent = `${features.length} features within 8 pixels: ${list}`;
  },
});
```

**MapLibre**

```js [MapLibre]
// Needs <div id="map" style="height: 500px"></div> on the page.
import {Map} from '@map-jr/map-jr-gl/maplibre-compat';

const map = new Map({
  container: 'map',
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [-74.0065, 40.7085],
  zoom: 16.2,
});
map.setCursor('crosshair');

const output = document.createElement('p');
output.textContent = 'Click the map to list what is there.';
map.getContainer().after(output);

let clicks = 0;
map.on('click', async event => {
  const click = ++clicks;
  const {x, y} = event.point;
  const features = await map.queryRenderedFeatures([
    [x - 8, y - 8],
    [x + 8, y + 8],
  ]);
  if (click !== clicks) return; // a newer click is waiting for its answer
  const list = features
    .map(f => `${f.sourceLayer} ${f.properties.name ?? ''}`.trim())
    .join(', ');
  output.textContent = `${features.length} features within 8 pixels: ${list}`;
});
```

**Vue**

```vue [Vue]
<script setup>
import {ref, useTemplateRef} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';

const map = useTemplateRef('map');
const answer = ref('Click the map to list what is there.');
let clicks = 0;

async function query(event) {
  const click = ++clicks;
  const features = await map.value.queryFeatures(event.point, {radius: 8});
  if (click !== clicks) return; // a newer click is waiting for its answer
  const list = features
    .map(f => `${f.sourceLayer} ${f.properties.name ?? ''}`.trim())
    .join(', ');
  answer.value = `${features.length} features within 8 pixels: ${list}`;
}
</script>

<template>
  <div style="height: 500px">
    <MapJr
      ref="map"
      map-style="https://styles.map-jr.org/1/elevation-zero.json"
      :initial-view="{center: [-74.0065, 40.7085], zoom: 16.2}"
      cursor="crosshair"
      @click="query"
    />
  </div>
  <p>{{ answer }}</p>
</template>
```

**React**

```jsx [React]
import {useRef, useState} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';

export default function Query() {
  const map = useRef(null);
  const clicks = useRef(0);
  const [answer, setAnswer] = useState('Click the map to list what is there.');

  async function query(event) {
    const click = ++clicks.current;
    const features = await map.current.queryFeatures(event.point, {radius: 8});
    // a newer click is waiting for its answer
    if (click !== clicks.current) return;
    const list = features
      .map(f => `${f.sourceLayer} ${f.properties.name ?? ''}`.trim())
      .join(', ');
    setAnswer(`${features.length} features within 8 pixels: ${list}`);
  }

  return (
    <>
      <div style={{height: 500}}>
        <MapJr
          ref={map}
          mapStyle="https://styles.map-jr.org/1/elevation-zero.json"
          initialView={{center: [-74.0065, 40.7085], zoom: 16.2}}
          cursor="crosshair"
          onClick={query}
        />
      </div>
      <p>{answer}</p>
    </>
  );
}
```

**Svelte**

```svelte [Svelte]
<script>
  import {mapJr} from '@map-jr/map-jr-gl/svelte';

  let map;
  let clicks = 0;
  let answer = $state('Click the map to list what is there.');

  const description = {
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    initialView: {center: [-74.0065, 40.7085], zoom: 16.2},
    cursor: 'crosshair',
    onClick: async event => {
      const click = ++clicks;
      const features = await map.queryFeatures(event.point, {radius: 8});
      if (click !== clicks) return; // a newer click is waiting for its answer
      const list = features
        .map(f => `${f.sourceLayer} ${f.properties.name ?? ''}`.trim())
        .join(', ');
      answer = `${features.length} features within 8 pixels: ${list}`;
    },
  };
</script>

<div
  use:mapJr={{description, ready: instance => (map = instance)}}
  style="height: 500px"
></div>
<p>{answer}</p>
```

**`<map-jr>`**

```html [<map-jr>]
<!doctype html>
<meta charset="utf-8" />
<title>List what is at a click</title>
<map-jr
  id="map"
  map-style="https://styles.map-jr.org/1/elevation-zero.json"
  center="-74.0065,40.7085"
  zoom="16.2"
  cursor="crosshair"
  style="height: 500px"
></map-jr>
<p id="output">Click the map to list what is there.</p>
<script type="module">
  import '@map-jr/map-jr-gl/element';

  const element = document.getElementById('map');
  const output = document.getElementById('output');

  let clicks = 0;
  element.addEventListener('map-click', async event => {
    const click = ++clicks;
    const features = await element.map.queryFeatures(event.detail.point, {
      radius: 8,
    });
    // a newer click is waiting
    // for its answer
    if (click !== clicks) return;
    const list = features
      .map(f => `${f.sourceLayer} ${f.properties.name ?? ''}`.trim())
      .join(', ');
    output.textContent = `${features.length} features within 8 pixels: ${list}`;
  });
</script>
```
<!-- example:query:end -->

- `radius` is the distance to search around the click, in pixels. The MapLibre code passes a box instead.
- Each feature has its `properties`, its `source` and `sourceLayer`, and the style `layer` that draws it.
- A second click can come before the first answer, so the example shows only the answer to the latest click.
- To call `queryFeatures` in Vue, use the [template ref](../reference/vue.md#the-template-ref) of the component. In React,
  use its [ref](../reference/react.md#the-ref).

To react to clicks on your own layers, you do not need a query. List the layers in
[`interactiveLayers`](../reference/description.md#interactivelayers), and `onClick` receives their features.

## Query without a map

Two functions of the package read the tiles of a source directly. They need no map, and they run in a page, a worker or
Node.js. This script lists the mountain peaks near Zermatt, and the height of the ground at the Matterhorn:

```js
import {queryElevation, querySource} from '@map-jr/map-jr-gl';

const peaks = await querySource(
  {url: 'https://tiles.openfreemap.org/planet'},
  [7.62, 45.96, 7.7, 46.0],
  {sourceLayers: ['mountain_peak'], zoom: 12},
);
console.log(peaks.map(peak => peak.properties.name));

const {height} = await queryElevation(
  {
    tiles: ['https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'],
    encoding: 'terrarium',
    tileSize: 512,
    maxzoom: 12,
  },
  [7.6586, 45.9763],
);
console.log(`${Math.round(height)} m`);
```

The place is a position `[longitude, latitude]`, or for `querySource` also a rectangle `[west, south, east, north]`.
See [`querySource`](../reference/exports.md#querysource) and [`queryElevation`](../reference/exports.md#queryelevation) for
every option, and [Draw the elevation profile of a route](route-profile.md) for an example with both.

## Variations

Each variation replaces the query in the click handler.

### Search all the data of a source

```js
const features = await map.querySource('openmaptiles', event.lngLat, {
  radius: 8,
});
```

The first argument is the id of the source, which is a key of `sources` in the style or in your description.

### Search some layers, or filter

```js
const features = await map.querySource('openmaptiles', event.lngLat, {
  radius: 8,
  sourceLayers: ['transportation'],
  filter: ['==', ['get', 'class'], 'path'],
});
```

### Search the whole view, and get the geometry

```js
const features = await map.querySource('openmaptiles', {
  sourceLayers: ['building'],
  geometry: true,
});
```

A large feature can come back in several pieces, because each tile holds a part of it.

## See also

- [`queryFeatures`](../reference/map.md#queryfeatures) and [`querySource`](../reference/map.md#querysource)
- [`watchFeatures`](../reference/map.md#watchfeatures), to keep an answer up to date while the map moves
- [Markers and popups](../guide/markers-and-popups.md), to show the answer in a popup
