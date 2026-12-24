# Query what is at a position

`queryFeatures` returns the features that the map draws at a position, with the top feature first. Use it to show
details about the place that the user clicked, such as a road or a building of the style.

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
  // A box of 8 pixels around the click.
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

// The template ref has the methods of the map.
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
  // The ref has the methods of the map.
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
  {@attach mapJr({description, ready: instance => (map = instance)})}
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

`radius` is the distance in pixels to search around the click. Each feature has its data in `properties`, the name of
its `source` and `sourceLayer`, and the `layer` that draws it.

To respond to clicks on your own layers, use [`interactiveLayers`](../guide/clicks-and-queries.md) instead of a query.

## Find features that the map does not draw

A style draws only a part of its data. `querySource` searches all the data of a source, and it can filter the result.
This query finds only paths:

```js uses=map,event
const paths = await map.querySource('openmaptiles', event.lngLat, {
  radius: 8,
  sourceLayers: ['transportation'],
  filter: ['==', ['get', 'class'], 'path'],
});
```

The first argument is the name of the source in the style or in `sources`.

## Find all features in the view

Without a position, `querySource` searches the area that the map shows. `geometry: true` adds the shape of each feature:

```js uses=map
const buildings = await map.querySource('openmaptiles', {
  sourceLayers: ['building'],
  geometry: true,
});
```

A large feature can appear more than once, because each tile contains a part of it.

## See also

- [Query without a map](../guide/clicks-and-queries.md#query-without-a-map), to search map data on a server
- [`watchFeatures`](../reference/map.md#watchfeatures), to update the result while the map moves
- [`queryFeatures`](../reference/map.md#queryfeatures) and [`querySource`](../reference/map.md#querysource), to find
  every option
