# Use deck.gl and other plugins

Map Jr. GL works with plugins that were written for MapLibre GL JS. This example uses deck.gl, a library that draws
large data sets and 3D shapes. Each arc shows the trips from one neighborhood to an office, and a wider arc means more
riders.

```sh
npm install @deck.gl/core \
  @deck.gl/layers @deck.gl/maplibre
```

<!-- example:plugins:start -->
**Map Jr**

```js [Map Jr]
// Needs <div id="map" style="height: 500px"></div> on the page.
import {createMap} from '@map-jr/map-jr-gl';
import {plugin} from '@map-jr/map-jr-gl/maplibre-compat';
import {MapLibreOverlay} from '@deck.gl/maplibre';
import {ArcLayer} from '@deck.gl/layers';

const office = [-74.0105, 40.7075];
const trips = [
  {from: [-73.9857, 40.7484], riders: 9},
  {from: [-73.9897, 40.6925], riders: 6},
  {from: [-74.0324, 40.7196], riders: 4},
  {from: [-73.957, 40.7143], riders: 3},
];

const overlay = new MapLibreOverlay({
  layers: [
    new ArcLayer({
      id: 'trips',
      data: trips,
      getSourcePosition: trip => trip.from,
      getTargetPosition: office,
      getSourceColor: [47, 127, 209],
      getTargetColor: [214, 69, 61],
      getWidth: trip => trip.riders,
    }),
  ],
});

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74, 40.715], zoom: 11.8, pitch: 50},
  attribution: {compact: true},
  plugins: [plugin(overlay)],
});
```

**MapLibre**

```js [MapLibre]
// Needs <div id="map" style="height: 500px"></div> on the page.
import {Map} from '@map-jr/map-jr-gl/maplibre-compat';
import {MapLibreOverlay} from '@deck.gl/maplibre';
import {ArcLayer} from '@deck.gl/layers';

const office = [-74.0105, 40.7075];
const trips = [
  {from: [-73.9857, 40.7484], riders: 9},
  {from: [-73.9897, 40.6925], riders: 6},
  {from: [-74.0324, 40.7196], riders: 4},
  {from: [-73.957, 40.7143], riders: 3},
];

const overlay = new MapLibreOverlay({
  layers: [
    new ArcLayer({
      id: 'trips',
      data: trips,
      getSourcePosition: trip => trip.from,
      getTargetPosition: office,
      getSourceColor: [47, 127, 209],
      getTargetColor: [214, 69, 61],
      getWidth: trip => trip.riders,
    }),
  ],
});

const map = new Map({
  container: 'map',
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [-74, 40.715],
  zoom: 11.8,
  pitch: 50,
  attributionControl: {compact: true},
});
map.addControl(overlay);
```

**Vue**

```vue [Vue]
<script setup>
import {MapJr} from '@map-jr/map-jr-gl/vue';
import {plugin} from '@map-jr/map-jr-gl/maplibre-compat';
import {MapLibreOverlay} from '@deck.gl/maplibre';
import {ArcLayer} from '@deck.gl/layers';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const office = [-74.0105, 40.7075];
const trips = [
  {from: [-73.9857, 40.7484], riders: 9},
  {from: [-73.9897, 40.6925], riders: 6},
  {from: [-74.0324, 40.7196], riders: 4},
  {from: [-73.957, 40.7143], riders: 3},
];

const overlay = new MapLibreOverlay({
  layers: [
    new ArcLayer({
      id: 'trips',
      data: trips,
      getSourcePosition: trip => trip.from,
      getTargetPosition: office,
      getSourceColor: [47, 127, 209],
      getTargetColor: [214, 69, 61],
      getWidth: trip => trip.riders,
    }),
  ],
});
const plugins = [plugin(overlay)];
</script>

<template>
  <div style="height: 400px">
    <MapJr
      :map-style="style"
      :initial-view="{center: [-74, 40.715], zoom: 11.8, pitch: 50}"
      :attribution="{compact: true}"
      :plugins="plugins"
    />
  </div>
</template>
```

**React**

```jsx [React]
import {useState} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';
import {plugin} from '@map-jr/map-jr-gl/maplibre-compat';
import {MapLibreOverlay} from '@deck.gl/maplibre';
import {ArcLayer} from '@deck.gl/layers';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const initialView = {center: [-74, 40.715], zoom: 11.8, pitch: 50};
const office = [-74.0105, 40.7075];
const trips = [
  {from: [-73.9857, 40.7484], riders: 9},
  {from: [-73.9897, 40.6925], riders: 6},
  {from: [-74.0324, 40.7196], riders: 4},
  {from: [-73.957, 40.7143], riders: 3},
];

function createPlugins() {
  const overlay = new MapLibreOverlay({
    layers: [
      new ArcLayer({
        id: 'trips',
        data: trips,
        getSourcePosition: trip => trip.from,
        getTargetPosition: office,
        getSourceColor: [47, 127, 209],
        getTargetColor: [214, 69, 61],
        getWidth: trip => trip.riders,
      }),
    ],
  });
  return [plugin(overlay)];
}

export default function Trips() {
  // The state keeps the same plugin for every render.
  const [plugins] = useState(createPlugins);
  return (
    <div style={{height: 400}}>
      <MapJr
        mapStyle={style}
        initialView={initialView}
        attribution={{compact: true}}
        plugins={plugins}
      />
    </div>
  );
}
```

**Svelte**

```svelte [Svelte]
<script>
  import {mapJr} from '@map-jr/map-jr-gl/svelte';
  import {plugin} from '@map-jr/map-jr-gl/maplibre-compat';
  import {MapLibreOverlay} from '@deck.gl/maplibre';
  import {ArcLayer} from '@deck.gl/layers';

  const office = [-74.0105, 40.7075];
  const trips = [
    {from: [-73.9857, 40.7484], riders: 9},
    {from: [-73.9897, 40.6925], riders: 6},
    {from: [-74.0324, 40.7196], riders: 4},
    {from: [-73.957, 40.7143], riders: 3},
  ];

  const overlay = new MapLibreOverlay({
    layers: [
      new ArcLayer({
        id: 'trips',
        data: trips,
        getSourcePosition: trip => trip.from,
        getTargetPosition: office,
        getSourceColor: [47, 127, 209],
        getTargetColor: [214, 69, 61],
        getWidth: trip => trip.riders,
      }),
    ],
  });

  const description = {
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    initialView: {center: [-74, 40.715], zoom: 11.8, pitch: 50},
    attribution: {compact: true},
    plugins: [plugin(overlay)],
  };
</script>

<div {@attach mapJr({description})} style="height: 500px"></div>
```

**`<map-jr>`**

```html [<map-jr>]
<!doctype html>
<meta charset="utf-8" />
<title>Draw deck.gl layers on the map</title>
<map-jr
  id="map"
  map-style="https://styles.map-jr.org/1/elevation-zero.json"
  center="-74,40.715"
  zoom="11.8"
  pitch="50"
  style="height: 500px"
></map-jr>
<script type="module">
  import '@map-jr/map-jr-gl/element';
  import {plugin} from '@map-jr/map-jr-gl/maplibre-compat';
  import {MapLibreOverlay} from '@deck.gl/maplibre';
  import {ArcLayer} from '@deck.gl/layers';

  const office = [-74.0105, 40.7075];
  const trips = [
    {from: [-73.9857, 40.7484], riders: 9},
    {from: [-73.9897, 40.6925], riders: 6},
    {from: [-74.0324, 40.7196], riders: 4},
    {from: [-73.957, 40.7143], riders: 3},
  ];

  const overlay = new MapLibreOverlay({
    layers: [
      new ArcLayer({
        id: 'trips',
        data: trips,
        getSourcePosition: trip => trip.from,
        getTargetPosition: office,
        getSourceColor: [47, 127, 209],
        getTargetColor: [214, 69, 61],
        getWidth: trip => trip.riders,
      }),
    ],
  });

  const map = document.getElementById('map');
  map.attribution = {compact: true};
  map.plugins = [plugin(overlay)];
</script>
```
<!-- example:plugins:end -->

Pass at least one plugin when you create the map. A map that starts without plugins cannot add one later. To change the
deck.gl layers, call `overlay.setProps({layers})`.

## Add a plugin that is not a control

deck.gl is a control: an object that you would pass to `addControl` in MapLibre GL JS. Some plugins take the map
instead, such as the drawing tool terra-draw. For these plugins, pass a function that starts the plugin and returns a
function that stops it. Install `terra-draw` and `terra-draw-maplibre-gl-adapter` first. This code lets people draw a
polygon, and passes the finished shape to your app as GeoJSON:

**Map Jr**

```js [Map Jr]
import {plugin} from '@map-jr/map-jr-gl/maplibre-compat';
import {TerraDraw, TerraDrawPolygonMode} from 'terra-draw';
import {TerraDrawMapLibreGLAdapter} from 'terra-draw-maplibre-gl-adapter';

const drawing = plugin(map => {
  const draw = new TerraDraw({
    adapter: new TerraDrawMapLibreGLAdapter({map}),
    modes: [new TerraDrawPolygonMode()],
  });
  draw.start();
  draw.setMode('polygon');
  draw.on('finish', id => console.log(draw.getSnapshotFeature(id).geometry));
  return () => draw.stop();
});
```

**Vue**

```vue [Vue]
<script setup>
import {ref} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';
import {plugin} from '@map-jr/map-jr-gl/maplibre-compat';
import {TerraDraw, TerraDrawPolygonMode} from 'terra-draw';
import {TerraDrawMapLibreGLAdapter} from 'terra-draw-maplibre-gl-adapter';

const area = ref(null);
const plugins = [
  plugin(map => {
    const draw = new TerraDraw({
      adapter: new TerraDrawMapLibreGLAdapter({map}),
      modes: [new TerraDrawPolygonMode()],
    });
    draw.start();
    draw.setMode('polygon');
    draw.on(
      'finish',
      id => (area.value = draw.getSnapshotFeature(id).geometry),
    );
    return () => draw.stop();
  }),
];
</script>

<template>
  <div style="height: 400px">
    <MapJr
      map-style="https://styles.map-jr.org/1/elevation-zero.json"
      :initial-view="{center: [-74.0065, 40.7085], zoom: 13}"
      :plugins="plugins"
    />
  </div>
  <p v-if="area">{{ area.coordinates[0].length - 1 }} corners</p>
</template>
```

Add `drawing` to `plugins`. To let people draw a shape with one drag, use the mode
`new TerraDrawFreehandMode({drawInteraction: 'click-drag'})`, and call `draw.setMode('freehand')`.

## Choose the corner for the buttons of a plugin

`position` sets the corner of the map for the buttons of a plugin. This code puts the buttons of Mapbox Draw, from the
package `@mapbox/mapbox-gl-draw`, at the top left:

```js
import MapboxDraw from '@mapbox/mapbox-gl-draw';
import '@mapbox/mapbox-gl-draw/dist/mapbox-gl-draw.css';
import {plugin} from '@map-jr/map-jr-gl/maplibre-compat';

const buttons = plugin(new MapboxDraw(), {position: 'top-left'});
```

## See also

- [Show a 3D model with three.js](three.md), to draw into the map with a library for 3D
- [Plugins](https://github.com/map-jr/map-jr-gl/blob/main/docs/ecosystem.md), to find the plugins that were tested
- [`plugins`](../reference/description.md#plugins), to find the options of a plugin
