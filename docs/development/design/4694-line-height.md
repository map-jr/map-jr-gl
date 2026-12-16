# Lines at the height of their third coordinate (#4694)

This design adds lines that are drawn in the air, such as flight tracks, power lines and ski lifts. It follows the
current draft of [maplibre/maplibre-style-spec#1993](https://github.com/maplibre/maplibre-style-spec/issues/1993), which
is still under discussion, and compares it with what Mapbox GL JS documents. The draft pull request implements the first
step and uses it in the flight demo of the home page.

## What a style writes

A GeoJSON source takes the option `heightMode`. The `line` layers of the source then draw each point at the height of
its third coordinate, in meters.

| `heightMode` | Where a point with the coordinates `[lng, lat, z]` is drawn |
|---|---|
| `"none"` (the default) | On the ground. The third coordinate is ignored, as before. |
| `"ground"` | `z` meters above the terrain under the point, or above 0 without terrain. |
| `"absolute"` | `z` meters above sea level. A hill of the terrain can rise through the line. |

A point without a third coordinate, or with one that is not a finite number, has the height 0.

```js
import {createMap} from '@map-jr/map-jr-gl';

const map = createMap(document.getElementById('map'), {
  style: 'https://tiles.openfreemap.org/styles/bright',
  view: {center: [-73.87, 40.77], zoom: 10, pitch: 60},
  sources: {tracks: {type: 'geojson', heightMode: 'absolute'}},
  data: {tracks: {type: 'Feature', properties: {}, geometry: {type: 'LineString',
    coordinates: [[-73.87, 40.77, 0], [-73.80, 40.80, 900], [-73.70, 40.85, 2400]]}}},
  layers: [{id: 'tracks', type: 'line', source: 'tracks', paint: {'line-color': '#e55e5e', 'line-width': 3}}],
});
```

The option goes in the style or in `sources` of the description. The compat entry resolves its sources with the same
code (`src/style/resolve.ts`), but `addSource` and `setStyle` with `heightMode` are not tested yet. The MapLibre draft names it `heightMode` in camelCase, as the other options of a GeoJSON
source (`lineMetrics`, `promoteId`).

## The three designs

| | MapLibre draft (#1993) | Mapbox GL JS | This library, step 1 |
|---|---|---|---|
| Where the mode is set | On the source: `heightMode` | On the layer: `line-elevation-reference` (`none`, `sea`, `ground`, `hd-road-markup`) | On the source: `heightMode` |
| Where the height comes from | The third coordinate | `line-z-offset`, a layout property in meters. It reads no third coordinate: an example samples an array property along the line with `line-progress` | The third coordinate |
| Lines without a third coordinate | Stay on the ground. A later `line-height-offset` could lift them | Lifted by `line-z-offset` | Stay on the ground |
| Terrain exaggeration | An open question | `line-elevation-ground-scale` (0 to 1) for `sea` | The height is not scaled. `ground` adds it to the exaggerated terrain |
| Other properties | None yet | `line-cross-slope` (experimental), `line-occlusion-opacity` | None |

The draft of MapLibre and the designs of Mapbox GL JS disagree on where the height lives. The draft reads the geometry,
because GeoJSON and MLT v2 tiles carry Z. Mapbox GL JS reads a layer property, so a vector tile without Z can be lifted
too. This library follows the draft, because the compat entry promises the MapLibre style specification, and because a
source option is the smallest step that both later designs can build on. Mapbox's property names are listed here for
comparison only: this library takes no code from Mapbox GL JS.

## How it is drawn

- **Data.** `prepareGeoJSON` keeps the third coordinate of each point of a line in a `Float64Array` next to its ring,
  only when the source has `heightMode`. The cut into tiles keeps every point of such a line, as it does for
  `lineMetrics`, and gives a point on the edge of a tile the height between its neighbors.
- **Vertices.** The tile builder passes the heights to `tessellateLine`, which writes one float for each vertex into a
  separate buffer (`GLBatch.h`). The 16 bytes of a line vertex stay as they are, so a line without heights uploads the
  same bytes as before.
- **Shader.** The line program reads the height at attribute location 13 when the uniform `u_raise` is set, and projects
  the vertex with `toClip3D`, which fill-extrusion uses already. The width of the line in tile units is scaled by the
  ratio of the depths of the raised point and the ground point, so that the line keeps its width in pixels. With
  `"ground"`, the shader adds `ground()` of the elevation tile.
- **Passes.** Without terrain, a raised line is drawn in its place among the layers. With 3D terrain it is drawn on the
  screen with the buildings, and not into the pictures of the ground tiles, with a depth test against the terrain so
  that a hill hides the part behind it. This path is written but not yet run on 3D terrain. A raised line clips to its tile by its tile units, because a pixel of it is not above the tile of the
  ground under it.
- **Globe.** A raised line is not cut at the grid of the globe, so its segments are straight between its points.

## What step 1 leaves out

- `circle` and `symbol` layers of a source with `heightMode` stay on the ground. The MapLibre draft names circles as a
  later step. A symbol can be lifted with `symbol-height-offset` and `symbol-height-anchor: "absolute"`, as the flight
  demo does.
- Queries (`queryRenderedFeatures`, `interactiveLayers`) find a raised line where its ground copy would be.
- The server render draws the lines flat.
- Vector tiles have no third coordinate. MLT v2 tiles, which can declare a height mode, are not read yet.
- `line-pattern`, `line-gradient` and `line-dasharray` are not tested on a raised line.
- A layer with a layer-wide opacity or blend (drawn into a picture of its own first) is drawn without the picture when it
  is raised.

## Questions for the owner

1. Ship `heightMode` before MapLibre accepts #1993, marked as a draft in `maplibre-differences.md`, or wait for it.
2. Add Mapbox-style layer properties (a height from an expression, for vector tiles) now, or wait for MapLibre's
   `line-height-offset`.
3. In the flight demo: the glow under each plane and the ring of the followed plane are circles, which stay on the
   ground under the raised plane. Keep them as a shadow, remove them, or wait for raised circles.
