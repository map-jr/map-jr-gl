# Show the world in the Equal Earth projection

This example shows the world in the Equal Earth projection with a vector style, and names the projection below the
map. Zoom in past zoom 8 and the map is Mercator.

<!-- example:equal-earth:start -->
**Map Jr**

```js [Map Jr]
// The module script of a page that has <div id="map" style="height:
// 500px"></div>. A line of text below the map names the projection.
import {createMap} from '@map-jr/map-jr-gl';
import {navigation} from '@map-jr/map-jr-gl/controls';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';

const container = document.getElementById('map');
const readout = document.createElement('p');
container.after(readout);

const map = createMap(container, {
  style,
  // Equal Earth turns into Mercator between zoom 4 and 8. A style moves that
  // range with an interpolate expression of the zoom between 'equal-earth' and
  // 'mercator'.
  projection: {type: 'equal-earth'},
  initialView: {center: [10, 30], zoom: 1},
  controls: [navigation()],
  attribution: {compact: true},
});

map.listen('projectiontransition', e => {
  readout.textContent = `Projection: ${e.newProjection}`;
});
readout.textContent = 'Projection: equal-earth';
```

**MapLibre**

```js [MapLibre]
// The module script of a page that has <div id="map" style="height:
// 500px"></div>. A line of text below the map names the projection.
import {Map, NavigationControl} from '@map-jr/map-jr-gl/maplibre-compat';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';

const map = new Map({
  container: 'map',
  style,
  center: [10, 30],
  zoom: 1,
  attributionControl: {compact: true},
});
const readout = document.createElement('p');
map.getContainer().after(readout);

map.addControl(new NavigationControl());

// As in MapLibre GL JS, the projection is set when the style has loaded.
// MapLibre GL JS does not know the name 'equal-earth'. Here the map turns into
// Mercator between zoom 4 and 8.
map.on('style.load', () => map.setProjection({type: 'equal-earth'}));
map.on('projectiontransition', e => {
  readout.textContent = `Projection: ${e.newProjection}`;
});
readout.textContent = 'Starting';
```

**Vue**

```vue [Vue]
<script setup>
// The map fills its parent element, so give the parent a height.
import {ref} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';
import {navigation} from '@map-jr/map-jr-gl/controls';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const projection = ref('equal-earth');
</script>

<template>
  <!-- Equal Earth turns into Mercator between zoom 4 and 8. -->
  <MapJr
    :map-style="style"
    :projection="{type: 'equal-earth'}"
    :initial-view="{center: [10, 30], zoom: 1}"
    :controls="[navigation()]"
    :attribution="{compact: true}"
    @projectiontransition="e => (projection = e.newProjection)"
  >
    <p class="note">Projection: {{ projection }}</p>
  </MapJr>
</template>
```

**Nuxt**

```vue [Nuxt]
<script setup>
// A page of a Nuxt app whose nuxt.config.ts has modules:
// ['@map-jr/map-jr-gl/nuxt']. The map fills its parent element, so give the
// parent a height.

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const projection = ref('equal-earth');
</script>

<template>
  <!-- Equal Earth turns into Mercator between zoom 4 and 8. -->
  <MapJr
    :map-style="style"
    :projection="{type: 'equal-earth'}"
    :initial-view="{center: [10, 30], zoom: 1}"
    :controls="[navigationControl()]"
    :attribution="{compact: true}"
    @projectiontransition="e => (projection = e.newProjection)"
  >
    <p class="note">Projection: {{ projection }}</p>
  </MapJr>
</template>
```

**React**

```jsx [React]
// The map fills its parent element, so give the parent a height.
import {useState} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';
import {navigation} from '@map-jr/map-jr-gl/controls';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const controls = [navigation()];

export default function EqualEarth() {
  const [projection, setProjection] = useState('equal-earth');
  // Equal Earth turns into Mercator between zoom 4 and 8.
  return (
    <MapJr
      mapStyle={style}
      projection={{type: 'equal-earth'}}
      initialView={{center: [10, 30], zoom: 1}}
      controls={controls}
      attribution={{compact: true}}
      onProjectiontransition={e => setProjection(e.newProjection)}
    >
      <p className="note">Projection: {projection}</p>
    </MapJr>
  );
}
```

**Svelte**

```svelte [Svelte]
<script>
  import {mapJr} from '@map-jr/map-jr-gl/svelte';
  import {navigation} from '@map-jr/map-jr-gl/controls';

  const description = {
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    // Equal Earth turns into Mercator between zoom 4 and 8.
    projection: {type: 'equal-earth'},
    initialView: {center: [10, 30], zoom: 1},
    controls: [navigation()],
    attribution: {compact: true},
  };
  let projection = $state('equal-earth');

  const ready = map =>
    map.listen('projectiontransition', e => (projection = e.newProjection));
</script>

<div use:mapJr={{description, ready}} style="height: 500px"></div>
<p>Projection: {projection}</p>
```

**`<map-jr>`**

```html [<map-jr>]
<!doctype html>
<meta charset="utf-8" />
<title>The world in the Equal Earth projection</title>
<!--
  A line of text below the map
  names the projection. Equal
  Earth turns into Mercator
  between zoom 4 and 8.
-->
<map-jr
  id="map"
  map-style="https://styles.map-jr.org/1/elevation-zero.json"
  projection="equal-earth"
  center="10,30"
  zoom="1"
  style="height: 500px"
></map-jr>
<p id="readout">Projection: equal-earth</p>
<script type="module">
  import '@map-jr/map-jr-gl/element';
  import {navigation} from '@map-jr/map-jr-gl/controls';

  const map = document.getElementById('map');
  const readout = document.getElementById('readout');
  map.controls = [navigation()];
  map.attribution = {compact: true};

  map.addEventListener('map-projectiontransition', event => {
    readout.textContent = `Projection: ${event.detail.newProjection}`;
  });
</script>
```
<!-- example:equal-earth:end -->

## How it works

- [`projection`](../reference/description.md#projection) of the description selects `{type: 'equal-earth'}`. Use
  `{type: 'equirectangular'}` for a map with longitude as x and latitude as y. MapLibre GL JS 6 does not have these
  two names: see [MapLibre differences](../reference/maplibre-differences.md#equal-earth-and-equirectangular-projections).
- The map draws the Mercator tiles of the style, so the sources need no change. The code for the projection loads on
  demand, as the file `map-jr-gl-worker-reproject.js`, only for a map that uses one of the names.
- The map turns into Mercator between zoom 4 and 8. A style or a description changes the range with
  `{type: ['interpolate', ['linear'], ['zoom'], 2, 'equal-earth', 6, 'mercator']}`.
- The central meridian is the longitude of the center of the view.
- The event `projectiontransition` fires when the projection is applied.

## Limits

- Text on the ground and text along a line is stretched (see the [open issue](https://github.com/map-jr/map-jr-gl/issues/2775)).
- `fitBounds` and `initialView.bounds` fit the box in Mercator (see the [open issue](https://github.com/map-jr/map-jr-gl/issues/2776)).
- Custom layers and `calculateCameraOptionsFromTo` of the compat entry use the math of the sphere
  (see the [open issue](https://github.com/map-jr/map-jr-gl/issues/2777)).

## See also

- [The globe](../guide/globe.md) for the other projections.
- [`projection`](../reference/description.md#projection) in the description.
