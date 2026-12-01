# Switch between map styles

This example adds a control that lets the user choose between four pictures of the style Elevation: with and without
3D terrain, each in a light and a dark form. The map shows the Matterhorn at a pitch of 72 degrees.

<!-- example:styles:start -->
**Map Jr**

```js [Map Jr]
// The module script of a page that has <div id="map" style="height:
// 500px"></div>. A button of the map opens a list of four pictures: the style
// Elevation with and without 3D terrain, each in a light and a dark form. Below
// the map, a line of text names the choice.
import {createMap} from '@map-jr/map-jr-gl';
import {navigation, styles} from '@map-jr/map-jr-gl/controls';

const elevation = 'https://styles.map-jr.org/1/elevation.json';
// `colorSchemes` gives an entry a light and a dark picture. `terrain: null` and
// `relief: false` turn off the terrain, the hillshade and the labels of peaks
// of the style, so that the map loads no elevation tiles.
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
// The control sets the style, the terrain, the global state and `colorScheme`
// of a choice on the map. `onStyleChange` and `onColorSchemeChange` keep the
// choice, so that a later `map.update(describe())` does not set the first entry
// again.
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
// The module script of a page that has <div id="map" style="height:
// 500px"></div>. The compat entry has no control for styles, so a control of
// your own in the top left corner has a list of four choices: the style
// Elevation with and without 3D terrain, each in a light and a dark form. Below
// the map, a line of text names the choice.
import {Map, NavigationControl} from '@map-jr/map-jr-gl/maplibre-compat';

const choices = [
  {label: 'Elevation, light', terrain: true, scheme: 'light'},
  {label: 'Elevation, dark', terrain: true, scheme: 'dark'},
  {label: 'Elevation flat, light', terrain: false, scheme: 'light'},
  {label: 'Elevation flat, dark', terrain: false, scheme: 'dark'},
];
// The terrain of the style Elevation, which setTerrain sets again after a flat
// choice.
const terrain = {source: 'terrarium', exaggeration: 0.5};

// A control of MapLibre GL JS: an object with onAdd, which returns the element
// of the control, and onRemove.
class StylesControl {
  onAdd(map) {
    this.container = document.createElement('div');
    // The class maplibregl-ctrl lets the element take clicks. Its look is
    // yours.
    this.container.className = 'maplibregl-ctrl';
    const select = this.container.appendChild(document.createElement('select'));
    select.setAttribute('aria-label', 'Style');
    for (const [index, choice] of choices.entries())
      select.append(new Option(choice.label, index));
    select.addEventListener('change', () => {
      const choice = choices[select.value];
      // The compat entry does not set `color-scheme`, which the style reads as
      // global state.
      map.setGlobalStateProperty('color-scheme', choice.scheme);
      map.setTerrain(choice.terrain ? terrain : null);
      // `relief: false` also turns off the hillshade and the labels of peaks,
      // so that the map loads no elevation tiles.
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
// `colorSchemes` gives an entry a light and a dark picture. `terrain: null` and
// `relief: false` turn off the terrain, the hillshade and the labels of peaks
// of the style, so that the map loads no elevation tiles.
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

// The component passes `map-style`, `terrain` and `global-state` again at each
// change of another prop. `onStyleChange` keeps the chosen entry, and v-model
// writes the chosen scheme into `scheme`, so that the map keeps both.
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
// `colorSchemes` gives an entry a light and a dark picture. `terrain: null` and
// `relief: false` turn off the terrain, the hillshade and the labels of peaks
// of the style, so that the map loads no elevation tiles.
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

// The component passes `map-style`, `terrain` and `global-state` again at each
// change of another prop. `onStyleChange` keeps the chosen entry, and v-model
// writes the chosen scheme into `scheme`, so that the map keeps both.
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
// `colorSchemes` gives an entry a light and a dark picture. `terrain: null` and
// `relief: false` turn off the terrain, the hillshade and the labels of peaks
// of the style, so that the map loads no elevation tiles.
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
  // The component passes `mapStyle`, `terrain`, `globalState` and `colorScheme`
  // again at each render. `onStyleChange` and `onColorSchemeChange` keep the
  // choice, so that the map keeps it.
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
  // `colorSchemes` gives an entry a light and a dark picture. `terrain: null`
  // and `relief: false` turn off the terrain, the hillshade and the labels of
  // peaks of the style, so that the map loads no elevation tiles.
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

  // A change is a new description, which passes `style`, `terrain`,
  // `globalState` and `colorScheme` again. `onStyleChange` and
  // `onColorSchemeChange` keep the choice, so that the map keeps it.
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
<!--
  A button of the map opens a list
  of four pictures: the style
  Elevation with and without 3D
  terrain, each in a light and a
  dark form. Below the map, a line
  of text names the choice.
-->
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
  // `colorSchemes` gives an entry
  // a light and a dark picture.
  // `terrain: null` and `relief:
  // false` turn off the terrain,
  // the hillshade and the labels
  // of peaks of the style, so
  // that the map loads no
  // elevation tiles.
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
  // Store the choice on the
  // element. Otherwise the next
  // change of a property passes
  // the attributes map-style and
  // color-scheme again, and the
  // map shows the first entry
  // again.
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

## How it works

- The control [`styles()`](../reference/controls.md#styles) of `@map-jr/map-jr-gl/controls` is a button that opens a
  list of the `entries`, with a picture of each choice. A choice sets `style`, `terrain`, `globalState` and `colorScheme` with one
  [`patch`](../reference/map.md#patch), so the camera stays.
- `colorSchemes: true` on an entry says that its style reads the global state `color-scheme`, as the official styles
  of `https://styles.map-jr.org/1/` do. The list then shows the entry twice, with a light and with a dark picture.
  Without `colorSchemes`, an entry has one picture. The default is `false`.
- `terrain` and `globalState` on an entry set the terrain and the global state of the choice. `elevation.json` has a
  3D terrain of its own with an exaggeration of 0.5, and a global state `relief` with the default `true`, which draws
  the hillshade and the labels of peaks. The entry `Elevation` sets neither, so it shows the terrain and the relief
  of the style.
- The entry `Elevation flat` has `terrain: null`, which turns off the terrain of the style, and
  `globalState: {relief: false}`, which turns off the hillshade and the labels of peaks. With both, the map loads no
  elevation tiles, and it draws as the style Elevation · zero. When the user chooses `Elevation` again, the control
  sets `terrain` and `relief` back to what they were before the flat choice, so the entry needs no `relief: true`. An entry without `terrain` leaves `terrain` as it is, unless the entry before
  set it.
- The control calls `onStyleChange` with the chosen entry and `onColorSchemeChange` of the description with the chosen
  scheme, and the example keeps both. Each new description sets `style`, `terrain`, `globalState` and `colorScheme` again: a later
  [`update`](../reference/map.md#update) of the Map Jr example does, and the Vue and React components and the Svelte
  action pass them again when another prop changes. Without the kept choice, the next description sets the first
  entry and the scheme of the description again.
- The `<map-jr>` example stores the choice in the properties [`mapStyle`](../reference/element.md#mapjrelement),
  `terrain`, `globalState` and `colorScheme`, which override the attributes `map-style` and `color-scheme`. The event
  `map-colorschemechange` carries the chosen scheme.
- Because every entry has a light and a dark form, the control also does the work of
  [`colorScheme()`](../reference/controls.md#colorscheme), and the map needs only one of the two.

The compat entry `@map-jr/map-jr-gl/maplibre-compat` has no control for styles and does not set `color-scheme`. The
compat example adds a control of its own with a `<select>` of four choices. A choice calls `setGlobalStateProperty`
with `color-scheme` and with `relief`, and `setTerrain` with the terrain of the style or `null`.

## Variations

Each variation replaces `entries` of the Map Jr example, and `elevation` is the name in that example.

### Offer two styles as the light and the dark form of one entry

```js
const base = 'https://styles.map-jr.org/1/';
const entries = [
  {label: 'Elevation', style: elevation, colorSchemes: true},
  {
    label: 'Positron and Dark',
    style: {
      light: base + 'openfreemap-positron.json',
      dark: base + 'openfreemap-dark.json',
    },
  },
];
```

The entry `Positron and Dark` shows `light` in its light picture and `dark` in its dark picture. A choice of either
picture also sets `colorScheme`.

## See also

- [`styles()`](../reference/controls.md#styles) for the pictures, the `preview` option and entries that set
  `globalState`.
- [Let the user choose the style](../guide/controls.md#let-the-user-choose-the-style) in the guide to controls.
- [Use a light style and a dark style](../guide/color-scheme.md#use-a-light-style-and-a-dark-style).
