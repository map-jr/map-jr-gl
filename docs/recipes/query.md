# Query what is at a position

Use `queryFeatures` to find out what people clicked: it returns what the map draws there, the top one first. Use
`querySource` for everything in the data, drawn or not.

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
      .map(f => `${f.layer.id} ${f.properties.name ?? ''}`.trim())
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
    .map(f => `${f.layer.id} ${f.properties.name ?? ''}`.trim())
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
    .map(f => `${f.layer.id} ${f.properties.name ?? ''}`.trim())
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
      .map(f => `${f.layer.id} ${f.properties.name ?? ''}`.trim())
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
        .map(f => `${f.layer.id} ${f.properties.name ?? ''}`.trim())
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
      .map(f => `${f.layer.id} ${f.properties.name ?? ''}`.trim())
      .join(', ');
    output.textContent = `${features.length} features within 8 pixels: ${list}`;
  });
</script>
```
<!-- example:query:end -->

- `radius` is how far from the click to look, in pixels. The default is 3. The compat entry takes a box instead.
- Each feature has `properties`, `source`, `sourceLayer` and `layer`, the style layer that draws it.
- The answer is a promise, and a second click can come before it. The example shows only the last answer.

To get the map in a framework, see the template ref in [Vue](../reference/vue.md#the-template-ref), or the ref in
[React](../reference/react.md).

If you only need the features of layers that you added, skip the query: list the layers in
[`interactiveLayers`](../reference/description.md#interactivelayers), and `onClick` receives their features.

## Variations

Replace the query in the click handler.

### Get everything in the data

```js
const features = await map.querySource('openmaptiles', e.lngLat, {radius: 8});
```

The first argument is the id of the source: a key of `sources` in the style, or in your description.

### Ask for some layers, or filter

```js
const features = await map.querySource('openmaptiles', e.lngLat, {
  radius: 8,
  sourceLayers: ['transportation'],
  filter: ['==', ['get', 'class'], 'path'],
});
```

### Get everything in the view, with its geometry

```js
const features = await map.querySource('openmaptiles', {
  sourceLayers: ['building'],
  geometry: true,
});
```

Large features come back in pieces, cut at the edges of the tiles.

## See also

- [`queryFeatures`](../reference/map.md#queryfeatures) and [`querySource`](../reference/map.md#querysource)
- [`watchFeatures`](../reference/map.md#watchfeatures), to keep an answer up to date while the map moves
- [Markers and popups](../guide/markers-and-popups.md), to show the answer in a popup
