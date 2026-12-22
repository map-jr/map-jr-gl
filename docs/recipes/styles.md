# Switch between map styles

The button in the corner opens a list with a picture of each style. The list offers the style Elevation with 3D mountains and
without 3D mountains, each in light and in dark colors. Click a picture to change the map.

The MapLibre code has a `<select>` with the same four choices, because `styles()` is not part of the MapLibre API.

<!-- example:styles:start -->
**Map Jr**

```js [Map Jr]
// Needs <div id="map" style="height: 500px"></div> on the page.
import {createMap} from '@map-jr/map-jr-gl';
import {navigation, styles} from '@map-jr/map-jr-gl/controls';

const elevation = 'https://styles.map-jr.org/1/elevation.json';
const entries = [
  {label: 'Elevation', style: elevation, colorSchemes: true},
  {
    label: 'Elevation flat',
    style: elevation,
    terrain: null,
    globalState: {relief: false},
    colorSchemes: true,
  },
];

const container = document.getElementById('map');
const readout = document.createElement('p');
container.after(readout);

let entry = entries[0],
  scheme = 'auto';
const show = () => {
  readout.textContent = `${entry.label}, ${scheme}`;
};
const controls = [
  styles({
    entries,
    onStyleChange: chosen => {
      entry = chosen;
      show();
    },
  }),
  navigation(),
];
const describe = () => ({
  style: entry.style,
  terrain: entry.terrain,
  globalState: entry.globalState,
  colorScheme: scheme,
  onColorSchemeChange: value => {
    scheme = value;
    show();
  },
  initialView: {center: [7.6586, 45.9763], zoom: 11.8, pitch: 72, bearing: 30},
  controls,
  attribution: {compact: true},
});
const map = createMap(container, describe());
show();
```

**MapLibre**

```js [MapLibre]
// Needs <div id="map" style="height: 500px"></div> on the page.
import {Map, NavigationControl} from '@map-jr/map-jr-gl/maplibre-compat';

const choices = [
  {label: 'Elevation, light', terrain: true, scheme: 'light'},
  {label: 'Elevation, dark', terrain: true, scheme: 'dark'},
  {label: 'Elevation flat, light', terrain: false, scheme: 'light'},
  {label: 'Elevation flat, dark', terrain: false, scheme: 'dark'},
];
const terrain = {source: 'terrarium', exaggeration: 0.5};

class StylesControl {
  onAdd(map) {
    this.container = document.createElement('div');
    this.container.className = 'maplibregl-ctrl';
    const select = this.container.appendChild(document.createElement('select'));
    select.setAttribute('aria-label', 'Style');
    for (const [index, choice] of choices.entries())
      select.append(new Option(choice.label, index));
    select.addEventListener('change', () => {
      const choice = choices[select.value];
      map.setGlobalStateProperty('color-scheme', choice.scheme);
      map.setTerrain(choice.terrain ? terrain : null);
      map.setGlobalStateProperty('relief', choice.terrain);
      readout.textContent = choice.label;
    });
    return this.container;
  }
  onRemove() {
    this.container.remove();
  }
}

const map = new Map({
  container: 'map',
  style: 'https://styles.map-jr.org/1/elevation.json',
  center: [7.6586, 45.9763],
  zoom: 11.8,
  pitch: 72,
  bearing: 30,
  attributionControl: {compact: true},
});
map.addControl(new NavigationControl());
map.addControl(new StylesControl(), 'top-left');

const readout = document.createElement('p');
map.getContainer().after(readout);
readout.textContent = choices[0].label;
```

**Vue**

```vue [Vue]
<script setup>
// The map fills its parent element, so give the parent a height.
import {ref, shallowRef} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';
import {navigation, styles} from '@map-jr/map-jr-gl/controls';

const elevation = 'https://styles.map-jr.org/1/elevation.json';
const entries = [
  {label: 'Elevation', style: elevation, colorSchemes: true},
  {
    label: 'Elevation flat',
    style: elevation,
    terrain: null,
    globalState: {relief: false},
    colorSchemes: true,
  },
];

const entry = shallowRef(entries[0]);
const scheme = ref('auto');
const controls = [
  styles({
    entries,
    onStyleChange: chosen => {
      entry.value = chosen;
    },
  }),
  navigation(),
];
</script>

<template>
  <MapJr
    :map-style="entry.style"
    :terrain="entry.terrain"
    :global-state="entry.globalState"
    v-model:color-scheme="scheme"
    :initial-view="{
      center: [7.6586, 45.9763],
      zoom: 11.8,
      pitch: 72,
      bearing: 30,
    }"
    :controls="controls"
    :attribution="{compact: true}"
  />
  <p>{{ entry.label }}, {{ scheme }}</p>
</template>
```

**Nuxt**

```vue [Nuxt]
<script setup>
// A page of a Nuxt app whose nuxt.config.ts has modules:
// ['@map-jr/map-jr-gl/nuxt']. The map fills its parent element, so give the
// parent a height.

const elevation = 'https://styles.map-jr.org/1/elevation.json';
const entries = [
  {label: 'Elevation', style: elevation, colorSchemes: true},
  {
    label: 'Elevation flat',
    style: elevation,
    terrain: null,
    globalState: {relief: false},
    colorSchemes: true,
  },
];

const entry = shallowRef(entries[0]);
const scheme = ref('auto');
const controls = [
  stylesControl({
    entries,
    onStyleChange: chosen => {
      entry.value = chosen;
    },
  }),
  navigationControl(),
];
</script>

<template>
  <MapJr
    :map-style="entry.style"
    :terrain="entry.terrain"
    :global-state="entry.globalState"
    v-model:color-scheme="scheme"
    :initial-view="{
      center: [7.6586, 45.9763],
      zoom: 11.8,
      pitch: 72,
      bearing: 30,
    }"
    :controls="controls"
    :attribution="{compact: true}"
  />
  <p>{{ entry.label }}, {{ scheme }}</p>
</template>
```

**React**

```jsx [React]
// The map fills its parent element, so give the parent a height.
import {useMemo, useState} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';
import {navigation, styles} from '@map-jr/map-jr-gl/controls';

const elevation = 'https://styles.map-jr.org/1/elevation.json';
const entries = [
  {label: 'Elevation', style: elevation, colorSchemes: true},
  {
    label: 'Elevation flat',
    style: elevation,
    terrain: null,
    globalState: {relief: false},
    colorSchemes: true,
  },
];
const initialView = {
  center: [7.6586, 45.9763],
  zoom: 11.8,
  pitch: 72,
  bearing: 30,
};

export default function StyleSwitcher() {
  const [entry, setEntry] = useState(entries[0]);
  const [scheme, setScheme] = useState('auto');
  const controls = useMemo(
    () => [styles({entries, onStyleChange: setEntry}), navigation()],
    [],
  );

  return (
    <>
      <MapJr
        mapStyle={entry.style}
        terrain={entry.terrain}
        globalState={entry.globalState}
        colorScheme={scheme}
        onColorSchemeChange={setScheme}
        initialView={initialView}
        controls={controls}
        attribution={{compact: true}}
      />
      <p>
        {entry.label}, {scheme}
      </p>
    </>
  );
}
```

**Svelte**

```svelte [Svelte]
<script>
  import {mapJr} from '@map-jr/map-jr-gl/svelte';
  import {navigation, styles} from '@map-jr/map-jr-gl/controls';

  const elevation = 'https://styles.map-jr.org/1/elevation.json';
  const entries = [
    {label: 'Elevation', style: elevation, colorSchemes: true},
    {
      label: 'Elevation flat',
      style: elevation,
      terrain: null,
      globalState: {relief: false},
      colorSchemes: true,
    },
  ];

  let entry = $state.raw(entries[0]);
  let scheme = $state('auto');
  const controls = [
    styles({entries, onStyleChange: chosen => (entry = chosen)}),
    navigation(),
  ];
  const description = $derived({
    style: entry.style,
    terrain: entry.terrain,
    globalState: entry.globalState,
    colorScheme: scheme,
    onColorSchemeChange: value => (scheme = value),
    initialView: {
      center: [7.6586, 45.9763],
      zoom: 11.8,
      pitch: 72,
      bearing: 30,
    },
    controls,
    attribution: {compact: true},
  });
</script>

<div use:mapJr={{description}} style="height: 500px"></div>
<p>{entry.label}, {scheme}</p>
```

**`<map-jr>`**

```html [<map-jr>]
<!doctype html>
<meta charset="utf-8" />
<title>Switch between styles</title>
<map-jr
  id="map"
  map-style="https://styles.map-jr.org/1/elevation.json"
  center="7.6586,45.9763"
  zoom="11.8"
  pitch="72"
  bearing="30"
  color-scheme="auto"
  attribution-compact
  style="height: 500px"
></map-jr>
<p id="readout">Elevation, auto</p>
<script type="module">
  import '@map-jr/map-jr-gl/element';
  import {navigation, styles} from '@map-jr/map-jr-gl/controls';

  const elevation = 'https://styles.map-jr.org/1/elevation.json';
  const entries = [
    {label: 'Elevation', style: elevation, colorSchemes: true},
    {
      label: 'Elevation flat',
      style: elevation,
      terrain: null,
      globalState: {relief: false},
      colorSchemes: true,
    },
  ];

  const map = document.getElementById('map');
  const readout = document.getElementById('readout');
  let label = entries[0].label;
  const show = () => {
    readout.textContent = `${label}, ${map.colorScheme ?? 'auto'}`;
  };
  map.controls = [
    styles({
      entries,
      onStyleChange: entry => {
        map.mapStyle = entry.style;
        map.terrain = entry.terrain;
        map.globalState = entry.globalState;
        label = entry.label;
        show();
      },
    }),
    navigation(),
  ];
  map.addEventListener('map-colorschemechange', event => {
    map.colorScheme = event.detail;
    show();
  });
</script>
```
<!-- example:styles:end -->

These points are about the code with `styles()`:

- `entries` are the choices in the list. `colorSchemes: true` adds a light and a dark picture for a style that has both forms.
- An entry can also change `terrain` and `globalState`. `Elevation flat` uses them to turn off the 3D mountains and the
  shading of the hills.
- `onStyleChange` receives the entry that people chose. Store its values and pass them to the map with every later change, so
  that the map keeps the chosen style.
- `onColorSchemeChange` receives the choice of light or dark, which you store too. In Vue, `v-model:color-scheme` does this. The
  element `<map-jr>` sends the event `map-colorschemechange`.


## Variations

### Offer a separate style for dark mode

```js
const entries = [
  {
    label: 'Streets',
    style: {
      light: 'https://styles.map-jr.org/1/openfreemap-positron.json',
      dark: 'https://styles.map-jr.org/1/openfreemap-dark.json',
    },
  },
];
```

The list shows a light and a dark picture for this entry, with one style in each picture.

## See also

- [`styles()`](../reference/controls.md#styles), to choose the place that the pictures show
- [Styles and dark mode](../guide/color-scheme.md), to change the style from your own code
