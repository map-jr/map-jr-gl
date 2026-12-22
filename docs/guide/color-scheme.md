# Styles and dark mode

A style decides what the map shows and in which colors: the roads, the buildings, the names and the land around them. You
can choose a ready-made style, and the map can change to dark colors together with your site.

## Choose a style

`style` is the URL of a style:

**Map Jr**

```js [Map Jr]
import {createMap} from '@map-jr/map-jr-gl';

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/openfreemap-positron.json',
  initialView: {center: [-74.0065, 40.7085], zoom: 13},
});
```

**MapLibre**

```js [MapLibre]
import {Map} from '@map-jr/map-jr-gl/maplibre-compat';

const map = new Map({
  container: 'map',
  style: 'https://styles.map-jr.org/1/openfreemap-positron.json',
  center: [-74.0065, 40.7085],
  zoom: 13,
});
```

**Vue**

```vue [Vue]
<script setup>
import {ref} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';

const style = ref('https://styles.map-jr.org/1/openfreemap-positron.json');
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
    'https://styles.map-jr.org/1/openfreemap-positron.json',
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

These styles are free to use, and they need no key:

| Style | Use it for |
|---|---|
| `elevation-zero.json` | A map for most sites. It has a light and a dark form. |
| `elevation.json` | The same map with hills and mountains in 3D. |
| `openfreemap-positron.json` | A light gray background that lets your data stand out. |
| `openfreemap-dark.json` | A dark background for your data. |
| `openfreemap-liberty.json` | A colorful street map. |

See [the styles page](https://map-jr.org/styles) to compare them on a map. Styles from other providers work too, if they
follow the [MapLibre style specification](https://maplibre.org/maplibre-style-spec/).

## Switch to another style

**Map Jr**

```js uses=map [Map Jr]
map.patch({style: 'https://styles.map-jr.org/1/openfreemap-liberty.json'});
```

**MapLibre**

```js uses=map [MapLibre]
map.setStyle('https://styles.map-jr.org/1/openfreemap-liberty.json');
```

**Vue**

```vue uses=style [Vue]
<script setup>
function showStreets() {
  style.value = 'https://styles.map-jr.org/1/openfreemap-liberty.json';
}
</script>
```

**React**

```jsx uses=setStyle [React]
function showStreets() {
  setStyle('https://styles.map-jr.org/1/openfreemap-liberty.json');
}
```

The map keeps its position. In the Map Jr, Vue and React code, the map also keeps your `data`, `layers` and `images`. In the
MapLibre code, the new style replaces the layers that you added, so add them again in the event `style.load`.

## Follow the dark mode of the device

With `colorScheme: 'auto'`, the map is dark when people use dark mode on their device. The controls and popups change
together with the map.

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

The colors of the map change only when the style has a dark form, as `elevation-zero.json` and `elevation.json` do. See
[Use a separate style for dark mode](#use-a-separate-style-for-dark-mode) to use other styles.

The MapLibre API has no option for this. Set the state `color-scheme` of the style from your own code instead:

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

`darkModeSelector` is a CSS selector. The map is dark while the selector matches the map or an element around it. When your
switch adds or removes the class, the map changes at once. For a site that uses an attribute, pass a selector such as
`[data-theme="dark"]`.

## Use a separate style for dark mode

Some providers publish one style for light mode and another for dark mode. Pass both, and the map uses the one that fits:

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

A style with a dark form changes its colors at once. With two separate styles, the map has to load the other style first,
so the change takes a moment.

## Choose dark colors for your own layers

A color that is easy to see on a light map can be hard to see on a dark map. An expression can choose the color by the mode:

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

This route is light red on a dark map, and dark red on a light map. The same expression works in a style that you write
yourself, for example for the color of the water.

## Example: a map with a button for dark mode

The map starts with the mode of the device. Click the button in the corner to switch the map to the other mode. The text below
the map shows the current value of `colorScheme`, which you can store for the next visit.

In the MapLibre code, the button is below the map. It sets the state `color-scheme` of the style, and there is no text with the
value.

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
