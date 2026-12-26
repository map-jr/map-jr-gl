# Show the world in Equal Earth

The Mercator projection makes countries near the poles look much larger than they are. The Equal Earth projection shows
every country at its true relative size. It suits world maps that compare countries, such as a map of population
density.

<!-- example:equal-earth:start -->
**Map Jr**

```js [Map Jr]
// Needs <div id="map" style="height: 500px"></div> on the page.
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

const map = createMap(container, {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  projection: {type: select.value},
  initialView: {center: [10, 0], zoom: 1},
  controls: [navigation()],
  attribution: {compact: true},
});

select.addEventListener('change', () =>
  map.patch({projection: {type: select.value}}),
);
```

**MapLibre**

```js [MapLibre]
// Needs <div id="map" style="height: 500px"></div> on the page.
import {Map, NavigationControl} from '@map-jr/map-jr-gl/maplibre-compat';

const projections = ['mercator', 'globe', 'equal-earth', 'equirectangular'];

const map = new Map({
  container: 'map',
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [10, 0],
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

map.on('style.load', () => map.setProjection({type: select.value}));
select.addEventListener('change', () =>
  map.setProjection({type: select.value}),
);
```

**Vue**

```vue [Vue]
<script setup>
import {ref} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';
import {navigation} from '@map-jr/map-jr-gl/controls';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const projections = ['mercator', 'globe', 'equal-earth', 'equirectangular'];
const projection = ref('equal-earth');
</script>

<template>
  <div style="height: 400px">
    <MapJr
      :map-style="style"
      :projection="{type: projection}"
      :initial-view="{center: [10, 0], zoom: 1}"
      :controls="[navigation()]"
      :attribution="{compact: true}"
    />
  </div>
  <select v-model="projection" aria-label="Projection">
    <option v-for="name in projections" :key="name">{{ name }}</option>
  </select>
</template>
```

**Nuxt**

```vue [Nuxt]
<script setup>
// A page of a Nuxt app whose nuxt.config.ts has modules:
// ['@map-jr/map-jr-gl/nuxt'].

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const projections = ['mercator', 'globe', 'equal-earth', 'equirectangular'];
const projection = ref('equal-earth');
</script>

<template>
  <div style="height: 400px">
    <MapJr
      :map-style="style"
      :projection="{type: projection}"
      :initial-view="{center: [10, 0], zoom: 1}"
      :controls="[navigationControl()]"
      :attribution="{compact: true}"
    />
  </div>
  <select v-model="projection" aria-label="Projection">
    <option v-for="name in projections" :key="name">{{ name }}</option>
  </select>
</template>
```

**React**

```jsx [React]
import {useState} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';
import {navigation} from '@map-jr/map-jr-gl/controls';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const projections = ['mercator', 'globe', 'equal-earth', 'equirectangular'];
const initialView = {center: [10, 0], zoom: 1};
const controls = [navigation()];

export default function EqualEarth() {
  const [projection, setProjection] = useState('equal-earth');
  return (
    <>
      <div style={{height: 400}}>
        <MapJr
          mapStyle={style}
          projection={{type: projection}}
          initialView={initialView}
          controls={controls}
          attribution={{compact: true}}
        />
      </div>
      <select
        aria-label="Projection"
        value={projection}
        onChange={e => setProjection(e.target.value)}
      >
        {projections.map(name => (
          <option key={name}>{name}</option>
        ))}
      </select>
    </>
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

  const description = $derived({
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    projection: {type: projection},
    initialView: {center: [10, 0], zoom: 1},
    controls: [navigation()],
    attribution: {compact: true},
  });
</script>

<div {@attach mapJr({description})} style="height: 500px"></div>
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
<map-jr
  id="map"
  map-style="https://styles.map-jr.org/1/elevation-zero.json"
  projection="equal-earth"
  center="10,0"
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

  select.addEventListener('change', () => {
    map.setAttribute('projection', select.value);
  });
</script>
```
<!-- example:equal-earth:end -->

These projections work with your existing style and data. When the user zooms in, Equal Earth changes to Mercator
between zoom 4 and 8, so streets look as on other maps.

## Show one country

`albers` is a projection with true areas for a map of one country. `center` is the center of the country. `parallels`
are two latitudes inside the country, one near its southern edge and one near its northern edge:

```js
import {createMap} from '@map-jr/map-jr-gl';

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  projection: {
    type: 'albers',
    center: [-96, 37.5],
    parallels: [29.5, 45.5],
  },
  initialView: {center: [-96, 38], zoom: 3},
});
```

To show Alaska and Hawaii as insets, create a small map for each of them. For Alaska, use `center: [-154, 50]` and
`parallels: [55, 65]`. For Hawaii, use `center: [-157, 13]` and `parallels: [8, 18]`.

## See also

- [`projection`](../reference/description.md#projection), to find every projection and to change the zoom at which the
  map becomes Mercator
- [A projection of the world without a tile grid](../reference/exports.md#a-projection-of-the-world-without-a-tile-grid),
  to use another projection, such as Robinson or Winkel Tripel
- [Globe](../guide/globe.md), to show the world as a globe
- [Show a polar map](polar-map.md), to show the Arctic or the Antarctic
