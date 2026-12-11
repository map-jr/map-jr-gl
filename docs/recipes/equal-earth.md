# Show the world in Equal Earth

This example shows the world in the Equal Earth projection with a vector style. A dropdown below the map switches
between `mercator`, `globe`, `equal-earth` and `equirectangular`. The globe turns into Mercator between zoom 11 and
12, and the two flat projections between zoom 4 and 8.

<!-- example:equal-earth:start -->
**Map Jr**

```js [Map Jr]
// The module script of a page that has <div id="map" style="height:
// 500px"></div>. A dropdown below the map switches the projection.
import {createMap} from '@map-jr/map-jr-gl';
import {navigation} from '@map-jr/map-jr-gl/controls';

const projections = ['mercator', 'globe', 'equal-earth', 'equirectangular'];

const container = document.getElementById('map');
const select = document.createElement('select');
select.ariaLabel = 'Projection';
for (const name of projections) {
  const option = document.createElement('option');
  option.value = name;
  option.textContent = name;
  select.append(option);
}
select.value = 'equal-earth';
container.after(select);

// Equal Earth and equirectangular turn into Mercator between zoom 4 and 8, and
// the globe between zoom 11 and 12. A style moves the range of the flat
// projections with an interpolate expression of the zoom between the two names.
const describe = type => ({
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  projection: {type},
  initialView: {center: [10, 30], zoom: 1},
  controls: [navigation()],
  attribution: {compact: true},
});

const map = createMap(container, describe(select.value));

// update() takes the complete description and applies what is different.
// initialView only sets the first view.
select.addEventListener('change', () => map.update(describe(select.value)));
```

**MapLibre**

```js [MapLibre]
// The module script of a page that has <div id="map" style="height:
// 500px"></div>. A dropdown below the map switches the projection.
import {Map, NavigationControl} from '@map-jr/map-jr-gl/maplibre-compat';

const projections = ['mercator', 'globe', 'equal-earth', 'equirectangular'];

const map = new Map({
  container: 'map',
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [10, 30],
  zoom: 1,
  attributionControl: {compact: true},
});

const select = document.createElement('select');
select.ariaLabel = 'Projection';
for (const name of projections) {
  const option = document.createElement('option');
  option.value = name;
  option.textContent = name;
  select.append(option);
}
select.value = 'equal-earth';
map.getContainer().after(select);

map.addControl(new NavigationControl());

// As in MapLibre GL JS, the projection is set when the style has loaded.
// MapLibre GL JS does not know the names 'equal-earth' and 'equirectangular'.
// Equal Earth and equirectangular turn into Mercator between zoom 4 and 8, and
// the globe between zoom 11 and 12.
map.on('style.load', () => map.setProjection({type: select.value}));
select.addEventListener('change', () =>
  map.setProjection({type: select.value}),
);
```

**Vue**

```vue [Vue]
<script setup>
// The map fills its parent element, so give the parent a height.
import {ref} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';
import {navigation} from '@map-jr/map-jr-gl/controls';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const projections = ['mercator', 'globe', 'equal-earth', 'equirectangular'];
const projection = ref('equal-earth');
</script>

<template>
  <!-- Equal Earth and equirectangular turn into Mercator between zoom 4 and 8,
       and the globe between zoom 11 and 12. -->
  <MapJr
    :map-style="style"
    :projection="{type: projection}"
    :initial-view="{center: [10, 30], zoom: 1}"
    :controls="[navigation()]"
    :attribution="{compact: true}"
  >
    <select v-model="projection" aria-label="Projection">
      <option v-for="name in projections" :key="name">{{ name }}</option>
    </select>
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
const projections = ['mercator', 'globe', 'equal-earth', 'equirectangular'];
const projection = ref('equal-earth');
</script>

<template>
  <!-- Equal Earth and equirectangular turn into Mercator between zoom 4 and 8,
       and the globe between zoom 11 and 12. -->
  <MapJr
    :map-style="style"
    :projection="{type: projection}"
    :initial-view="{center: [10, 30], zoom: 1}"
    :controls="[navigationControl()]"
    :attribution="{compact: true}"
  >
    <select v-model="projection" aria-label="Projection">
      <option v-for="name in projections" :key="name">{{ name }}</option>
    </select>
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
const projections = ['mercator', 'globe', 'equal-earth', 'equirectangular'];
const initialView = {center: [10, 30], zoom: 1};
const controls = [navigation()];

export default function EqualEarth() {
  const [projection, setProjection] = useState('equal-earth');
  // Equal Earth and equirectangular turn into Mercator between zoom 4 and 8,
  // and the globe between zoom 11 and 12.
  return (
    <MapJr
      mapStyle={style}
      projection={{type: projection}}
      initialView={initialView}
      controls={controls}
      attribution={{compact: true}}
    >
      <select
        aria-label="Projection"
        value={projection}
        onChange={e => setProjection(e.target.value)}
      >
        {projections.map(name => (
          <option key={name}>{name}</option>
        ))}
      </select>
    </MapJr>
  );
}
```

**Svelte**

```svelte [Svelte]
<script>
  import {mapJr} from '@map-jr/map-jr-gl/svelte';
  import {navigation} from '@map-jr/map-jr-gl/controls';

  const projections = ['mercator', 'globe', 'equal-earth', 'equirectangular'];
  let projection = $state('equal-earth');

  // A new object when `projection` changes, so the action passes it to the map.
  // Equal Earth and equirectangular turn into Mercator between zoom 4 and 8,
  // and the globe between zoom 11 and 12.
  const description = $derived({
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    projection: {type: projection},
    initialView: {center: [10, 30], zoom: 1},
    controls: [navigation()],
    attribution: {compact: true},
  });
</script>

<div use:mapJr={{description}} style="height: 500px"></div>
<select bind:value={projection} aria-label="Projection">
  {#each projections as name}
    <option>{name}</option>
  {/each}
</select>
```

**`<map-jr>`**

```html [<map-jr>]
<!doctype html>
<meta charset="utf-8" />
<title>The world in four projections</title>
<!--
  The dropdown below the map
  switches the projection. Equal
  Earth and equirectangular turn
  into Mercator between zoom 4 and
  8, and the globe between zoom 11
  and 12.
-->
<map-jr
  id="map"
  map-style="https://styles.map-jr.org/1/elevation-zero.json"
  projection="equal-earth"
  center="10,30"
  zoom="1"
  style="height: 500px"
></map-jr>
<select id="projection" aria-label="Projection">
  <option>mercator</option>
  <option>globe</option>
  <option selected>equal-earth</option>
  <option>equirectangular</option>
</select>
<script type="module">
  import '@map-jr/map-jr-gl/element';
  import {navigation} from '@map-jr/map-jr-gl/controls';

  const map = document.getElementById('map');
  const select = document.getElementById('projection');
  map.controls = [navigation()];
  map.attribution = {compact: true};

  // The attribute projection
  // takes the name of the
  // projection.
  select.addEventListener('change', () => {
    map.setAttribute('projection', select.value);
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
  `{type: ['interpolate', ['linear'], ['zoom'], 2, 'equal-earth', 6, 'mercator']}`. The event `projectiontransition`
  fires when the projection is applied.
- The central meridian is the longitude of the center of the view. `fitBounds` and `initialView.bounds` fit the box as
  the map draws it, in the middle of the area inside the padding.
- Text and icons on the ground, and text along a line, keep their shape and their size on the sphere, as on the globe.
- For a map of one country, `{type: 'albers', center: [-96, 37.5], parallels: [29.5, 45.5]}` draws the Albers
  equal-area conic projection and `{type: 'lambert-conformal-conic', ...}` the Lambert conformal conic projection, in
  the same way and with the same file. See [`projection`](../reference/description.md#projection).

## Limits

- Custom layers and `calculateCameraOptionsFromTo` of the compat entry use the math of the sphere.

## See also

- [The globe](../guide/globe.md) for the other projections.
- [`projection`](../reference/description.md#projection) in the description.
