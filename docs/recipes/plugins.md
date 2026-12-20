# deck.gl and a draw tool

This example shows lower Manhattan with three circles that deck.gl draws over the map, and terra-draw draws a polygon
from clicks on the map. A line of text below the map counts the polygons. Install the plugins with
`npm install @deck.gl/mapbox @deck.gl/layers @deck.gl/core terra-draw terra-draw-maplibre-gl-adapter`.

<!-- example:plugins:start -->
**Map Jr**

```js [Map Jr]
// The module script of a page that has <div id="map" style="height:
// 500px"></div>. deck.gl draws three circles over the map, and terra-draw draws
// a polygon from clicks on the map (a click on the first point closes it). A
// line of text below the map counts the polygons.
import {createMap} from '@map-jr/map-jr-gl';
import {plugin} from '@map-jr/map-jr-gl/maplibre-compat';
import {MapboxOverlay} from '@deck.gl/mapbox';
import {ScatterplotLayer} from '@deck.gl/layers';
import {TerraDraw, TerraDrawPolygonMode} from 'terra-draw';
import {TerraDrawMapLibreGLAdapter} from 'terra-draw-maplibre-gl-adapter';

const places = [
  {name: 'City Hall', position: [-74.006, 40.7128]},
  {name: 'Wall Street', position: [-74.009, 40.7061]},
  {name: 'Battery Park', position: [-74.017, 40.7033]},
];

const container = document.getElementById('map');
const readout = document.createElement('p');
container.after(readout);
readout.textContent = 'Polygons: 0';

// deck.gl draws its layers on a canvas of its own over the map, and follows the
// camera of the map.
const overlay = new MapboxOverlay({
  layers: [
    new ScatterplotLayer({
      id: 'places',
      data: places,
      getPosition: d => d.position,
      getRadius: 80,
      getFillColor: [230, 50, 50],
    }),
  ],
});

// terra-draw is not a control: this function starts it with the map and returns
// the function that stops it.
const draw = map => {
  const terraDraw = new TerraDraw({
    adapter: new TerraDrawMapLibreGLAdapter({map}),
    modes: [new TerraDrawPolygonMode()],
  });
  terraDraw.start();
  terraDraw.setMode('polygon');
  terraDraw.on('finish', () => {
    readout.textContent = `Polygons: ${terraDraw.getSnapshot().filter(f => f.geometry.type === 'Polygon').length}`;
  });
  return () => terraDraw.stop();
};

// The plugins are in the first description: a map that was made without a
// plugin does not take one later.
const map = createMap(container, {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.0105, 40.7085], zoom: 14},
  plugins: [plugin(overlay), plugin(draw)],
});
```

**MapLibre**

```js [MapLibre]
// The module script of a page that has <div id="map" style="height:
// 500px"></div>. deck.gl draws three circles over the map, and terra-draw draws
// a polygon from clicks on the map (a click on the first point closes it). A
// line of text below the map counts the polygons.
import {Map} from '@map-jr/map-jr-gl/maplibre-compat';
import {MapboxOverlay} from '@deck.gl/mapbox';
import {ScatterplotLayer} from '@deck.gl/layers';
import {TerraDraw, TerraDrawPolygonMode} from 'terra-draw';
import {TerraDrawMapLibreGLAdapter} from 'terra-draw-maplibre-gl-adapter';

const places = [
  {name: 'City Hall', position: [-74.006, 40.7128]},
  {name: 'Wall Street', position: [-74.009, 40.7061]},
  {name: 'Battery Park', position: [-74.017, 40.7033]},
];

const map = new Map({
  container: 'map',
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [-74.0105, 40.7085],
  zoom: 14,
});
const readout = document.createElement('p');
map.getContainer().after(readout);
readout.textContent = 'Polygons: 0';

// deck.gl draws its layers on a canvas of its own over the map, and follows the
// camera of the map.
map.addControl(
  new MapboxOverlay({
    layers: [
      new ScatterplotLayer({
        id: 'places',
        data: places,
        getPosition: d => d.position,
        getRadius: 80,
        getFillColor: [230, 50, 50],
      }),
    ],
  }),
);

const terraDraw = new TerraDraw({
  adapter: new TerraDrawMapLibreGLAdapter({map}),
  modes: [new TerraDrawPolygonMode()],
});
terraDraw.start();
terraDraw.setMode('polygon');
terraDraw.on('finish', () => {
  readout.textContent = `Polygons: ${terraDraw.getSnapshot().filter(f => f.geometry.type === 'Polygon').length}`;
});
```

**Vue**

```vue [Vue]
<script setup>
// The map fills its parent element, so give the parent a height.
import {ref} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';
import {plugin} from '@map-jr/map-jr-gl/maplibre-compat';
import {MapboxOverlay} from '@deck.gl/mapbox';
import {ScatterplotLayer} from '@deck.gl/layers';
import {TerraDraw, TerraDrawPolygonMode} from 'terra-draw';
import {TerraDrawMapLibreGLAdapter} from 'terra-draw-maplibre-gl-adapter';

const places = [
  {name: 'City Hall', position: [-74.006, 40.7128]},
  {name: 'Wall Street', position: [-74.009, 40.7061]},
  {name: 'Battery Park', position: [-74.017, 40.7033]},
];
const polygons = ref(0);

// deck.gl draws its layers on a canvas of its own over the map, and follows the
// camera of the map.
const overlay = new MapboxOverlay({
  layers: [
    new ScatterplotLayer({
      id: 'places',
      data: places,
      getPosition: d => d.position,
      getRadius: 80,
      getFillColor: [230, 50, 50],
    }),
  ],
});
// terra-draw is not a control: this function starts it with the map and returns
// the function that stops it.
const draw = map => {
  const terraDraw = new TerraDraw({
    adapter: new TerraDrawMapLibreGLAdapter({map}),
    modes: [new TerraDrawPolygonMode()],
  });
  terraDraw.start();
  terraDraw.setMode('polygon');
  terraDraw.on('finish', () => {
    polygons.value = terraDraw
      .getSnapshot()
      .filter(f => f.geometry.type === 'Polygon').length;
  });
  return () => terraDraw.stop();
};
// The plugins are in the first description: a map that was made without a
// plugin does not take one later.
const plugins = [plugin(overlay), plugin(draw)];
</script>

<template>
  <MapJr
    map-style="https://styles.map-jr.org/1/elevation-zero.json"
    :initial-view="{center: [-74.0105, 40.7085], zoom: 14}"
    :plugins="plugins"
  />
  <p>Polygons: {{ polygons }}</p>
</template>
```

**Nuxt**

```vue [Nuxt]
<script setup>
// A page of a Nuxt app whose nuxt.config.ts has modules:
// ['@map-jr/map-jr-gl/nuxt']. The map fills its parent element, so give the
// parent a height.
import {plugin} from '@map-jr/map-jr-gl/maplibre-compat';
import {MapboxOverlay} from '@deck.gl/mapbox';
import {ScatterplotLayer} from '@deck.gl/layers';
import {TerraDraw, TerraDrawPolygonMode} from 'terra-draw';
import {TerraDrawMapLibreGLAdapter} from 'terra-draw-maplibre-gl-adapter';

const places = [
  {name: 'City Hall', position: [-74.006, 40.7128]},
  {name: 'Wall Street', position: [-74.009, 40.7061]},
  {name: 'Battery Park', position: [-74.017, 40.7033]},
];
const polygons = ref(0);

// deck.gl draws its layers on a canvas of its own over the map, and follows the
// camera of the map.
const overlay = new MapboxOverlay({
  layers: [
    new ScatterplotLayer({
      id: 'places',
      data: places,
      getPosition: d => d.position,
      getRadius: 80,
      getFillColor: [230, 50, 50],
    }),
  ],
});
// terra-draw is not a control: this function starts it with the map, in the
// browser, and returns the function that stops it.
const draw = map => {
  const terraDraw = new TerraDraw({
    adapter: new TerraDrawMapLibreGLAdapter({map}),
    modes: [new TerraDrawPolygonMode()],
  });
  terraDraw.start();
  terraDraw.setMode('polygon');
  terraDraw.on('finish', () => {
    polygons.value = terraDraw
      .getSnapshot()
      .filter(f => f.geometry.type === 'Polygon').length;
  });
  return () => terraDraw.stop();
};
// The plugins are in the first description: a map that was made without a
// plugin does not take one later.
const plugins = [plugin(overlay), plugin(draw)];
</script>

<template>
  <MapJr
    map-style="https://styles.map-jr.org/1/elevation-zero.json"
    :initial-view="{center: [-74.0105, 40.7085], zoom: 14}"
    :plugins="plugins"
  />
  <p>Polygons: {{ polygons }}</p>
</template>
```

**React**

```jsx [React]
// The map fills its parent element, so give the parent a height.
import {useMemo, useState} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';
import {plugin} from '@map-jr/map-jr-gl/maplibre-compat';
import {MapboxOverlay} from '@deck.gl/mapbox';
import {ScatterplotLayer} from '@deck.gl/layers';
import {TerraDraw, TerraDrawPolygonMode} from 'terra-draw';
import {TerraDrawMapLibreGLAdapter} from 'terra-draw-maplibre-gl-adapter';

const places = [
  {name: 'City Hall', position: [-74.006, 40.7128]},
  {name: 'Wall Street', position: [-74.009, 40.7061]},
  {name: 'Battery Park', position: [-74.017, 40.7033]},
];

export default function Plugins() {
  const [polygons, setPolygons] = useState(0);
  // The plugins are made once: a new object in a later render would be a new
  // plugin. They are in the first description, because a map that was made
  // without a plugin does not take one later.
  const plugins = useMemo(() => {
    // deck.gl draws its layers on a canvas of its own over the map, and follows
    // the camera of the map.
    const overlay = new MapboxOverlay({
      layers: [
        new ScatterplotLayer({
          id: 'places',
          data: places,
          getPosition: d => d.position,
          getRadius: 80,
          getFillColor: [230, 50, 50],
        }),
      ],
    });
    // terra-draw is not a control: this function starts it with the map and
    // returns the function that stops it.
    const draw = map => {
      const terraDraw = new TerraDraw({
        adapter: new TerraDrawMapLibreGLAdapter({map}),
        modes: [new TerraDrawPolygonMode()],
      });
      terraDraw.start();
      terraDraw.setMode('polygon');
      terraDraw.on('finish', () =>
        setPolygons(
          terraDraw.getSnapshot().filter(f => f.geometry.type === 'Polygon')
            .length,
        ),
      );
      return () => terraDraw.stop();
    };
    return [plugin(overlay), plugin(draw)];
  }, []);

  return (
    <>
      <MapJr
        mapStyle="https://styles.map-jr.org/1/elevation-zero.json"
        initialView={{center: [-74.0105, 40.7085], zoom: 14}}
        plugins={plugins}
      />
      <p>Polygons: {polygons}</p>
    </>
  );
}
```

**Svelte**

```svelte [Svelte]
<script>
  import {mapJr} from '@map-jr/map-jr-gl/svelte';
  import {plugin} from '@map-jr/map-jr-gl/maplibre-compat';
  import {MapboxOverlay} from '@deck.gl/mapbox';
  import {ScatterplotLayer} from '@deck.gl/layers';
  import {TerraDraw, TerraDrawPolygonMode} from 'terra-draw';
  import {TerraDrawMapLibreGLAdapter} from 'terra-draw-maplibre-gl-adapter';

  const places = [
    {name: 'City Hall', position: [-74.006, 40.7128]},
    {name: 'Wall Street', position: [-74.009, 40.7061]},
    {name: 'Battery Park', position: [-74.017, 40.7033]},
  ];
  let polygons = $state(0);

  // deck.gl draws its layers on a canvas of its own over the map, and follows
  // the camera of the map.
  const overlay = new MapboxOverlay({
    layers: [
      new ScatterplotLayer({
        id: 'places',
        data: places,
        getPosition: d => d.position,
        getRadius: 80,
        getFillColor: [230, 50, 50],
      }),
    ],
  });
  // terra-draw is not a control: this function starts it with the map and
  // returns the function that stops it.
  const draw = map => {
    const terraDraw = new TerraDraw({
      adapter: new TerraDrawMapLibreGLAdapter({map}),
      modes: [new TerraDrawPolygonMode()],
    });
    terraDraw.start();
    terraDraw.setMode('polygon');
    terraDraw.on('finish', () => {
      polygons = terraDraw
        .getSnapshot()
        .filter(f => f.geometry.type === 'Polygon').length;
    });
    return () => terraDraw.stop();
  };
  // The plugins are in the first description: a map that was made without a
  // plugin does not take one later.
  const description = {
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    initialView: {center: [-74.0105, 40.7085], zoom: 14},
    plugins: [plugin(overlay), plugin(draw)],
  };
</script>

<div use:mapJr={{description}} style="height: 500px"></div>
<p>Polygons: {polygons}</p>
```

**`<map-jr>`**

```html [<map-jr>]
<!doctype html>
<meta charset="utf-8" />
<title>deck.gl and a draw tool</title>
<!--
  deck.gl draws three circles over
  the map, and terra-draw draws a
  polygon from clicks on the map
  (a click on the first point
  closes it). A line of text below
  the map counts the polygons.
-->
<map-jr
  id="map"
  map-style="https://styles.map-jr.org/1/elevation-zero.json"
  center="-74.0105,40.7085"
  zoom="14"
  style="height: 500px"
></map-jr>
<p id="readout">Polygons: 0</p>
<script type="module">
  import '@map-jr/map-jr-gl/element';
  import {plugin} from '@map-jr/map-jr-gl/maplibre-compat';
  import {MapboxOverlay} from '@deck.gl/mapbox';
  import {ScatterplotLayer} from '@deck.gl/layers';
  import {TerraDraw, TerraDrawPolygonMode} from 'terra-draw';
  import {TerraDrawMapLibreGLAdapter} from 'terra-draw-maplibre-gl-adapter';

  const places = [
    {name: 'City Hall', position: [-74.006, 40.7128]},
    {name: 'Wall Street', position: [-74.009, 40.7061]},
    {name: 'Battery Park', position: [-74.017, 40.7033]},
  ];
  const map = document.getElementById('map');
  const readout = document.getElementById('readout');

  // deck.gl draws its layers on a
  // canvas of its own over the
  // map, and follows the camera
  // of the map.
  const overlay = new MapboxOverlay({
    layers: [
      new ScatterplotLayer({
        id: 'places',
        data: places,
        getPosition: d => d.position,
        getRadius: 80,
        getFillColor: [230, 50, 50],
      }),
    ],
  });
  // terra-draw is not a control:
  // this function starts it with
  // the map and returns the
  // function that stops it.
  const draw = m => {
    const terraDraw = new TerraDraw({
      adapter: new TerraDrawMapLibreGLAdapter({map: m}),
      modes: [new TerraDrawPolygonMode()],
    });
    terraDraw.start();
    terraDraw.setMode('polygon');
    terraDraw.on('finish', () => {
      readout.textContent = `Polygons: ${terraDraw.getSnapshot().filter(f => f.geometry.type === 'Polygon').length}`;
    });
    return () => terraDraw.stop();
  };
  // Set in the same task as the
  // element is defined, so that
  // the plugins are part of the
  // first description: a map that
  // started without a plugin does
  // not take one later.
  map.plugins = [plugin(overlay), plugin(draw)];
</script>
```
<!-- example:plugins:end -->

## How it works

- [`plugins`](../reference/description.md#plugins) of the description of `@map-jr/map-jr-gl` takes plugins for
  MapLibre GL JS. [`plugin()`](../reference/maplibre-compat.md#plugin) of `@map-jr/map-jr-gl/maplibre-compat` makes
  each item, and each plugin receives a map with the members of a map of MapLibre GL JS.
- deck.gl `MapboxOverlay` is an object with `onAdd` and `onRemove`, so `plugin(overlay)` takes it as it is. It draws
  on a canvas of its own over the map, and `overlay.setProps({layers})` changes its layers without a new description.
- terra-draw is not a control. `plugin(draw)` takes a function that starts terra-draw with the map and returns the
  function that stops it. The map calls that function when `plugins` no longer has the plugin, and when the map is
  destroyed.
- The plugins are in the first description. A map that was made without a plugin reports `E267` as an error in the
  development build when a later description has one, and does not add the plugin.
- A map with plugins draws and answers queries as a map of `@map-jr/map-jr-gl` without them. The elements of the map
  also get the `maplibregl-*` class names, which the stylesheets of plugins select by.

## Variations

`map` is the result of `createMap` in the first form above.

### Remove a plugin

A description without the item removes the plugin. The map calls `onRemove` of deck.gl, and deck.gl removes its
canvas:

```js
map.patch({plugins: [plugin(draw)]});
```

### mapbox-gl-draw

`@mapbox/mapbox-gl-draw` is a control, as deck.gl is. `position` puts its buttons into a corner, and its stylesheet
gives them their look:

```js
import MapboxDraw from '@mapbox/mapbox-gl-draw';
import '@mapbox/mapbox-gl-draw/dist/mapbox-gl-draw.css';

const mapboxDraw = new MapboxDraw({
  displayControlsDefault: false,
  controls: {polygon: true, trash: true},
});
map.patch({
  plugins: [
    plugin(overlay),
    plugin(draw),
    plugin(mapboxDraw, {position: 'top-left'}),
  ],
});
```

## See also

- [`plugins`](../reference/description.md#plugins) for the identity of a plugin and the defaults of its map.
- [`plugin()`](../reference/maplibre-compat.md#plugin) for its options.
- [Plugins](../ecosystem.md) for the plugins of MapLibre GL JS that run with the compat entry.
