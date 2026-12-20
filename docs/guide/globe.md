# The globe

This page shows how to draw the map on a sphere, how to let the user switch between the globe and the flat map, and
what changes on the globe. The flat map is the Web Mercator projection (`mercator`), which a map uses when neither the description nor the style sets a projection.

## Show the map as a globe

The field [`projection`](../reference/description.md#projection) of the description selects the projection. It
overrides the `projection` of the style.

**Map Jr**

```js [Map Jr]
import {createMap} from '@map-jr/map-jr-gl';

// The page has <div id="map" style="height: 400px"></div>.
const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [10, 30], zoom: 1.5},
  projection: {type: 'globe'},
});
```

**MapLibre**

```js [MapLibre]
import {Map} from '@map-jr/map-jr-gl/maplibre-compat';

// The page has <div id="map" style="height: 400px"></div>.
const map = new Map({
  container: 'map',
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [10, 30],
  zoom: 1.5,
});

// Each new style sets its own projection, so set the globe after each one.
map.on('style.load', () => map.setProjection({type: 'globe'}));
```

**Vue**

```vue [Vue]
<script setup>
import {MapJr} from '@map-jr/map-jr-gl/vue';
</script>

<template>
  <div style="height: 400px">
    <MapJr
      map-style="https://styles.map-jr.org/1/elevation-zero.json"
      :initial-view="{center: [10, 30], zoom: 1.5}"
      :projection="{type: 'globe'}"
    />
  </div>
</template>
```

**React**

```jsx [React]
import {MapJr} from '@map-jr/map-jr-gl/react';

const initialView = {center: [10, 30], zoom: 1.5};
const projection = {type: 'globe'};

export default function World() {
  return (
    <div style={{height: 400}}>
      <MapJr
        mapStyle="https://styles.map-jr.org/1/elevation-zero.json"
        initialView={initialView}
        projection={projection}
      />
    </div>
  );
}
```

The map accepts eight built-in projections, and the projections that the page registers:

| `type` | The map draws |
|---|---|
| `'mercator'` | The flat map. |
| `'globe'` | A globe, which turns into the flat map between zoom 11 and zoom 12, as in MapLibre GL JS. |
| `'vertical-perspective'` | A globe at every zoom. |
| `'equal-earth'`, `'equirectangular'` | The whole world as a flat map in that projection, which turns into Mercator between zoom 4 and 8: see [Equal Earth and equirectangular](../recipes/equal-earth.md). |
| `'albers'`, `'lambert-conformal-conic'` | A conic projection for a map of one country, which turns into Mercator between zoom 4 and 8, with the fields `center` and `parallels`: see [`projection`](../reference/description.md#projection). |
| `'identity'` | The flat map in the projection `identity` of MapLibre GL JS 6, for image-space maps: see [`projection`](../reference/description.md#projection). |
| A name with a colon, such as `'EPSG:3413'` | The flat map in a coordinate reference system that the page registered with [`addProjection`](../reference/exports.md#addprojection). |
| A name with a colon, such as `'ESRI:54009'`, of a projection without a tile grid | The whole world as a flat map in a projection that the page registered with [`addProjection`](../reference/exports.md#a-projection-of-the-world-without-a-tile-grid), drawn from Mercator tiles as `'equal-earth'` is. |

`type` can also be an `interpolate` expression of `["zoom"]` between `'mercator'`, `'globe'` and
`'vertical-perspective'`, as in the MapLibre style specification.

With `projection: null` or no field, the map uses the root property `projection` of the style, and `mercator` when
the style has none.

A new `projection` switches the projection without loading the style again. Pass it to
[`update`](../reference/map.md#update) with the complete description, or to `patch` with only the fields that change. When the map switches from the flat map to the globe, it shows the flat map until the tiles of the view
are ready for the globe, for at most 1 second.

## Let the user switch to the globe

The control [`globe`](controls.md) is a button that switches the projection between `globe` and `mercator`.

<!-- example:globe:start -->
**Map Jr**

```js [Map Jr]
// The module script of a page that has <div id="map" style="height:
// 500px"></div>. A line of text below the map names the projection.
import {createMap} from '@map-jr/map-jr-gl';
import {globe, navigation} from '@map-jr/map-jr-gl/controls';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';

const container = document.getElementById('map');
const readout = document.createElement('p');
container.after(readout);

const map = createMap(container, {
  style,
  // The globe turns into Mercator between zoom 11 and 12, as in MapLibre GL JS.
  projection: {type: 'globe'},
  initialView: {center: [10, 30], zoom: 1.5},
  controls: [navigation(), globe()],
  attribution: {compact: true},
});

// The button of the globe control switches between the globe and Mercator.
map.listen('projectiontransition', e => {
  readout.textContent = `Projection: ${e.newProjection}`;
});
readout.textContent = 'Projection: globe';
```

**MapLibre**

```js [MapLibre]
// The module script of a page that has <div id="map" style="height:
// 500px"></div>. A line of text below the map names the projection.
import {
  Map,
  NavigationControl,
  GlobeControl,
} from '@map-jr/map-jr-gl/maplibre-compat';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';

const map = new Map({
  container: 'map',
  style,
  center: [10, 30],
  zoom: 1.5,
  attributionControl: {compact: true},
});
const readout = document.createElement('p');
map.getContainer().after(readout);

map.addControl(new NavigationControl());
map.addControl(new GlobeControl());

// As in MapLibre GL JS, the projection is set when the style has loaded. The
// globe turns into Mercator between zoom 11 and 12.
map.on('style.load', () => map.setProjection({type: 'globe'}));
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
import {globe, navigation} from '@map-jr/map-jr-gl/controls';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const projection = ref('globe');
</script>

<template>
  <!--
    The globe turns into Mercator between zoom 11 and 12, as in MapLibre GL JS.
  -->
  <MapJr
    :map-style="style"
    :projection="{type: 'globe'}"
    :initial-view="{center: [10, 30], zoom: 1.5}"
    :controls="[navigation(), globe()]"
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
const projection = ref('globe');
</script>

<template>
  <!--
    The globe turns into Mercator between zoom 11 and 12, as in MapLibre GL JS.
  -->
  <MapJr
    :map-style="style"
    :projection="{type: 'globe'}"
    :initial-view="{center: [10, 30], zoom: 1.5}"
    :controls="[navigationControl(), globeControl()]"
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
import {globe, navigation} from '@map-jr/map-jr-gl/controls';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const controls = [navigation(), globe()];

export default function Globe() {
  const [projection, setProjection] = useState('globe');
  // The globe turns into Mercator between zoom 11 and 12, as in MapLibre GL JS.
  return (
    <MapJr
      mapStyle={style}
      projection={{type: 'globe'}}
      initialView={{center: [10, 30], zoom: 1.5}}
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
  import {globe, navigation} from '@map-jr/map-jr-gl/controls';

  const description = {
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    // The globe turns into Mercator between zoom 11 and 12, as in MapLibre GL
    // JS.
    projection: {type: 'globe'},
    initialView: {center: [10, 30], zoom: 1.5},
    controls: [navigation(), globe()],
    attribution: {compact: true},
  };
  let projection = $state('globe');

  // The button of the globe control switches between the globe and Mercator.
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
<title>The world as a globe</title>
<!--
  A line of text below the map
  names the projection. The globe
  turns into Mercator between zoom
  11 and 12, as in MapLibre GL JS.
-->
<map-jr
  id="map"
  map-style="https://styles.map-jr.org/1/elevation-zero.json"
  projection="globe"
  center="10,30"
  zoom="1.5"
  style="height: 500px"
></map-jr>
<p id="readout">Projection: globe</p>
<script type="module">
  import '@map-jr/map-jr-gl/element';
  import {globe, navigation} from '@map-jr/map-jr-gl/controls';

  const map = document.getElementById('map');
  const readout = document.getElementById('readout');
  map.controls = [navigation(), globe()];
  map.attribution = {compact: true};

  // The button of the globe
  // control switches between the
  // globe and Mercator.
  map.addEventListener('map-projectiontransition', event => {
    readout.textContent = `Projection: ${event.detail.newProjection}`;
  });
</script>
```
<!-- example:globe:end -->

The map starts as a globe, and a line of text below the map names the projection. In the compat entry, the code sets
the projection with `setProjection` on `style.load`, as in MapLibre GL JS, and adds a `GlobeControl`.

A `patch` of another field keeps the projection that the last click on the globe button set. A `projection` that differs from that of the last
description replaces it, and so does a new `style`. The map then uses the `projection` of the description, or the
projection of the style when the description has none. While the projection is
`globe`, the button has the class `map-jr-ctrl-globe-enabled` and `aria-pressed="true"`.

The event `projectiontransition` fires when the name of the projection changes and when a new style loads.
`newProjection` is the name of the new projection, such as `'mercator'`, `'globe'` or `'equal-earth'`.

## What the globe draws

On the globe, the map draws the layers of the types `background`, `fill`, `line`, `circle`, `heatmap`, `raster`,
`hillshade`, `fill-extrusion` and `symbol`. The background covers only the sphere, and the space around the sphere is
transparent. To fill it, set the CSS `background` of the container, the element that you pass to `createMap` or as
`container`.

- The map draws [3D terrain](terrain.md) on the sphere. A `fill-extrusion` layer follows the curve of the sphere,
  so the buildings of the styles of `https://styles.map-jr.org/1/` stand on the globe as they do on the flat map.
- A custom layer (the type `custom` of `@map-jr/map-jr-gl/maplibre-compat`) receives the projection data of the
  globe in `render` (`shaderData`, `defaultProjectionData` and `getProjectionData`), as in MapLibre GL JS.
- With a `sky` in the style, the map draws the sky and the atmosphere around the globe. The property
  `atmosphere-blend` of `sky` sets the opacity of the atmosphere. The map draws the atmosphere under the labels and the
  icons, so that the labels near the edge of the globe keep their color. MapLibre GL JS draws it over them (see
  [MapLibre differences](../reference/maplibre-differences.md#the-atmosphere-of-the-globe-and-the-labels)). The map
  draws no fog on the globe.
- With `space-color` or `star-intensity` in the `sky` of the style, the map fills the space around the globe and draws
  stars there, and in Mercator above the horizon. See [Stars and the color of space](#stars-and-the-color-of-space).
- A label whose anchor turns to the far side of the globe is hidden. A `Marker` of the MapLibre compat entry on the far
  side takes the opacity `opacityWhenCovered` (0.2 by default).
- The [server renderer](server-rendering.md) draws the flat map.

## Stars and the color of space

Three properties of the `sky` of the style fill the space around the globe and, in Mercator, the sky above the
horizon. Both entries read them. `space-color` and
`star-intensity` follow the properties of the same names of the root property `fog` of the Mapbox style specification.

| Property | Type | Default | What it does |
|---|---|---|---|
| `space-color` | color | `'rgba(0, 0, 0, 0)'` | The color of the space around the sphere, and in Mercator above the horizon. The default leaves the space transparent, so the CSS `background` of the container shows. |
| `star-intensity` | number, 0 to 1 | `0` | The brightness of the stars. At `0` the map draws no stars. A lower value shows fewer stars, because the faint ones fade out first. |
| `milky-way-intensity` | number, 0 to 1 | half of `star-intensity` | The brightness of the Milky Way. At `0` the map draws none, so a style with stars and no Milky Way sets `0`. Above `0` the map also draws more stars near the band when `star-intensity` is above `0`. |

**Map Jr**

```js [Map Jr]
import {createMap} from '@map-jr/map-jr-gl';

// The page has <div id="map" style="height: 400px"></div>.
const style = await (
  await fetch('https://styles.map-jr.org/1/elevation-zero.json')
).json();
const map = createMap('map', {
  style: {
    ...style,
    // The stars fade out between zoom 3 and 5, while the globe fills more of
    // the view.
    sky: {
      ...style.sky,
      'space-color': '#010b19',
      'star-intensity': ['interpolate', ['linear'], ['zoom'], 3, 0.6, 5, 0],
    },
  },
  initialView: {center: [10, 30], zoom: 1.5},
  projection: {type: 'globe'},
});
```

**MapLibre**

```js [MapLibre]
import {Map} from '@map-jr/map-jr-gl/maplibre-compat';

// The page has <div id="map" style="height: 400px"></div>.
const map = new Map({
  container: 'map',
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [10, 30],
  zoom: 1.5,
});

map.on('style.load', () => {
  map.setProjection({type: 'globe'});
  // The stars fade out between zoom 3 and 5, while the globe fills more of the
  // view.
  map.setSky({
    ...map.getSky(),
    'space-color': '#010b19',
    'star-intensity': ['interpolate', ['linear'], ['zoom'], 3, 0.6, 5, 0],
  });
});
```

- The values can be zoom functions and expressions with global state. A change takes effect at once, with no
  transition.
- In `@map-jr/map-jr-gl`, the field [`sky`](../reference/description.md#sky) of the description takes the place of
  the whole `sky` of the style, and a change of it does not load the style again. The example above keeps the other
  properties of the sky of the style, so it adds the three properties to the style instead.
- On the globe, the map draws space, the stars and the Milky Way only where the ray of a pixel misses the sphere. The
  sky and the atmosphere are drawn over them, so they fade near the edge of the globe and are hidden when the camera is
  low in the atmosphere.
- In Mercator, the map draws them above the horizon. The horizon shows only at a high pitch (in a view with no
  padding, above about 68 degrees), so the map needs a `maxPitch` above the default of 60. The gradient from `sky-color` to `horizon-color` is drawn over them, so an opaque `sky-color` hides them.
  A night sky sets a transparent `sky-color`, such as `'rgba(0, 0, 0, 0)'`, and the color of `horizon-color` near the
  horizon. The recipe [Change the sky and the light](../recipes/sky.md) has such a night.
- The 287 stars down to magnitude 3.5 are the real stars of the Yale Bright Star Catalog, with their brightness and
  their color. The fainter stars between them are a random pattern.
- The code of space, the stars and the Milky Way is in a file of its own (`map-jr-gl-worker-space.js`), which a map
  without these properties does not load. The map loads it with a style that has one of them, in parallel with the
  other files, and is idle once it is drawn.
- The Milky Way and its parts are where they are in the real sky, with the sky turned so that right ascension 0 is
  over longitude 0, as at a sidereal time of 0 at Greenwich. It does not change with the time of day. The details
  inside its parts are generated, so the image is not a photograph of the sky. The map draws these parts:
  - the band, which is brightest and widest toward the galactic center;
  - the bulge and the star clouds of Sagittarius and Scutum;
  - the dust of the Great Rift from Cygnus to Centaurus, the dark clouds of Ophiuchus and the Coalsack, which also
    hide most of the stars behind them;
  - the red glow of the nebulae of Sagittarius, Carina and Cygnus;
  - the Magellanic Clouds and the Andromeda galaxy.
- The stars and the Milky Way are fixed to the globe: they turn when the globe turns, and they keep their place and
  their size when the map zooms. In Mercator they are where a globe with the same center and camera has them, so they
  turn with the bearing and the pitch. A faint star is 1 to 2 CSS pixels wide at any pixel ratio, and the brightest are up
  to about 12. Nothing twinkles or moves, so a map at rest draws no frames for them.
- While the map changes from the globe to Mercator, space, the stars and the Milky Way fade out with the globe. In
  Mercator the map draws them again above the horizon.
- The three properties have no effect in the flat projections (`equal-earth`, `equirectangular`, `albers` and `lambert-conformal-conic`), in which the `sky` has
  no effect.
- The [server renderer](server-rendering.md) draws none of them.

The defaults differ from those of Mapbox GL JS, which draws a dark blue space at low zoom and faint stars below zoom 6
when a style sets `fog`. Here a `sky` without the two properties draws as it did before, as in MapLibre GL JS.

## How the camera moves on the globe

- A drag turns the globe and keeps the bearing, as in MapLibre GL JS.
- A move to a new center without a `zoom` keeps the size of the globe on the screen. The map then changes the zoom
  of the view with the latitude: a view at zoom 1.5 at the equator is at zoom -0.05 at 70 degrees north. A `zoom` that you
  pass is applied unchanged.
- [`maxBounds`](../reference/description.md#maxbounds) has no effect on the globe.

## See also

- [`projection`](../reference/description.md#projection) of the description.
- [Controls](controls.md) for the options of `globe` and the other controls.
- [Terrain and elevation](terrain.md) for 3D terrain.
