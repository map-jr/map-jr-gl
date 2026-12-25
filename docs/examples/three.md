# Show a 3D model with three.js

A custom layer lets a library such as three.js draw into the map. Use it for a 3D model that the layers of the style
cannot draw. Custom layers work as they do in MapLibre.

```sh
npm install three
```

<!-- example:three:start -->
**Map Jr**

```js [Map Jr]
// Needs <div id="map" style="height: 500px"></div> on the page.
import {createMap} from '@map-jr/map-jr-gl';
import {MercatorCoordinate, plugin} from '@map-jr/map-jr-gl/maplibre-compat';
import * as THREE from 'three';

const place = [-74.0132, 40.7033];

// The model in meters around the place: x to the east, y to the north, z up.
const scene = new THREE.Scene();
const tower = new THREE.Mesh(
  new THREE.BoxGeometry(60, 60, 300),
  new THREE.MeshLambertMaterial({color: '#d6453d'}),
);
tower.position.z = 150;
const sun = new THREE.DirectionalLight('#fff', 3);
sun.position.set(-1, -2, 3);
scene.add(tower, sun, new THREE.AmbientLight('#fff', 1));

// From these meters to the coordinates of the map.
const origin = MercatorCoordinate.fromLngLat(place);
const meter = origin.meterInMercatorCoordinateUnits();
const toMap = new THREE.Matrix4()
  .makeTranslation(origin.x, origin.y, 0)
  .scale(new THREE.Vector3(meter, -meter, meter));

const camera = new THREE.Camera();
let renderer;
const layer = {
  id: 'tower',
  type: 'custom',
  renderingMode: '3d',
  onAdd(map, gl) {
    renderer = new THREE.WebGLRenderer({canvas: map.getCanvas(), context: gl});
    renderer.autoClear = false;
  },
  render(gl, {defaultProjectionData}) {
    camera.projectionMatrix
      .fromArray(defaultProjectionData.mainMatrix)
      .multiply(toMap);
    renderer.resetState();
    renderer.render(scene, camera);
  },
};
const model = plugin(map => {
  map.addLayer(layer);
  return () => map.removeLayer('tower');
});

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: place, zoom: 15, pitch: 60, bearing: 20},
  attribution: {compact: true},
  plugins: [model],
});
```

**MapLibre**

```js [MapLibre]
// Needs <div id="map" style="height: 500px"></div> on the page.
import {Map, MercatorCoordinate} from '@map-jr/map-jr-gl/maplibre-compat';
import * as THREE from 'three';

const place = [-74.0132, 40.7033];

// The model in meters around the place: x to the east, y to the north, z up.
const scene = new THREE.Scene();
const tower = new THREE.Mesh(
  new THREE.BoxGeometry(60, 60, 300),
  new THREE.MeshLambertMaterial({color: '#d6453d'}),
);
tower.position.z = 150;
const sun = new THREE.DirectionalLight('#fff', 3);
sun.position.set(-1, -2, 3);
scene.add(tower, sun, new THREE.AmbientLight('#fff', 1));

// From these meters to the coordinates of the map.
const origin = MercatorCoordinate.fromLngLat(place);
const meter = origin.meterInMercatorCoordinateUnits();
const toMap = new THREE.Matrix4()
  .makeTranslation(origin.x, origin.y, 0)
  .scale(new THREE.Vector3(meter, -meter, meter));

const camera = new THREE.Camera();
let renderer;
const layer = {
  id: 'tower',
  type: 'custom',
  renderingMode: '3d',
  onAdd(map, gl) {
    renderer = new THREE.WebGLRenderer({canvas: map.getCanvas(), context: gl});
    renderer.autoClear = false;
  },
  render(gl, {defaultProjectionData}) {
    camera.projectionMatrix
      .fromArray(defaultProjectionData.mainMatrix)
      .multiply(toMap);
    renderer.resetState();
    renderer.render(scene, camera);
  },
};

const map = new Map({
  container: 'map',
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: place,
  zoom: 15,
  pitch: 60,
  bearing: 20,
  attributionControl: {compact: true},
});
map.on('style.load', () => map.addLayer(layer));
```

**Vue**

```vue [Vue]
<script setup>
import {MapJr} from '@map-jr/map-jr-gl/vue';
import {MercatorCoordinate, plugin} from '@map-jr/map-jr-gl/maplibre-compat';
import * as THREE from 'three';

const place = [-74.0132, 40.7033];

// The model in meters around the place: x to the east, y to the north, z up.
const scene = new THREE.Scene();
const tower = new THREE.Mesh(
  new THREE.BoxGeometry(60, 60, 300),
  new THREE.MeshLambertMaterial({color: '#d6453d'}),
);
tower.position.z = 150;
const sun = new THREE.DirectionalLight('#fff', 3);
sun.position.set(-1, -2, 3);
scene.add(tower, sun, new THREE.AmbientLight('#fff', 1));

// From these meters to the coordinates of the map.
const origin = MercatorCoordinate.fromLngLat(place);
const meter = origin.meterInMercatorCoordinateUnits();
const toMap = new THREE.Matrix4()
  .makeTranslation(origin.x, origin.y, 0)
  .scale(new THREE.Vector3(meter, -meter, meter));

const camera = new THREE.Camera();
let renderer;
const layer = {
  id: 'tower',
  type: 'custom',
  renderingMode: '3d',
  onAdd(map, gl) {
    renderer = new THREE.WebGLRenderer({canvas: map.getCanvas(), context: gl});
    renderer.autoClear = false;
  },
  render(gl, {defaultProjectionData}) {
    camera.projectionMatrix
      .fromArray(defaultProjectionData.mainMatrix)
      .multiply(toMap);
    renderer.resetState();
    renderer.render(scene, camera);
  },
};
const model = plugin(map => {
  map.addLayer(layer);
  return () => map.removeLayer('tower');
});
const plugins = [model];
</script>

<template>
  <div style="height: 400px">
    <MapJr
      map-style="https://styles.map-jr.org/1/elevation-zero.json"
      :initial-view="{center: place, zoom: 15, pitch: 60, bearing: 20}"
      :attribution="{compact: true}"
      :plugins="plugins"
    />
  </div>
</template>
```

**React**

```jsx [React]
import {MapJr} from '@map-jr/map-jr-gl/react';
import {MercatorCoordinate, plugin} from '@map-jr/map-jr-gl/maplibre-compat';
import * as THREE from 'three';

const place = [-74.0132, 40.7033];

// The model in meters around the place: x to the east, y to the north, z up.
const scene = new THREE.Scene();
const tower = new THREE.Mesh(
  new THREE.BoxGeometry(60, 60, 300),
  new THREE.MeshLambertMaterial({color: '#d6453d'}),
);
tower.position.z = 150;
const sun = new THREE.DirectionalLight('#fff', 3);
sun.position.set(-1, -2, 3);
scene.add(tower, sun, new THREE.AmbientLight('#fff', 1));

// From these meters to the coordinates of the map.
const origin = MercatorCoordinate.fromLngLat(place);
const meter = origin.meterInMercatorCoordinateUnits();
const toMap = new THREE.Matrix4()
  .makeTranslation(origin.x, origin.y, 0)
  .scale(new THREE.Vector3(meter, -meter, meter));

const camera = new THREE.Camera();
let renderer;
const layer = {
  id: 'tower',
  type: 'custom',
  renderingMode: '3d',
  onAdd(map, gl) {
    renderer = new THREE.WebGLRenderer({canvas: map.getCanvas(), context: gl});
    renderer.autoClear = false;
  },
  render(gl, {defaultProjectionData}) {
    camera.projectionMatrix
      .fromArray(defaultProjectionData.mainMatrix)
      .multiply(toMap);
    renderer.resetState();
    renderer.render(scene, camera);
  },
};
const model = plugin(map => {
  map.addLayer(layer);
  return () => map.removeLayer('tower');
});
const plugins = [model];

export default function Tower() {
  return (
    <div style={{height: 400}}>
      <MapJr
        mapStyle="https://styles.map-jr.org/1/elevation-zero.json"
        initialView={{center: place, zoom: 15, pitch: 60, bearing: 20}}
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
  import {MercatorCoordinate, plugin} from '@map-jr/map-jr-gl/maplibre-compat';
  import * as THREE from 'three';

  const place = [-74.0132, 40.7033];

  // The model in meters around the place: x to the east, y to the north, z up.
  const scene = new THREE.Scene();
  const tower = new THREE.Mesh(
    new THREE.BoxGeometry(60, 60, 300),
    new THREE.MeshLambertMaterial({color: '#d6453d'}),
  );
  tower.position.z = 150;
  const sun = new THREE.DirectionalLight('#fff', 3);
  sun.position.set(-1, -2, 3);
  scene.add(tower, sun, new THREE.AmbientLight('#fff', 1));

  // From these meters to the coordinates of the map.
  const origin = MercatorCoordinate.fromLngLat(place);
  const meter = origin.meterInMercatorCoordinateUnits();
  const toMap = new THREE.Matrix4()
    .makeTranslation(origin.x, origin.y, 0)
    .scale(new THREE.Vector3(meter, -meter, meter));

  const camera = new THREE.Camera();
  let renderer;
  const layer = {
    id: 'tower',
    type: 'custom',
    renderingMode: '3d',
    onAdd(map, gl) {
      renderer = new THREE.WebGLRenderer({
        canvas: map.getCanvas(),
        context: gl,
      });
      renderer.autoClear = false;
    },
    render(gl, {defaultProjectionData}) {
      camera.projectionMatrix
        .fromArray(defaultProjectionData.mainMatrix)
        .multiply(toMap);
      renderer.resetState();
      renderer.render(scene, camera);
    },
  };
  const model = plugin(map => {
    map.addLayer(layer);
    return () => map.removeLayer('tower');
  });

  const description = {
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    initialView: {center: place, zoom: 15, pitch: 60, bearing: 20},
    attribution: {compact: true},
    plugins: [model],
  };
</script>

<div {@attach mapJr({description})} style="height: 500px"></div>
```

**`<map-jr>`**

```html [<map-jr>]
<!doctype html>
<meta charset="utf-8" />
<title>Show a 3D model with three.js</title>
<map-jr
  id="map"
  map-style="https://styles.map-jr.org/1/elevation-zero.json"
  center="-74.0132,40.7033"
  zoom="15"
  pitch="60"
  bearing="20"
  attribution-compact
  style="height: 500px"
></map-jr>
<script type="module">
  import '@map-jr/map-jr-gl/element';
  import {MercatorCoordinate, plugin} from '@map-jr/map-jr-gl/maplibre-compat';
  import * as THREE from 'three';

  const place = [-74.0132, 40.7033];

  // The model in meters around
  // the place: x to the east, y
  // to the north, z up.
  const scene = new THREE.Scene();
  const tower = new THREE.Mesh(
    new THREE.BoxGeometry(60, 60, 300),
    new THREE.MeshLambertMaterial({color: '#d6453d'}),
  );
  tower.position.z = 150;
  const sun = new THREE.DirectionalLight('#fff', 3);
  sun.position.set(-1, -2, 3);
  scene.add(tower, sun, new THREE.AmbientLight('#fff', 1));

  // From these meters to the
  // coordinates of the map.
  const origin = MercatorCoordinate.fromLngLat(place);
  const meter = origin.meterInMercatorCoordinateUnits();
  const toMap = new THREE.Matrix4()
    .makeTranslation(origin.x, origin.y, 0)
    .scale(new THREE.Vector3(meter, -meter, meter));

  const camera = new THREE.Camera();
  let renderer;
  const layer = {
    id: 'tower',
    type: 'custom',
    renderingMode: '3d',
    onAdd(map, gl) {
      renderer = new THREE.WebGLRenderer({
        canvas: map.getCanvas(),
        context: gl,
      });
      renderer.autoClear = false;
    },
    render(gl, {defaultProjectionData}) {
      camera.projectionMatrix
        .fromArray(defaultProjectionData.mainMatrix)
        .multiply(toMap);
      renderer.resetState();
      renderer.render(scene, camera);
    },
  };
  const model = plugin(map => {
    map.addLayer(layer);
    return () => map.removeLayer('tower');
  });

  document.getElementById('map').plugins = [model];
</script>
```
<!-- example:three:end -->

The scene counts in meters from `place`, and `toMap` puts these meters on the map. To move the model, change
the scene and call `triggerRepaint()` of the map that `onAdd` receives.

`renderingMode: '3d'` hides the parts of the model that are behind a building. Without `renderingMode`, the model covers
the buildings.

## Load a model from a file

In a glTF file, y points up, so turn the model by 90 degrees:

```js uses=scene
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

const {scene: model} = await new GLTFLoader().loadAsync('/tower.glb');
model.rotation.x = Math.PI / 2;
scene.add(model);
```

Load the file before you create the map.

## Place the model on terrain or on the globe

With 3D terrain, the model needs the height of the ground. On the globe, the map uses other coordinates. This function
replaces `toMap` for both cases:

```js uses=THREE,MercatorCoordinate
function toMapAt(variant, [lng, lat], altitude) {
  if (variant === 'globe') {
    const radius = 6371008.8;
    const degree = Math.PI / 180;
    return new THREE.Matrix4()
      .makeRotationY(lng * degree)
      .multiply(new THREE.Matrix4().makeRotationX(-lat * degree))
      .multiply(
        new THREE.Matrix4().makeTranslation(0, 0, 1 + altitude / radius),
      )
      .multiply(
        new THREE.Matrix4().makeScale(1 / radius, 1 / radius, 1 / radius),
      );
  }
  const origin = MercatorCoordinate.fromLngLat([lng, lat], altitude);
  const meter = origin.meterInMercatorCoordinateUnits();
  return new THREE.Matrix4()
    .makeTranslation(origin.x, origin.y, origin.z)
    .scale(new THREE.Vector3(meter, -meter, meter));
}
```

This layer uses the function with the height of the ground. Add it to the map instead of `layer`:

```js uses=map,layer,place,camera,renderer,scene,toMapAt
const groundLayer = {
  ...layer,
  onAdd(map, gl) {
    this.map = map;
    layer.onAdd(map, gl);
  },
  render(gl, {defaultProjectionData, shaderData}) {
    const altitude = this.map.queryTerrainElevation(place) ?? 0;
    camera.projectionMatrix
      .fromArray(defaultProjectionData.mainMatrix)
      .multiply(toMapAt(shaderData.variantName, place, altitude));
    renderer.resetState();
    renderer.render(scene, camera);
  },
};
```

## Draw with your own shader

The second argument of `render` has what a shader needs:

| Field | What it has |
|---|---|
| `defaultProjectionData.mainMatrix` | The matrix from a `MercatorCoordinate` to the screen. On the globe, the matrix starts from a sphere with the radius 1. |
| `getProjectionData({tileID, applyGlobeMatrix: true})` | The same data for one tile, whose coordinates go from 0 to 8192. |
| `shaderData.vertexShaderPrelude`, `shaderData.define` | GLSL code for the start of your vertex shader. It has the function `projectTile`, which works on the flat map and on the globe. |

See [Add a custom layer with tiles to a globe](https://maplibre.org/maplibre-gl-js/docs/examples/add-a-custom-layer-with-tiles-to-a-globe/) in
the documentation of MapLibre for a complete shader.

## See also

- [Use deck.gl and other plugins](plugins.md), to draw large data sets in 3D
- [Show 3D terrain](../guide/terrain.md), to add the terrain
