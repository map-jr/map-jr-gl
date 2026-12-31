# Differences from MapLibre GL JS

The MapLibre compat entry uses the same API as MapLibre GL JS 6.23 and reads the same styles. A few methods return a
promise or need another option, and some details of the map look different. See
[Move from MapLibre GL JS](from-maplibre.md) for the steps.

## Query features

`queryRenderedFeatures` and `querySourceFeatures` return a promise, so write `await` before each call. See
[Wait for the results of queries](from-maplibre.md#wait-for-the-results-of-queries) for an example.

A feature of a GeoJSON source is in the result once. MapLibre GL JS returns the feature once for each tile that it
touches.

## Respond to a click on a layer

The listener of a layer runs after the listener of the map. Your listener of the map may depend on the other one,
through `event.defaultPrevented` or a shared variable. In that case, replace both with one listener that queries the
features.

MapLibre GL JS:

```js uses=map
const panel = document.querySelector('#panel');
let onStation = false;

map.on('click', 'stations', () => {
  onStation = true;
});
map.on('click', () => {
  panel.hidden = !onStation;
  onStation = false;
});
```

Map Jr. GL:

```js uses=map
const panel = document.querySelector('#panel');

map.on('click', async event => {
  const stations = await map.queryRenderedFeatures(event.point, {
    layers: ['stations'],
  });
  panel.hidden = stations.length === 0;
});
```

## Wait for an image or a style

`addImage`, `updateImage` and `setStyle` return a promise instead of the map, so you cannot chain another method after
them.

MapLibre GL JS:

```js uses=map
const image = await map.loadImage('/pin.png');

map.addImage('pin', image.data).addLayer({
  id: 'stations',
  type: 'symbol',
  source: 'stations',
  layout: {'icon-image': 'pin'},
});
```

Map Jr. GL:

```js uses=map
const image = await map.loadImage('/pin.png');

await map.addImage('pin', image.data);
map.addLayer({
  id: 'stations',
  type: 'symbol',
  source: 'stations',
  layout: {'icon-image': 'pin'},
});
```

Write `await` before `setStyle` when the next lines add sources or layers. Otherwise, the new style removes them. Code
that adds them in a listener of `style.load` stays as it is.

```js uses=map
await map.setStyle('https://tiles.openfreemap.org/styles/dark');
map.addSource('stops', {type: 'geojson', data: '/stops.geojson'});
```

`addImage` replaces an image or a sprite icon that has the same name. MapLibre GL JS keeps the old one and fires an
`error` event.

Unlike in MapLibre GL JS, `removeImage` and `updateImage` do not change a sprite icon. To replace the icon, call
`addImage` with its name. To hide it, pass a transparent image.

## Reset global state

A value that you set with `setGlobalStateProperty` stays when you change to a style that has another `state`. MapLibre
GL JS replaces the value with the default of the new style. To use that default, set the value to `null` before you call
`setStyle`:

```js uses=map
map.setGlobalStateProperty('language', null);
```

## Set the zoom of a map with `maxBounds`

When the `maxBounds` box is smaller than the view in width and height, `setZoom` and a `jumpTo` with a `zoom` center the
map on the box. MapLibre GL JS stays as near to your center as the box allows. To get that result, call `setCenter` with
your center afterwards.

## Save the map as an image

The option `preserveDrawingBuffer` has no effect. Call `toBlob`, which waits until the map is drawn and returns the
image.

MapLibre GL JS:

```js
import {Map} from 'maplibre-gl';

const map = new Map({
  container: 'map',
  style: 'https://tiles.openfreemap.org/styles/liberty',
  canvasContextAttributes: {preserveDrawingBuffer: true},
});
const link = document.querySelector('#download');

map.once('idle', () => {
  link.href = map.getCanvas().toDataURL('image/png');
});
```

Map Jr. GL:

```js
import {Map} from '@map-jr/map-jr-gl/maplibre-compat';

const map = new Map({
  container: 'map',
  style: 'https://tiles.openfreemap.org/styles/liberty',
});
const link = document.querySelector('#download');

const image = await map.toBlob();
link.href = URL.createObjectURL(image);
```

## Draw on the main thread

Map Jr. GL draws the map in a worker. Three features of MapLibre GL JS need a map that draws on the main thread:

- **Custom layers** draw with the WebGL context of the page. When you add the first one, a map that draws in a worker
  loads its tiles a second time.
- **`setTransformConstrain`** does not limit the camera of a map that draws in a worker.
- **`setTransformCameraUpdate`** changes the camera only at the end of a movement on a map that draws in a worker.

To use one of these features, set `renderer` to `'main'`:

```js
import {Map} from '@map-jr/map-jr-gl/maplibre-compat';

const map = new Map({
  container: 'map',
  style: 'https://tiles.openfreemap.org/styles/liberty',
  renderer: 'main',
});
```

`onAdd` of a [custom layer](../examples/three.md) runs after `addLayer` returns. Put the code that needs the WebGL context into `onAdd`.

## Show a message in a browser without WebGL2

In a browser without WebGL2, the constructor of `Map` does not throw, and the map shows a short message. To show your
own message, call `supported` before you create the map.

MapLibre GL JS:

```js
import {Map} from 'maplibre-gl';

try {
  new Map({
    container: 'map',
    style: 'https://tiles.openfreemap.org/styles/liberty',
  });
} catch {
  document.querySelector('#no-map').hidden = false;
}
```

Map Jr. GL:

```js
import {Map, supported} from '@map-jr/map-jr-gl/maplibre-compat';

if (supported()) {
  new Map({
    container: 'map',
    style: 'https://tiles.openfreemap.org/styles/liberty',
  });
} else {
  document.querySelector('#no-map').hidden = false;
}
```

## Replace calls and selectors

| MapLibre GL JS | Map Jr. GL |
|---|---|
| `setWorkerUrl(…)` | Remove the call. The map finds its worker file. |
| `addProtocol('pmtiles', …)` | Remove the call. A source URL that starts with `pmtiles://` works without a plugin. |
| `setRTLTextPlugin(…)` | Remove the call. Arabic and Hebrew labels need no plugin. |
| `addSourceType(…)` | Use a `geojson` source, or load the tiles with `addProtocol`. |
| `map.painter`, `map.style._layers` and other private members | Use a public method, such as `map.getLayer(id)`. |
| `event instanceof Event` | Read `event.type`. The events of the map are plain objects. |
| `.maplibregl-canvas-container` | Use `.maplibregl-canvas`. |
| `map.getCanvasContainer().style.cursor` | Use `map.getCanvas().style.cursor`. |
| `.maplibregl-control-container` | Remove it from the selector. The corners, such as `.maplibregl-ctrl-top-left`, are directly in `.maplibregl-map`. |
| `.maplibregl-popup-anchor-top` and the other anchors | Remove the rules that color the tip. The tip uses the background color of the popup. |

## Options with no effect

Remove these options of `Map`: `clickTolerance`, `fadeDuration`, `logoPosition`, `maplibreLogo`, `maxTileCacheSize`,
`pitchWithRotate: false`, `reduceMotion`, `trackResize`, and `canvasContextAttributes` except `antialias`. Also remove
`locationOccludedOpacity` of `Popup`.

These options have a replacement:

| MapLibre GL JS | Map Jr. GL |
|---|---|
| `localIdeographFontFamily` | [`fonts`](../reference/description.md#fonts) or `fontFamily` |
| An object as `dragPan` or `dragRotate` | `true` or `false` |
| A number as `terrainSkirtLength` | `'auto'` or `'none'` |
| `transformCameraUpdate` | `map.setTransformCameraUpdate(…)`, with `renderer: 'main'` |

With [`strict: true`](from-maplibre.md#find-the-calls-that-need-a-change), the map throws an error for most of these
options.

## What looks different on the map

- **Labels:** Arabic, Hebrew and Indic text uses a font of the browser or
  [your web font](../guide/images-and-fonts.md#choose-the-font-of-a-label), not the glyph files. So does text
  whose `text-font` starts with a generic family such as `system-ui`.
- **3D terrain:** Labels and icons are above all layers on the ground.
- **A new style:** The map keeps the last image until the tiles of the new style are ready.
- **A mistake in a style:** The map draws the other layers. MapLibre GL JS does not load the style.
- **Attribution:** The map shows the text and links of an attribution, without images or bold text.
- **Popups:** The Escape key closes a popup that has a close button and the keyboard focus.
- **Dashes and hillshade:** A line uses the first 16 values of `line-dasharray`. `line-gradient` does not change the dash
  size. A hillshade uses at most 8 lights.

## What Map Jr. GL adds

These features also work with the main API:

- [Contour lines](../guide/terrain.md#draw-contour-lines) and
  [stars around the globe](../guide/globe.md#show-the-stars-around-the-globe)
- [Icons from SVG](../guide/images-and-fonts.md) that take their colors from your data, and web fonts for labels
- [World maps in the Equal Earth projection](../examples/equal-earth.md)
- [PMTiles](../examples/pmtiles.md) without a plugin

You can also [show an image of the map](../guide/server-rendering.md) while the page loads.

Points that move smoothly, dark mode and the components for Vue, React and Svelte need the main API. See
[Move to the main API](compat-to-main-api.md).
