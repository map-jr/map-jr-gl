# Switch between map styles

A list of styles lets the user choose how the map looks. The button in the corner opens the list, which shows an image
of each style for the place that the map shows.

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

let label = entries[0].label,
  scheme = 'auto';
const show = () => {
  readout.textContent = `${label}, ${scheme}`;
};

const map = createMap(container, {
  style: elevation,
  colorScheme: 'auto',
  onColorSchemeChange: value => {
    scheme = value;
    show();
  },
  initialView: {center: [7.6586, 45.9763], zoom: 11.8, pitch: 72, bearing: 30},
  controls: [
    styles({
      entries,
      onStyleChange: chosen => {
        label = chosen.label;
        show();
      },
    }),
    navigation(),
  ],
  attribution: {compact: true},
});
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

// styles() is a control of createMap. This <select> has the same four choices.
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
  <div style="height: 400px">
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
  </div>
  <p>{{ entry.label }}, {{ scheme }}</p>
</template>
```

**Nuxt**

```vue [Nuxt]
<script setup>
// A page of a Nuxt app whose nuxt.config.ts has modules:
// ['@map-jr/map-jr-gl/nuxt'].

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
  <div style="height: 400px">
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
  </div>
  <p>{{ entry.label }}, {{ scheme }}</p>
</template>
```

**React**

```jsx [React]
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
      <div style={{height: 400}}>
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
      </div>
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

<div {@attach mapJr({description})} style="height: 500px"></div>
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

Each entry of `entries` is one choice in the list. `colorSchemes: true` shows the style in light and in dark colors. The
second entry uses the same style, and its `terrain` and `globalState` turn off the 3D mountains and the shading.

The list changes the style of the map. `onStyleChange` and `onColorSchemeChange` tell your code what the user chose, and
the example shows the choice below the map. In Vue and React, keep both values in the state of the component, because
the component passes them to the map again.

## Offer a separate style for dark mode

When the light and the dark version are two styles, give both URLs:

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

## See also

- [Styles and dark mode](../guide/color-scheme.md), to change the style from your own code
- [Map Jr. Styles](https://map-jr.org/styles), to find more styles
- [`styles()`](../reference/controls.md#styles), to find every option of the list
