# The description

The description is one object that defines everything the map shows: its style, data, layers, view and controls.

To change the map, pass the fields that change to [`patch`](map.md#patch). To replace the whole description, pass a new
one to [`update`](map.md#update), which resets each field that you leave out to its default.

```js
import {createMap} from '@map-jr/map-jr-gl';

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.0065, 40.7085], zoom: 13.6},
});
```

A field with the value `null` is the same as a field that you leave out. For [`terrain`](#terrain), [`sky`](#sky),
[`light`](#light) and [`transition`](#transition), `null` also removes the value that the style sets.

## `MapDescription`

<!-- ref:MapDescription:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| [`style`](#style) **required** | `string \| StyleSpecification \| `[`StylePair`](#stylepair) | | The style: a style object, the URL of a style, or `{light, dark}` with one style for the light and one for the dark color scheme. |
| [`sources`](#sources) | `Record<string, SourceInput> \| null` | | Sources to add to the style, by id. |
| [`layers`](#layers) | `LayerInput[] \| null` | | Layers to add to the style, in order. |
| [`terrain`](#terrain) | `TerrainSpecification \| null` | | 3D terrain from a raster-dem source, for example `{source: 'dem', exaggeration: 1.5}`, in place of the `terrain` of the style. |
| [`sky`](#sky) | `SkySpecification \| null` | | The sky in place of the `sky` of the style: the gradient above the horizon, the fog on 3D terrain, the atmosphere of the globe and space with its stars, for example `{'sky-color': '#88c6fc'}`. |
| [`light`](#light) | `LightSpecification \| null` | | The light in place of the `light` of the style: the light on `fill-extrusion` layers and the direction of the sun of the atmosphere of the globe, for example `{anchor: 'map', intensity: 0.6}`. |
| [`transition`](#transition) | `TransitionSpecification \| null` | | The transition of changed paint values in place of the `transition` of the style, as `{duration, delay}` in milliseconds, for example `{duration: 0}` for changes at once. |
| [`fonts`](#fonts) | `FontFaces \| null` | | Web fonts for labels, by `text-font` name: a URL, or a list of `{url, 'unicode-range'}` as in `font-faces` of the style specification. |
| [`initialView`](#initialview) | [`InitialView`](types.md#initialview)` \| null` | | The view when the map is created: a center, zoom, bearing, pitch and roll, or `bounds` to fit. |
| [`view`](#view-and-onviewchange) | [`ViewInput`](types.md#viewinput)` \| null` | | A view that the application controls. |
| [`onViewChange`](#view-and-onviewchange) | `((view: `[`View`](state.md#view)`) => void) \| null` | | Called with the first view once, right after `createMap` returns, and then with the new view at each change of the view. |
| [`data`](#data) | `Record<string, GeoJSON \| string> \| null` | | GeoJSON data or the URL of GeoJSON, by the id of a GeoJSON source of the style or of `sources`. |
| [`animations`](#animations) | `LayerAnimation[] \| null` | | Paint values that go between two values, again and again, for example the halo of a location dot that grows and fades. |
| [`follow`](#follow-and-onfollowend) | `FollowInput \| null` | | The live point that the center of the camera follows at each frame, in the same frame as the point is drawn. |
| [`onFollowEnd`](#follow-and-onfollowend) | `(() => void) \| null` | | Called when the user or `moveTo` ends the follow of `follow`. |
| [`images`](#images) | `Record<string, ImageInput> \| null` | | Images for `icon-image` and the pattern properties of style layers, by name: an SVG document as a string, the URL of an image, or `{image, width, height}`. |
| [`sprite`](#sprite) | [`SpriteInput`](#spriteinput)`[] \| null` | | Sprites to add to the sprite of the style, as `[{id: 'pins', url: 'https://example.com/sprites/pins'}]`. |
| [`controls`](#controls) | `ControlSpec[] \| null` | | Controls from `@map-jr/map-jr-gl/controls`, for example `[navigation(), scale()]`. |
| [`plugins`](#plugins) | `PluginSpec[] \| null` | | Plugins for MapLibre GL JS, each made with `plugin()` of `@map-jr/map-jr-gl/maplibre-compat`, for example `[plugin(new MapboxOverlay({layers}))]`. |
| [`projection`](#projection) | `ProjectionSpecification \| null` | | The projection in place of the `projection` of the style, as `{type: 'globe'}`: `type` is a built-in name, such as `equal-earth` or `albers`, or a name of `addProjection` (`EPSG:3413`). |
| [`globalState`](#globalstate) | `Record<string, unknown> \| null` | | Values for the `global-state` expressions of the style, by name, for example `{season: 'winter'}`. |
| [`interactiveLayers`](#interactivelayers) | `InteractiveLayer[] \| null` | | The style layers that respond to the pointer: their features appear in [`state.hover`](state.md#mapstate) and in `onClick`. |
| [`hoverState`](#hoverstate) | `boolean \| null` | `false` | Whether the top feature of `interactiveLayers` under the pointer has the feature state `hover: true`, for `feature-state` expressions. |
| [`onClick`](#onclick) | `((event: MapPointer) => void) \| null` | | Called for each click on the map, with the point, the position and the features of `interactiveLayers` at the point. |
| [`onFeatureDrag`](#onfeaturedrag) | `((event: `[`FeatureDrag`](#onfeaturedrag)`) => void) \| null` | | Called while the user drags a feature of a draggable entry of `interactiveLayers`: once with `phase: 'start'`, at most once in each frame with `'move'`, and once with `'end'`. |
| `onError` | `((error: Error, info: MapErrorInfo) => void) \| null` | | Called with each error of the map, such as a style or a tile that does not load, and without it the map writes each error to the console. |
| `minZoom` | `number \| null` | `-2` | The smallest zoom level of the map. |
| `maxZoom` | `number \| null` | `22` | The largest zoom level of the map. |
| `maxPitch` | `number \| null` | `60` | The largest pitch of the map in degrees, at most 180, where a pitch above 90 looks up. |
| `centerElevation` | `number \| null` | | The height of the map center in meters above sea level, which keeps the camera above the ground at a pitch above 90 when it is high enough. |
| [`renderWorldCopies`](#renderworldcopies) | `boolean \| null` | `true` | Whether copies of the world are drawn beside it, as in MapLibre GL JS. |
| [`loadingGrid`](#loadinggrid) | `boolean \| string \| null` | `true` | Whether the map draws a faint grid where it has no tile to draw yet, nor a tile of another zoom level that stands in, so that a movement shows while the tiles load. |
| [`scaleFactor`](#scalefactor) | `number \| null` | `1` | How many times larger the map draws the text and the icons of every symbol layer, for a reader who wants larger labels. |
| [`maxBounds`](#maxbounds) | `Bounds \| null` | | A box that the view cannot leave, as `[[west, south], [east, north]]` or `[west, south, east, north]`. |
| `cursor` | `string \| null` | | The CSS cursor over the map in place of the default, which is `pointer` over a feature of `interactiveLayers`. |
| [`cooperativeGestures`](#cooperativegestures) | `boolean \| null` | `false` | Whether the wheel zooms only with Ctrl (⌘ on a Mac) and a touch pans only with two fingers, for a map in a page that scrolls. |
| [`interactive`](#interactive) | `boolean \| Gestures \| null` | `true` | Whether the user can move the map with the mouse, touch and keyboard, while `onClick` and `state.hover` work either way. |
| [`colorScheme`](#colorscheme-and-oncolorschemechange) | `ColorScheme \| null` | `'light'` | The color scheme of the controls, the popup and the attribution. |
| [`darkModeSelector`](#darkmodeselector) | `string \| null` | | A CSS selector that matches the container of the map, or an ancestor of it, while the page is dark, for example `'.dark'` for `<html class="dark">`. |
| [`onColorSchemeChange`](#colorscheme-and-oncolorschemechange) | `((colorScheme: ColorScheme) => void) \| null` | | Called with the new value when the control `colorScheme()` changes `colorScheme`. |
| [`locale`](#locale) | `Record<string, string> \| null` | | The texts of the controls, the popup, the marker and the hint of `cooperativeGestures`, by the keys of MapLibre GL JS, for example `{'NavigationControl.ZoomIn': 'Zoom avant'}`. |
| [`padding`](#padding) | `PaddingInput \| null` | `0` | Space in CSS pixels at the sides of the map that the view keeps free, for example under a side panel: one number for all sides, or `{top, right, bottom, left}` with 0 for a side that is left out. |
| [`transformRequest`](#transformrequest) | `RequestTransform \| null` | | A function that changes a request before the map sends it, as `transformRequest` of MapLibre GL JS. |
<!-- ref:MapDescription:end -->

## `MapSetup`

Write these fields in the description, with the other fields. The map reads them only when it is created, and
ignores a change in a later description. To change one, destroy the map and create a new one.

<!-- ref:MapSetup:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| [`renderer`](#renderer) | `Renderer \| null` | `'auto'` | The thread that renders the map. |
| `fontFamily` | `string \| null` | `'"Noto Sans", "Helvetica Neue", Arial, sans-serif'` | The CSS font family for labels that have no glyph file and no web font, after the names of `text-font`. |
| `antialias` | `boolean \| null` | `false` | Whether the canvas uses multisample antialiasing. |
| [`attribution`](#attribution) | `false \| `[`AttributionOptions`](#attributionoptions)` \| null` | | The options of the built-in attribution (`{compact, customAttribution}`), or `false` to hide it when the page shows the credits itself. |
| [`hash`](#hash) | `boolean \| string \| null` | `false` | `true` keeps the view in the hash of the URL (`#zoom/lat/lng/bearing/pitch`), and a string keeps it in the parameter of that name. |
| `nonce` | `string \| null` | | The nonce of a [Content Security Policy](../guide/loading.md#content-security-policy) with `style-src 'nonce-…'`, for the style sheet of the map. |
<!-- ref:MapSetup:end -->

## `style`

| Form | What the map does |
|---|---|
| The URL of a style, as a string | Loads the style from that URL. |
| A style object of the MapLibre style specification | Draws it. |
| A [`StylePair`](#stylepair), `{light, dark}` | Draws the style that matches the resolved [`colorScheme`](#colorscheme-and-oncolorschemechange), and loads the other style when the scheme changes. |

When the scheme changes, the map keeps the old style, the class `map-jr-dark`, `state.colorScheme` and the global state `color-scheme` as they are until the style of the new scheme is applied, and then changes them together.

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

The map compares styles by content, so a new object with the same content changes nothing. It applies a changed
`style` in place where it can: when only the layers of a style object changed, the map updates those layers. For any
other change, the map loads the new style. It then draws the map from the start, as when the map is created, and
keeps the view and the other fields of the description.

In the main entry (`@map-jr/map-jr-gl`), a raster layer that does not set `raster-fade-duration` shows a new tile at
once, because the default is 0. The compat entry (`@map-jr/map-jr-gl/maplibre-compat`) fades the tile in over 300 ms,
as MapLibre GL JS does.

As in MapLibre GL JS, the fade belongs to the source: when the style loads, each source takes the
`raster-fade-duration` of its last raster layer. A raster source that is added later (in `sources`, or by a change of
`style` that the map applies in place) has no fade, so the tiles of its layers show at once. A change of
`raster-fade-duration` of a layer gives its source that value, and the source fades its next tiles with it.

### `StylePair`

<!-- ref:StylePair:start -->
| Name | Type | Description |
|---|---|---|
| `light` | `string \| StyleSpecification` | The style for the light color scheme: a style object or the URL of a style. |
| `dark` | `string \| StyleSpecification` | The style for the dark color scheme: a style object or the URL of a style. |
<!-- ref:StylePair:end -->

### Color values

A color of a style is a string in one of these CSS formats. Both entries read the same formats, and they ignore case and the spaces around the string.

| Format | Examples | Notes |
|---|---|---|
| Name | `red`, `rebeccapurple`, `transparent` | The 148 CSS color names. System colors such as `canvas` and `currentcolor` are not colors. |
| Hex | `#f00`, `#f008`, `#ff0000`, `#ff000080` | 3, 4, 6 or 8 digits. The last digit or pair is the alpha. |
| `rgb()`, `rgba()` | `rgb(255, 0, 0)`, `rgba(255, 0, 0, 0.5)`, `rgb(255 0 0 / 50%)`, `rgb(100% 0% 0%)` | Channels from 0 to 255 or from 0% to 100%, all in one unit. Alpha from 0 to 1 or from 0% to 100%. A value outside the range is clamped to it. |
| `hsl()`, `hsla()` | `hsl(120, 100%, 50%)`, `hsla(240, 100%, 50%, 0.5)`, `hsl(240deg 100% 50% / 25%)` | Hue in degrees (the unit `deg` is optional), saturation and lightness in percent (the `%` is required). |
| `oklab()` | `oklab(62.8% 0.225 0.126)`, `oklab(0.7 0.1 0.05 / 0.2)` | Lightness from 0 to 1 or 0% to 100%. For `a` and `b`, 100% is 0.4. Separated by spaces, with `/` before the alpha. `none` is 0. |
| `oklch()` | `oklch(70% 0.1 30)`, `oklch(0.6 0.1 0.25turn / 50%)` | The hue is in degrees, or has the unit `deg`, `grad`, `rad` or `turn`. For the chroma, 100% is 0.4. |
| `color(display-p3 …)` | `color(display-p3 1 0 0)`, `color(display-p3 100% 0% 0% / 50%)` | Red, green and blue from 0 to 1 or 0% to 100%. The map converts the color to sRGB and clips it to the gamut of sRGB. |

The expression `['to-color', …]` and the colors of `['interpolate-oklab', …]` and `['interpolate-oklch', …]` read the same strings. Other CSS formats, such as `hwb()`, `lab()`, `lch()` and `color(srgb …)`, cannot be read.

`rgb()` and `hsl()` clamp a saturation, a lightness, a channel and an alpha that is outside its range, and they read no unit for the hue other than `deg`. They use one separator style: all commas, or spaces with an optional `/` before the alpha.

A string that cannot be read is not a color, and the property uses its default value. A number that is not valid, such as `rgb(a, b, c)`, makes the string unreadable.

## `sources`

Adds sources to the style, by id. The [MapLibre style specification](https://maplibre.org/maplibre-style-spec/sources/)
describes the form of a source. A source with the id of a source in the style replaces it. [`layers`](#layers) has an
example.

- To read a [PMTiles](../recipes/pmtiles.md) archive, give a `url` that ends in `.pmtiles`.
- When the features of a GeoJSON source change, put them in [`data`](#data) under the same id. Set only the options of
  the source here.
- See [Video and canvas](#video-and-canvas) to draw a video or a `<canvas>` of your page.

Map Jr. GL adds these options to the specification:

| Option | Source types | Use it to |
|---|---|---|
| [`live`](#live) | `geojson` | Show points that move. |
| [`heightMode`](#heightmode) | `geojson` | Draw lines and circles in the air. |
| [`geometrySeed`](#geometryseed) | `vector` | Color the parts of one feature differently. |
| [`sparse`](#sparse) | `vector` | Choose what shows where the server has no tile. |
| [`preload`](#preload) | `vector`, `raster`, `raster-dem`, `geojson` | Load a hidden layer early. |

### `sparse`

Sets what the map shows where the server has no vector tile. Many tilesets leave out empty tiles, such as open ocean, and
answer HTTP 404 for them.

By default, the map fills the gap with the nearest tile from a lower zoom level. Set `sparse: false` to leave the area
empty. This also avoids the extra requests for the lower zoom levels.

### `preload`

Loads the tiles of a source while its layers are hidden, so that a layer appears at once when you show it. Set
`preload: true` for a layer that people turn on with a button, such as traffic or relief shading. The default is `false`.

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

### Video and canvas

A source of the type `video` or `canvas` has the four corners of its picture on the map in `coordinates`. A `raster` layer
draws it.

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

A video plays in a loop without sound. For a canvas, set `canvas` to the id of the element. The map copies the canvas in
each frame. Set `animate: false` when the canvas does not change.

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

The number is the property `$seed`, a whole number from 0 to 4294967295. Use `%` to choose one of a few values from it, as
the example does. To use another property name, pass that name, such as `geometrySeed: 'tone'`.

Paint properties can read the seed, and so can the layout properties of a `symbol` layer. Filters and queries cannot. A
shape can have a different seed at another zoom level, so do not use it as an id.

### `heightMode`

Draws the lines and circles of a `geojson` source at the height of their third coordinate, in meters. Use it for a flight
track or a power line. [Draw a flight track in the air](../recipes/flight-track.md) has a complete example.

| Value | Position of `[lng, lat, z]` |
|---|---|
| `'none'` | On the ground. This is the default. |
| `'ground'` | `z` meters above the terrain. |
| `'absolute'` | `z` meters above sea level. |

- Symbols and fills stay on the ground. To raise a symbol, put its height in a property `h`. Then set
  `'symbol-height-offset': ['get', 'h']` and `'symbol-height-anchor': 'absolute'` on its layer.
- A click finds a raised line at its place on the ground, and not where the map draws it.
- Server rendering draws a raised line on the ground.

## `layers`

`layers` adds layers to the style. It does not replace the layers of the style.

Each item is a layer of the MapLibre style specification, with one more optional member: `before`. `before` is the
id of a style layer, and the map inserts the new layer below that layer. Without `before`, the map adds the new
layer above all other layers.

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

The map applies a change of `layers` in place. A new paint value transitions from the old value: see
[`update`](map.md#update). Only a new `type`, `source` or `source-layer` of a layer
[loads the style again](#style).

## `terrain`

`terrain` sets the 3D terrain of the map.

| Value | The map draws |
|---|---|
| `{source, exaggeration}` | 3D terrain from the `raster-dem` source with the id `source`. It overrides the `terrain` of the style. `exaggeration` is 1 by default. |
| `null` | No 3D terrain. `null` overrides the `terrain` of the style. |
| `undefined`, or no field | The terrain of the style. |

A change of `terrain` changes the terrain of the map and does not load the style again. See [Terrain and
elevation](../guide/terrain.md).

## `sky`

`sky` sets the sky of the map in place of the root property `sky` of the style: the gradient above the horizon, the
fog on 3D terrain, the atmosphere around the globe, and the space, the stars and the Milky Way around the globe.

| Value | The map draws |
|---|---|
| `{'sky-color': '#88c6fc', …}` | This sky. It replaces the whole `sky` of the style, so a property that it leaves out has its default. |
| `null` | No sky: no gradient, no fog, no atmosphere and no stars. |
| `undefined`, or no field | The `sky` of the style. |

The type is `SkySpecification`: the properties of `sky` of the style specification (`sky-color`, `horizon-color`,
`fog-color`, `fog-ground-blend`, `horizon-fog-blend`, `sky-horizon-blend` and `atmosphere-blend`), and `space-color`,
`star-intensity` and `milky-way-intensity`, which MapLibre GL JS does not have (see [Stars and the color of
space](../guide/globe.md#stars-and-the-color-of-space)). A value can be a zoom function or an expression, as in the style.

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

A change of `sky` changes the sky at once, with no transition, and does not load the style again. See [The root
property `sky`](maplibre-differences.md#the-root-property-sky-setsky-getsky) for what the map draws of it.

## `light`

`light` sets the light of the map in place of the root property `light` of the style. The light shades the sides of
`fill-extrusion` layers, and its `position` and `anchor` give the direction of the sun of the atmosphere around the
globe.

| Value | The map draws |
|---|---|
| `{anchor, position, color, intensity}` | This light. It replaces the whole `light` of the style, so a property that it leaves out has its default. |
| `null` | The default light of the style specification. |
| `undefined`, or no field | The `light` of the style. |

The type is `LightSpecification`, the `light` of the style specification: `anchor` (`'map'` or `'viewport'`,
default `'viewport'`), `position` (`[radial, azimuthal, polar]`, default `[1.15, 210, 30]`), `color` (default
`'#ffffff'`) and `intensity` (0 to 1, default 0.5).

A change of `light` changes the light at once and does not load the style again.

## `transition`

`transition` sets how a changed paint value moves to its new value, in place of the root property `transition` of the
style. It is `{duration, delay}` in milliseconds.

| Value | A changed paint value |
|---|---|
| `{duration, delay}` | Waits for `delay` and then moves over `duration`. A key that it leaves out has its default. |
| `null` | Moves with the default `{duration: 300, delay: 0}`. |
| `undefined`, or no field | Moves with the `transition` of the style. |

`{duration: 0}` makes every change of a paint value instant. A `*-transition` property of a layer comes before
`transition`. A new `transition` applies to the paint values that change in the same `update` and after it, and a
transition that runs keeps its time. See [`update`](map.md#update) for the paint values that transition.

The other root properties of the style, such as `glyphs`, `center` and `zoom`, have no field. To change `glyphs`,
pass a new `style`: a new glyph server goes with new `text-font` names in the layers of the style. A style without
`glyphs` draws the text of a layer of `layers` with the web fonts of [`fonts`](#fonts) and the fonts of the browser.

## `fonts`

`fonts` sets web fonts for the `text-font` names of the style.

```ts
type FontFaces = Record<
  string,
  string | {url: string; 'unicode-range'?: string[]}[]
>;
```

- Each key is a `text-font` name of the style, such as `Noto Sans Bold`.
- A value can be the URL of the font file for that name, as a string.
- A value can also be a list with one item for each font file. `url` is the file, and `unicode-range` is the list of the character
  ranges that the file covers.

This is the type of `font-faces` in the MapLibre style specification.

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

- When the style has `glyphs`, a web font draws each character that its `unicode-range` covers (all characters
  without one) for the labels whose `text-font` names it, and the map requests no glyph file for that character, as
  MapLibre GL JS does. The glyph files draw the other characters. While the web font loads, those labels wait for it.
  When it fails to load, the glyph files draw its characters. A style without `glyphs` draws all text with the web fonts
  and the fonts of the browser.
- The map reads the weight and the style of a font from words such as `Thin`, `Extra Light`, `Bold`, `Semibold`, `Light` and `Italic` in
  its name. The rest of the name is the CSS family. So `Open Sans Semibold Italic` is the family `Open Sans` at
  weight 600 in italic.
- An entry in `fonts` overrides the entry with the same name in the `font-faces` of the style.
- The web fonts of a map (`fonts` and `font-faces`) draw only the labels of that map, on both renderers. On the main
  renderer, the map adds them to `document.fonts` under a name of its own and takes them out when it is removed. A
  font that the page declares itself, with `@font-face` or `document.fonts.add`, still draws the labels of every map
  of the page on the main renderer that names its family.
- A relative URL is resolved against the URL of the page.
- The map reports a font file that does not load to `onError`. The labels then use the next name in their
  `text-font`, and then `fontFamily`.

## `initialView`

`initialView` (`InitialView`) sets the camera once, when the map is created. After that, the user moves the map. To
move it from code, call [`map.moveTo`](map.md#moveto) or set [`view`](#view-and-onviewchange).

| Name | Type | Default | Description |
|---|---|---|---|
| `center` | `Position` | `[0, 0]` | The center as `[lng, lat]`. |
| `zoom` | `number` | `0` | The zoom. |
| `bearing` | `number` | `0` | The bearing in degrees. |
| `pitch` | `number` | `0` | The pitch in degrees. |
| `bounds` | `Bounds` | | A box that the map fits into the view: `[[west, south], [east, north]]` or `[west, south, east, north]`. It overrides `center` and `zoom`. |
| `fitPadding` | `PaddingInput` | `0` | Space around `bounds` in CSS pixels: a number, or `{top, right, bottom, left}`. |
| `fitMaxZoom` | `number` | `maxZoom` of the description | The highest zoom of the fit to `bounds`. |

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

Two other fields can override `initialView` when the map is created:

- When the description also has [`view`](#view-and-onviewchange), each member of `view` overrides the same member of
  `initialView`, and the map ignores `bounds`. The development build warns once ([E1148](messages.md#e1148)).
- With [`hash`](#hash), a view in the URL of the page overrides `center`, `zoom`, `bearing`, `pitch` and
  `bounds`. The map then does not fit `bounds`.

With a first view from the server in the element (see [Server rendering](../guide/server-rendering.md)), the map
does not fit `bounds` to the element at the start. It starts at the center and the zoom that the first view shows, so
that the hand-off does not move the map. When the size of the element changes after the hand-off, and the map has
not moved since it started, the map fits `bounds` to the new size.

## `view` and `onViewChange`

When the description has `view`, the application controls the view. The application stores each view that
`onViewChange` reports and passes it back in the next description. To move the map, it passes a different view.
`onViewChange` receives the first view once, right after `createMap` returns and before `load`, and then each change.
A view that it reported does not move the map when it comes back in `view`.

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

`view` (`ViewInput`) has `center`, `zoom`, `bearing` and `pitch`. Each is optional. The map applies a new `view`
with no animation. To animate the camera, call [`map.moveTo`](map.md#moveto) with `duration` in milliseconds or with
`fly: true`: `map.moveTo({...view, duration: 500})`.

`onViewChange` receives a `View`: the same four members and `bounds`. `bounds` is the smallest box
`[[west, south], [east, north]]` that contains the visible map.

A `view` with the values of a view that the map reported does not move the map. So to return to a view that the
application stored a moment ago, call `map.moveTo(stored)`.

## `data`

Sets the features of GeoJSON sources, by source id. Use it for data that changes while the map is on the page. Each value
is GeoJSON or the URL of a GeoJSON file. If the source does not exist yet, the map creates it.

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

`animations` animates paint values of layers. Each item names a layer and, for each paint property, the two values
that the property goes between. The map evaluates the value at each frame and builds no tile again, so a loop costs
no work on the page. This field exists only in `@map-jr/map-jr-gl`; the compat entry does not have it.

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

- Only a number or a color is animated. Another property gets the message [E1870](messages.md#e1870) and keeps its
  value.
- In a layer of tiles, the value is the same for every feature. A value that reads `get` or `feature-state` gets
  the message [E11870](messages.md#e11870). In a layer of a [`live`](#live) source, a value can read the properties
  of the point.
- The paint property `line-dash-offset` of this library moves the dashes of a line, and an item that animates it
  makes the dashes move along the line. See [Show a moving location dot that the map follows](../recipes/animation.md), where the route has moving dashes.
- While an item is in `animations`, its values replace the paint values of the layer. When the item is removed, the
  layer returns to its own paint value.
- When the user asks for reduced motion (`prefers-reduced-motion: reduce`), the layer keeps the first of the two
  values, unless the item has `essential: true`. The map follows a change of the setting while it runs.
- The map draws no frame for a loop while the element of the map is scrolled out of view, and none while the page is
  hidden (`document.hidden` is `true`). The map follows the event `visibilitychange` of the page: the loops stop when
  the page is hidden and run again when it is visible, with no call from your code. The camera, the tiles and the state
  of the map are not paused.
- A map with animations reports `idle` once its style and tiles have loaded: `idle`, `state.idle` and `toBlob()` do
  not wait for a loop.
- The code of the animations loads on demand, with one request, at the first item of `animations`, the first
  [`live`](#live) source or the first [`follow`](#follow-and-onfollowend). A map without them does not request it. See
  [Loading](../guide/loading.md).

### `LayerAnimation`

| Field | Type | Default | Description |
|---|---|---|---|
| `layer` | `string` | | The id of a layer of the style or of `layers`. |
| `paint` | `Record<string, [unknown, unknown]>` | | For each paint property, the two values that it goes between, for example `{'circle-radius': [8, 24]}`. |
| `duration` | `number` | | The time of one pass, in milliseconds. |
| `delay` | `number` | `0` | Moves the start of the passes later, in milliseconds. |
| `repeat` | `boolean \| 'alternate'` | `true` | `true` starts each pass again at the first value, `'alternate'` goes back and forth, and `false` makes one pass. |
| `easing` | `'linear' \| 'ease' \| 'ease-out'` | `'linear'` | The curve of a pass. |
| `essential` | `boolean` | `false` | Whether the animation runs when the user asks for reduced motion. |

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

Draws a line through the last positions of each point, up to the point itself. Set `trail` on the source, and add a `line`
layer of the same source.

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
```

- The map collects the positions as you send them. To start with a history, add `trail` to the feature the first time that
  you send it.
- The line has the properties of its point, so `'line-color': ['get', 'color']` gives each trail its own color.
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

By default, the map jumps to the point. To move there instead, set `duration` or `fly`. The options `zoom`, `bearing` and
`pitch` set the view at the end of the move.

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

`images` provides the images that the style layers draw, such as the icon of a marker. A symbol layer refers to an
image in `images` by its name, in `icon-image`. An image here overrides the image of the
sprite that has the same name. [`map.patch`](map.md#patch) merges `images` by key, so `map.patch({images: {pin}})` adds
or replaces one image and keeps the others, and a key that is `null` removes its image.

A URL in `images` is relative to the page. A relative URL in `metadata["map-jr:images"]` of a style is relative to the URL of the style.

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

A value (`ImageInput`) is one of these:

| Value | The image |
|---|---|
| An SVG document as a string (`'<svg …>…</svg>'`) | The SVG, drawn at the pixel density of the screen. Its size in CSS pixels is that of its `viewBox`, or else of its `width` and `height` attributes. |
| The URL of an image, as a string | The image at that URL. The server of the image must permit the request (CORS). An SVG file has the size of an SVG document as a string (see below). |
| An `ImageBitmap`, a canvas, an image element or `ImageData` | The pixels of the object. |
| `{image, width, height, pixelRatio}` | One of the values above as `image`, with its size in CSS pixels. `stretchX`, `stretchY`, `content`, `textFitWidth` and `textFitHeight` work as in `addImage` of MapLibre GL JS. |

An SVG file from a URL of up to 200 000 bytes has the size of an SVG document given as a string. A longer SVG file
has the size that the browser gives it, which is 150 × 150 CSS pixels in Chromium when the file has no `width` and
`height`.

An SVG document with slots (`{{name}}`) is a template: each feature fills the slots. See
[An image that is a template](#an-image-that-is-a-template).

The map draws an SVG document as an image (`<img>`), so no script, event handler or link of the SVG runs in the page.
The server render (`@map-jr/map-jr-gl/server`) puts the SVG into the page, so it keeps only the drawing elements and
attributes of the image: see [`images` of the server](server.md#images).

To replace a bitmap or a canvas, pass a new object. The map reports an image that does not load to `onError`, with
the name of the image, and draws the layer without it.

### An image that is a template

An SVG document that contains slots, written `{{name}}`, is a template. The map draws one image for each different
set of values of the slots, and each feature gets the image with its own values. A template is an SVG document as a
string in `images`, in `metadata["map-jr:images"]` of the style, or in `addImage` of the compat entry
(`@map-jr/map-jr-gl/maplibre-compat`). An SVG file from a URL is not a template, and its slots are not filled.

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

- A slot name has letters, digits, `_` and `-`. Spaces inside the braces are allowed, so `{{ color }}` is the slot
  `color`. A slot can stand anywhere in the text of the SVG, in an attribute or in the content of an element.
- The value of a slot comes from `params` of the `image` expression: `['image', name, {params: {slot: value}}]`. Each
  value is an expression. It can use `get`, `match` and the variables of a `let` around the `image` expression. A
  slot that `params` does not name takes the property of the feature with the same name.
- The map converts each value to text as `to-string` does and escapes the characters of XML, so a value cannot add
  elements or attributes.
- A slot with no value is empty. An attribute with an empty value is ignored, so `fill="{{color}}"` with no value
  draws black, the default of SVG. To set another default, write it in `params`:
  `{params: {color: ['coalesce', ['get', 'color'], '#888']}}`.
- A template has at most 1000 different sets of values. The map reports the first set beyond the limit to `onError`,
  and the features with a further set have no image. All images share one texture: when it is full, the map reports
  it to `onError` and does not draw the images that do not fit. Give slots values from a small set, such as one
  color for each category.
- MapLibre GL JS has no `params`, and it does not draw a layer whose `image` expression has them.

## `sprite`

`sprite` adds sprites to the map. A sprite is one file with many small images.

`sprite` is a list of [`SpriteInput`](#spriteinput), `{id, url}`, as the list form of `sprite` in the MapLibre style specification. An `icon-image`
refers to an image of such a sprite as `id:name`.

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

- `url` has no file extension. The map requests `url + '.json'` and `url + '.png'`, and the `@2x` files on a screen
  with a pixel ratio above 1. A relative URL is resolved against the URL of the page.
- A sprite here overrides the sprite of the style that has the same id. The sprite of a style whose `sprite` is one
  URL has the id `default`.
- The map reports a sprite that does not load to `onError`, and still draws the images of the other
  sprites.

### `SpriteInput`

<!-- ref:SpriteInput:start -->
| Name | Type | Description |
|---|---|---|
| `id` | `string` | The prefix of the images of this sprite: a layer writes `id:name`. |
| `url` | `string` | The URL of the sprite without a file extension. |
<!-- ref:SpriteInput:end -->

## `controls`

`controls` is the list of the controls that the map shows. Create each item with a function of
`@map-jr/map-jr-gl/controls`.

```js
import {createMap} from '@map-jr/map-jr-gl';
import {navigation, scale} from '@map-jr/map-jr-gl/controls';

createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  controls: [navigation(), scale({position: 'bottom-left'})],
});
```

See [Controls](controls.md) for the functions and their options.

## `plugins`

`plugins` is the list of the plugins for MapLibre GL JS that the map runs, such as deck.gl `MapboxOverlay`,
`@mapbox/mapbox-gl-draw` and terra-draw. Create each item with
[`plugin()`](maplibre-compat.md#plugin) of `@map-jr/map-jr-gl/maplibre-compat`. Each plugin receives a map with the
members of a map of MapLibre GL JS, the `Map` of the compat entry.

```js
import {createMap} from '@map-jr/map-jr-gl';
import {plugin} from '@map-jr/map-jr-gl/maplibre-compat';
import {MapboxOverlay} from '@deck.gl/mapbox';
import {ScatterplotLayer} from '@deck.gl/layers';

const overlay = new MapboxOverlay({layers: []});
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

- **The first description decides.** Only a map whose first description has a plugin can run plugins. A plugin in a
  later description of a map that was made without one is not added: the development build reports `E267` as an
  error (to `onError`, or to the console), and the production build says nothing. Put the plugin into the first description, or make the map again.
- **Identity.** A plugin stays on the map while each new description has an item with the same `key`, or with the same
  object or function when `plugin()` has no `key`. An item with the same `key` keeps its first target, so a new
  target needs a new `key`. The map calls `onRemove`, or the function that the plugin
  returned, when the plugin leaves the list and when the map is destroyed.
- **The map keeps the behavior of `@map-jr/map-jr-gl`.** The defaults of the main entry stay: a raster tile shows at
  once, a GeoJSON source has a buffer of 16 pixels, `queryFeatures` answers with the current style, a glyph file that
  fails is an `error`, the attribution is compact only on a narrow map, and a gesture does not snap the map to north.
  The elements of the map also get the `maplibregl-*` class names, which the stylesheets of plugins select by.
- **A map without plugins does not change.** The code of the compat entry loads only on a page that imports
  `plugin()`.

## `projection`

`projection` selects whether the map is flat or a globe, and which flat grid it uses. See [Equal Earth and equirectangular](../recipes/equal-earth.md) for the two flat projections.

| Value | The map draws |
|---|---|
| `{type: 'mercator'}` | The flat map. |
| `{type: 'globe'}` | A globe, which turns into the flat map between zoom 11 and 12, as in MapLibre GL JS. |
| `{type: 'vertical-perspective'}` | A globe at every zoom. |
| `{type: 'equal-earth'}` | The world in the Equal Earth projection, which turns into Mercator between zoom 4 and 8. |
| `{type: 'equirectangular'}` | The world with longitude as x and latitude as y, which turns into Mercator between zoom 4 and 8. |
| `{type: 'albers', center: [-96, 37.5], parallels: [29.5, 45.5]}` | The world in the Albers equal-area conic projection, which turns into Mercator between zoom 4 and 8. |
| `{type: 'lambert-conformal-conic', center: [-96, 37.5], parallels: [33, 45]}` | The hemisphere of the parallels in the Lambert conformal conic projection, which turns into Mercator (the whole world) between zoom 4 and 8. |
| `{type: 'identity'}` | The flat map in the built-in projection `identity` of MapLibre GL JS 6, for image-space maps. |
| `{type: 'EPSG:3413'}` | The flat map in a projection that the page registered with [`addProjection`](exports.md#addprojection) under that name. |
| `{type: 'ESRI:54009'}` | The world in a projection that the page registered with [`addProjection`](exports.md#a-projection-of-the-world-without-a-tile-grid) without a tile grid, which turns into Mercator between zoom 4 and 8. |
| `null`, or no field | The projection of the style. |

On a globe:

- The map draws 3D terrain and `fill-extrusion` layers on the sphere.
- `maxBounds` has no effect.
- A move to a new center with no `zoom` keeps the size of the globe on the screen, so the zoom of the view changes
  with the latitude. A `zoom` that is passed is applied unchanged.

In `equal-earth`, `equirectangular` and a projection of `addProjection` without a tile grid:

- The map draws the Mercator tiles of the sources on the client. MapLibre GL JS 6 does not have these projections.
- The map turns into Mercator between zoom 4 and 8 by default. A style changes the range with
  `{type: ['interpolate', ['linear'], ['zoom'], a, 'equal-earth', b, 'mercator']}`, where `a` and `b` are the zooms.
- The central meridian is the longitude of the center of the view, so north is up at the center. A pan to the east or
  west turns the world inside its outline.
- The view stays on the world as on Mercator. While the world is less tall than the view, the center stays at the
  equator. Otherwise the top and the bottom of the world do not come inside the view, and `minZoom` gives the same
  size of the world at any center. A pan to the north or south keeps the size of the world, so the zoom of the view
  changes with the latitude, as on the globe. A `zoom` that is passed is applied unchanged.
- `fitBounds` and `initialView.bounds` fit the box as the map draws it, in the middle of the area inside the padding.
- Text and icons on the ground, and text along a line, keep their shape and their size on the sphere, as on the globe.
  The plane itself is not conformal: equirectangular at latitude 60 is twice as wide as on the sphere.
- Custom layers and `calculateCameraOptionsFromTo` of the compat entry use the math of the sphere.
- The style's `sky` has no effect. The world is a finite shape, and the page background shows past its edge. The sky
  draws again once the map has turned into Mercator. The library does not warn about it.
- The edge of the world is not smoothed: the outline has no antialiasing.
- The names `equal-earth` and `equirectangular` are names of this library. MapLibre GL JS 6.21 ships neither, and a
  later MapLibre GL JS may use other names.

`albers` and `lambert-conformal-conic` are conic projections for a map of one country or one region. They follow the
list above, with these differences:

| Field | Type | Default | Meaning |
|---|---|---|---|
| `center` | `[number, number]` | `[-96, 37.5]` in `albers`, `[0, 30]` in `lambert-conformal-conic` | The longitude and the latitude of the origin, in degrees. The longitude is the central meridian. |
| `parallels` | `[number, number]` | `[29.5, 45.5]` in `albers`, `[30, 30]` in `lambert-conformal-conic` | The two standard parallels, in degrees, where the scale is true. Two equal values give a cone with one standard parallel. |

- The central meridian stays at the longitude of `center`, so north is up only there. Away from it, north leans toward
  the apex of the cone: at 21 degrees east of the central meridian of the default `albers`, by 12.7 degrees. The view
  does not turn as it pans.
- The view keeps the world in view, as Equal Earth does, but on the plane of the cone: along each axis, the center
  stays at the middle of the world while the world is smaller than the view, and the edge of the world does not come
  inside the view while it is larger. The world goes up to the latitudes of Mercator (85.05 degrees) here. In `albers`
  the lowest zoom is `minZoom` (-2 by default), where the world is small in the middle of the view.
- `lambert-conformal-conic` draws only the hemisphere of its parallels, from the equator: the northern hemisphere for
  parallels north of the equator, and the southern one for parallels south of it. The other hemisphere would be a ring
  many times larger than this one, so the whole map would not fit a phone. The view does not zoom out past the zoom at
  which this hemisphere fits the view in width and in height (or past `minZoom`, when that is higher): on a view of
  390 by 600 pixels with the `center` [-96, 38] and the `parallels` [33, 45], that zoom is -0.05.
- Between zoom 4 and 8 the cut of `lambert-conformal-conic` moves from the equator past the far pole, and from zoom 8
  Mercator draws the whole world. Below zoom 4, `view.bounds` stops at the equator, and reaches the pole and all
  longitudes when the pole is in view. A label anchored in the other hemisphere is not placed, and `isLocationOccluded`
  (in `@map-jr/map-jr-gl/maplibre-compat`) is `true` there.
- Below zoom 4, the zoom gives the scale of Mercator at the latitude of `center`, wherever the center of the view is: a
  pan does not change the size of the world, and each step of a zoom changes it by the same amount. Between zoom 4 and
  8 the scale goes over to that of Mercator at the center of the view.
- Below zoom 8, the longitude of the center in the state (`view.center`) stays within 180 degrees of the central
  meridian, and can be past -180 or 180: `-186` for 174 degrees east with the central meridian -96.
- `albers` keeps areas. `lambert-conformal-conic` keeps shapes.
- A `center` or `parallels` that is not two numbers, a latitude past 90, or parallels whose sum is 0 (a cylinder and not
  a cone) writes a warning once, and the map uses the defaults.
- The fields take plain values. An `interpolate` on `zoom` between these names and `mercator` is not supported.
- The names follow `albers` and `lambertConformalConic` of the Mapbox style specification, in the kebab case of the other
  names of this library. MapLibre GL JS 6.21 has neither.

In `identity`:

- x is the longitude and y is the latitude, unchanged. Tile 0/0/0 spans -90 to 90 on both axes, so the sources must
  be cut in that grid.
- The world has no copies, and the center can reach the latitudes 90 and -90.
- One unit counts as one meter, so the world at zoom 0 is 180 meters wide. Heights (`fill-extrusion-height`, the
  elevation of a `raster-dem` source) are in the same units.

## `globalState`

`globalState` sets values that the expressions of the style read. Use it to switch what the style shows, such as a
season or a language, with no new style.

A value in `globalState` overrides the default with the same name in the root property `state` of the style. A layer reads the value
with `['global-state', name]`.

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

A value is JSON: a string, a number, a boolean, an array or a plain object. The map sets the name `color-scheme`
itself (see [`colorScheme`](#colorscheme-and-oncolorschemechange)). A value for `color-scheme` in `globalState`
overrides it.

## `interactiveLayers`

`interactiveLayers` selects the style layers that respond to the pointer. The map reports a feature under the
pointer or under a click only when one of these layers draws it. The value is a list of entries
(`InteractiveLayer`). An entry is the id of a layer, or an object (`DraggableLayer`) such as `{layer: 'stops', draggable: true}`,
which also lets the user drag the features of that layer (see [`onFeatureDrag`](#onfeaturedrag)).

<!-- ref:DraggableLayer:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `layer` **required** | `string` | | The id of the style layer. |
| `draggable` | `boolean` | `false` | Whether the user can drag the features of the layer, which must draw a GeoJSON source. |
<!-- ref:DraggableLayer:end -->

The features reach your code in these ways:

- [`state.hover`](state.md#mapstate) is the list of the features under the pointer, the top feature first.
- [`onClick`](#onclick) receives the features under a click.
- [`hoverState`](#hoverstate) marks the top feature under the pointer, so that the style can highlight it.

Over a feature of these layers the cursor is `pointer`, and over a feature of a draggable entry it is `grab`, unless
the description sets `cursor`.

## `hoverState`

`hoverState` highlights the feature under the pointer with no code of your own. With `hoverState: true`, the map sets
the feature state `hover: true` on the top feature of [`interactiveLayers`](#interactivelayers) under the pointer. It removes the state when the pointer leaves the feature or the map. A layer reads the state with
`feature-state`:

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

The map can set the state only on a feature that has an id. For a GeoJSON source, set ids on the features, or set
`promoteId` or `generateId: true` on the source. A feature of a vector source needs an id in its tile, or `promoteId` on the source.

## `onClick`

The map calls `onClick` with one object (`MapPointer`) for each click on the map. It does not call `onClick` for a
click on a control or on an element that [`map.overlay`](map.md#overlay) placed on the map.

`onClick` works without [`interactiveLayers`](#interactivelayers), for example to read only the position of a click.
The map then does not query features, `features` is always empty, and the map gives no warning. To receive the
features under a click, list their layers in `interactiveLayers`.

| Name | Type | Description |
|---|---|---|
| `point` | `{x: number; y: number}` | The place of the click in CSS pixels from the top left corner of the map. |
| `lngLat` | `[number, number]` | The position of the click as `[lng, lat]`. |
| `features` | `RenderedFeature[]` | The features of [`interactiveLayers`](#interactivelayers) at the click, the top one first. It is empty when the description has no `interactiveLayers`. |

## `onFeatureDrag`

The map calls `onFeatureDrag` while the user drags a feature of a draggable entry of
[`interactiveLayers`](#interactivelayers) with the mouse or a finger. The map does not move the feature. Write its
new position into [`data`](#data) in `onFeatureDrag`, for example with `patch`, so that the description stays the one
source of the data. This example of `@map-jr/map-jr-gl` moves a point:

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

How a drag goes:

- A press with the main mouse button and no modifier key, or with one finger, on a feature of a draggable entry takes
  the gesture, so the map does not pan. The press waits for the features under it for up to 300 ms, as the events of
  a press do (see [`MapPressFeatures`](events.md#mappressfeatures)). When they take longer, the press pans the map.
- The drag starts when the pointer has moved 3 pixels. A release before that is a click, and `onClick` gets it.
  The click at the end of a drag does not reach `onClick`.
- `onFeatureDrag` gets `phase: 'start'` once, `'move'` at most once in each frame, and `'end'` at the release of the
  button or the finger, or when the browser cancels the touch. A move of the pointer that has not had its frame at the
  release reaches `onFeatureDrag` as `'move'` just before `'end'`.
- For a Point, `lngLat` is the position of the point moved with the pointer, so the point does not jump to the
  pointer. For other geometry, `lngLat` is the position of the pointer, and `startLngLat` is where the press was, so
  that the application can shift the geometry by the difference.
- A second finger during a drag has no effect. During a drag the cursor is `grabbing`, unless the description sets
  `cursor`. The drag works with `interactive: false` too.
- An `update` that makes the layer not draggable, or that removes `onFeatureDrag`, ends the drag with `'end'`. A map
  that is destroyed during a drag calls nothing more.
- Only the features of a GeoJSON source can be dragged. A press on a feature of another source pans the map.
- A feature with no id has `id: undefined`. Give the features ids, or set `promoteId` on the source, when a source
  has more than one feature.
- The keyboard does not drag a feature. For a point that the keyboard can move, use an element of
  [`map.overlay`](map.md#overlay) with `draggable`.

Each update of the data of a GeoJSON source sends the whole source to the tile workers again. For a source with many
features, draw the dragged feature from a small source of its own during the drag, and write it into the large source
at `'end'`.

<!-- ref:FeatureDrag:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `phase` **required** | `'start' \| 'move' \| 'end'` | | `start` when the pointer has moved 3 pixels from the press, `move` at most once in each frame after it, and `end` at the release. |
| `id` | `number \| string` | | The id of the feature in its source, or `undefined` when it has none. |
| `source` **required** | `string` | | The id of the GeoJSON source of the feature. |
| `layer` **required** | `string` | | The id of the style layer whose feature the user pressed. |
| `lngLat` **required** | `[number, number]` | | The new position, `[lng, lat]`. |
| `startLngLat` **required** | `[number, number]` | | The position of the pointer at the press, `[lng, lat]`. |
| `feature` **required** | [`RenderedFeature`](types.md#renderedfeature) | | The feature at the press, with its geometry before the drag. |
<!-- ref:FeatureDrag:end -->

## `maxBounds`

`maxBounds` keeps the whole view inside a box: `[[west, south], [east, north]]` or `[west, south, east, north]`.
When the box is smaller than the view, the map zooms in until the box fills the view. A box whose west edge is east
of its east edge, such as `[[150, -50], [-120, 10]]`, crosses the antimeridian. `maxBounds` has no effect on a globe.

## `renderWorldCopies`

`renderWorldCopies: false` keeps the view inside -180 to 180 degrees of longitude, as `maxBounds` does with that box,
and the map zooms in until the world fills the width of the view. No tiles of other copies of the world load, and
markers and popups stay at the longitude that they were given. When `update` changes the field to `false`, the view
moves inside at once. In `@map-jr/map-jr-gl/maplibre-compat`, `setRenderWorldCopies(false)` does not move the view, as
in MapLibre GL JS: the next camera change keeps it inside.

## `loadingGrid`

While the tiles of a place load, the map draws a faint grid of small squares there, fixed to the ground, so that a pan, a zoom or a
flight shows its movement before the tiles arrive.

The grid is drawn only on the tiles of the view where no source has a tile to draw, nor a tile of another zoom level
that stands in for it. A tile of a source that only `hillshade` or `color-relief` layers use does not count, so the grid
also shows where the shading has arrived and the other tiles have not. When the map draws no other source of tiles at
the current zoom, the tiles of such a source count.

The grid is drawn over the `background` layers and below the other layers, and it follows the pitch,
the globe and 3D terrain. A map whose style has no source of tiles draws no grid.

| Value | Effect |
|---|---|
| `true` (the default) | Lines in the color of the `background` layer, moved a quarter of the way toward a middle gray: darker on a light background and lighter on a dark one. |
| A CSS color, such as `'#c8c4bc'` | Lines in that color. A string that is not a color draws the color of `true`, and the development build warns. |
| `false` | No grid. |

Each tile is divided into 16 by 16 squares, which are 32 to 64 CSS pixels wide without pitch for a
source of 512-pixel tiles. The lines are 1.5 CSS pixels wide. With `true`, a style without a `background` layer gets the lines of a white background. In `@map-jr/map-jr-gl/maplibre-compat` the grid is off unless the option
`loadingGrid` of `new Map` or `setLoadingGrid` turns it on.

## `scaleFactor`

`scaleFactor` draws the text and the icons of every symbol layer that many times larger, so that a page can follow a
reader's choice of larger labels. The default is 1, which draws the sizes of the style.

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

A change in `update` places the labels again at the new size. It does not load the style or the tiles again. The factor
multiplies `text-size` and `icon-size`, so `text-offset`, `icon-offset` and the line height grow with it;
`text-padding`, `icon-padding` and `symbol-spacing` keep their pixels. A value that is not a number above 0 counts as
1, and the development build warns. The server render (`renderFirstView`, `renderElement`) reads the field too, and
`<map-jr>` has the attribute `scale-factor`. In `@map-jr/map-jr-gl/maplibre-compat`, the option `scaleFactor` of
`new Map` and `setScaleFactor` set it.

## `interactive`

With `interactive: false`, the user cannot move the map: the mouse, touch and keyboard gestures are all off. The map
still fires its pointer events, so `onClick` and `state.hover` work. With an object, a page turns off single gestures.
A key that the object leaves out is on, and `false` turns that gesture off, so `{scrollZoom: false}` keeps every gesture
except the wheel zoom. `true` and `false` keep their meaning.

```js
import {createMap} from '@map-jr/map-jr-gl';

createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.0065, 40.7085], zoom: 13.6},
  interactive: {scrollZoom: false, dragRotate: false},
});
```

In the Vue component, write `:interactive="{scrollZoom: false}"`. A change in `update` turns the gestures on or off at
once: `false` also turns off a gesture that a plugin had enabled alone, and `true` turns on every gesture. An object
that has the same keys as before changes nothing. In the development build, a key that is not a gesture, or a value
that is not `true` or `false`, logs a warning once ([E2412](messages.md#e2412)). The element `<map-jr>` has the attribute `no-interactive` for
`false`, and the property `interactive` takes an object.

### `Gestures`

| Key | Gesture |
|---|---|
| `dragPan` | Drag with the mouse or one finger to move the map. |
| `scrollZoom` | Wheel or trackpad scroll to zoom. |
| `dragRotate` | Drag with the right button, or with Ctrl held, to rotate and pitch. |
| `doubleClickZoom` | Double click or double tap to zoom in. |
| `touchZoomRotate` | Pinch with two fingers to zoom and rotate. |
| `touchPitch` | Drag two fingers up or down to pitch. |
| `keyboard` | The arrow keys, plus and minus to move and zoom. |
| `boxZoom` | Shift and drag to draw a box and zoom to it. |

## `cooperativeGestures`

Set `cooperativeGestures` for a map in a page that scrolls. With `true`, the wheel zooms the map only while Ctrl (⌘
on a Mac) is pressed, one finger scrolls the page, and two fingers move the map. Two fingers pan, zoom and rotate the
map, and they do not change the pitch. Three fingers that move up or down together change the pitch, as in MapLibre GL
JS. When the map blocks a gesture, it shows a hint.

For a touch, the hint shows 150 ms after the first finger touches the map, and not when a second finger has come by
then. Set the text of the hint in [`locale`](#locale).

## `colorScheme` and `onColorSchemeChange`

`colorScheme` (type `ColorScheme`: `'auto'`, `'light'` or `'dark'`) sets whether the map is light or dark. `'auto'` follows the browser (`prefers-color-scheme`) and
changes while the page is open. The resolved scheme is
`colorScheme` of [the state of the map](state.md#mapstate), and it has these effects:

- The controls, the popup and the attribution have the colors of the scheme, and the container has the class
  `map-jr-dark` while the scheme is dark.
- The global state property `color-scheme` of the style is `'light'` or `'dark'`, so a style can read
  `['global-state', 'color-scheme']`. A value for `color-scheme` in [`globalState`](#globalstate) overrides it.
- For a [`style`](#style) that is a pair `{light, dark}`, the map draws the style that matches the scheme.

The control `colorScheme()` of `@map-jr/map-jr-gl/controls` is a button that switches the scheme. It changes the
scheme of the map and then calls `onColorSchemeChange` with the new value.
An application that keeps the description in its state must store the value there. Otherwise its next `update`
passes the old value and changes the map back.

See [Dark mode](../guide/color-scheme.md) for a style that follows the scheme.

## `darkModeSelector`

`darkModeSelector` sets the scheme of `colorScheme: 'auto'` from a class or an attribute of the page, in place of the
scheme of the browser. It is a CSS selector, or a list of selectors, that matches an element while the page is dark.

```js
import {createMap} from '@map-jr/map-jr-gl';

// The page sets <html class="dark"> for its dark mode.
createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  colorScheme: 'auto',
  darkModeSelector: '.dark',
});
```

- With `colorScheme: 'auto'`, the map is dark while the selector matches the container or one of its ancestors, and
  light otherwise. `darkModeSelector` overrides `prefers-color-scheme` of the browser.
- The map follows a change of an attribute of the container or of an ancestor while the page is open, such as the class
  that the dark mode toggle of a site adds to `<html>`. It also follows a move of the container to another parent, into
  or out of a shadow root, or out of the page and back. An element that is not the container or one of its ancestors
  does not count, and the selector does not reach outside of a shadow root.
- With `'light'` or `'dark'`, `darkModeSelector` has no effect.
- The selector has at most 200 characters, and it cannot have `<`, `>`, `{`, `}`, `;`, `@`, `\`, a comment, or a quote
  or a bracket that is not closed. A value
  that is not such a string, or a selector that the browser cannot read (such as `'..dark'`), matches nothing, so
  `'auto'` is light on the map and in the first view of the server. The development build of the map warns for such a
  value ([E3232](messages.md#e3232)), and the server warns for it ([E1425](messages.md#e1425)).
- The [first view of the server](../guide/server-rendering.md) reads the same field, so the page shows the same scheme
  before and after the map takes over.

The control [`colorScheme()`](controls.md#colorscheme) changes the map only. It does not change the class of the page.
See [Follow the dark mode of a site](../guide/color-scheme.md#follow-the-dark-mode-of-a-site) for Tailwind CSS and Nuxt.

## `locale`

`locale` translates the texts of the controls, of the popup and of the hint of `cooperativeGestures`, and the `aria-label` of the canvas (`Map.Title`). A change of `locale` applies to the canvas label at once.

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

The keys are those of the option `locale` of MapLibre GL JS: see [The texts of the controls](controls.md#the-texts-of-the-controls) for
the list. A key that is not set keeps the English text, and the library includes no translations. `locale` does not
change the language of the labels of the map.

## `padding`

`padding` reserves space at the sides of the map, for example for a panel that covers part of it.

`padding` is one number for all sides, or `{top, right, bottom, left}`. A side that is not set is 0. The map centers
the view in the area that the padding leaves free. A change of `padding` moves the
camera immediately.

```js
import {createMap} from '@map-jr/map-jr-gl';

createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  padding: {left: 320},
});
```

The space around `bounds` for one fit is `fitPadding` of [`initialView`](#initialview) and of `moveTo`. A fit of
`moveTo` adds it to the `padding` of the description. The fit of `initialView` does not.

## `transformRequest`

`transformRequest` changes the requests of the map, for example to add an `Authorization` header.

The map calls the function with the URL of a request and the kind of resource. The function returns
`{url, headers, credentials, referrerPolicy}`, or `undefined` to leave the request unchanged. Only `url` is required.
`headers` are added to the request, `credentials` is the `credentials` option of `fetch`, and `referrerPolicy` is the
`referrerPolicy` option of `fetch`, for example `'no-referrer'`. It applies to every kind of resource. The signature is
that of `transformRequest` of MapLibre GL JS.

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

The URLs of tiles, glyphs, sprites and images come from the style and from TileJSON, which can be written by another
party. Check the host of a URL before the function adds a token, so that the token goes only to the server that
should have it. The example compares the host with `new URL(url).host`; a test with `startsWith` on a string that has
no path, such as `'https://tiles.example.com'`, also accepts `https://tiles.example.com.evil.test/`.

The kinds are `Style`, `Source`, `Tile`, `Glyphs`, `SpriteJSON`, `SpriteImage`, `Image` and `Font`. The second
parameter has the type `ResourceType`, which `@map-jr/map-jr-gl` exports. The type also has the kind `Unknown`, as in
MapLibre GL JS, and the map never passes it. In TypeScript, type the parameter as `ResourceType` or `string`: a
function that accepts only some of the kinds, `Unknown` included, does not compile. The map does not treat a
new function as a change, so a framework can pass a new function in each render.

## `renderer`

`renderer` (type `Renderer`: `'auto'`, `'worker'` or `'main'`) selects the thread that draws the map.

| Value | The map draws |
|---|---|
| `'auto'` | In a worker when the browser can draw there, and on the main thread otherwise. |
| `'worker'` | As `'auto'`, and the map warns once when it draws on the main thread instead. |
| `'main'` | On the main thread. |

A map that draws in a worker moves to the main thread when the worker does not draw or answer within 5 seconds while
the page is visible. A worker that holds back its first frame gets 10 seconds instead: a map with 3D terrain waits up to
3 seconds for the elevation tile at its center, and a new style waits up to 2 seconds for its tiles.

The seconds in which the worker waits for the browser to give it its WebGL context do not count, up to 30 seconds. The
browser gives the context when the GPU has done the work that was queued before it, which took up to 15 seconds after a
map with 3D terrain in a browser that draws WebGL in software.

A map also moves later, when the worker leaves a question of the map unanswered for more than 10
seconds in which the page is visible.

In Safari 27.2 on a macOS CI runner, every map that draws in a worker moves in this way. After a move, each new map of the page that makes
its workers in the same way (the same `workerUrl` or `createWorker`) draws on the main thread from its start, with
`'auto'` and with `'worker'`.

The map keeps the worker that it left for up to 10 seconds more. When that worker answers or draws in that time, it was
busy and not hung, and new maps of the page draw in a worker again. Otherwise the page keeps the main thread for new maps
until it is reloaded.

In the compat entry (`@map-jr/map-jr-gl/maplibre-compat`), a map with `'auto'` or `'worker'` moves to the main thread
at its first custom layer (see [Custom layers](maplibre-differences.md#custom-layers)).

### A map on a hidden page

A page is hidden while `document.hidden` is `true`, for example in a background tab. A map that has reported its first
`idle` then draws no frame for new data, for feature state, for new pixels of an image or for a loop of `animations`.
When the page shows again, the map draws its latest state once.

A map that draws in a worker prepares new data while the page is hidden, so its first frame after the page shows has the
latest data. A browser that stops the animation frames of the worker too, and a map that draws on the main thread, prepare
the data when the page shows, and a frame with the data from before can come first.

[`queryFeatures`](map.md#queryfeatures) finds the latest data while the page is hidden. The events that come from a frame
wait until the page shows: after new data on a hidden page, `render`, `sourcedata` and `idle` come then, also for
`once('render')` and `once('sourcedata')`.

A browser stops the animation frames of a hidden page, and Chromium does not stop those of a worker. The two renderers
therefore differ in the other work:

- A map that draws in a worker loads its first view, moves the camera and draws a new style while the page is hidden. It
  also answers [`toBlob()`](map.md#toblob) and [`once('idle')`](map.md#once): it draws new data while such a call waits,
  and the loops of `animations` stay stopped.
- A map that draws on the main thread does none of this work until the page shows again.

A map whose container is in another window (`window.open` or Document Picture-in-Picture) draws new data also while the
page that made it is hidden, when it draws in a worker. Its loops of `animations` stop.

`renderer` of [the state of the map](state.md#mapstate) is the thread that draws. See [Loading](../guide/loading.md) for the worker file and how the map loads it.

## `attribution`

`attribution` sets how the map shows the credits of its data. Without this field, the map shows the attribution of
its sources in the bottom right corner.

| Value | The attribution |
|---|---|
| `{compact: true}` | A button that opens and closes the text. |
| `{compact: false}` | The text, always. |
| No `compact` | Compact when the map is at most 640 CSS pixels wide. |
| `{customAttribution}` | The credits of the sources and this text, or each text of a list, from the shortest to the longest. A credit that a longer one contains is left out. |
| `false` | None. |

> [!WARNING]
> Most sources require their attribution. With `attribution: false`, show it elsewhere on the page.

### `AttributionOptions`

<!-- ref:AttributionOptions:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `compact` | `boolean` | true when the map is 640 CSS pixels wide or narrower, else false | Whether the attribution is a button that opens the credits. |
| `customAttribution` | `string \| string[]` | | Credits that the attribution shows with the credits of the sources of the style. |
<!-- ref:AttributionOptions:end -->

## `hash`

`hash` keeps the view in the URL of the page, so that a link or a reload shows the same view.

With `hash: true`, the map writes the view into the fragment of the URL of the page:

| The map | The fragment |
|---|---|
| Has no rotation and no pitch | `#zoom/lat/lng` |
| Is rotated | `#zoom/lat/lng/bearing` |
| Is pitched | `#zoom/lat/lng/bearing/pitch` |

The map updates the fragment when a movement ends, and moves when the fragment changes. When the page loads with a
view in the fragment, that view overrides `center`, `zoom`, `bearing`, `pitch` and `bounds` of [`initialView`](#initialview)
and of [`view`](#view-and-onviewchange). A fragment without a view leaves them as they are. This is the same rule as in
MapLibre GL JS, in both entries.

With a name such as `'map'`, the map writes the view under that name, so that the fragment can hold other values: `hash: 'map'`
writes `#map=zoom/lat/lng`.

## See also

- [The map](map.md) for `update` and `patch`.
- [Types](types.md) for `Position`, `Bounds`, `LayerInput` and the style types.
- [Vue and Nuxt](vue.md), [React](react.md) and [Svelte](svelte.md): the components accept the fields of the
  description as props.
