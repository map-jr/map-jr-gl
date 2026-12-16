# Controls

The functions of `@map-jr/map-jr-gl/controls` create the controls of a map: the zoom buttons and the compass, the
scale bar, the buttons for the full screen, the position of the user, terrain, the globe and the color scheme, and
the list of styles. Each function returns a `ControlSpec`: an item for [`controls`](description.md#controls) of the
description. Create a `ControlSpec` only with these functions, and use [`custom`](#custom) for a control of your own.
See [Controls](../guide/controls.md) for how to add, change and style them.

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

## The list of controls

The map shows the controls of the last description, and each item of `controls` is one control.

- **Identity.** Two items are the same control when they come from the same function with options that are equal
  as JSON. The order of the properties does not matter, so `scale({unit: 'imperial', maxWidth: 80})` and
  `scale({maxWidth: 80, unit: 'imperial'})` are the same control. `position` is one of the options.
- **A new list.** The map keeps a control that the new list has, also when the function is called again for each
  description. It removes a control that the new list does not have. A control whose options changed is a
  different control: the map removes the old one and adds the new one last in its corner. Functions in the options,
  such as `onStyleChange` of [`styles`](#styles), do not count for the identity: a kept control calls the function of
  the last description.
- **`custom`.** Two items of [`custom`](#custom) are the same control when they have the same `key`. A new
  `position` with the same `key` moves the control: the map calls its `onRemove`, then its `onAdd` again, and adds it
  last in the new corner. A control that is added again starts in its initial state, so a button that was turned
  on is off again. This is also true of a built-in control whose `position` changes.
- **A duplicate.** When the list has the same control twice, the map shows it once. For two items of
  [`custom`](#custom) with the same `key`, it shows the first. The development build warns once for each duplicate ([E1195](messages.md#e1195)).
- **Order.** When the map is created, the first control of a corner in the list is nearest to the corner. A control
  that a later description adds goes after the controls that the corner has.
- **Loading.** Each control except [`custom`](#custom) appears a moment after the map adds it. When the code of the
  controls does not load, the console shows the error [E160](messages.md#e160), and the map works without the
  control. Serve every file of `dist/` of the package from the folder of the file that the page imports.
- **Texts.** A change of [`locale`](description.md#locale) removes every control and adds it again with the new
  texts. See [The texts of the controls](#the-texts-of-the-controls).

The attribution is not a control of this list. See [`attribution`](description.md#attribution) to change it or to
turn it off.

## `position`

Every function accepts `position` with its other options: the corner of the map that the control is placed in.

```ts
type ControlPosition =
  | 'top-left'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-right';
```

The default is `'top-right'`, except for `scale()`, whose default is `'bottom-left'`.

## `navigation()`

Creates buttons to zoom in and out, and a compass that turns the map to the north.

```ts
navigation(options?: NavigationOptions): ControlSpec
```

A click on the compass sets the bearing to 0, and with `visualizePitch: true` also the pitch and the roll. A drag sideways on the
compass changes the bearing. With `visualizePitch: true`, the compass tilts with the pitch, and a drag up or down on
it changes the pitch. The zoom in button is
disabled at the largest zoom level of the map, and the zoom out button at the smallest.

While the camera follows a live point ([`follow`](description.md#follow-and-onfollowend)), the buttons and the compass
zoom and turn the map around the point and keep the follow.

The compass turns with the roll of the camera as well as with the bearing, as in MapLibre GL JS. With
`visualizeRoll: false`, it turns with the bearing only.

### `NavigationOptions`

<!-- ref:NavigationOptions:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `showZoom` | `boolean` | `true` | Whether the control shows the buttons to zoom in and out. |
| `showCompass` | `boolean` | `true` | Whether the control shows the compass. |
| `visualizePitch` | `boolean` | `false` | Whether the compass shows and changes the pitch as well as the bearing. |
| `visualizeRoll` | `boolean` | `true` | Whether the compass turns with the roll of the camera as well as with the bearing. |
<!-- ref:NavigationOptions:end -->

## `scale()`

Creates a scale bar. The bar shows a distance of 1, 2, 3 or 5 times a power of ten, and its length on the screen
is that distance at the scale of the map.

```ts
scale(options?: ScaleOptions): ControlSpec
```

The bar shows meters and kilometers with `unit: 'metric'`, feet and miles with `'imperial'`, and nautical miles with
`'nautical'`.

### `ScaleOptions`

<!-- ref:ScaleOptions:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `maxWidth` | `number` | `100` | The largest width of the scale bar, in CSS pixels. |
| `unit` | `'metric' \| 'imperial' \| 'nautical'` | `'metric'` | The unit of the distances that the scale bar shows. |
<!-- ref:ScaleOptions:end -->

## `fullscreen()`

Creates a button that shows the map on the full screen, and a second click leaves it.

```ts
fullscreen(options?: {
  position?: ControlPosition;
}): ControlSpec
```

Where the browser has no Fullscreen API, as Safari on iPhone, the container of the map receives the class
`map-jr-pseudo-fullscreen` and fills the window. A second click removes the class.

## `geolocate()`

Creates a button that moves the map to the position of the user.

```ts
geolocate(options?: GeolocateOptions): ControlSpec
```

When the browser returns a position, the map moves to it. With `zoom`, the map zooms in to that level, and a map that is
zoomed in further keeps its zoom. Without `zoom`, which has no default value, the map fits the circle of the accuracy of
the position (`coords.accuracy`) to a zoom of at most 15, so a position with an accuracy of 50 m gives zoom 15 and one
of 2000 m gives a lower zoom, about 13.

The map fires these events of [`MapEvents`](events.md#mapevents), which `map.listen` receives:

| Event | Fields |
|---|---|
| `geolocate` | `coords`: the `GeolocationCoordinates` of the browser. |
| `error` | `error`: an `Error` with the message of the browser, for example when the user denies the request. |

For a position outside of [`maxBounds`](description.md#maxbounds), the map does not move and fires no event.

With `trackUserLocation: true`, a click turns tracking on, and the map moves to the position and locks on it. The map
draws the position as a point of a [`live`](description.md#live) source, in the canvas and not as page elements, so
the image of `toBlob` has it:

- The dot is blue, 15 px wide, with a white ring. It is gray while the browser reports an error.
- The accuracy circle has a radius of `coords.accuracy` in meters, and it lies flat on the map.
- Each new position glides from the last one in 1 second.

While tracking is locked, the center of the camera follows the dot, as [`follow`](description.md#follow-and-onfollowend)
does, and the map stays idle. The first position moves the camera with `zoom` or the fit of the accuracy circle, and
later positions move only the center, so the lock keeps the zoom of that first move. Zoom, bearing and pitch stay free.

A drag, a camera move by `moveTo` and any other move of the center end the lock. The button then shows the state
"background", and the dot glides to each new position while the camera stays. A click locks on the position again,
and the next click turns tracking off and removes the dot. With `showUserLocation: false`, the map draws neither the
dot nor the circle, and the camera still follows the position.

A pinch near the dot keeps the lock and zooms around the dot, as a pinch near the point of
[`follow`](description.md#follow-and-onfollowend) does.

The control adds the source `map-jr-geolocate` and the circle layers `map-jr-geolocate-accuracy`,
`map-jr-geolocate-shadow` and `map-jr-geolocate-dot` on top of the layers of the style while tracking is on, and adds
them again after a new style. A layer of `layers` that the map adds later is drawn above them.

The camera follows one live point at a time. When the lock takes the camera from a `follow` of the description, the map
calls `onFollowEnd` of the description. When a `follow` of the description takes the camera from the lock, the button
leaves the state "active" and shows "background".

### `GeolocateOptions`

<!-- ref:GeolocateOptions:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `zoom` | `number` | | The zoom level that the map moves to when it finds the position. |
| `positionOptions` | `PositionOptions` | | The options that the control passes to `navigator.geolocation`. |
| `trackUserLocation` | `boolean` | `false` | Whether the button turns tracking of the position on and off, instead of moving the map once. |
| `showUserLocation` | `boolean` | `true` | Whether the map draws a dot at the position of the user and a circle of its accuracy while it tracks the position. |
<!-- ref:GeolocateOptions:end -->

## `terrain()`

Creates a button that turns 3D terrain on and off.

```ts
terrain(options: TerrainOptions): ControlSpec
```

A click sets [`terrain`](description.md#terrain) of the description with [`patch`](map.md#patch): to
`{source, exaggeration}` when the map shows no terrain, and to `null` when it shows terrain. The control then calls
`onTerrainChange` with the new value. A click does not load the style again.

An application that passes its description again, as a component of Vue, React or Svelte does, keeps the value in
`onTerrainChange` and passes it as `terrain`. Otherwise its next description replaces the terrain of the click: a
description without `terrain` gives the terrain of the style. The label of the button follows `terrain` of the
description.

```js
import {createMap} from '@map-jr/map-jr-gl';
import {navigation, terrain} from '@map-jr/map-jr-gl/controls';

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation.json',
  initialView: {center: [10.9, 47.3], zoom: 11, pitch: 60},
  controls: [navigation(), terrain({source: 'terrarium', exaggeration: 1.5})],
});
```

### `TerrainOptions`

<!-- ref:TerrainOptions:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `source` **required** | `string` | | The id of the `raster-dem` source of the style that provides the heights. |
| `exaggeration` | `number` | `1` | The factor by which the heights of the terrain are multiplied. |
| `onTerrainChange` | `(terrain: TerrainSpecification \| null) => void` | | Called with the new value of `terrain` of the description after a click has set it: `{source, exaggeration}` or `null`. |
<!-- ref:TerrainOptions:end -->

## `globe()`

Creates a button that switches the projection between `globe` and `mercator`.

```ts
globe(options?: {position?: ControlPosition}): ControlSpec
```

While the projection is `globe`, the button has the class `map-jr-ctrl-globe-enabled` and `aria-pressed="true"`. The
description keeps its [`projection`](description.md#projection), and no callback reports the click. A later
description whose `projection` differs from that of the description before it overrides the click.

## `colorScheme()`

Creates a button that switches the map between the light and the dark color scheme.

```ts
colorScheme(options?: {
  position?: ControlPosition;
}): ControlSpec
```

The button shows a sun while the map is light and a moon while it is dark, also with `'auto'`. A click sets [`colorScheme`](description.md#colorscheme-and-oncolorschemechange)
of the description and calls `onColorSchemeChange` with the new value. When `colorScheme` is `'auto'`, a click sets
the scheme opposite to that of the system, and the next click sets `'auto'` again. With
`'light'`, `'dark'` or no value, a click switches between `'light'` and `'dark'`. See
[Light and dark maps](../guide/color-scheme.md#let-the-user-switch-the-scheme) for an example.

With [`darkModeSelector`](description.md#darkmodeselector), the scheme that the selector gives takes the place of the
scheme of the system. The control changes the map only, and it does not change the class of the page.

## `styles()`

Creates a button that opens a list of styles. Each entry shows a square picture of its style with its label below
it, and a choice sets the style of the map. Until a picture is drawn, and when the style of an entry fails to load, the entry shows a generic placeholder image. A new picture fades in over the old one, except with `prefers-reduced-motion`.

```ts
styles(options: {
  entries: StyleEntry[];
  preview?: StylesPreview;
  onStyleChange?: (entry: StyleEntry) => void;
  position?: ControlPosition;
}): ControlSpec
```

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
| `preview` | `StylesPreview` | How the pictures are drawn. |
| `onStyleChange` | `(entry: StyleEntry) => void` | Called with the entry after a choice has set `style`. |

### `StylesPreview`

| Name | Type | Description |
|---|---|---|
| `center`, `zoom` | `Position`, `number` | The center and the zoom of the pictures, both together. Without them, the pictures show the area of the shorter side of the map around its center: see "What the pictures show" below. |
| `style` | `(style: StyleSpecification, entry: StyleEntry) => StyleSpecification \| void` | Changes the style of a picture only. It gets a copy of the style of the entry with absolute URLs, and changes it in place or returns another style. The map keeps the style of the entry. |
| `firstView` | `boolean` | Applies the overrides of `metadata["map-jr:first-view"]` of each layer to the pictures, before `style`: `hidden`, `filter`, `minzoom`, `maxzoom`, `paint` and `layout`. Default `true`. |

The pictures request their styles and tiles with the protocols of [`addProtocol`](exports.md#addprotocol) and the
`transformRequest` of the description. The picture of a `{light, dark}` entry uses `light` for the button "Light"
and `dark` for the button "Dark".

When a picture fails, its entry shows the placeholder and stays usable, the control warns once for that entry, and
the next picture starts. A picture fails when:

- the style URL answers with an HTTP error, or its answer is not a style;
- the style URL does not answer in 20 seconds;
- `preview.style` throws, or returns a value that is not a style object with `version`, `sources` and `layers`;
- the map of the picture reports an error before the style has loaded.

A picture that takes more than 20 seconds to draw ends with no warning, and its entry shows the placeholder.

A `preview` with `center` and no `zoom`, or `zoom` and no `center`, warns, and the pictures show the view of the map.

In the official styles, the overrides hide most labels, the buildings and most roads at zoom 14, and the dark style
draws as an almost even dark area. The overrides also make the pictures faster to draw. With `firstView: false`, the
pictures show the full style.

This example hides the labels and the icons of the pictures:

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

### `StyleEntry`

| Name | Type | Description |
|---|---|---|
| `label` **required** | `string` | The text of the entry. |
| `style` **required** | the type of [`style`](description.md#style) | The style that the entry sets: a URL, a style object or `{light, dark}`. |
| `terrain` | the type of [`terrain`](description.md#terrain) | The terrain that the entry sets. `null` turns off the terrain of the style. Without it, a choice leaves `terrain` as it is, unless the entry before set it. |
| `globalState` | `Record<string, unknown>` | Values of global state that the entry sets, by name, for example `{relief: false}`. |
| `colorSchemes` | `boolean` | `true` when the style reads the global state `color-scheme`, as the official styles of `https://styles.map-jr.org/1/` do. The entry then has a light and a dark form. Default `false`. |

With `terrain` and `globalState`, one style gives several entries. These entries use one style of elevation:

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

A choice sets `style`, `terrain` and `globalState` of the description together with one [`patch`](map.md#patch), so
the camera and the other fields of the description stay. The control then calls `onStyleChange` once with the entry.

- **What the entry before set.** A choice gives the `terrain` and the names of `globalState` that the entry chosen
  before set the values that the application had before that choice. A name that the application did not set is
  removed, so the map uses the default of the style. Other names of `globalState` stay.
- **The current entry.** The entry that the description shows is marked with `aria-pressed="true"`: its `style` is
  the same value as `style` of the description, or equal to it as JSON, and so are its `terrain` and each value of
  its `globalState`. When several entries match, the entry that sets the most fields is current, and of two that set
  as many, the entry of the last choice. A choice of the current entry closes the list and calls nothing.
- **A change by the application.** When the application later sets `terrain` or `globalState` with `update` or
  `patch`, its values apply, and the marked entry follows the description. Once the description no longer shows
  the entry of the last choice, a new choice keeps the values of the application.

An application that passes `style` itself, as a component of Vue, React or Svelte does, keeps the new value in
`onStyleChange`, and also `terrain` and `globalState` when an entry sets them. Otherwise its next description sets
the old style again. A new `onStyleChange` function in a later description replaces the earlier one, and the map
keeps the control.

The pictures are 80 × 80 CSS pixels. Small maps that are hidden from the page draw them one after the other. They
start when the map is first idle, or at the first click on the button if that comes earlier. The list opens with the
labels at once and shows each picture when it is ready.

The picture of an entry shows its `terrain`, and its `globalState` over the `globalState` of the application.

- **What the pictures show.** Without `preview`, a picture has the center, the bearing and the pitch of the map. Its
  zoom is the zoom of the map minus log2 of the shorter side of the map divided by the side of a picture, and not below
  the `minZoom` of the map. A picture therefore shows the square of the shorter side at the center of the map, with
  labels at their usual size.
- **A new view.** Without `preview`, the pictures follow the view of the map. They are drawn again when the map has
  been idle for 2 seconds on a new view, in a page that is visible, and when the list opens on a new view. A view is
  new when its center moved by a quarter of a picture, its zoom by half a level, or its bearing or pitch by 10 degrees.
- **Drawing again.** The old pictures stay until the new ones replace them. The drawing stops after the current
  picture when the map moves, or when the list closes if the opening started it. It starts again at the next idle or
  the next opening.
- **Removal.** Removing the control, or the map, removes the hidden map at once.
- **Place.** The controls of a corner stack in the order of `controls`. Write `styles()` first to put its button at
  the top of a top corner, as the examples do.
- **Layout.** The list opens toward the middle of the map. Its entries form one column that scrolls when it is taller
  than the map. When the map has room for fewer than three entries in its height and has more room across, the
  entries form one row that scrolls instead.
- **Keys and closing.** The arrow keys move between the entries. Escape, a choice, a click on the button, a click
  outside the control or focus that leaves the control closes the list. Escape, a choice and a click on the button
  return the focus to the button.

The control uses the variables `--map-control-background`, `--map-control-radius` and `--map-control-focus` of
[Change the look of the controls](../guide/controls.md#change-the-look-of-the-controls). The control works only in
`controls` of a map of `createMap`; the compat entry does not have it.

### An entry with a light and a dark form

An entry has two forms when its `style` is `{light, dark}`, or when it has `colorSchemes: true`. The list then shows
two entries one after the other, one drawn with `colorScheme: 'light'` and one with `colorScheme: 'dark'`. Both show
the label of the entry, and a sun or a moon on the picture marks the form. Their accessible names add the form, for
example "Paper, Dark", with the texts `StylesControl.Light` and `StylesControl.Dark` of `locale`.

`colorSchemes` is a field of each entry (the objects of `entries`), and not an option of `styles()`. An entry has no
field `colorScheme`. The development build warns about such a field ([E2867](messages.md#e2867)).

A choice of a picture sets `style`, `terrain`, `globalState` and `colorScheme` of the description with one `patch`,
calls `onStyleChange` when the entry changed, and calls `onColorSchemeChange` of the description when the scheme changed. A choice of the other
form of the current entry changes only the scheme, and keeps the terrain and the global state of the entry. The picture of the current style and the current scheme is marked
with `aria-pressed="true"`.

The scheme of a choice follows the rule of [`colorScheme()`](#colorscheme):

- When the description has `colorScheme: 'auto'`, or has had it while the control was on the map, a choice of the
  form whose scheme is the scheme of the system (or of [`darkModeSelector`](description.md#darkmodeselector)) keeps or sets `'auto'`. A choice of the other form sets `'light'` or
  `'dark'`. For example, with `'auto'` and the system in dark, the dark form keeps `'auto'`, the light form sets
  `'light'`, and the dark form then sets `'auto'` again.
- When the description has never had `'auto'`, a choice sets `'light'` or `'dark'`, never `'auto'`.

`onColorSchemeChange` is called only when `colorScheme` changes.

When every entry of the list has two forms, the control does the work of [`colorScheme()`](#colorscheme), and a map
needs only one of the two. With both on the map, each shows the scheme that the other one sets.

```js
import {createMap} from '@map-jr/map-jr-gl';
import {styles} from '@map-jr/map-jr-gl/controls';

const base = 'https://styles.map-jr.org/1/';
const map = createMap('map', {
  style: base + 'elevation.json',
  initialView: {center: [8.33, 47.03], zoom: 11},
  controls: [
    styles({
      entries: [
        {
          label: 'Elevation',
          style: base + 'elevation.json',
          colorSchemes: true,
        },
        {
          label: 'Elevation zero',
          style: base + 'elevation-zero.json',
          colorSchemes: true,
        },
        {
          label: 'Positron and Dark',
          style: {
            light: base + 'openfreemap-positron.json',
            dark: base + 'openfreemap-dark.json',
          },
        },
      ],
    }),
  ],
});
```

## `custom()`

Creates a control from an element of your page, or from a control written for MapLibre GL JS.

```ts
custom(options: {
  key: string;
  position?: ControlPosition;
  element: HTMLElement;
}): ControlSpec
custom(options: {
  key: string;
  position?: ControlPosition;
  onAdd(map: Map): HTMLElement;
  onRemove(map: Map): void;
}): ControlSpec
```

| Name | Type | Description |
|---|---|---|
| `key` **required** | `string` | The identity of the control: the map keeps the control while the list has an item with this `key`. |
| `element` | `HTMLElement` | The element that the map places in the corner. |
| `onAdd` | `(map) => HTMLElement` | Called when the map adds the control, and returns the element to place. |
| `onRemove` | `(map) => void` | Called when the map removes the control. |

Pass `element`, or `onAdd` with `onRemove`. When both are passed, the map uses `element`.

- The element shows at once. It does not wait for the code of the other controls.
- The map adds the class `map-jr-ctrl` to `element`, and an element without it receives no clicks. An assignment to
  `className` removes the class: add your own classes with `classList.add`.
- The map keeps the element that it received first for a `key`. To show another element, pass it with a new `key`.
- `onAdd` receives an internal map object (`Map`), and not the object that `createMap` returns. Its
  methods `on`, `off`, `getContainer`, `getCanvas`, `project`, `unproject`, `getZoom`, `getCenter` and `getBearing`
  work as in MapLibre GL JS. Another method can be missing or differ from MapLibre GL JS. To move the map from such a
  control, call the methods of the map that `createMap` returns, as the example below does.

The button of this example calls [`map.moveTo`](../guide/view-and-camera.md) on a click, after `createMap` has returned.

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

## The texts of the controls

[`locale`](description.md#locale) of the description sets the texts of the controls, the attribution, the popup,
the marker and the hint of `cooperativeGestures` by these keys. A key that is
not set keeps the English text.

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
| `StylesControl.Light` | `Light` (the light form of an entry; its label is the label of the entry, a comma and this text) |
| `StylesControl.Dark` | `Dark` |
| `AttributionControl.ToggleAttribution` | `Toggle map data credits` (the label) and `Map data credits` (the title) |
| `Popup.Close` | `Close popup` |
| `Marker.Title` | `Map marker` |
| `Map.Title` | `Map` |
| `CooperativeGesturesHandler.WindowsHelpText` | `Use Ctrl + scroll to zoom the map` |
| `CooperativeGesturesHandler.MacHelpText` | `Use ⌘ + scroll to zoom the map` |
| `CooperativeGesturesHandler.MobileHelpText` | `Use two fingers to move the map` |

`ColorSchemeControl.Light`, `ColorSchemeControl.Dark` and the keys of `StylesControl` are keys of this library. The other keys are those of the
option `locale` of MapLibre GL JS.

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

- [Controls](../guide/controls.md) for the look of the controls and a control of your own in Vue and React.
- [`controls`](description.md#controls) and [`locale`](description.md#locale) in the reference of the description.
- [MapLibre differences](maplibre-differences.md) for the controls of the compat entry.
