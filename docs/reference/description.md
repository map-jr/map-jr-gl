# The description

The description is one object with everything that the map shows: its style, data, layers, view and controls. Pass it to
[`createMap`](create-map.md), or pass its fields as props to the component of your framework.

```js
import {createMap} from '@map-jr/map-jr-gl';

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.0065, 40.7085], zoom: 13.6},
});
```

To change the map, pass the fields that change to [`patch`](map.md#patch), or a new description to
[`update`](map.md#update).

`null` has the same effect as leaving a field out. For [`terrain`](#terrain), [`sky`](#sky), [`light`](#light) and
[`transition`](#transition), `null` also removes the value of the style.

## `MapDescription`

<!-- ref:MapDescription:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| [`style`](#style) **required** | `string \| StyleInput \| `[`StylePair`](#stylepair) | | The style: a style object, the URL of a style, or `{light, dark}` with one style for the light and one for the dark color scheme. |
| [`sources`](#sources) | `Record<string, SourceInput> \| null` | | Sources to add to the style, by id. |
| [`layers`](#layers) | `LayerInput[] \| null` | | Layers to add to the style, in order. |
| [`terrain`](#terrain) | `TerrainSpecification \| null` | | 3D terrain from a raster-dem source, for example `{source: 'dem', exaggeration: 1.5}`, instead of the `terrain` of the style. |
| [`sky`](#sky) | `SkySpecification \| null` | | The sky, the fog, and the space around the globe, instead of the `sky` of the style. |
| [`light`](#light) | `LightSpecification \| null` | | The light on 3D buildings and on the globe, instead of the `light` of the style. |
| [`transition`](#transition) | `TransitionSpecification \| null` | | The transition of changed paint values instead of the `transition` of the style, as `{duration, delay}` in milliseconds, for example `{duration: 0}` for changes with no animation. |
| [`fonts`](#fonts) | `FontFaces \| null` | | Web fonts for labels, by `text-font` name: a URL, or a list of `{url, 'unicode-range'}` as in `font-faces` of the style specification. |
| [`initialView`](#initialview) | [`InitialView`](types.md#initialview)` \| null` | | The view when the map is created: a center, zoom, bearing, pitch and roll, or `bounds` to fit. |
| [`view`](#view-and-onviewchange) | [`ViewInput`](types.md#viewinput)` \| null` | | A view that your app controls. |
| [`onViewChange`](#view-and-onviewchange) | `((view: `[`View`](state.md#view)`) => void) \| null` | | Called with the first view once, right after `createMap` returns, and then with the new view at each change of the view. |
| [`data`](#data) | `Record<string, GeoJSON \| string> \| null` | | GeoJSON data or the URL of GeoJSON, by the id of its source. |
| [`animations`](#animations) | `LayerAnimation[] \| null` | | Paint values that go between two values, again and again, for example the halo of a location dot that grows and fades. |
| [`follow`](#follow-and-onfollowend) | `FollowInput \| null` | | The live point that the center of the camera follows at each frame, in the same frame as the point is drawn. |
| [`onFollowEnd`](#follow-and-onfollowend) | `(() => void) \| null` | | Called when the user or `moveTo` ends the follow of `follow`. |
| [`images`](#images) | `Record<string, ImageInput> \| null` | | Images for `icon-image` and the pattern properties of style layers, by name: an SVG document as a string, the URL of an image, or `{image, width, height}`. |
| [`sprite`](#sprite) | [`SpriteInput`](#spriteinput)`[] \| null` | | Sprites to add to the sprite of the style, as `[{id: 'pins', url: 'https://example.com/sprites/pins'}]`. |
| [`controls`](#controls) | `ControlSpec[] \| null` | | Controls from `@map-jr/map-jr-gl/controls`, for example `[navigation(), scale()]`. |
| [`plugins`](#plugins) | `PluginSpec[] \| null` | | Plugins for MapLibre GL JS, each made with `plugin()` of `@map-jr/map-jr-gl/maplibre-compat`, for example `[plugin(new MapLibreOverlay({layers}))]`. |
| [`projection`](#projection) | `ProjectionSpecification \| null` | | The projection instead of the `projection` of the style, as `{type: 'globe'}`: `type` is a built-in name, such as `equal-earth` or `albers`, or a name of `addProjection` (`EPSG:3413`). |
| [`globalState`](#globalstate) | `Record<string, unknown> \| null` | | Values for the `global-state` expressions of the style, by name, for example `{season: 'winter'}`. |
| [`interactiveLayers`](#interactivelayers) | `InteractiveLayer[] \| null` | | The style layers that respond to the pointer: their features appear in [`state.hover`](state.md#mapstate) and in `onClick`. |
| [`hoverState`](#hoverstate) | `boolean \| null` | `false` | Whether the top feature of `interactiveLayers` under the pointer has the feature state `hover: true`, for `feature-state` expressions. |
| [`onClick`](#onclick) | `((event: MapPointer) => void) \| null` | | Called for each click on the map, with the point, the position and the features of `interactiveLayers` at the point. |
| [`onFeatureDrag`](#onfeaturedrag) | `((event: `[`FeatureDrag`](#onfeaturedrag)`) => void) \| null` | | Called while the user drags a feature of a draggable layer, with the `phase` `'start'`, `'move'` or `'end'`. |
| `onError` | `((error: MapError, info: MapErrorInfo) => void) \| null` | | Called with each error, such as a tile that does not load. |
| `minZoom` | `number \| null` | `-2` | The smallest zoom level of the map. |
| `maxZoom` | `number \| null` | `22` | The largest zoom level of the map. |
| `maxPitch` | `number \| null` | `60` | The largest pitch of the map in degrees, at most 180, where a pitch above 90 looks up. |
| `centerElevation` | `number \| null` | | The height of the map center in meters above sea level. |
| [`renderWorldCopies`](#renderworldcopies) | `boolean \| null` | `true` | Whether a flat map repeats the world to the east and west. |
| [`loadingGrid`](#loadinggrid) | `boolean \| string \| null` | `true` | Whether the map shows a faint grid where the tiles have not loaded yet. |
| [`scaleFactor`](#scalefactor) | `number \| null` | `1` | How many times larger the map draws the text and the icons of every symbol layer, for a reader who wants larger labels. |
| `pixelRatio` | `number \| null` | | The number of canvas pixels for each CSS pixel, for example 3.125 to print at 300 dpi. |
| [`maxBounds`](#maxbounds) | `Bounds \| null` | | A box that the view cannot leave, as `[[west, south], [east, north]]` or `[west, south, east, north]`. |
| `cursor` | `string \| null` | | The CSS cursor over the map instead of the default, which is `pointer` over a feature of `interactiveLayers`. |
| [`cooperativeGestures`](#cooperativegestures) | `boolean \| null` | `false` | Whether the wheel zooms only with Ctrl (⌘ on a Mac) and a touch pans only with two fingers. |
| [`interactive`](#interactive) | `boolean \| Gestures \| null` | `true` | Whether the user can move the map with the mouse, touch and keyboard, while `onClick` and `state.hover` work either way. |
| [`colorScheme`](#colorscheme-and-oncolorschemechange) | `ColorScheme \| null` | `'light'` | The color scheme of the controls, the popup and the attribution. |
| [`darkModeSelector`](#darkmodeselector) | `string \| null` | | A CSS selector that matches the container of the map, or an ancestor of it, while the page is dark, for example `'.dark'` for `<html class="dark">`. |
| [`onColorSchemeChange`](#colorscheme-and-oncolorschemechange) | `((colorScheme: ColorScheme) => void) \| null` | | Called with the new value when the control `colorScheme()` changes `colorScheme`. |
| [`locale`](#locale) | `Record<string, string> \| null` | | The texts of the controls, the popup, the marker and the hint of `cooperativeGestures`, by the keys of MapLibre GL JS, for example `{'NavigationControl.ZoomIn': 'Zoom avant'}`. |
| [`padding`](#padding) | `PaddingInput \| null` | `0` | Space in CSS pixels to keep free at the sides of the map: one number, or `{top, right, bottom, left}`. |
| [`transformRequest`](#transformrequest) | `RequestTransform \| null` | | A function that changes a request before the map sends it, as `transformRequest` of MapLibre GL JS. |
<!-- ref:MapDescription:end -->

## `MapSetup`

These fields are also part of the description. They apply only when you create the map. To change one later, destroy the
map and create a new one.

<!-- ref:MapSetup:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| [`renderer`](#renderer) | `Renderer \| null` | `'auto'` | The thread that renders the map. |
| `fontFamily` | `string \| null` | `'sans-serif'` | The CSS font family for labels that have no glyph file and no web font, after the names of `text-font`. |
| `antialias` | `boolean \| null` | `false` | Whether the canvas uses multisample antialiasing. |
| [`attribution`](#attribution) | `false \| `[`AttributionOptions`](#attribution)` \| null` | | The options of the built-in attribution (`{compact, customAttribution}`), or `false` to hide it when the page shows the credits itself. |
| [`hash`](#hash) | `boolean \| string \| null` | `false` | `true` keeps the view in the hash of the URL (`#zoom/lat/lng/bearing/pitch`), and a string keeps it in the parameter of that name. |
| `nonce` | `string \| null` | | The nonce of a [Content Security Policy](loading.md#content-security-policy) with `style-src 'nonce-…'`, for the style sheet of the map. |
<!-- ref:MapSetup:end -->

## `style`

The style sets how the map looks and which data it loads. Map Jr. supports every style of the
[MapLibre style specification](https://maplibre.org/maplibre-style-spec/). Pass the URL of a style or a style object.
See [Map Jr. Styles](https://map-jr.org/styles) for our own styles.

To use a second style for dark mode, pass both with [`colorScheme`](#colorscheme-and-oncolorschemechange):

```js
import {createMap} from '@map-jr/map-jr-gl';

createMap('map', {
  style: {
    light: 'https://styles.map-jr.org/1/openfreemap-positron.json',
    dark: 'https://styles.map-jr.org/1/openfreemap-dark.json',
  },
  colorScheme: 'auto',
});
```

When you change the style, the map keeps the view, and it keeps your `data`, `layers` and `images`.

### `StylePair`

<!-- ref:StylePair:start -->
| Name | Type | Description |
|---|---|---|
| `light` | `string \| StyleInput` | The style for the light color scheme: a style object or the URL of a style. |
| `dark` | `string \| StyleInput` | The style for the dark color scheme: a style object or the URL of a style. |
<!-- ref:StylePair:end -->

### Color values

A style and its layers accept colors in these CSS formats:

| Format | Examples |
|---|---|
| Name | `red`, `transparent` |
| Hex | `#f00`, `#ff0000`, `#ff000080` |
| `rgb()` | `rgb(255, 0, 0)`, `rgb(255 0 0 / 50%)` |
| `hsl()` | `hsl(120, 100%, 50%)`, `hsl(120deg 100% 50% / 25%)` |
| `oklab()`, `oklch()` | `oklab(62.8% 0.225 0.126)`, `oklch(70% 0.1 30)` |
| `color(display-p3 …)` | `color(display-p3 1 0 0)`, shown as the nearest sRGB color |

## `sources`

Adds sources to the style, by id. See the
[MapLibre style specification](https://maplibre.org/maplibre-style-spec/sources/) for the types of sources and their
options. A source with the same id as a source of the style replaces it.

For a [PMTiles](../examples/pmtiles.md) archive, set `url` to the address of the `.pmtiles` file. For GeoJSON that
changes, set the options here and the features in [`data`](#data).

Map Jr. adds these options:

| Option | Source types | Use it to |
|---|---|---|
| [`live`](#live) | `geojson` | Show points that move. |
| [`heightMode`](#heightmode) | `geojson` | Draw lines and circles in the air. |
| [`geometrySeed`](#geometryseed) | `vector` | Color the parts of one feature differently. |
| [`sparse`](#sparse) | `vector` | Choose what shows where the server has no tile. |
| [`preload`](#preload) | `vector`, `raster`, `raster-dem`, `geojson` | Load a hidden layer early. |

Map Jr. also adds the source type [`contour`](#the-contour-source) for contour lines.

### `sparse`

Sets what the map shows where the server has no vector tile. Many tilesets leave out empty tiles, such as open ocean,
and answer HTTP 404 for them.

By default, the map fills the gap with the nearest tile from a lower zoom level. Set `sparse: false` to leave the area
empty. This also avoids the extra requests for the lower zoom levels.

### `preload`

Loads the tiles of a source while its layers are hidden, so that a layer appears without a delay when you show it. Set
`preload: true` for a layer that the user turns on with a button, such as traffic or relief shading. The default is
`false`.

```js
import {createMap} from '@map-jr/map-jr-gl';

const description = visibility => ({
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [7.6586, 45.9763], zoom: 11},
  sources: {
    dem: {
      type: 'raster-dem',
      tiles: ['https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'],
      encoding: 'terrarium',
      tileSize: 512,
      maxzoom: 12,
      preload: true,
    },
  },
  layers: [
    {id: 'relief', type: 'hillshade', source: 'dem', layout: {visibility}},
  ],
});

const map = createMap('map', description('none'));
// Later, for example on a click.
map.update(description('visible'));
```

Every visitor downloads these tiles, including those who never show the layer.

### The contour source

Makes vector tiles with contour lines from a `raster-dem` source. See
[Draw contour lines](../guide/terrain.md#draw-contour-lines) to add the source and its layers.

| Option | Type | Default | Description |
|---|---|---|---|
| `source` **required** | `string` | | The id of the `raster-dem` source. |
| `thresholds` | `{[zoom]: [number, number]}` | | The distance between two lines and between two major lines, by zoom level. There are no lines below the first zoom level. |
| `multiplier` | `number` | `1` | Multiplies each height. Use `3.28084` for feet. |
| `overzoom` | `number` | `1` | `2` makes smoother, less exact lines from fewer requests. |
| `contourLayer` | `string` | `'contours'` | The name to write in `source-layer`. |
| `elevationKey` | `string` | `'ele'` | The name of the property with the height of a line. |
| `levelKey` | `string` | `'level'` | The name of the property that is 1 for a major line and 0 for another line. |
| `maxzoom` | `number` | `15` | The most detailed zoom level of the contour tiles. |

### Video and canvas

Set `coordinates` to the four corners of the video or canvas on the map, and draw the source with a `raster` layer:

```js
const sources = {
  drone: {
    type: 'video',
    urls: ['https://static-assets.mapbox.com/mapbox-gl-js/drone.mp4'],
    coordinates: [
      [-122.51596, 37.56238],
      [-122.51467, 37.5641],
      [-122.51309, 37.56339],
      [-122.51423, 37.56161],
    ],
  },
};
const layers = [{id: 'drone', type: 'raster', source: 'drone'}];
```

An image has the type `image`, and one `url` instead of `urls`. A video plays in a loop without sound. For a canvas,
set `canvas` to the id of the element. Set `animate: false` when the canvas does not change.

### Size bounds of files

The map does not load a file that is larger than its limit. The rest of the map still loads.

| File | Limit |
|---|---|
| Tile, style or TileJSON | 32 MiB, uncompressed |
| GeoJSON | 500 MB |
| Image of a raster tile | 4096 × 4096 pixels |
| Sprite, or any other image | 8192 × 8192 pixels |
| Attribution of a source | 10,000 characters |

### `geometrySeed`

Gives each shape in a feature a number of its own, so that you can color or size the shapes differently. Use it when a
tileset merges many buildings, fields or points into one feature. They then share one id and one set of properties.

```js
import {createMap} from '@map-jr/map-jr-gl';

createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  sources: {
    openmaptiles: {
      type: 'vector',
      url: 'https://tiles.openfreemap.org/planet',
      geometrySeed: true,
    },
  },
  layers: [
    {
      id: 'building-tones',
      type: 'fill',
      source: 'openmaptiles',
      'source-layer': 'building',
      minzoom: 13,
      paint: {
        'fill-color': [
          'match',
          ['%', ['coalesce', ['get', '$seed'], ['id'], 0], 4],
          0,
          '#e9dcc9',
          1,
          '#d9c7ab',
          2,
          '#f1e8da',
          '#cdb895',
        ],
      },
    },
  ],
  initialView: {center: [-74.032, 40.745], zoom: 15},
});
```

The number is the property `$seed`, a whole number from 0 to 4294967295. Use `%` to choose one of a few values from it,
as the example does. To use another property name, pass that name, such as `geometrySeed: 'tone'`.

Paint properties can read the seed, and so can the layout properties of a `symbol` layer. Filters and queries cannot. A
shape can have a different seed at another zoom level, so do not use it as an id.

### `heightMode`

Draws the lines and circles of a `geojson` source at the height of their third coordinate, in meters. Use it for a
flight track or a power line. See [Draw a flight track in the air](../examples/flight-track.md) for a complete example.

| Value | Position of `[lng, lat, z]` |
|---|---|
| `'none'` | On the ground. This is the default. |
| `'ground'` | `z` meters above the terrain. |
| `'absolute'` | `z` meters above sea level. |

- Symbols and fills stay on the ground. To raise a symbol, put its height in a property `h`. Then set
  `'symbol-height-offset': ['get', 'h']` and `'symbol-height-anchor': 'absolute'` on its layer.
- Server rendering draws a raised line on the ground.

## `layers`

Adds layers on top of the style. See the
[MapLibre style specification](https://maplibre.org/maplibre-style-spec/layers/) for the types of layers and their
properties. To place a layer below a layer of the style, set `before` to the id of that layer:

```js
import {createMap} from '@map-jr/map-jr-gl';

createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  sources: {
    routes: {type: 'geojson', data: {type: 'FeatureCollection', features: []}},
  },
  layers: [
    {
      id: 'routes',
      type: 'line',
      source: 'routes',
      before: 'water_name_line',
      paint: {'line-color': '#d6453d', 'line-width': 3},
    },
  ],
});
```

If your app changes the style, use `before: {type: 'symbol'}`. It places the layer below the first symbol layer of each
style, so the labels stay on top.

### Hide or change a layer of the style

A layer with the id of a style layer replaces that layer. To hide the 3D buildings of a style, for example, copy
their layer from [`getResolvedDescription`](map.md#getresolveddescription) and change its `visibility`:

```js
import {createMap} from '@map-jr/map-jr-gl';

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.01, 40.71], zoom: 16, pitch: 60},
});
await map.once('load');

const {layers} = map.getResolvedDescription().style;
const buildings = layers.find(layer => layer.id === 'building-3d');
map.patch({
  layers: [{...buildings, layout: {...buildings.layout, visibility: 'none'}}],
});
```

To give a layer another color, change `paint` of its copy. `map.patch({layers: []})` brings the original layers back.

## `terrain`

Shows the ground in 3D from an elevation source. Set `source` to the id of a `raster-dem` source. `exaggeration`
multiplies the heights, and its default is 1. See [3D terrain](../guide/terrain.md) for an example.

`null` turns off the terrain of the style.

## `sky`

Sets the sky above the horizon, the fog, and the space around the globe. The value replaces the complete `sky` of the
style, and `null` removes it.

```js
import {createMap} from '@map-jr/map-jr-gl';

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [11.39, 47.27], zoom: 12, pitch: 75},
  maxPitch: 85,
  sky: {
    'sky-color': '#199ef3',
    'horizon-color': '#f0f8ff',
    'sky-horizon-blend': 0.5,
  },
});
```

The value accepts the properties of [`sky`](https://maplibre.org/maplibre-style-spec/sky/) in the MapLibre style
specification, and these properties of Map Jr.:

| Property | Type | Default | Description |
|---|---|---|---|
| `space-color` | color | transparent | The color of the space around the globe. |
| `star-intensity` | `number`, 0 to 1 | `0` | The brightness of the stars. A lower value also shows fewer stars. |
| `milky-way-intensity` | `number`, 0 to 1 | half of `star-intensity` | The brightness of the Milky Way. |

## `light`

Sets the light on 3D buildings and the direction of the sun around the globe. The value replaces the complete
[`light`](https://maplibre.org/maplibre-style-spec/light/) of the style, and `null` returns to the default light.

| Property | Type | Default | Description |
|---|---|---|---|
| `anchor` | `'map' \| 'viewport'` | `'viewport'` | Whether the light turns with the map. |
| `position` | `[number, number, number]` | `[1.15, 210, 30]` | The distance, the direction in degrees, and the angle from straight above in degrees. |
| `color` | color | `'#ffffff'` | The color of the light. |
| `intensity` | `number`, 0 to 1 | `0.5` | The strength of the light. |
| `ambient-color` | color | the value of `color` | The color of the ambient light, which reaches every face of a building, including the faces that the light from `position` does not reach. |
| `ambient-intensity` | `number`, 0 to 1 | 1 minus the value of `intensity` | The strength of the ambient light. |

## `transition`

Sets how long a changed color, size or opacity of a layer, or a changed `light`, takes to reach its new value, as
`{duration, delay}` in milliseconds. The default is `{duration: 300, delay: 0}`. Set `{duration: 0}` to change them
without an animation.

For one property, set it in the layer, such as `'fill-color-transition': {duration: 500}`.

## `fonts`

Sets a font file for each `text-font` name of the style or of your layers:

```js
import {createMap} from '@map-jr/map-jr-gl';

createMap('map', {
  style: 'https://styles.map-jr.org/1/openfreemap-liberty.json',
  fonts: {
    'Noto Sans Regular':
      'https://cdn.jsdelivr.net/npm/@fontsource/noto-sans@5.0.22/files/noto-sans-latin-400-normal.woff2',
    'Noto Sans Bold': [
      {
        url: 'https://cdn.jsdelivr.net/npm/@fontsource/noto-sans@5.0.22/files/noto-sans-latin-700-normal.woff2',
        'unicode-range': ['U+0000-00FF'],
      },
    ],
  },
});
```

The value is the URL of a font file, or a list of files that each cover a `unicode-range`. This is the form of
`font-faces` in the MapLibre style specification.

A layer without a font file or `glyphs` in its style uses the fonts of the browser. See
[Icons and labels](../guide/images-and-fonts.md) for an example with your own font.

## `initialView`

Sets the place that the map shows first. Pass a `center` and a `zoom`, or `bounds` to fit an area into the map:

```js
import {createMap} from '@map-jr/map-jr-gl';

createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {
    bounds: [
      [-74.05, 40.68],
      [-73.9, 40.82],
    ],
    fitPadding: 40,
  },
});
```

See [`InitialView`](types.md#initialview) for all fields. To move the map later, call [`moveTo`](map.md#moveto).

## `view` and `onViewChange`

Use `view` when the state of your app holds the view, for example to show two maps of the same place. `onViewChange`
reports each change of the view. Store the value, and pass it back in `view`, not as a deep copy (`structuredClone`, JSON):

```js
import {createMap} from '@map-jr/map-jr-gl';

let view = {center: [-74.0065, 40.7085], zoom: 13.6};
const describe = () => ({
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  view,
  onViewChange: next => {
    view = next;
    map.update(describe());
  },
});
const map = createMap('map', describe());

// Move the map: change the view.
view = {...view, zoom: 15};
map.update(describe());
```

To start with the `bounds` of an area, pass `initialView`, and leave out `view` until the first call of `onViewChange`.

A new `view` moves the map without an animation. To animate a move, call [`moveTo`](map.md#moveto) instead. If your app
only reads the view, use `onViewChange` or [`map.state`](state.md) without `view`.

## `data`

Sets the features of GeoJSON sources, by source id. Use it for data that changes while the map is on the page. Each
value is GeoJSON or the URL of a GeoJSON file. If the source does not exist yet, the map creates it.

```js
import {createMap} from '@map-jr/map-jr-gl';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const layers = [
  {
    id: 'routes',
    type: 'line',
    source: 'routes',
    paint: {'line-color': '#d6453d', 'line-width': 3},
  },
];
const route = to => ({
  type: 'Feature',
  properties: {},
  geometry: {type: 'LineString', coordinates: [[-74.01, 40.7], to]},
});

const map = createMap('map', {
  style,
  layers,
  data: {routes: route([-73.97, 40.75])},
});

map.patch({data: {routes: route([-73.95, 40.78])}});
```

- To change the data, pass a new object. The map does not see a change inside the old one.
- To set options such as `cluster` or `promoteId`, add a source with the same id to [`sources`](#sources).
- To remove the data with `patch`, pass `null` for its id. Remove the layers that draw it in the same call.

## `animations`

Repeats an animation of a layer, such as a circle that grows and fades around a position:

```js
import {createMap} from '@map-jr/map-jr-gl';

createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.0035, 40.7066], zoom: 15},
  data: {
    me: {
      type: 'Feature',
      properties: {},
      geometry: {type: 'Point', coordinates: [-74.0035, 40.7066]},
    },
  },
  layers: [
    {
      id: 'me-halo',
      type: 'circle',
      source: 'me',
      paint: {'circle-color': '#1d6fdc', 'circle-radius': 8},
    },
    {
      id: 'me',
      type: 'circle',
      source: 'me',
      paint: {
        'circle-color': '#1d6fdc',
        'circle-radius': 6,
        'circle-stroke-color': '#fff',
        'circle-stroke-width': 2,
      },
    },
  ],
  animations: [
    {
      layer: 'me-halo',
      paint: {'circle-radius': [8, 24], 'circle-opacity': [0.6, 0]},
      duration: 1500,
      easing: 'ease-out',
    },
  ],
});
```

You can animate numbers and colors. To move the dashes of a line, animate `line-dash-offset`: see
[Move the dashes of a line](../guide/animation.md#move-the-dashes-of-a-line). If the user has asked their device for
less motion, the animation does not run unless you set `essential`.

### `LayerAnimation`

| Field | Type | Default | Description |
|---|---|---|---|
| `layer` **required** | `string` | | The id of the layer. |
| `paint` **required** | `Record<string, [unknown, unknown]>` | | The first and the last value of each property, such as `{'circle-radius': [8, 24]}`. |
| `duration` **required** | `number` | | The time from the first value to the last, in milliseconds. |
| `delay` | `number` | `0` | The time before the animation starts, in milliseconds. |
| `repeat` | `boolean \| 'alternate'` | `true` | `'alternate'` goes back and forth, and `false` runs the animation once. |
| `easing` | `'linear' \| 'ease' \| 'ease-out'` | `'linear'` | How the speed changes. |
| `essential` | `boolean` | `false` | Runs the animation for users who asked for less motion too. |

## `live`

Draws points that move, such as vehicles. Set `live` on a GeoJSON source, and send each new position through
[`data`](#data). With `glide`, a point moves smoothly to its new position instead of jumping.

```js
import {createMap} from '@map-jr/map-jr-gl';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const vehicles = positions => ({
  type: 'FeatureCollection',
  features: positions.map(p => ({
    type: 'Feature',
    id: p.id,
    properties: {},
    geometry: {type: 'Point', coordinates: p.at},
  })),
});
const description = positions => ({
  style,
  initialView: {center: [-74.0035, 40.7066], zoom: 14},
  sources: {vehicles: {type: 'geojson', live: {glide: 1000}}},
  data: {vehicles: vehicles(positions)},
  layers: [
    {
      id: 'vehicles',
      type: 'circle',
      source: 'vehicles',
      paint: {'circle-color': '#d6453d', 'circle-radius': 5},
    },
  ],
});

const map = createMap(
  'map',
  description([{id: 'bus-12', at: [-74.0035, 40.7066]}]),
);
// One second later, the bus glides to its new position in one second.
setTimeout(
  () => map.update(description([{id: 'bus-12', at: [-74.0021, 40.7075]}])),
  1000,
);
```

| Field | Type | Default | Description |
|---|---|---|---|
| `glide` | `number` | `0` | Milliseconds to reach a new position. Use the time between two updates. |
| `extrapolate` | `number` | none | Milliseconds to keep moving without a new position. See [Extrapolation](#extrapolation). |
| `trail` | `{positions: number} \| null` | `null` | Draws [a line](#the-trail-of-a-live-point) through the last positions, at most 10,000. |

- Each feature must be a `Point` with an `id`. The `id` tells the map which point moved.
- Number properties glide with the position, so `'icon-rotate': ['get', 'heading']` turns an icon smoothly.
- Use `circle` and `symbol` layers. Icons can always overlap. To show text, set `text-allow-overlap` and
  `text-ignore-placement` to `true`.
- The `data` of a live source must be an object, and not a URL.

### Extrapolation

A point reaches each position one `glide` after you send it, so it is always slightly behind. With `extrapolate`, the
point keeps moving at its last speed and heading, and shows where it is now. Give each feature these properties:

| Property | Unit |
|---|---|
| `speed` | Meters per second |
| `heading` | Degrees clockwise from north |

The geolocation of the browser uses the same units for `coords.speed` and `coords.heading`.

```js
import {createMap} from '@map-jr/map-jr-gl';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const me = coords => ({
  type: 'Feature',
  id: 'me',
  properties: {speed: coords.speed, heading: coords.heading},
  geometry: {type: 'Point', coordinates: [coords.longitude, coords.latitude]},
});
let description = {
  style,
  initialView: {center: [-74.0035, 40.7066], zoom: 17},
  sources: {me: {type: 'geojson', live: {glide: 1000, extrapolate: 3000}}},
  data: {me: {type: 'FeatureCollection', features: []}},
  layers: [
    {
      id: 'me',
      type: 'circle',
      source: 'me',
      paint: {'circle-color': '#1d6fdc', 'circle-radius': 6},
    },
  ],
  follow: {source: 'me', id: 'me'},
  onFollowEnd: () => map.update((description = {...description, follow: null})),
};
const map = createMap('map', description);

navigator.geolocation.watchPosition(
  position =>
    map.update(
      (description = {...description, data: {me: me(position.coords)}}),
    ),
  error => console.warn(`No position: ${error.message}`),
  {enableHighAccuracy: true},
);
```

When a vehicle turns or stops, its point runs past that place until the next position arrives. A lower `extrapolate`
limits the distance.

### The trail of a live point

Draws a line through the last positions of each point, up to the point itself. Set `trail` on the source, and add a
`line` layer of the same source.

```js
import {createMap} from '@map-jr/map-jr-gl';

const bus = {
  type: 'Feature',
  id: 'bus-12',
  properties: {},
  geometry: {type: 'Point', coordinates: [-73.9857, 40.7484]},
  // Where it was before, oldest first. Optional.
  trail: [
    [-73.9934, 40.7505],
    [-73.9901, 40.7497],
    [-73.9876, 40.749],
  ],
};

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-73.9857, 40.7484], zoom: 15},
  sources: {
    buses: {type: 'geojson', live: {glide: 1000, trail: {positions: 300}}},
  },
  layers: [
    {
      id: 'bus-trail',
      type: 'line',
      source: 'buses',
      paint: {'line-color': '#d1495b', 'line-width': 3},
    },
    {
      id: 'bus-dot',
      type: 'circle',
      source: 'buses',
      paint: {'circle-radius': 6, 'circle-color': '#d1495b'},
    },
  ],
  data: {buses: bus},
});
const moved = {
  ...bus,
  geometry: {type: 'Point', coordinates: [-73.9846, 40.748]},
  trail: undefined,
};
setTimeout(() => map.patch({data: {buses: moved}}), 1000);

// Shows the bus at another time, with the trail of that time.
function jumpTo(past) {
  map.patch({data: {buses: {type: 'FeatureCollection', features: []}}});
  map.patch({data: {buses: past}});
}
```

- The map collects the positions as you send them. To start with a history, add `trail` to the feature the first time
  that you send it.
- To place the point at another time, such as on a timeline, empty the data first, as `jumpTo` does. The point then moves
  without a glide, and the old trail disappears. In Vue, call `await nextTick()` between the two changes.
- The line can read the properties of its point, so `'line-color': ['get', 'color']` gives each trail its own color.
- A trail cannot use `line-gradient`.
- A click finds the point, and not its trail.

## `follow` and `onFollowEnd`

Keeps a point of a [`live`](#live) source at the center of the map while the point moves. With [`padding`](#padding), it
stays at the center of the area that the padding leaves free.

```js
import {createMap} from '@map-jr/map-jr-gl';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const me = at => ({
  type: 'Feature',
  id: 'me',
  properties: {},
  geometry: {type: 'Point', coordinates: at},
});
let description;
const map = createMap(
  'map',
  (description = {
    style,
    initialView: {center: [-74.0035, 40.7066], zoom: 16},
    sources: {me: {type: 'geojson', live: {glide: 1000}}},
    data: {me: me([-74.0035, 40.7066])},
    layers: [
      {
        id: 'me',
        type: 'circle',
        source: 'me',
        paint: {'circle-color': '#1d6fdc', 'circle-radius': 6},
      },
    ],
    follow: {source: 'me', id: 'me'},
    // The user dragged the map.
    onFollowEnd: () =>
      map.update((description = {...description, follow: null})),
  }),
);
```

| Keeps following | Ends it and calls `onFollowEnd` |
|---|---|
| Zoom, turn and tilt: the wheel, the buttons, a pinch near the point | A drag, the arrow keys, a pinch away from the point |
| `moveTo` without `center` or `bounds` | `moveTo` with `center` or `bounds`, a new `view` with another center |

- Set `follow` to `null` in `onFollowEnd`. To follow the point again, set `follow` again.
- An object with the same content changes nothing, so a component can create it on each render.

### Moving the camera to the point

By default, the map jumps to the point. To move there instead, set `duration` or `fly`. The options `zoom`, `bearing`
and `pitch` set the view at the end of the move.

```js
import {createMap} from '@map-jr/map-jr-gl';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const jet = {
  type: 'Feature',
  id: 'N123',
  properties: {},
  geometry: {type: 'Point', coordinates: [-72.571, 42.678]},
};
let description;
const map = createMap(
  'map',
  (description = {
    style,
    initialView: {center: [-73.95, 40.72], zoom: 7},
    sources: {planes: {type: 'geojson', live: {glide: 1000}}},
    data: {planes: {type: 'FeatureCollection', features: [jet]}},
    layers: [{id: 'planes', type: 'circle', source: 'planes'}],
    onFollowEnd: () =>
      map.update((description = {...description, follow: null})),
  }),
);
// For example, when the user picks the plane from a list.
map.update(
  (description = {
    ...description,
    follow: {source: 'planes', id: 'N123', duration: 1500, zoom: 10, pitch: 55},
  }),
);
```

Any other move of the camera on the way ends the follow.

### `FollowInput`

| Field | Type | Description |
|---|---|---|
| `source` | `string` | The id of a GeoJSON source with `live`. |
| `id` | `string \| number` | The `id` of the feature. |
| `duration` | `number` | The time to reach the point, in milliseconds. Default `0`. |
| `fly` | `boolean \| `[`FlyOptions`](map.md#flyoptions) | Zooms out and back in on the way. Default `false`. |
| `preload` | `number \| boolean` | Waits this many milliseconds for the tiles at the end, [as in `moveTo`](map.md#preload-of-a-move). `true` is 1000. Default `false`. |
| `zoom`, `bearing`, `pitch`, `roll` | `number` | The view at the end. Default: the current value. |

## `images`

Adds images for `icon-image` and for patterns, by name. An image can be an SVG string, a URL, a canvas or an
`ImageBitmap`:

```js
import {createMap} from '@map-jr/map-jr-gl';

const pin =
  '<svg viewBox="0 0 24 31"><path fill="#d6453d" d="M12 30C12 30 2 17 2 11a10 10 0 0 1 20 0c0 6-10 19-10 19z"/></svg>';

createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.006, 40.7128], zoom: 12},
  images: {pin},
  data: {places: {type: 'Point', coordinates: [-74.006, 40.7128]}},
  layers: [
    {
      id: 'places',
      type: 'symbol',
      source: 'places',
      layout: {'icon-image': 'pin', 'icon-anchor': 'bottom'},
    },
  ],
});
```

The `viewBox` of an SVG sets its size on the map. For another size, pass `{image, width, height}`. An image on another
server needs CORS headers.

For an image that stretches around its text, such as a road sign, pass `{image, content, stretchX, stretchY}`. These
options work as in [`addImage`](https://maplibre.org/maplibre-gl-js/docs/API/type-aliases/StyleImageMetadata/) of
MapLibre GL JS.

### An image that is a template

Write a name in double braces in an SVG string, and each feature fills in its own value. This example draws a green or a
red dot from one image:

```js
import {createMap} from '@map-jr/map-jr-gl';

const dot =
  '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="{{color}}" stroke="#000"/></svg>';

createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.006, 40.7128], zoom: 12},
  images: {dot},
  data: {
    places: {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: {kind: 'school'},
          geometry: {type: 'Point', coordinates: [-74.006, 40.7128]},
        },
        {
          type: 'Feature',
          properties: {kind: 'park'},
          geometry: {type: 'Point', coordinates: [-73.996, 40.7158]},
        },
      ],
    },
  },
  layers: [
    {
      id: 'places',
      type: 'symbol',
      source: 'places',
      layout: {
        'icon-image': [
          'image',
          'dot',
          {
            params: {
              color: ['match', ['get', 'kind'], 'school', '#d6453d', '#2e7d32'],
            },
          },
        ],
      },
    },
  ],
});
```

`params` sets the value of each name. A name that is not in `params` takes the property of the feature with that name.
The map draws each different image once, up to 1000 images, so use values with few variations, such as a color for each
category.

A file from a URL cannot be a template.

## `sprite`

Adds a sprite, which is one file with many icons, to the sprite of the style. A layer names an icon of the sprite as
`id:name`:

```js
import {createMap} from '@map-jr/map-jr-gl';

createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.006, 40.7128], zoom: 12},
  sprite: [
    {
      id: 'maki',
      url: 'https://demotiles.maplibre.org/styles/osm-bright-gl-style/sprite',
    },
  ],
  data: {places: {type: 'Point', coordinates: [-74.006, 40.7128]}},
  layers: [
    {
      id: 'places',
      type: 'symbol',
      source: 'places',
      layout: {'icon-image': 'maki:circle_11'},
    },
  ],
});
```

### `SpriteInput`

<!-- ref:SpriteInput:start -->
| Name | Type | Description |
|---|---|---|
| `id` | `string` | The name of the sprite. |
| `url` | `string` | The URL of the sprite without a file extension. |
<!-- ref:SpriteInput:end -->

## `controls`

Adds buttons and other controls to the map. See [Controls](controls.md) for the list.

```js
import {createMap} from '@map-jr/map-jr-gl';
import {navigation, scale} from '@map-jr/map-jr-gl/controls';

createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  controls: [navigation(), scale({position: 'bottom-left'})],
});
```

## `plugins`

Runs plugins for MapLibre GL JS, such as deck.gl, Mapbox GL Draw and Terra Draw. A plugin can also add a
[custom layer](../examples/three.md). Wrap each plugin in [`plugin()`](maplibre-compat.md#plugin):

```js
import {createMap} from '@map-jr/map-jr-gl';
import {plugin} from '@map-jr/map-jr-gl/maplibre-compat';
import {MapLibreOverlay} from '@deck.gl/maplibre';
import {ScatterplotLayer} from '@deck.gl/layers';

const overlay = new MapLibreOverlay({layers: []});
createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.0065, 40.7085], zoom: 13},
  plugins: [plugin(overlay)],
});
// deck.gl changes its layers itself: the description stays the same.
overlay.setProps({
  layers: [
    new ScatterplotLayer({
      id: 'points',
      data: [{position: [-74.0065, 40.7085]}],
      getPosition: d => d.position,
      getRadius: 100,
      getFillColor: [230, 50, 50],
    }),
  ],
});
```

Put a plugin in the first description of the map. A map that starts without plugins cannot add one later.

## `projection`

Sets whether the map is flat or a globe. See [Globe](../guide/globe.md) and [Equal Earth](../examples/equal-earth.md)
for examples.

| `type` | What the map shows |
|---|---|
| `'mercator'` | A flat map. This is the default of most styles. |
| `'globe'` | A globe that becomes a flat map when the user zooms in to a city. |
| `'vertical-perspective'` | A globe at every zoom level. |
| `'equal-earth'` | The whole world with areas in their true proportion. |
| `'equirectangular'` | The whole world with straight lines of longitude and latitude. |
| `'albers'` | A country or a continent with areas in their true proportion. |
| `'lambert-conformal-conic'` | A country or a continent with true shapes. |
| `'identity'` | An image or a plan with its own coordinates. |
| Your own name | A projection from [`addProjection`](exports.md#addprojection). |

The four projections from `'equal-earth'` to `'lambert-conformal-conic'` become Mercator between zoom levels 4 and 8.

For `'albers'` and `'lambert-conformal-conic'`, set the middle of the map and the two latitudes where the scale is
exact:

```js
const projection = {
  type: 'albers',
  center: [-96, 37.5],
  parallels: [29.5, 45.5],
};
```

## `globalState`

Sets values that every layer of the style can read, such as a season or a language. A layer reads a value with
`['global-state', name]`:

```js
import {createMap} from '@map-jr/map-jr-gl';

const map = createMap('map', {
  style: {
    version: 8,
    state: {season: {default: 'summer'}},
    sources: {},
    layers: [
      {
        id: 'background',
        type: 'background',
        paint: {
          'background-color': [
            'match',
            ['global-state', 'season'],
            'winter',
            '#eef3f7',
            '#dfe8d5',
          ],
        },
      },
    ],
  },
  globalState: {season: 'winter'},
});
```

The `filter` of a layer can also read a value. With this filter, `map.patch({globalState: {max: 3}})` shows only the
features with a magnitude of 3 or less:

```js
const filter = ['<=', ['get', 'magnitude'], ['global-state', 'max']];
```

[`colorScheme`](#colorscheme-and-oncolorschemechange) sets the global state `color-scheme`.

## `interactiveLayers`

Lists the layers that the user can click, hover over or drag. The features of these layers are in [`onClick`](#onclick)
and in [`state.hover`](state.md#mapstate), and the cursor changes over them.

An item is the id of a layer, or an object for a layer whose features the user can drag:

<!-- ref:DraggableLayer:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `layer` **required** | `string` | | The id of the style layer. |
| `draggable` | `boolean` | `false` | Whether the user can drag the features of the layer, which must draw a GeoJSON source. |
<!-- ref:DraggableLayer:end -->

## `hoverState`

Highlights the feature under the pointer. With `hoverState: true`, the feature state `hover` is `true` for this feature,
and the layer can use another color for it:

```js
import {createMap} from '@map-jr/map-jr-gl';

const block = {
  type: 'Feature',
  id: 1,
  properties: {},
  geometry: {
    type: 'Polygon',
    coordinates: [
      [
        [-74.009, 40.707],
        [-74.004, 40.707],
        [-74.004, 40.71],
        [-74.009, 40.71],
        [-74.009, 40.707],
      ],
    ],
  },
};

createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.0065, 40.7085], zoom: 15},
  data: {blocks: block},
  layers: [
    {
      id: 'blocks',
      type: 'fill',
      source: 'blocks',
      paint: {
        'fill-color': '#2f7fd1',
        'fill-opacity': [
          'case',
          ['boolean', ['feature-state', 'hover'], false],
          0.9,
          0.5,
        ],
      },
    },
  ],
  interactiveLayers: ['blocks'],
  hoverState: true,
});
```

Each feature needs an `id`. If your GeoJSON has none, set `promoteId` on the source to the name of a property, or set
`generateId: true`.

## `onClick`

Called when the user clicks the map. List the layers whose features you need in
[`interactiveLayers`](#interactivelayers).

| Name | Type | Description |
|---|---|---|
| `point` | `{x: number; y: number}` | The place of the click in CSS pixels from the top left corner of the map. |
| `lngLat` | `[number, number]` | The position of the click. |
| `features` | `RenderedFeature[]` | The features at the click, with the top one first. |

## `onFeatureDrag`

Called while the user drags a feature. Set `draggable` for its layer in `interactiveLayers`, and write the new position
into your data:

```js
import {createMap} from '@map-jr/map-jr-gl';

const dot = lngLat => ({
  type: 'Feature',
  id: 1,
  properties: {},
  geometry: {type: 'Point', coordinates: lngLat},
});

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.0065, 40.7085], zoom: 14},
  data: {dot: dot([-74.0065, 40.7085])},
  layers: [
    {
      id: 'dot',
      type: 'circle',
      source: 'dot',
      paint: {'circle-radius': 10, 'circle-color': '#d6453d'},
    },
  ],
  interactiveLayers: [{layer: 'dot', draggable: true}],
  onFeatureDrag: event => map.patch({data: {dot: dot(event.lngLat)}}),
});
```

Only features of a GeoJSON source can be dragged. If the source has many features, keep the dragged feature in a small
source of its own until `phase` is `'end'`, so that the drag stays smooth.

To let the keyboard move a point too, use a [draggable marker](../examples/draggable-marker.md).

<!-- ref:FeatureDrag:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `phase` **required** | `'start' \| 'move' \| 'end'` | | The part of the drag: `'start'` once, `'move'` for each movement, and `'end'` at the release. |
| `id` | `number \| string` | | The id of the feature in its source, or `undefined` when it has none. |
| `source` **required** | `string` | | The id of the feature's source. |
| `layer` **required** | `string` | | The id of the style layer whose feature the user pressed. |
| `lngLat` **required** | `[number, number]` | | The new position, `[lng, lat]`. |
| `startLngLat` **required** | `[number, number]` | | The position of the pointer at the press, `[lng, lat]`. |
| `feature` **required** | [`RenderedFeature`](types.md#renderedfeature) | | The feature at the press, with its geometry before the drag. |
<!-- ref:FeatureDrag:end -->

## `maxBounds`

Keeps the view inside a box, such as `[[-74.3, 40.45], [-73.65, 40.95]]`. The user cannot zoom out past the box. A globe
ignores `maxBounds`.

## `renderWorldCopies`

A flat map repeats the world to the east and west. Set `renderWorldCopies: false` to show the world once.

## `loadingGrid`

Shows a faint grid where the tiles have not loaded yet, so that the user sees the map move. Pass a CSS color for the
lines, or `false` to remove the grid.

## `scaleFactor`

Enlarges all labels and icons of the map, for a user who needs larger text:

```js
import {createMap} from '@map-jr/map-jr-gl';

const description = {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.0065, 40.7085], zoom: 13.6},
  scaleFactor: 1.5,
};
const map = createMap('map', description);
// Back to the sizes of the style:
map.update({...description, scaleFactor: 1});
```

## `interactive`

Set `interactive: false` for a map that the user cannot move. `onClick` and `state.hover` still work. To turn off single
gestures, pass an object:

```js
import {createMap} from '@map-jr/map-jr-gl';

createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.0065, 40.7085], zoom: 13.6},
  interactive: {scrollZoom: false, dragRotate: false},
});
```

### `Gestures`

A gesture that you leave out stays on.

| Key | Gesture |
|---|---|
| `dragPan` | Drag to move the map. |
| `scrollZoom` | Scroll to zoom. |
| `dragRotate` | Drag with the right button, or with Ctrl, to turn and tilt the map. |
| `doubleClickZoom` | Double click or double tap to zoom in. |
| `touchZoomRotate` | Pinch to zoom and turn the map. |
| `touchPitch` | Drag two fingers up or down to tilt the map. |
| `keyboard` | The arrow keys, plus and minus. |
| `boxZoom` | Shift and drag to zoom to a box. |

## `cooperativeGestures`

Use `cooperativeGestures: true` for a map in a page that scrolls. The wheel then zooms the map only with Ctrl (⌘ on a
Mac), and two fingers move the map. The map shows a hint with this rule. Set the text of the hint in
[`locale`](#locale).

## `colorScheme` and `onColorSchemeChange`

Sets whether the map is light or dark. `'auto'` follows the dark mode of the device. The value applies to the controls,
the popups, and every style that supports dark mode. See [Styles and dark mode](../guide/color-scheme.md) for examples.

If you add the control [`colorScheme()`](controls.md#colorscheme) and keep the description in the state of your app,
store the new value in `onColorSchemeChange`. Your next `update` otherwise returns to the old scheme.

## `darkModeSelector`

Makes `colorScheme: 'auto'` follow the dark mode of your site instead of the device. Pass a CSS selector that matches
the map's container or one of its ancestors in dark mode:

```js
import {createMap} from '@map-jr/map-jr-gl';

// The page sets <html class="dark"> for its dark mode.
createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  colorScheme: 'auto',
  darkModeSelector: '.dark',
});
```

## `locale`

Translates the texts of the controls, the popups and the hints. See
[The texts of the controls](controls.md#the-texts-of-the-controls) for the keys.

```js
import {createMap} from '@map-jr/map-jr-gl';

createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  locale: {
    'NavigationControl.ZoomIn': 'Zoom avant',
    'NavigationControl.ZoomOut': 'Zoom arrière',
  },
});
```

`locale` does not change the language of the labels on the map.

## `padding`

Keeps space free at the sides of the map, such as under a side panel. The center of the view is then the center of the
free area. Pass a number for all sides, or an object:

```js
import {createMap} from '@map-jr/map-jr-gl';

createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  padding: {left: 320},
});
```

To add space around an area for one move, use `fitPadding` in [`moveTo`](map.md#moveto) instead.

## `transformRequest`

Changes a request before the map sends it, for example to add an access token. Return the new `url`, `headers`,
`credentials` or `referrerPolicy`, or return `undefined` to keep the request as it is:

```js
import {createMap} from '@map-jr/map-jr-gl';

const token = sessionStorage.getItem('tiles-token');

createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  transformRequest: (url, resourceType) =>
    resourceType === 'Tile' &&
    new URL(url, location.href).host === 'tiles.example.com'
      ? {url, headers: {Authorization: 'Bearer ' + token}}
      : undefined,
});
```

> [!WARNING]
> Compare the host of the URL before you add a token, as this example does. A style can name any server, and your token
> must not go to another server.

The second parameter is `'Style'`, `'Source'`, `'Tile'`, `'Glyphs'`, `'SpriteJSON'`, `'SpriteImage'`, `'Image'` or
`'Font'`.

## `renderer`

Sets where the map draws. `'auto'` is right for most maps.

| Value | Where the map draws |
|---|---|
| `'auto'` | In a worker, so that your page stays responsive. A map with markers or popups draws on the main thread, so that they move exactly with the map. |
| `'worker'` | In a worker. Markers and popups can follow the map with a small delay. |
| `'main'` | On the main thread. |

### A map on a hidden page

A map in a background tab does not draw new data until the user returns to the tab. The events `render` and `idle` also
wait. To create an image of a map in a background tab, call [`toBlob`](map.md#toblob), which works if the map draws in a
worker.

## `attribution`

Sets how the map shows the credits of its data. The credits are in the bottom right corner by default.

<!-- ref:AttributionOptions:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `compact` | `boolean` | true when the map is 640 CSS pixels wide or narrower, else false | Whether the attribution is a button that opens the credits. |
| `customAttribution` | `string \| string[]` | | Your own credits, in addition to those of the sources. |
<!-- ref:AttributionOptions:end -->

> [!WARNING]
> Most data providers require their attribution. If you set `attribution: false`, show the credits elsewhere on the
> page.

## `hash`

Keeps the view in the URL of the page, so that a link or a reload shows the same view. With `hash: true`, the URL ends
in `#zoom/lat/lng`. A rotated map adds `/bearing`, and a tilted map adds `/bearing/pitch`.

A view in the URL overrides [`initialView`](#initialview), including its `bounds`, and [`view`](#view-and-onviewchange).

To keep other values in the URL too, set a name. `hash: 'map'` writes `#map=zoom/lat/lng`.

## See also

- [The map](map.md), for `update` and `patch`
- [Types](types.md), for positions, bounds and layers
- [Vue](vue.md), [React](react.md) and [Svelte](svelte.md), for the same fields as props
