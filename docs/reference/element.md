# HTML element

`<map-jr>` is a map that you write in HTML. It is for pages without a framework, for the markup of a CMS, and for
frameworks that support custom elements. See [Quick start](../guide/getting-started.md) for your first map.

```html
<!doctype html>
<meta charset="utf-8" />
<script
  type="module"
  src="https://unpkg.com/@map-jr/map-jr-gl@0.18.0/dist/element.js"
></script>

<map-jr
  map-style="https://styles.map-jr.org/1/elevation-zero.json"
  center="-74.0065,40.7085"
  zoom="13.6"
  style="height: 400px"
></map-jr>
```

## Define the element

In an app with a bundler, import the entry once:

```js
import '@map-jr/map-jr-gl/element';
```

On a page without a bundler, add an import map before the first module script. Then code that imports from
`@map-jr/map-jr-gl`, such as the examples, also runs there:

```html
<script type="importmap">
  {
    "imports": {
      "@map-jr/map-jr-gl":
        "https://unpkg.com/@map-jr/map-jr-gl@0.18.0/dist/map-jr-gl.js",
      "@map-jr/map-jr-gl/element":
        "https://unpkg.com/@map-jr/map-jr-gl@0.18.0/dist/element.js",
      "@map-jr/map-jr-gl/controls":
        "https://unpkg.com/@map-jr/map-jr-gl@0.18.0/dist/controls.js"
    }
  }
</script>
```

While you develop, load `element.dev.js` instead of `element.js` to see warnings about mistakes in the console.

If a template engine writes your page, put a script that contains `{{color}}` into a file of its own, because the engine
replaces the braces.

The element is the container of the map, so set a height for it. Your CSS also applies to the controls and popups,
because the element has no shadow root.

## Attributes

Use attributes for simple values. Write the name of a [description](description.md) field with hyphens: `min-zoom` sets
`minZoom`.

| Attribute | Field of the description | Value |
|---|---|---|
| `map-style` | `style` | The URL of a style. |
| `center` | `initialView.center` | The longitude and the latitude: `center="13.4,52.52"`. |
| `zoom`, `bearing`, `pitch` | `initialView` | A number. |
| `min-zoom`, `max-zoom`, `max-pitch`, `center-elevation`, `scale-factor`, `pixel-ratio` | `minZoom` and so on | A number. |
| `padding` | `padding` | The space on each side, in CSS pixels. |
| `color-scheme` | `colorScheme` | `light`, `dark` or `auto`. |
| `dark-mode-selector` | `darkModeSelector` | A CSS selector for dark mode, such as `.dark`. |
| `projection` | `projection.type` | The name of a projection, such as `globe`. |
| `interactive-layers` | `interactiveLayers` | The ids of layers, with a space between them. Write `stops:draggable` to let the user drag the features of the layer `stops`. |
| `hash` | `hash` | No value, or the name of the parameter in the URL: `hash="map"`. |
| `cursor`, `font-family`, `renderer` | `cursor`, `fontFamily`, `renderer` | A string. |
| `nonce` | `nonce` | The nonce of your [Content Security Policy](loading.md#content-security-policy). |

### Attributes that turn a setting on or off

| Attribute | What it does |
|---|---|
| `hover-state`, `cooperative-gestures`, `antialias` | Turns on `hoverState`, `cooperativeGestures` or `antialias`. |
| `no-interactive`, `no-attribution`, `no-loading-grid`, `no-render-world-copies` | Turns off `interactive`, `attribution`, `loadingGrid` or `renderWorldCopies`. |
| `attribution-compact` | Shows the attribution as a small button. |
| `start-on-visible` | Starts the map when the user scrolls to it. |

### Change an attribute

A change of `center`, `zoom`, `bearing` or `pitch` moves the map. The attributes do not change when the user moves the
map: listen to `map-viewchange` to read the new view.

To turn off an attribute such as `hover-state`, remove it. As with every boolean attribute in HTML,
`hover-state="false"` turns it on.

## `MapJrElement`

Use properties for the fields with an object, a list or a function. A property overrides the attribute of the same
field.

- **Data and layers:** `mapStyle` (the field `style`), `data`, `sources`, `layers`, `images`, `sprite`, `fonts` and
  `globalState`.
- **View and movement:** `initialView`, `view`, `maxBounds`, `animations`, `follow` and `transition`.
- **Look and controls:** `terrain`, `sky`, `light`, `controls`, `plugins` and `locale`.
- **The object form of an attribute:** `padding`, `projection`, `interactive` and `attribution`.
- **Requests:** `transformRequest`.

See [The description](description.md) for each field.

```js
import '@map-jr/map-jr-gl/element';
import {navigation} from '@map-jr/map-jr-gl/controls';

const el = document.createElement('map-jr');
el.style.height = '400px';
el.mapStyle = 'https://styles.map-jr.org/1/elevation-zero.json';
el.initialView = {center: [-74.0065, 40.7085], zoom: 13.6};
el.controls = [navigation()];
el.data = {
  offices: {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: {},
        geometry: {type: 'Point', coordinates: [-74.0065, 40.7085]},
      },
    ],
  },
};
el.layers = [
  {
    id: 'offices',
    type: 'circle',
    source: 'offices',
    paint: {'circle-radius': 8, 'circle-color': '#d6453d'},
  },
];
document.body.append(el);
```

To change the data or the layers later, set a new object or list. A change inside the old object has no effect.

Set `attribution`, `hash`, `renderer`, `fontFamily` and `antialias` before the import of the element. A later change has no
effect.

The element also has these properties:

<!-- ref:MapJrElement:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `mapStyle` | [`MapDescription`](description.md#mapdescription)`['style']` | | The `style` of the description: the URL of a style, a style object, or `{light, dark}`. |
| `startOnVisible` | `boolean` | `false` | Whether the map starts when the element comes into the viewport, not when it is in the page. |
| `map` (read only) | [`MapInstance`](map.md#mapinstance)` \| null` | | The map (`MapInstance`), from the microtask after the element is in the page with a style until it is removed, or else `null`. |
| `state` (read only) | [`MapInstance`](map.md#mapinstance)`['state'] \| null` | | The state of the map as a store (`map.state`), or `null` while there is no map. |
<!-- ref:MapJrElement:end -->

## Events

| Event | `detail` |
|---|---|
| `map-ready` | The [map](map.md), when the element has created it. |
| `map-load` | The map, when the style and the first tiles have loaded. |
| `map-idle` | `null`, when the camera is still and nothing loads. |
| `map-click` | `{point, lngLat, features}`, with the features of `interactive-layers`. |
| `map-hover` | `{point, lngLat, features}`, when the pointer moves over the features of `interactive-layers`. `features` is empty when the pointer leaves them. |
| `map-featuredrag` | [`FeatureDrag`](description.md#onfeaturedrag), while the user drags a feature. |
| `map-viewchange` | The [view](state.md#view), after each change. |
| `map-colorschemechange` | The new `colorScheme`, after a click on the control `colorScheme()`. |
| `map-followend` | `null`, when the map stops following a point. Set `follow` to `null`. |
| `map-error` | An `Error`. Call `event.preventDefault()` to keep it out of the console. |
| `map-` and the name of another event | The object of [the event](events.md#mapevents), such as `map-moveend`. |

```html
<map-jr
  id="map"
  map-style="https://styles.map-jr.org/1/elevation-zero.json"
  center="-74.0065,40.7085"
  zoom="15"
  interactive-layers="poi_z14 poi_z15 poi_z16"
  style="height: 400px"
></map-jr>
<p id="where"></p>
<script type="module">
  import 'https://unpkg.com/@map-jr/map-jr-gl@0.18.0/dist/element.js';

  const el = document.getElementById('map');
  const where = document.getElementById('where');
  el.addEventListener('map-click', event => {
    where.textContent =
      event.detail.features[0]?.properties.name ?? 'No place here';
  });
  el.addEventListener('map-moveend', () =>
    console.log(el.state.get().view.zoom),
  );
</script>
```

`map-ready` and `map-load` come once. If your script can run later, read `element.map` first.

## Markers and popups

Put `<map-jr-marker>` and `<map-jr-popup>` into the element to show HTML at a position. A marker without content is a
pin. A popup inside a marker opens when the user clicks the marker, and another popup is open from the start:

```html
<map-jr
  map-style="https://styles.map-jr.org/1/elevation-zero.json"
  center="-74.0065,40.7085"
  zoom="14"
  style="height: 400px"
>
  <map-jr-marker lng-lat="-74.0065,40.7085">
    <map-jr-popup>Our office</map-jr-popup>
  </map-jr-marker>
  <map-jr-marker lng-lat="-74.0134,40.7052" anchor="bottom">
    <strong>Station</strong>
  </map-jr-marker>
  <p slot="fallback">Our office is at 1 Example Street.</p>
</map-jr>
```

Both elements must be direct children of `<map-jr>`, or the popup a child of a marker. A child with `slot="fallback"` shows
only when the browser cannot draw the map. Other content stays visible over the map if you give it `position: absolute`.

Add this CSS to your page, so that the content does not show before the script has loaded:

```css
map-jr-marker:not(:defined),
map-jr-popup:not(:defined) {
  display: none;
}
```

To style the box of a popup, write CSS for `map-jr-popup::part(content)`. To style a marker, write CSS for its content.

See [Markers and popups](../guide/markers-and-popups.md) to show many markers.

## Attributes and events of markers and popups

| Attribute | Element | Value |
|---|---|---|
| `lng-lat` | both | The longitude and the latitude. A popup in a marker takes the position of the marker. |
| `anchor` | both | The part of the element at the position, such as `bottom` or `top-left`. |
| `offset` | both | The distance to the right and down in pixels: `offset="0,-10"`. |
| `color` | marker | The color of the pin. |
| `draggable` | marker | Lets the user drag the marker, or move it with the arrow keys. |
| `occluded-opacity` | marker | The opacity from 0 to 1 behind terrain or the globe. The default is 0.2. |
| `open` | popup | Whether the popup is open. |
| `no-close-button` | popup | Hides the button that closes the popup. |
| `close-on-click` | popup | Closes the popup when the user clicks the map. |

The property `lngLat` is the current position. The property `open` opens and closes a popup.

A marker fires `marker-dragstart`, `marker-drag` and `marker-dragend` with `[lng, lat]` as `detail`. A popup fires
`popup-close` when the user closes it.

## See also

- [Server rendering](../guide/server-rendering.md), to show the first view before the script runs
- [`renderElement`](server.md#renderelement), for the markup of `<map-jr>` from a server
