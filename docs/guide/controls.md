# Controls

Controls are the buttons, the scale bar and the attribution on the map. A new map has only the attribution, which names
the providers of the map data. Add the other controls that your map needs.

## Add controls to the map

**Map Jr**

```js [Map Jr]
import {createMap} from '@map-jr/map-jr-gl';
import {fullscreen, navigation, scale} from '@map-jr/map-jr-gl/controls';

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.0065, 40.7085], zoom: 13},
  controls: [navigation(), fullscreen(), scale({position: 'bottom-left'})],
});
```

**MapLibre**

```js [MapLibre]
import {
  FullscreenControl,
  Map,
  NavigationControl,
  ScaleControl,
} from '@map-jr/map-jr-gl/maplibre-compat';

const map = new Map({
  container: 'map',
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [-74.0065, 40.7085],
  zoom: 13,
});

map.addControl(new NavigationControl());
map.addControl(new FullscreenControl());
map.addControl(new ScaleControl(), 'bottom-left');
```

**Vue**

```vue [Vue]
<script setup>
import {MapJr} from '@map-jr/map-jr-gl/vue';
import {fullscreen, navigation, scale} from '@map-jr/map-jr-gl/controls';

const controls = [navigation(), fullscreen(), scale({position: 'bottom-left'})];
</script>

<template>
  <div style="height: 400px">
    <MapJr
      map-style="https://styles.map-jr.org/1/elevation-zero.json"
      :initial-view="{center: [-74.0065, 40.7085], zoom: 13}"
      :controls="controls"
    />
  </div>
</template>
```

**React**

```jsx [React]
import {MapJr} from '@map-jr/map-jr-gl/react';
import {fullscreen, navigation, scale} from '@map-jr/map-jr-gl/controls';

const controls = [navigation(), fullscreen(), scale({position: 'bottom-left'})];

export default function App() {
  return (
    <div style={{height: 400}}>
      <MapJr
        mapStyle="https://styles.map-jr.org/1/elevation-zero.json"
        initialView={{center: [-74.0065, 40.7085], zoom: 13}}
        controls={controls}
      />
    </div>
  );
}
```

The position of a control is a corner: `top-right`, `top-left`, `bottom-right` or `bottom-left`. When you do
not set a position, the scale bar goes to `bottom-left`, and the other controls go to `top-right`. Controls in the same corner are stacked in the order in which you add them.

These controls are available:

| Control | MapLibre class | What it does |
|---|---|---|
| `navigation()` | `NavigationControl` | Zooms in and out, and turns the map back to north |
| `scale()` | `ScaleControl` | Shows a scale bar for reading distances |
| `fullscreen()` | `FullscreenControl` | Shows the map on the full screen |
| `geolocate()` | `GeolocateControl` | Moves the map to the position of the device |
| `terrain()` | `TerrainControl` | Turns 3D terrain on and off |
| `globe()` | `GlobeControl` | Switches between a globe and a flat map |
| `colorScheme()` | | Switches between a light and a dark map |
| `styles()` | | Offers a list of styles with pictures |

See [the reference of the controls](../reference/controls.md) to find the options of each control.

## Keep the attribution small

Most providers of map data require the attribution, so keep the attribution on the map. With `compact: true`, the text closes
to a small button when the map is dragged, and the button opens the text again. Use `customAttribution` to add a credit for
your own data:

**Map Jr**

```js [Map Jr]
import {createMap} from '@map-jr/map-jr-gl';

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.0065, 40.7085], zoom: 13},
  attribution: {compact: true, customAttribution: 'Store data: Example Inc.'},
});
```

**MapLibre**

```js [MapLibre]
import {Map} from '@map-jr/map-jr-gl/maplibre-compat';

const map = new Map({
  container: 'map',
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [-74.0065, 40.7085],
  zoom: 13,
  attributionControl: {
    compact: true,
    customAttribution: 'Store data: Example Inc.',
  },
});
```

**Vue**

```vue uses=MapJr [Vue]
<MapJr
  map-style="https://styles.map-jr.org/1/elevation-zero.json"
  :initial-view="{center: [-74.0065, 40.7085], zoom: 13}"
  :attribution="{
    compact: true,
    customAttribution: 'Store data: Example Inc.',
  }"
/>
```

**React**

```jsx uses=MapJr [React]
<MapJr
  mapStyle="https://styles.map-jr.org/1/elevation-zero.json"
  initialView={{center: [-74.0065, 40.7085], zoom: 13}}
  attribution={{
    compact: true,
    customAttribution: 'Store data: Example Inc.',
  }}
/>
```

## Show the position of the device

`geolocate` adds a button that moves the map to the position of the device. With `trackUserLocation`, a blue dot shows the
position, and the map follows the dot while the person moves:

**Map Jr**

```js uses=map,navigation,fullscreen,scale [Map Jr]
import {geolocate} from '@map-jr/map-jr-gl/controls';

map.patch({
  controls: [
    navigation(),
    fullscreen(),
    scale({position: 'bottom-left'}),
    geolocate({trackUserLocation: true}),
  ],
});
```

**MapLibre**

```js uses=map [MapLibre]
import {GeolocateControl} from '@map-jr/map-jr-gl/maplibre-compat';

map.addControl(new GeolocateControl({trackUserLocation: true}));
```

**Vue**

```vue [Vue]
<script setup>
import {MapJr} from '@map-jr/map-jr-gl/vue';
import {geolocate} from '@map-jr/map-jr-gl/controls';

const controls = [geolocate({trackUserLocation: true})];
</script>

<template>
  <MapJr :controls="controls" />
</template>
```

**React**

```jsx [React]
import {MapJr} from '@map-jr/map-jr-gl/react';
import {geolocate} from '@map-jr/map-jr-gl/controls';

const controls = [geolocate({trackUserLocation: true})];

function StoreMap() {
  return <MapJr controls={controls} />;
}
```

The browser asks for permission when the button is clicked. Browsers allow this only on pages with HTTPS, and on
`localhost`.

## Change the controls later

A control stays on the map until you remove it. This code shows a scale bar in miles:

**Map Jr**

```js uses=map,navigation,fullscreen,scale [Map Jr]
map.patch({
  controls: [
    navigation(),
    fullscreen(),
    scale({position: 'bottom-left', unit: 'imperial'}),
  ],
});
```

**MapLibre**

```js uses=map [MapLibre]
import {ScaleControl} from '@map-jr/map-jr-gl/maplibre-compat';

const scaleBar = new ScaleControl();
map.addControl(scaleBar, 'bottom-left');

scaleBar.setUnit('imperial');
```

**Vue**

```vue uses=navigation,scale [Vue]
<script setup>
import {computed, ref} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';

const unit = ref('metric');
const controls = computed(() => [
  navigation(),
  scale({position: 'bottom-left', unit: unit.value}),
]);
</script>

<template>
  <MapJr :controls="controls" />
  <button @click="unit = 'imperial'">Miles</button>
</template>
```

**React**

```jsx uses=navigation,scale [React]
import {useState} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';

function StoreMap() {
  const [unit, setUnit] = useState('metric');
  return (
    <>
      <MapJr
        controls={[navigation(), scale({position: 'bottom-left', unit})]}
      />
      <button onClick={() => setUnit('imperial')}>Miles</button>
    </>
  );
}
```

With `createMap`, Vue or React, `controls` is always the complete list. The map removes a control that is not in the new
list.

With the MapLibre compat entry, keep the control in a variable when you add it. You need this variable to change the
control, or to remove it with `map.removeControl`.

## Translate the labels

Each button has a label, which appears under the pointer and which a screen reader reads. The labels are in English. Set
your own labels with `locale`:

```js
const locale = {
  'NavigationControl.ZoomIn': 'Ampliar',
  'NavigationControl.ZoomOut': 'Reducir',
  'NavigationControl.ResetBearing': 'Girar hacia el norte',
};
```

Pass `locale` to `createMap`, to a MapLibre `Map` or as a prop. A label that you leave out stays in English. See
[the texts of the controls](../reference/controls.md#the-texts-of-the-controls) to find every key.

## Match the design of your site

CSS custom properties on the element of the map, or on an element around it, set the look of all controls:

```css
#map {
  --map-control-size: 40px;
  --map-control-radius: 8px;
  --map-control-color: #1b4332;
  --map-control-background: #d8f3dc;
}
```

`--map-control-size` is the width and height of a button. See [CSS](../reference/css.md#custom-properties) to find the
other properties, which also cover popups and the attribution.

## Example: your own button on the map

This map has a button that changes the style, and the text below the map shows the name of the current style. Click the button to
go through the three styles.

`custom` places any element of your page in a corner of the map. Its `key` is a name of your choice. When you pass a new
list with the same `key`, the map keeps the button. With the MapLibre compat entry, use an object with the methods
`onAdd` and `onRemove` instead of `custom`.

<!-- example:control:start -->
**Map Jr**

```js [Map Jr]
// Needs <div id="map" style="height: 500px"></div> on the page.
import {createMap} from '@map-jr/map-jr-gl';
import {navigation, custom} from '@map-jr/map-jr-gl/controls';

const styles = ['elevation-zero', 'openfreemap-positron', 'openfreemap-dark'];
const styleUrl = name => `https://styles.map-jr.org/1/${name}.json`;
let current = 0;

const container = document.getElementById('map');
const readout = document.createElement('p');
container.after(readout);
readout.textContent = `Style: ${styles[current]}`;

const button = document.createElement('button');
button.textContent = 'Next style';
button.style.cssText =
  'padding:6px 12px;border:0;border-radius:16px;background:#fff;color:#222;font:13px system-ui,sans-serif;box-shadow:0 1px 4px #0004;cursor:pointer';
button.addEventListener('click', () => {
  current = (current + 1) % styles.length;
  map.patch({style: styleUrl(styles[current])});
  readout.textContent = `Style: ${styles[current]}`;
});

const map = createMap(container, {
  style: styleUrl(styles[current]),
  initialView: {center: [-74.0065, 40.7085], zoom: 13},
  attribution: {compact: true},
  controls: [
    navigation(),
    custom({key: 'next-style', position: 'top-left', element: button}),
  ],
});
```

**MapLibre**

```js [MapLibre]
// Needs <div id="map" style="height: 500px"></div> on the page.
import {Map, NavigationControl} from '@map-jr/map-jr-gl/maplibre-compat';

const styles = ['elevation-zero', 'openfreemap-positron', 'openfreemap-dark'];
const styleUrl = name => `https://styles.map-jr.org/1/${name}.json`;
let current = 0;

class NextStyleControl {
  onAdd(map) {
    this.container = document.createElement('div');
    this.container.className = 'maplibregl-ctrl';
    const button = this.container.appendChild(document.createElement('button'));
    button.textContent = 'Next style';
    button.style.cssText =
      'padding:6px 12px;border:0;border-radius:16px;background:#fff;color:#222;font:13px system-ui,sans-serif;box-shadow:0 1px 4px #0004;cursor:pointer';
    button.addEventListener('click', () => {
      current = (current + 1) % styles.length;
      map.setStyle(styleUrl(styles[current]));
      readout.textContent = `Style: ${styles[current]}`;
    });
    return this.container;
  }
  onRemove() {
    this.container.remove();
  }
}

const map = new Map({
  container: 'map',
  style: styleUrl(styles[current]),
  center: [-74.0065, 40.7085],
  zoom: 13,
  attributionControl: {compact: true},
});
map.addControl(new NavigationControl());
map.addControl(new NextStyleControl(), 'top-left');
const readout = document.createElement('p');
map.getContainer().after(readout);
readout.textContent = `Style: ${styles[current]}`;
```

**Vue**

```vue [Vue]
<script setup>
// The map fills its parent element, so give the parent a height.
import {onMounted, ref, shallowRef} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';
import {navigation, custom} from '@map-jr/map-jr-gl/controls';

const styles = ['elevation-zero', 'openfreemap-positron', 'openfreemap-dark'];
const current = ref(0);
// The server has no `document`, so the browser creates the element.
const corner = shallowRef(null);
const controls = shallowRef([navigation()]);
onMounted(() => {
  corner.value = document.createElement('div');
  controls.value = [
    navigation(),
    custom({key: 'next-style', position: 'top-left', element: corner.value}),
  ];
});
</script>

<template>
  <MapJr
    :map-style="`https://styles.map-jr.org/1/${styles[current]}.json`"
    :initial-view="{center: [-74.0065, 40.7085], zoom: 13}"
    :controls="controls"
    :attribution="{compact: true}"
  />
  <p>Style: {{ styles[current] }}</p>
  <Teleport v-if="corner" :to="corner">
    <button
      style="
        padding: 6px 12px;
        border: 0;
        border-radius: 16px;
        background: #fff;
        color: #222;
        font:
          13px system-ui,
          sans-serif;
        box-shadow: 0 1px 4px #0004;
        cursor: pointer;
      "
      @click="current = (current + 1) % styles.length"
    >
      Next style
    </button>
  </Teleport>
</template>
```

**Nuxt**

```vue [Nuxt]
<script setup>
// A page of a Nuxt app whose nuxt.config.ts has modules:
// ['@map-jr/map-jr-gl/nuxt']. The map fills its parent element, so give the
// parent a height.

const styles = ['elevation-zero', 'openfreemap-positron', 'openfreemap-dark'];
const current = ref(0);
// The server has no `document`, so the browser creates the element.
const corner = shallowRef(null);
const controls = shallowRef([navigationControl()]);
onMounted(() => {
  corner.value = document.createElement('div');
  controls.value = [
    navigationControl(),
    customControl({
      key: 'next-style',
      position: 'top-left',
      element: corner.value,
    }),
  ];
});
</script>

<template>
  <MapJr
    :map-style="`https://styles.map-jr.org/1/${styles[current]}.json`"
    :initial-view="{center: [-74.0065, 40.7085], zoom: 13}"
    :controls="controls"
    :attribution="{compact: true}"
  />
  <p>Style: {{ styles[current] }}</p>
  <Teleport v-if="corner" :to="corner">
    <button
      style="
        padding: 6px 12px;
        border: 0;
        border-radius: 16px;
        background: #fff;
        color: #222;
        font:
          13px system-ui,
          sans-serif;
        box-shadow: 0 1px 4px #0004;
        cursor: pointer;
      "
      @click="current = (current + 1) % styles.length"
    >
      Next style
    </button>
  </Teleport>
</template>
```

**React**

```jsx [React]
// The map fills its parent element, so give the parent a height.
import {useEffect, useMemo, useState} from 'react';
import {createPortal} from 'react-dom';
import {MapJr} from '@map-jr/map-jr-gl/react';
import {navigation, custom} from '@map-jr/map-jr-gl/controls';

const styles = ['elevation-zero', 'openfreemap-positron', 'openfreemap-dark'];
const button = {
  padding: '6px 12px',
  border: 0,
  borderRadius: '16px',
  background: '#fff',
  color: '#222',
  font: '13px system-ui,sans-serif',
  boxShadow: '0 1px 4px #0004',
  cursor: 'pointer',
};

export default function Control() {
  const [current, setCurrent] = useState(0);
  // The server has no `document`, so the browser creates the element.
  const [corner, setCorner] = useState(null);
  useEffect(() => setCorner(document.createElement('div')), []);
  const controls = useMemo(
    () =>
      corner
        ? [
            navigation(),
            custom({key: 'next-style', position: 'top-left', element: corner}),
          ]
        : [navigation()],
    [corner],
  );

  return (
    <>
      <MapJr
        mapStyle={`https://styles.map-jr.org/1/${styles[current]}.json`}
        initialView={{center: [-74.0065, 40.7085], zoom: 13}}
        controls={controls}
        attribution={{compact: true}}
      />
      <p>Style: {styles[current]}</p>
      {corner &&
        createPortal(
          <button
            style={button}
            onClick={() => setCurrent((current + 1) % styles.length)}
          >
            Next style
          </button>,
          corner,
        )}
    </>
  );
}
```

**Svelte**

```svelte [Svelte]
<script>
  import {mapJr} from '@map-jr/map-jr-gl/svelte';
  import {navigation, custom} from '@map-jr/map-jr-gl/controls';

  const styles = ['elevation-zero', 'openfreemap-positron', 'openfreemap-dark'];
  let current = $state(0);
  let button = $state(null);
  const description = $derived({
    style: `https://styles.map-jr.org/1/${styles[current]}.json`,
    initialView: {center: [-74.0065, 40.7085], zoom: 13},
    attribution: {compact: true},
    controls: button
      ? [
          navigation(),
          custom({key: 'next-style', position: 'top-left', element: button}),
        ]
      : [navigation()],
  });
</script>

<div use:mapJr={{description}} style="height: 500px"></div>
<p>Style: {styles[current]}</p>
<div hidden>
  <button
    bind:this={button}
    class="next"
    onclick={() => (current = (current + 1) % styles.length)}>Next style</button
  >
</div>

<style>
  .next {
    padding: 6px 12px;
    border: 0;
    border-radius: 16px;
    background: #fff;
    color: #222;
    font:
      13px system-ui,
      sans-serif;
    box-shadow: 0 1px 4px #0004;
    cursor: pointer;
  }
</style>
```

**`<map-jr>`**

```html [<map-jr>]
<!doctype html>
<meta charset="utf-8" />
<title>A control of your own</title>
<map-jr
  id="map"
  map-style="https://styles.map-jr.org/1/elevation-zero.json"
  center="-74.0065,40.7085"
  zoom="13"
  attribution-compact
  style="height: 500px"
></map-jr>
<p id="readout">Style: elevation-zero</p>
<script type="module">
  import '@map-jr/map-jr-gl/element';
  import {navigation, custom} from '@map-jr/map-jr-gl/controls';

  const styles = ['elevation-zero', 'openfreemap-positron', 'openfreemap-dark'];
  let current = 0;
  const map = document.getElementById('map');
  const readout = document.getElementById('readout');

  const button = document.createElement('button');
  button.textContent = 'Next style';
  button.style.cssText =
    'padding:6px 12px;border:0;border-radius:16px;background:#fff;color:#222;font:13px system-ui,sans-serif;box-shadow:0 1px 4px #0004;cursor:pointer';
  button.addEventListener('click', () => {
    current = (current + 1) % styles.length;
    map.setAttribute(
      'map-style',
      `https://styles.map-jr.org/1/${styles[current]}.json`,
    );
    readout.textContent = `Style: ${styles[current]}`;
  });
  map.controls = [
    navigation(),
    custom({key: 'next-style', position: 'top-left', element: button}),
  ];
</script>
```
<!-- example:control:end -->

## See also

- [Styles and dark mode](color-scheme.md), to add a button for dark mode
- [Switch between map styles](../recipes/styles.md), to let people choose a style from pictures
- [Use a MapLibre plugin](../recipes/plugins.md), to add a control that was written for MapLibre GL JS
