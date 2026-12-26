# Move to the main API

With the main API, you describe the whole map in one object: its style, view, data, layers and controls. To change the
map, you pass the part that changed. Your code does not wait for the `load` event, and it does not track which sources
and layers exist.

Map Jr. uses the same description in Vue, React, Svelte and HTML. In each step, the code under "Before" uses the API of
MapLibre GL JS.

## Create the map

Pass the container as the first argument, and move the position of the camera into `initialView`. Add your data and
layers to the description instead of adding them after `load`.

Before:

```js
import {Map} from '@map-jr/map-jr-gl/maplibre-compat';

const map = new Map({
  container: 'map',
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [-74.0065, 40.7085],
  zoom: 13,
});
map.on('load', () => {
  map.addSource('stations', {
    type: 'geojson',
    data: {type: 'Point', coordinates: [-74.0065, 40.7085]},
  });
  map.addLayer({
    id: 'stations',
    type: 'circle',
    source: 'stations',
    paint: {'circle-radius': 8, 'circle-color': '#d6453d'},
  });
});
```

After:

```js
import {createMap} from '@map-jr/map-jr-gl';

const stationLayer = {
  id: 'stations',
  type: 'circle',
  source: 'stations',
  paint: {'circle-radius': 8, 'circle-color': '#d6453d'},
};

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.0065, 40.7085], zoom: 13},
  data: {
    stations: {type: 'Point', coordinates: [-74.0065, 40.7085]},
  },
  layers: [stationLayer],
});
```

Each key of `data` is the name of a GeoJSON source. Put other sources, such as vector tiles, into `sources`.

## Change the map

`patch` replaces the methods that change a source, a layer or the style.

Before:

```js uses=map
map.getSource('stations').setData({
  type: 'Point',
  coordinates: [-73.9857, 40.7484],
});
map.setPaintProperty('stations', 'circle-color', '#2b6cb0');
```

After:

```js uses=map,stationLayer
map.patch({
  data: {
    stations: {type: 'Point', coordinates: [-73.9857, 40.7484]},
  },
  layers: [
    {
      ...stationLayer,
      paint: {...stationLayer.paint, 'circle-color': '#2b6cb0'},
    },
  ],
});
```

`layers` replaces the whole list, so pass every layer that you want to keep. A layer that did not change stays on the
map without a reload.

## Handle clicks and other events

List the layers that the user can click in `interactiveLayers`. The cursor becomes a hand over the features of these
layers.

Before:

```js uses=map
map.on('click', 'stations', event => {
  console.log(event.features[0].properties);
});
map.on('moveend', () => console.log(map.getZoom()));
```

After:

```js uses=map
map.patch({
  interactiveLayers: ['stations'],
  onClick: event => console.log(event.features[0]?.properties),
});
map.listen('moveend', () => console.log(map.state.get().view.zoom));
```

`onClick` also runs for a click next to the features, and `features` is then empty. `listen` returns a function that
removes the listener.

## Add markers and popups

`overlay` places an HTML element on the map, as a marker or as a popup.

Before:

```js uses=map
import {Marker, Popup} from '@map-jr/map-jr-gl/maplibre-compat';

const position = [-74.0065, 40.7085];
new Marker().setLngLat(position).addTo(map);
new Popup().setLngLat(position).setText('Fulton Street').addTo(map);
```

After:

```js uses=map
import {defaultPin} from '@map-jr/map-jr-gl';

const position = [-74.0065, 40.7085];
map.overlay(defaultPin(), {lngLat: position, anchor: 'bottom'});

const text = document.createElement('p');
text.textContent = 'Fulton Street';
map.overlay(text, {
  lngLat: position,
  popup: true,
  closeButton: true,
  closeOnClick: true,
});
```

See [Markers and popups](../guide/markers-and-popups.md) to open a popup when the user clicks a marker.

## Names that change

| MapLibre GL JS | Map Jr. GL |
|---|---|
| `addSource`, `removeSource` | `sources` or `data` of the description |
| `addLayer(layer, beforeId)`, `removeLayer` | `layers`, with `before: beforeId` in the layer |
| `setPaintProperty`, `setLayoutProperty`, `setFilter` | The changed layer in `layers` |
| `setStyle(style)` | `patch({style})`, which keeps your layers |
| `setTerrain`, `setProjection`, `setMaxBounds`, `setMinZoom`, `setMaxZoom` | `terrain`, `projection`, `maxBounds`, `minZoom`, `maxZoom` |
| `setGlobalStateProperty(name, value)` | `globalState` |
| `addImage(name, image)` | `images` |
| `addControl(new NavigationControl())` | `controls: [navigation()]`, from `@map-jr/map-jr-gl/controls` |
| `jumpTo(view)` | `moveTo(view)` |
| `easeTo(view)` | `moveTo({...view, duration: 500})` |
| `flyTo(view)` | `moveTo({...view, fly: true})` |
| `fitBounds(bounds, {padding, maxZoom})` | `fitBounds(bounds, {fitPadding, fitMaxZoom, fly: true})` |
| `getCenter()`, `getZoom()`, `getBounds()` | `state.get().view` |
| `on(type, fn)`, `off(type, fn)` | `const stop = listen(type, fn)`, `stop()` |
| `once(type, fn)` | `await once(type)` |
| `queryRenderedFeatures(point)` | `queryFeatures(point)` |
| `querySourceFeatures(id)` | `querySource(id)` |
| `setFeatureState`, `removeFeatureState` | The same names |
| `getCanvas().style.cursor` | `cursor` |
| `remove()` | `destroy()` |

`moveTo` and `fitBounds` move the camera without an animation unless you set `duration` or `fly`.

A position is always an array, `[lng, lat]`, and so is `lngLat` of an event.

## Defaults that differ

- **Missing vector tiles:** when the server has no tile for a place, the main API shows the tile of a lower zoom level
  there. Set `sparse: false` on the source to leave the place empty.
- **Loading grid:** the main API shows a faint grid where tiles are still loading. Set `loadingGrid: false` to remove
  it.

## When to keep the compat entry

Keep the compat entry for a map that uses a wrapper that imports `maplibre-gl`.

To change one layer of the style with the main API, see
[Hide or change a layer of the style](../reference/description.md#hide-or-change-a-layer-of-the-style).

Plugins for MapLibre GL JS also work with the main API, and a plugin can add a layer with `type: 'custom'`. See
[Use deck.gl and other plugins](../examples/plugins.md) and
[Show a 3D model with three.js](../examples/three.md) to add one.
