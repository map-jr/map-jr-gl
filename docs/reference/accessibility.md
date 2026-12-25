# Accessibility

The user can move the map with the keyboard, and the controls have names for screen readers. The map also follows the
settings of the system for less motion and more contrast. Your page adds what a screen reader cannot read from the map:
the places that the map draws.

## Describe the places on the page

A screen reader cannot read the labels and symbols that the map draws. Show the same places as text on the page, for
example in a list beside the map. See [the store finder](../guide/vue.md#example-a-store-finder) for a map with such a
list.

For a few places, use HTML markers with text in them, because a screen reader can read HTML elements. See
[Markers and popups](../guide/markers-and-popups.md) to add a marker.

An image from the server renderer needs a description too. Set `label` in [`RenderOptions`](server.md#renderoptions) to
what the map shows, such as "Map of the hotels in Bern".

## Move the map with the keyboard

The user moves the focus to the map with the Tab key. These keys then work:

| Key | What it does |
|---|---|
| Arrow keys | Move the map |
| `+` and `-` | Zoom |
| Shift with the left or right arrow key | Rotate the map |
| Shift with the up or down arrow key | Tilt the map |

The map shows an outline while it has the keyboard focus. Set the CSS property `--map-control-focus` to change the color
of the outline:

```css
#map {
  --map-control-focus: #b00020;
}
```

With the MapLibre compat entry, `map.keyboard.disable()` turns off the keys.

## Move a marker with the keyboard

The user can also move the focus to a draggable marker. An arrow key moves the marker by 1 pixel, and an arrow key with
Shift moves it by 10 pixels. The marker calls the same functions as for a drag with the mouse, so your code does not
change.

## Open a popup with the keyboard

With the MapLibre compat entry, the user opens the popup of a marker with Enter or the space bar. The focus moves to the
first link or button in the popup, and returns to the marker when the popup closes.

With the main API, put a `<button>` into the marker, and open the popup when the user clicks the button. Enter and the
space bar then work too.

## Change the names for screen readers

The map, the controls, the close button of a popup and the default marker have English names. Set `locale` to translate
them. A screen reader reads `Map.Title` as the name of the map, so set it to what your map shows:

**Map Jr**

```js [Map Jr]
import {createMap} from '@map-jr/map-jr-gl';

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [7.45, 46.95], zoom: 12},
  locale: {
    'Map.Title': 'Karte von Bern',
    'NavigationControl.ZoomIn': 'Vergrößern',
  },
});
```

**MapLibre**

```js [MapLibre]
import {Map} from '@map-jr/map-jr-gl/maplibre-compat';

const map = new Map({
  container: 'map',
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [7.45, 46.95],
  zoom: 12,
  locale: {
    'Map.Title': 'Karte von Bern',
    'NavigationControl.ZoomIn': 'Vergrößern',
  },
});
```

See [`locale`](description.md#locale) for every name.

## Less motion and more contrast

| Setting of the system | What the map does |
|---|---|
| Less motion (`prefers-reduced-motion`) | The camera jumps to a new view instead of moving there. |
| More contrast (`prefers-contrast`) | The controls have a black outline, and the attribution has an opaque background. |
| Forced colors (`forced-colors`) | The controls and popups use the colors of the system. |

With the MapLibre compat entry, set `essential: true` in the options of a camera move to animate it anyway.

## Make the labels larger

The labels grow when the user zooms the page in the browser. To offer larger labels as a setting of your page, set
[`scaleFactor`](description.md#scalefactor):

**Map Jr**

```js [Map Jr]
import {createMap} from '@map-jr/map-jr-gl';

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [7.45, 46.95], zoom: 12},
  scaleFactor: 1.5,
});
```

**MapLibre**

```js [MapLibre]
import {Map} from '@map-jr/map-jr-gl/maplibre-compat';

const map = new Map({
  container: 'map',
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [7.45, 46.95],
  zoom: 12,
});
map.setScaleFactor(1.5);
```

To change the size later, call `map.patch({scaleFactor: 1})`. With the MapLibre compat entry, call `setScaleFactor`
again.
