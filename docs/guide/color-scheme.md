# Styles and dark mode

Map Jr. GL draws MapLibre styles. A style is a JSON document. It sets which data the map loads, and how the map draws the
roads, the names and the icons. One style can have colors for light mode and for dark mode.

## Choose a style

Pass the URL of a style that follows the [MapLibre style specification](https://maplibre.org/maplibre-style-spec/). The style can
come from a provider or from your own server. This map uses a style of OpenFreeMap:

**Map Jr**

```js [Map Jr]
import {createMap} from '@map-jr/map-jr-gl';

const map = createMap('map', {
  style: 'https://tiles.openfreemap.org/styles/positron',
  initialView: {center: [-74.0065, 40.7085], zoom: 13},
});
```

**MapLibre**

```js [MapLibre]
import {Map} from '@map-jr/map-jr-gl/maplibre-compat';

const map = new Map({
  container: 'map',
  style: 'https://tiles.openfreemap.org/styles/positron',
  center: [-74.0065, 40.7085],
  zoom: 13,
});
```

**Vue**

```vue [Vue]
<script setup>
import {ref} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';

const style = ref('https://tiles.openfreemap.org/styles/positron');
</script>

<template>
  <div style="height: 400px">
    <MapJr
      :map-style="style"
      :initial-view="{center: [-74.0065, 40.7085], zoom: 13}"
    />
  </div>
</template>
```

**React**

```jsx [React]
import {useState} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';

export default function App() {
  const [style, setStyle] = useState(
    'https://tiles.openfreemap.org/styles/positron',
  );
  return (
    <div style={{height: 400}}>
      <MapJr
        mapStyle={style}
        initialView={{center: [-74.0065, 40.7085], zoom: 13}}
      />
    </div>
  );
}
```

Map Jr. also has styles of its own, such as Elevation, which need no key. They use features that this library adds to MapLibre
styles. For example, the icons and the road shields are part of the style, and one style has both light and dark colors. See
[Styles](https://map-jr.org/styles) to compare these styles on a map and to find the settings of each style.

## Switch to another style

**Map Jr**

```js uses=map [Map Jr]
map.patch({style: 'https://styles.map-jr.org/1/elevation-zero.json'});
```

**MapLibre**

```js uses=map [MapLibre]
map.setStyle('https://styles.map-jr.org/1/elevation-zero.json');
```

**Vue**

```vue uses=style [Vue]
<script setup>
function showElevation() {
  style.value = 'https://styles.map-jr.org/1/elevation-zero.json';
}
</script>
```

**React**

```jsx uses=setStyle [React]
function showElevation() {
  setStyle('https://styles.map-jr.org/1/elevation-zero.json');
}
```

The map keeps its position. With `createMap`, Vue or React, the map also keeps your `data`, `layers` and `images`. With
the MapLibre compat entry, the new style replaces the layers that you added, so add them again in the event
`style.load`.

## Use one style for light and dark

`colorScheme` sets the scheme of the map to `'light'` or `'dark'`. The map passes this value to the style as the global state
`color-scheme`. Every layer can read a global state in an expression, so a layer can have one color for each scheme:

```js
const routeLayer = {
  id: 'route',
  type: 'line',
  source: 'route',
  paint: {
    'line-width': 5,
    'line-color': [
      'match',
      ['global-state', 'color-scheme'],
      'dark',
      '#ffb4a8',
      '#b3261e',
    ],
  },
};
```

This route is light red when the scheme is dark, and dark red when the scheme is light. The expression works in your own
`layers` and in a style that you write. Map Jr. styles such as `elevation-zero.json` use it for their colors.

When the scheme changes, the map keeps the style and draws it with the other colors. The controls and popups change too.

## Follow the dark mode of the device

With `colorScheme: 'auto'`, the scheme is dark when the device uses dark mode:

**Map Jr**

```js [Map Jr]
import {createMap} from '@map-jr/map-jr-gl';

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.0065, 40.7085], zoom: 13},
  colorScheme: 'auto',
});
```

**Vue**

```vue uses=MapJr [Vue]
<MapJr
  map-style="https://styles.map-jr.org/1/elevation-zero.json"
  :initial-view="{center: [-74.0065, 40.7085], zoom: 13}"
  color-scheme="auto"
/>
```

**React**

```jsx uses=MapJr [React]
<MapJr
  mapStyle="https://styles.map-jr.org/1/elevation-zero.json"
  initialView={{center: [-74.0065, 40.7085], zoom: 13}}
  colorScheme="auto"
/>
```

The MapLibre compat entry has no `colorScheme`. Set the global state from your own code instead:

```js uses=map
const dark = window.matchMedia('(prefers-color-scheme: dark)');

function applyScheme() {
  map.setGlobalStateProperty('color-scheme', dark.matches ? 'dark' : 'light');
}

map.on('load', applyScheme);
dark.addEventListener('change', applyScheme);
```

## Follow the dark mode of your site

When your site has its own switch for dark mode, tell the map how to recognize it. Many sites, including those with Tailwind
CSS or the color mode module of Nuxt, put the class `dark` on the `<html>` element:

**Map Jr**

```js uses=map [Map Jr]
map.patch({colorScheme: 'auto', darkModeSelector: '.dark'});
```

**Vue**

```vue uses=MapJr [Vue]
<MapJr color-scheme="auto" dark-mode-selector=".dark" />
```

**React**

```jsx uses=MapJr [React]
<MapJr colorScheme="auto" darkModeSelector=".dark" />
```

`darkModeSelector` is a CSS selector. The scheme is dark while the selector matches the map or an element around it. When your
switch adds or removes the class, the scheme changes at once. For a site that uses an attribute, pass a selector such as
`[data-theme="dark"]`.

## Use a separate style for dark mode

A style that does not read `color-scheme` looks the same in both schemes. Many MapLibre styles are of this kind, and some
providers publish a second style for dark mode. Pass both styles, and the map uses the style for the current scheme:

**Map Jr**

```js uses=map [Map Jr]
map.patch({
  style: {
    light: 'https://styles.map-jr.org/1/openfreemap-positron.json',
    dark: 'https://styles.map-jr.org/1/openfreemap-dark.json',
  },
  colorScheme: 'auto',
});
```

**Vue**

```vue uses=MapJr [Vue]
<MapJr
  :map-style="{
    light: 'https://styles.map-jr.org/1/openfreemap-positron.json',
    dark: 'https://styles.map-jr.org/1/openfreemap-dark.json',
  }"
  color-scheme="auto"
/>
```

**React**

```jsx uses=MapJr [React]
<MapJr
  mapStyle={{
    light: 'https://styles.map-jr.org/1/openfreemap-positron.json',
    dark: 'https://styles.map-jr.org/1/openfreemap-dark.json',
  }}
  colorScheme="auto"
/>
```

The map has to load the other style when the scheme changes, so the change takes a moment longer than with one style.

## Example: a map with a button for dark mode

The map starts with the mode of the device. Click the button in the corner to switch the map to the other mode. The text below
the map shows the current value of `colorScheme`, which you can store for the next visit.

With the MapLibre compat entry, the button is below the map. It sets the global state `color-scheme`, and there is no
text with the value.

<!-- example:color-scheme:start -->
**Map Jr**

```js [Map Jr]
// Needs <div id="map" style="height: 500px"></div> on the page.
import {createMap} from '@map-jr/map-jr-gl';
import {navigation, colorScheme} from '@map-jr/map-jr-gl/controls';

const container = document.getElementById('map');
const readout = document.createElement('p');
container.after(readout);
readout.textContent = 'Scheme: auto';

const map = createMap(container, {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.0065, 40.7085], zoom: 13},
  controls: [navigation(), colorScheme()],
  attribution: {compact: true},
  colorScheme: 'auto',
  onColorSchemeChange: scheme => {
    readout.textContent = `Scheme: ${scheme}`;
  },
});
```

**MapLibre**

```js [MapLibre]
// Needs <div id="map" style="height: 500px"></div> on the page.
import {Map, NavigationControl} from '@map-jr/map-jr-gl/maplibre-compat';

const map = new Map({
  container: 'map',
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [-74.0065, 40.7085],
  zoom: 13,
  attributionControl: {compact: true},
});
map.addControl(new NavigationControl());

const dark = window.matchMedia('(prefers-color-scheme: dark)');
let scheme = dark.matches ? 'dark' : 'light';
const button = document.createElement('button');
map.getContainer().after(button);
const apply = () => {
  map.setGlobalStateProperty('color-scheme', scheme);
  button.textContent = scheme === 'dark' ? 'Light map' : 'Dark map';
};
button.addEventListener('click', () => {
  scheme = scheme === 'dark' ? 'light' : 'dark';
  apply();
});
map.on('load', apply);
```

**Vue**

```vue [Vue]
<script setup>
// The map fills its parent element, so give the parent a height.
import {ref} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';
import {navigation, colorScheme} from '@map-jr/map-jr-gl/controls';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const controls = [navigation(), colorScheme()];
const scheme = ref('auto');
</script>

<template>
  <MapJr
    :map-style="style"
    :initial-view="{center: [-74.0065, 40.7085], zoom: 13}"
    :controls="controls"
    :attribution="{compact: true}"
    v-model:color-scheme="scheme"
  />
  <p>Scheme: {{ scheme }}</p>
</template>
```

**Nuxt**

```vue [Nuxt]
<script setup>
// A page of a Nuxt app whose nuxt.config.ts has modules:
// ['@map-jr/map-jr-gl/nuxt']. The map fills its parent element, so give the
// parent a height.

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const controls = [navigationControl(), colorSchemeControl()];
const scheme = ref('auto');
</script>

<template>
  <MapJr
    :map-style="style"
    :initial-view="{center: [-74.0065, 40.7085], zoom: 13}"
    :controls="controls"
    :attribution="{compact: true}"
    v-model:color-scheme="scheme"
  />
  <p>Scheme: {{ scheme }}</p>
</template>
```

**React**

```jsx [React]
// The map fills its parent element, so give the parent a height.
import {useState} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';
import {navigation, colorScheme} from '@map-jr/map-jr-gl/controls';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const controls = [navigation(), colorScheme()];

export default function SchemeMap() {
  const [scheme, setScheme] = useState('auto');
  return (
    <>
      <MapJr
        mapStyle={style}
        initialView={{center: [-74.0065, 40.7085], zoom: 13}}
        controls={controls}
        attribution={{compact: true}}
        colorScheme={scheme}
        onColorSchemeChange={setScheme}
      />
      <p>Scheme: {scheme}</p>
    </>
  );
}
```

**Svelte**

```svelte [Svelte]
<script>
  import {mapJr} from '@map-jr/map-jr-gl/svelte';
  import {navigation, colorScheme} from '@map-jr/map-jr-gl/controls';

  let scheme = $state('auto');
  const description = $derived({
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    initialView: {center: [-74.0065, 40.7085], zoom: 13},
    controls: [navigation(), colorScheme()],
    attribution: {compact: true},
    colorScheme: scheme,
    onColorSchemeChange: value => (scheme = value),
  });
</script>

<div use:mapJr={{description}} style="height: 500px"></div>
<p>Scheme: {scheme}</p>
```

**`<map-jr>`**

```html [<map-jr>]
<!doctype html>
<meta charset="utf-8" />
<title>A map that follows the color scheme</title>
<map-jr
  id="map"
  map-style="https://styles.map-jr.org/1/elevation-zero.json"
  center="-74.0065,40.7085"
  zoom="13"
  color-scheme="auto"
  style="height: 500px"
></map-jr>
<p id="readout">Scheme: auto</p>
<script type="module">
  import '@map-jr/map-jr-gl/element';
  import {navigation, colorScheme} from '@map-jr/map-jr-gl/controls';

  const map = document.getElementById('map');
  const readout = document.getElementById('readout');
  map.controls = [navigation(), colorScheme()];
  map.attribution = {compact: true};

  map.addEventListener('map-colorschemechange', event => {
    map.colorScheme = event.detail;
    readout.textContent = `Scheme: ${event.detail}`;
  });
</script>
```
<!-- example:color-scheme:end -->

## See also

- [Switch between map styles](../recipes/styles.md), to let people choose a style from pictures
- [Controls](controls.md), to change the look of the buttons
- [`style`](../reference/description.md#style) and
  [`colorScheme`](../reference/description.md#colorscheme-and-oncolorschemechange), for every option
