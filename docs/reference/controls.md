# Controls

The functions of `@map-jr/map-jr-gl/controls` create the buttons and the scale bar of a map. Pass their results in
[`controls`](description.md#controls). See [Controls](../guide/controls.md) to add, style and change them.

```js
import {createMap} from '@map-jr/map-jr-gl';
import {navigation, scale, fullscreen} from '@map-jr/map-jr-gl/controls';

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.0065, 40.7085], zoom: 13},
  controls: [
    navigation(),
    scale({position: 'bottom-left'}),
    fullscreen({position: 'top-left'}),
  ],
});
```

With the MapLibre compat entry, use the classes of MapLibre GL JS instead, such as `NavigationControl`, and add them
with `map.addControl`.

## `position`

Every control accepts `position`, the corner of the map to show it in: `'top-left'`, `'top-right'`, `'bottom-left'` or
`'bottom-right'`. The default is `'top-right'`, and `'bottom-left'` for `scale()`. The first control in the list is
nearest to the corner.

## `navigation()`

Adds buttons to zoom in and out, and a compass. A click on the compass turns the map back to north, and a drag on the
compass rotates the map.

<!-- ref:NavigationOptions:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `showZoom` | `boolean` | `true` | Whether the control shows the buttons to zoom in and out. |
| `showCompass` | `boolean` | `true` | Whether the control shows the compass. |
| `visualizePitch` | `boolean` | `false` | Whether the compass shows and changes the pitch as well as the bearing. |
| `visualizeRoll` | `boolean` | `true` | Whether the compass turns with the roll of the camera as well as with the bearing. |
<!-- ref:NavigationOptions:end -->

## `scale()`

Adds a scale bar for reading distances on the map.

<!-- ref:ScaleOptions:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `maxWidth` | `number` | `100` | The largest width of the scale bar, in CSS pixels. |
| `unit` | `'metric' \| 'imperial' \| 'nautical'` | `'metric'` | The unit of the distances that the scale bar shows. |
<!-- ref:ScaleOptions:end -->

## `fullscreen()`

Adds a button that shows the map on the full screen. A second click returns to the page. On an iPhone, the map fills the
browser window instead.

## `geolocate()`

Adds a button that moves the map to the position of the device. The browser asks for permission first.

<!-- ref:GeolocateOptions:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `zoom` | `number` | | The zoom level that the map moves to when it finds the position. |
| `positionOptions` | `PositionOptions` | | The options that the control passes to `navigator.geolocation`. |
| `trackUserLocation` | `boolean` | `false` | Whether the button turns tracking of the position on and off, instead of moving the map once. |
| `showUserLocation` | `boolean` | `true` | Whether the map draws a dot at the position of the user and a circle of its accuracy while it tracks the position. |
<!-- ref:GeolocateOptions:end -->

Without `zoom`, the map zooms to fit the accuracy of the position, and not closer than zoom 15.

With `trackUserLocation: true`, the map shows the position as a blue dot and follows it. When the user drags the map,
the map stops following, and the dot keeps moving. A click on the button follows the position again.

The map fires `geolocate` for each position. When the user denies the permission, `onError` of the description receives
an error whose `cause` has the `code` 1:

```js
import {createMap} from '@map-jr/map-jr-gl';
import {geolocate} from '@map-jr/map-jr-gl/controls';

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.0065, 40.7085], zoom: 13},
  controls: [geolocate({trackUserLocation: true})],
  onError: error => console.log(error.message),
});

map.listen('geolocate', event => {
  console.log(event.coords.latitude, event.coords.longitude);
});
```

## `terrain()`

Adds a button that turns 3D terrain on and off. The style needs a source of the type `raster-dem`. See
[Show 3D terrain](../guide/terrain.md) for a complete map.

<!-- ref:TerrainOptions:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `source` **required** | `string` | | The id of the `raster-dem` source of the style that provides the heights. |
| `exaggeration` | `number` | `1` | The factor by which the heights of the terrain are multiplied. |
| `onTerrainChange` | `(terrain: TerrainSpecification \| null) => void` | | Called with the new value of `terrain` of the description after a click has set it: `{source, exaggeration}` or `null`. |
<!-- ref:TerrainOptions:end -->

In Vue, React and Svelte, keep the value of `onTerrainChange` in your state and pass it as `terrain`. The next render
otherwise replaces the choice of the user.

## `globe()`

Adds a button that switches between a globe and a flat map. The button changes the map and not the `projection` of your
description.

To keep the projection in the state of your app, listen to the event `projectiontransition`:

**Vue**

```vue [Vue]
<script setup>
import {ref} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';
import {globe} from '@map-jr/map-jr-gl/controls';

const projection = ref({type: 'globe'});
</script>

<template>
  <div style="height: 400px">
    <MapJr
      map-style="https://styles.map-jr.org/1/elevation-zero.json"
      :initial-view="{center: [10, 30], zoom: 1.5}"
      :projection="projection"
      :controls="[globe()]"
      @projectiontransition="projection = {type: $event.newProjection}"
    />
  </div>
  <p>Projection: {{ projection.type }}</p>
</template>
```

**React**

```jsx [React]
import {useState} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';
import {globe} from '@map-jr/map-jr-gl/controls';

export default function App() {
  const [projection, setProjection] = useState({type: 'globe'});
  return (
    <>
      <div style={{height: 400}}>
        <MapJr
          mapStyle="https://styles.map-jr.org/1/elevation-zero.json"
          initialView={{center: [10, 30], zoom: 1.5}}
          projection={projection}
          controls={[globe()]}
          onProjectiontransition={event =>
            setProjection({type: event.newProjection})
          }
        />
      </div>
      <p>Projection: {projection.type}</p>
    </>
  );
}
```

## `colorScheme()`

Adds a button that switches between a light and a dark map. A click calls
[`onColorSchemeChange`](description.md#colorscheme-and-oncolorschemechange) with the new value.

With `colorScheme: 'auto'`, the first click chooses the scheme that the system does not use, and the second click
returns to `'auto'`. The button changes the map and not the colors of your page. If your page has its own button for
dark mode, see [Follow the dark mode of your site](../guide/color-scheme.md#follow-the-dark-mode-of-your-site).

## `styles()`

Adds a button that opens a list of styles. Each entry of the list shows a small image of the map in that style. See
[Switch between map styles](../examples/styles.md) for a complete map.

```js
import {createMap} from '@map-jr/map-jr-gl';
import {navigation, styles} from '@map-jr/map-jr-gl/controls';

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [8.33, 47.03], zoom: 11},
  controls: [
    styles({
      entries: [
        {
          label: 'Elevation',
          style: 'https://styles.map-jr.org/1/elevation-zero.json',
        },
        {
          label: 'Positron',
          style: 'https://styles.map-jr.org/1/openfreemap-positron.json',
        },
        {
          label: 'Dark',
          style: 'https://styles.map-jr.org/1/openfreemap-dark.json',
        },
      ],
      onStyleChange: entry => console.log('The map shows', entry.label),
    }),
    navigation(),
  ],
});
```

### `StylesOptions`

| Name | Type | Description |
|---|---|---|
| `entries` **required** | `StyleEntry[]` | The entries of the list, in their order. |
| `preview` | `StylesPreview` | How the images are drawn. |
| `onStyleChange` | `(entry: StyleEntry) => void` | Called with the entry that the user chooses. |

In Vue, React and Svelte, keep `entry.style` in your state and pass it as the style. The next render otherwise replaces
the choice of the user. Do the same with `terrain` and `globalState` when an entry sets them.

### `StyleEntry`

| Name | Type | Description |
|---|---|---|
| `label` **required** | `string` | The text of the entry. |
| `style` **required** | the type of [`style`](description.md#style) | The style: a URL, a style object or `{light, dark}`. |
| `terrain` | the type of [`terrain`](description.md#terrain) | The terrain of the entry. `null` turns off the terrain of the style. |
| `globalState` | `Record<string, unknown>` | Values for the [global state](description.md#globalstate) of the style, such as `{relief: false}`. |
| `colorSchemes` | `boolean` | Shows the entry twice, once in light and once in dark colors. Set it for a style that has both, such as the [Map Jr. Styles](https://map-jr.org/styles). Default `false`. |

One style can have several entries with different settings:

```js
import {createMap} from '@map-jr/map-jr-gl';
import {styles} from '@map-jr/map-jr-gl/controls';

const elevation = 'https://styles.map-jr.org/1/elevation.json';
const map = createMap('map', {
  style: elevation,
  initialView: {center: [8.33, 47.03], zoom: 11},
  controls: [
    styles({
      entries: [
        {label: 'Elevation', style: elevation},
        {label: 'Elevation flat', style: elevation, terrain: null},
        {
          label: 'Radar',
          style: 'https://styles.map-jr.org/1/elevation-radar.json',
          globalState: {relief: false},
        },
      ],
    }),
  ],
});
```

An entry with `colorSchemes: true` or with a `{light, dark}` style appears twice in the list, and the choice also sets
the color scheme of the map. The list then does the work of `colorScheme()`, so the map does not need both controls.

### `StylesPreview`

| Name | Type | Description |
|---|---|---|
| `center`, `zoom` | `Position`, `number` | The place that the images show. Set both. The default is the center of the map. |
| `style` | `(style: StyleSpecification, entry: StyleEntry) => StyleSpecification \| void` | Changes the style of the images, and not the style of the map. |
| `firstView` | `boolean` | Uses the simpler drawing that a style can have for its [first view](server.md#firstview), which is faster. Default `true`. |

This example removes the labels from the images:

```js
import {createMap} from '@map-jr/map-jr-gl';
import {styles} from '@map-jr/map-jr-gl/controls';

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/openfreemap-positron.json',
  controls: [
    styles({
      entries: [
        {
          label: 'Positron',
          style: 'https://styles.map-jr.org/1/openfreemap-positron.json',
        },
        {
          label: 'Dark',
          style: 'https://styles.map-jr.org/1/openfreemap-dark.json',
        },
      ],
      preview: {
        style: style => {
          style.layers = style.layers.filter(layer => layer.type !== 'symbol');
        },
      },
    }),
  ],
});
```

## `custom()`

Adds an element of your page as a control, or a control written for MapLibre GL JS.

| Name | Type | Description |
|---|---|---|
| `key` **required** | `string` | A name for the control. The map keeps the control as long as the list has this `key`. |
| `element` | `HTMLElement` | The element to show. |
| `onAdd` | `(map) => HTMLElement` | Called when the map adds the control. Returns the element to show. |
| `onRemove` | `(map) => void` | Called when the map removes the control. |

Pass `element` for an element of your own, and `onAdd` with `onRemove` for a control written for MapLibre GL JS. To show
another element later, pass it with a new `key`.

```js
import {createMap} from '@map-jr/map-jr-gl';
import {custom} from '@map-jr/map-jr-gl/controls';

const button = document.createElement('button');
button.textContent = 'Reset view';
button.addEventListener('click', () =>
  map.moveTo({center: [-74.0065, 40.7085], zoom: 13, duration: 500}),
);

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.0065, 40.7085], zoom: 13},
  controls: [
    custom({key: 'reset-view', position: 'top-left', element: button}),
  ],
});
```

For a control written for MapLibre GL JS, call its methods `onAdd` and `onRemove`:

```js
import {createMap} from '@map-jr/map-jr-gl';
import {custom} from '@map-jr/map-jr-gl/controls';
import {ZoomLabel} from './zoom-label.js';

const label = new ZoomLabel();
const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.0065, 40.7085], zoom: 13},
  controls: [
    custom({
      key: 'zoom-label',
      onAdd: map => label.onAdd(map),
      onRemove: map => label.onRemove(map),
    }),
  ],
});
```

The map adds the class `map-jr-ctrl` to the element. Add your own classes with `classList.add`, because an assignment to
`className` removes that class, and the element then receives no clicks.

## The texts of the controls

Set [`locale`](description.md#locale) to change or translate these texts:

| Key | English text |
|---|---|
| `NavigationControl.ZoomIn` | `Zoom in` |
| `NavigationControl.ZoomOut` | `Zoom out` |
| `NavigationControl.ResetBearing` | `Reset bearing to north` |
| `ScaleControl.Meters` | `m` |
| `ScaleControl.Kilometers` | `km` |
| `ScaleControl.Feet` | `ft` |
| `ScaleControl.Miles` | `mi` |
| `ScaleControl.NauticalMiles` | `nm` |
| `FullscreenControl.Enter` | `Enter fullscreen` |
| `FullscreenControl.Exit` | `Exit fullscreen` |
| `GeolocateControl.FindMyLocation` | `Find my location` |
| `GeolocateControl.LocationNotAvailable` | `Location not available` |
| `TerrainControl.Enable` | `Enable terrain` |
| `TerrainControl.Disable` | `Disable terrain` |
| `GlobeControl.Enable` | `Enable globe` |
| `GlobeControl.Disable` | `Disable globe` |
| `ColorSchemeControl.Light` | `Use light colors` |
| `ColorSchemeControl.Dark` | `Use dark colors` |
| `StylesControl.Open` | `Choose a style` |
| `StylesControl.Light` | `Light` |
| `StylesControl.Dark` | `Dark` |
| `AttributionControl.ToggleAttribution` | `Toggle map data credits` (the label) and `Map data credits` (the title) |
| `Popup.Close` | `Close popup` |
| `Marker.Title` | `Map marker` |
| `Map.Title` | `Map` |
| `Map.Unavailable` | `This browser cannot show the map.` |
| `CooperativeGesturesHandler.WindowsHelpText` | `Use Ctrl + scroll to zoom the map` |
| `CooperativeGesturesHandler.MacHelpText` | `Use ⌘ + scroll to zoom the map` |
| `CooperativeGesturesHandler.MobileHelpText` | `Use two fingers to move the map` |

```js
import {createMap} from '@map-jr/map-jr-gl';
import {navigation, scale} from '@map-jr/map-jr-gl/controls';

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [2.3522, 48.8566], zoom: 12},
  controls: [navigation(), scale()],
  locale: {
    'NavigationControl.ZoomIn': 'Zoom avant',
    'NavigationControl.ZoomOut': 'Zoom arrière',
  },
});
```

## See also

- [Controls](../guide/controls.md), to style the controls and to create one in Vue or React
- [Accessibility](accessibility.md), for the keyboard and screen readers
