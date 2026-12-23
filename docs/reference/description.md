# The description

The description (`MapDescription`) is one object that states everything that a map of `@map-jr/map-jr-gl` shows: the
style, the data, the view and the controls. To change the map, pass a new description to
[`update`](map.md#update), and the map applies what is different. The map shows what the last description
states: a field that it leaves out is reset to its default.

Every optional field accepts `null`, and `null` means the same as leaving the field out, so a description that is
parsed from JSON does not need to delete keys. The exceptions are [`terrain`](#terrain), [`sky`](#sky),
[`light`](#light) and [`transition`](#transition), where `null` removes the value of the style. The rule is for the fields of the description, not for the keys inside a field: in
[`patch`](map.md#patch), a key of `data` that is `null` removes that source.

```js
import {createMap} from '@map-jr/map-jr-gl';

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.0065, 40.7085], zoom: 13.6},
});
```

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

`sources` adds sources to the style, for example the source of a layer of your own. A source in `sources` overrides
the source of the style that has the same id. See [`layers`](#layers) for an example
of a source with its layer.

A source has one of the types of the MapLibre style specification, `video` and `canvas` included. See
[Show a video or a canvas](../guide/data.md#show-a-video-or-a-canvas).

A `url` of a `vector`, `raster` or `raster-dem` source that ends in `.pmtiles` (the query and the hash are ignored, and the case does not matter) reads a PMTiles archive, for example `url: 'https://example.com/world.pmtiles'`. See [PMTiles](../recipes/pmtiles.md).

To change the features of a GeoJSON source, set them in [`data`](#data). When a source of `sources` changes,
[`update`](map.md#update) replaces it in place: the source loads its tiles again, its layers stay, and `styledata` fires
without `style.load`. When only the `data` of a GeoJSON source changes, the source gets the new data as with
[`data`](#data). A source of `sources` whose id is the id of a source of the style
[loads the style again](#style).

A GeoJSON source in `sources` takes two options that the style specification does not have: [`live`](#live), for
points that move, and [`heightMode`](#heightmode), for lines and circles in the air.

A GeoJSON source in `sources` whose id is a key of [`data`](#data) needs no `data` of its own: `data` sets its
features. A GeoJSON source that has neither has no features. The development build warns once for each such source
and map ([E1189](messages.md#e1189)); the production build does not warn.

A `vector`, `raster`, `raster-dem` or `geojson` source also takes [`preload`](#preload), which loads its tiles while
none of its layers is visible.

### `sparse`

A `vector` source is sparse by default in `@map-jr/map-jr-gl`: where the server answers a tile with HTTP 404, the map
draws the nearest ancestor tile that the server has, cut to the area of the missing tile. A tileset that leaves out
empty tiles (open ocean, for example) then shows no holes.

The map requests the ancestors one zoom level at a time until one answers with a tile, so a tile that answers 404 costs
more requests. The tiles of one view share them. The server render (`renderToSVG`, `renderToImage`) builds
the tile from its ancestor in the same way. A tile that answers 204 is empty on purpose and draws nothing. A
source whose server answers 404 for many tiles and that needs no stand-in sets `sparse: false`.

| Value | Result |
|---|---|
| `true` or not set | A tile that answers 404 draws its nearest ancestor. This is the default. |
| `false` | A tile that answers 404 draws nothing. |

`sparse` of the source in the style or in `sources` comes first, then `sparse` of its TileJSON. A key of a source that
has a `url` and whose value is `undefined` counts as not set, so the TileJSON gives the value (`sparse` and each other
key). The entry `@map-jr/map-jr-gl/maplibre-compat` keeps `false` as the default, as the style specification and
MapLibre GL JS do. See
[A vector tile that the server does not have](maplibre-differences.md#a-vector-tile-that-the-server-does-not-have-and-the-source-property-sparse).

### `preload`

`preload: true` on a source loads and builds the tiles of the view also while no visible layer draws from the source.
A layer of the source that the page shows later then draws without a request and without a build. A layer that the
page adds later with [`layers`](#layers) draws without a request, and the tiles are built again for it. A source
with `preload` and no layer loads its tiles too.

Use `preload` for a layer that a button shows, such as relief shading or a layer of traffic.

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
// Later, for example on a click, the layer shows with no request.
map.update(description('visible'));
```

| Value | Result |
|---|---|
| `false` or not set | The source loads its tiles only while a visible layer draws from it at the zoom of the view. This is the default. |
| `true` | The source also loads the tiles of the view and their coarse overview, up to 3 zoom levels above, within its `minzoom` and `maxzoom`. |

- **When the tiles load.** The map requests them in the frame after the tiles of the visible layers of the view have
  arrived, so that they do not take the connections from those tiles. `idle` and `load` do not wait for them. After a
  move, the map requests the tiles of the new view in the same way.
- **How many tiles.** A source loads the tiles that a visible layer of it would draw and their overview, the nearest
  to the center first, and at most 64. The number grows with the size of the view, with the pitch, and for a raster source with a smaller
  `tileSize`. A view of 1920 × 1080 pixels at pitch 60 reaches the bound with a raster source of `tileSize` 256.
- **The build.** Each layer of the source is built in these tiles, hidden or not.
- **The cost.** Each source with `preload` costs the requests and the build of its tiles at each view, also when the
  page never shows its layers.
- **The cache.** The tiles of `preload` of the view are kept in addition to the tiles that the map keeps for the
  drawn layers, so they do not push out the tiles of the places that the map showed before. A tile of `preload` that
  leaves the view is the first that the cache drops: after a pan away and back, the map can request it again.
- **A change.** A change of `preload` alone loads no tile again. When it adds or removes `preload` on a source with
  a hidden layer, the tiles of the source are built again for that layer, without a request.
- **What it does not do.** `preload` has no effect on an `image`, `video` or `canvas` source, or on a `contour` source.
  The server render (`renderToSVG`, `renderToImage`) ignores it. With 3D terrain, a layer that is drawn on the ground
  can still request tiles when it is shown, because the ground has tiles of its own.
- **Both entries.** `@map-jr/map-jr-gl/maplibre-compat` reads `preload` of a source of the style and of `addSource`.
- **Mistakes.** The development build reports a value that is not a boolean, and `preload` on a source of another type
  as an unknown property.

### Size bounds of files

The map bounds the size of each file that a style, a source or an image names, in both entries. A file above its bound
fails alone, as a failed request of that file does: the message E1163 names the file and its URL, and the map goes on without it. A
tile above its bound is not requested again.

| File | Bound |
| --- | --- |
| A tile (vector, `raster`, `raster-dem`), after the browser has removed the `Content-Encoding` | 32 MiB (33,554,432 bytes) |
| A style or a TileJSON file | 32 MiB |
| A GeoJSON file | 500,000,000 bytes |
| The image of a `raster` or `raster-dem` tile | 16,777,216 pixels (4096 × 4096) |
| A sprite sheet, the image of an `image` source, or an image of `images` or `addImage` (also the size that its `width` and `height` give) | 67,108,864 pixels (8192 × 8192), and for a sprite sheet and an `image` source no side longer than the `MAX_TEXTURE_SIZE` of the GPU |
| An attribution of a source | 10,000 characters; a longer one is left out with the warning E14068 |

The map reads the size of a PNG, JPEG, GIF or WebP image from its header, so an image above its bound is not decoded. An
image of another format is checked once it is decoded. An image of `images` or `addImage` above its bound fails with E4068.

### `geometrySeed`

`geometrySeed` is an option of a `vector` source that gives each polygon, line and point of a feature a number of its
own, the seed. A layer reads the seed to draw the parts of one feature in different colors or sizes. Use it where the
tiles merge many buildings or fields into one feature, which has one id and one set of properties, or where one
`MultiPoint` feature holds many points, such as the dots of a dot-density map or the trees of a park.

| Value | Result |
|---|---|
| `true` | Each polygon, line and point has the seed as the property `$seed`. |
| A name, such as `'tone'` | Each polygon, line and point has the seed as the property of that name. Use a name when the features have a property `$seed` of their own. |
| `false` or not set | The features have no seed. This is the default. |

```js
import {createMap} from '@map-jr/map-jr-gl';

createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  sources: {
    // The source of the style, with one more option.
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

- **The value.** The seed is a whole number from 0 to 4294967295. The remainder of a division (`%`) selects one of a
  few values, and two different divisors give two choices that do not depend on each other, for example one for the
  color and one for the height.
- **Where a layer can read it.** The parts of a feature that get a seed are the polygons of a `Polygon` or
  `MultiPolygon`, the lines of a `LineString` or `MultiLineString`, and the points of a `Point` or `MultiPoint`.
  These properties read the seed:

  | Layer type | Properties |
  |---|---|
  | `fill`, `fill-extrusion`, `line`, `circle`, `heatmap` | The data-driven paint properties, such as `fill-color`, `fill-extrusion-height`, `line-color`, `line-width`, `circle-color`, `circle-radius` and `heatmap-weight`. |
  | `symbol` | The data-driven layout and paint properties, such as `icon-image`, `icon-size`, `icon-rotate`, `text-field`, `text-size`, `symbol-sort-key`, `icon-color` and `text-color`. |

  A layer that reads the seed draws each part of a feature on its own, so a `symbol` layer places a label at each
  polygon of a `MultiPolygon`. A filter, and a layout property of the other layer types (such as `line-cap` or
  `fill-sort-key`), read the whole feature, which has no seed. The features of a query do not have it.
- **What stays the same.** A polygon, a line or a point keeps its seed while the map moves, in each tile that shows
  a part of it, and at each zoom above the `maxzoom` of the source. Below that zoom, each zoom level has tiles of its
  own, and a part can have another seed at each level. A point has the same seed in each tile that has it.
- **Two parts can have the same seed.** The seed is not an id. Feature state and queries work on the whole feature,
  as without the option.
- **The edge of a tile.** A polygon or a line that crosses the edge of a tile keeps one seed when it has a corner
  or a point within 1/64 of the width of the tile from that edge. It can have a different seed in each tile when it
  has no such point, when it is wider than a tile, or when it comes near two edges of a tile. A small polygon, such as
  a house, is not affected. The tiles need a buffer of at least 1/64 of their width (64 of 4096 units), which the
  tiles of OpenMapTiles have.
- **In MapLibre GL JS.** MapLibre GL JS accepts the option on a `vector` source and does not read it. With
  `['coalesce', ['get', '$seed'], ['id'], 0]`, as in the example, the same style draws there by the id of the
  feature.

### `heightMode`

`heightMode` is an option of a `geojson` source that draws its lines and circles at the height of their third
coordinate, such as a flight track or a power line. It follows a draft of the MapLibre style specification
([maplibre/maplibre-style-spec#1993](https://github.com/maplibre/maplibre-style-spec/issues/1993)), which can still
change.

| Value | Where a `line` or `circle` layer of the source draws the point `[lng, lat, z]` |
|---|---|
| `'none'` or not set | On the ground. The third coordinate is ignored. This is the default. |
| `'ground'` | `z` meters above the terrain under the point, or `z` meters above 0 without terrain. |
| `'absolute'` | `z` meters above sea level. With terrain, a hill can rise through the line. |

See [Draw a flight track in the air](../recipes/flight-track.md) for an example in each form.

- **The height.** A point without a third coordinate, or with one that is not a finite number (a string included),
  has the height 0. A height beyond 1,000,000 m either way counts as 1,000,000 m. A line keeps its width in pixels at any height above the center of the map. A line below the center, such as the trail of a low plane while the camera follows a high one, gets thinner with the distance, as a line on the ground does.
- **Layers that stay on the ground.** `symbol`, `fill`, `fill-extrusion` and `heatmap` layers of the source ignore the
  third coordinate. To lift a symbol to the same height, give the feature its height as a property and set
  `'symbol-height-offset': ['get', 'h']` and `'symbol-height-anchor': 'absolute'`.
- **Live sources.** In the main entry (`@map-jr/map-jr-gl`), a [`live`](#live) source with `heightMode` draws each point at its third coordinate, which glides
  between two updates as the position does. Its [trail](#the-trail-of-a-live-point) is drawn at the third coordinate
  of each position, also of the positions of the feature member `trail` (`[lng, lat, z]`). The camera of
  [`follow`](#follow-and-onfollowend) puts such a point at the center of the screen at its height.
- **Terrain.** With 3D terrain, a hill in front of a raised line or circle hides the part behind it. A raised trail is
  not draped on the terrain. The exaggeration of the terrain does not scale the height: with `'absolute'` a point
  stays at its height above sea level, and with `'ground'` it stands its height above the exaggerated terrain.
- **Clusters.** A point of a source with `cluster` keeps its own height, and a cluster has the height 0.
- **What it does not do.** A query (`queryFeatures`, `interactiveLayers`) finds a raised line or circle where it would
  be on the ground. On the globe, a raised line is straight between its points. The server render (`renderToSVG`,
  `renderToImage`) draws it on the ground. `line-layer-opacity` and `line-layer-blend` are not drawn on a raised
  line, which gives the warning [E4694](messages.md#e4694). Vector tiles have no third coordinate. No layer property
  sets a height yet.
- **Mistakes.** The development build reports another value of `heightMode` with the values it takes.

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

`data` sets the features of GeoJSON sources. Use it for data that changes while the map is shown.

Each key of `data` is the id of a GeoJSON source. Its value is the GeoJSON for that source, or the URL of a GeoJSON
file. When neither the style nor `sources` has a source with that id, the map creates one: `{type: 'geojson'}` with
no other option.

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

// Other data: a new object for the key.
map.update({style, layers, data: {routes: route([-73.95, 40.78])}});
```

- The map compares each value by identity. To change the data, pass a new object: a change inside the old object has
  no effect.
- To set options of the source (`cluster`, `promoteId`, `attribution`), declare the source in `sources` or in the
  style. A GeoJSON source in `sources` whose id is a key of `data` needs no `data` of its own: `data` sets its
  features.
- A GeoJSON source simplifies its lines and polygons at low zoom levels with `tolerance` (default `0.375`, in pixels
  of a tile 512 pixels wide; `0` turns it off), as in MapLibre GL JS. Below the `maxzoom` of the source, a tile leaves
  out a line shorter than the tolerance and a ring whose area is under the square of the tolerance. See
  [Data](../guide/data.md).
- When a key is removed from `data`, the map removes the source that it created for that key. A layer that still
  uses the source draws nothing, so remove such a layer in the same description.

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

The option `live` of a GeoJSON source in [`sources`](#sources) says that the source holds points that move. The map
draws these points itself at each frame instead of cutting them into tiles, and a point glides to each new position.
The positions arrive through [`data`](#data), as for any GeoJSON source.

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

| Field of `live` | Type | Default | Description |
|---|---|---|---|
| `glide` | `number` | `0` | The time in milliseconds that a point takes to move from its last position to a new one of `data`. With `extrapolate`, it is the time of the blend to the new path. |
| `extrapolate` | `number` | none | The longest time in milliseconds that a point moves on after its last position, from the properties `speed` and `heading` of its feature. Unset, a point stops at each position. See [Extrapolation](#extrapolation). |
| `trail` | `{positions: number} \| null` | `null` | The line behind each point, which `line` layers of the source draw. See [The trail of a live point](#the-trail-of-a-live-point). |
| `trail.positions` | `number` | (required) | The number of positions that the line of each point keeps, counted as they arrive in `data`, at most 10,000. |

- A point is the same point when its feature has the same `id` at the top level of the feature. Its number
  properties move to their new values over the same time, so `circle-radius: ['get', 'size']` grows smoothly. A new
  id appears at its position, and an id that is gone disappears.
- A live source draws `Point` features only. A feature without an `id` gets the message
  [E31870](messages.md#e31870), and a feature that is not a point gets [E21870](messages.md#e21870); the map leaves
  both out. A Point whose coordinates are not two finite numbers gets [E14603](messages.md#e14603) and is left out.
- `circle` and `symbol` layers draw a live source, and `line` layers draw the trails of a source with `trail`. A layer
  of another type, or a `line` layer of a source without `trail`, gets the message [E51870](messages.md#e51870).
- A symbol layer draws the icon and the text of each point at its position in each frame, without collision: the
  symbols of a live source do not hide each other, and the labels of other sources do not avoid them. An icon is drawn
  as with `icon-allow-overlap` and `icon-ignore-placement` set to `true`, whatever the layer says. Text is drawn only
  when the layer sets both `text-allow-overlap` and `text-ignore-placement` to `true`; otherwise the map leaves the
  text out, draws the icon, and gives the message [E4357](messages.md#e4357). `symbol-placement` `line` and
  `line-center` draw nothing at a point, as for other data.
- On a symbol layer of a live source, `icon-allow-overlap` or `icon-ignore-placement` set to `false` and
  `icon-overlap` set to `never` or `cooperative` have no effect. In the development build, each one gives the message
  [E14357](messages.md#e14357).
- While a point glides, `icon-rotate` and `text-rotate` turn the short way between their two values, so a
  heading of 350 that becomes 10 turns by 20 degrees.
- The data of a live source is a GeoJSON object. A URL gets the message [E41870](messages.md#e41870).
- Queries find live points where they are drawn now, with their current properties: `onClick`, `state.hover`, `hoverState` and `queryFeatures` report them as they report the features of a tiled layer. A `circle` layer tests a point with its `circle-radius` and `circle-stroke-width` at the zoom of the map. A `symbol` layer tests it with the boxes of its icon and its text as the last frame placed them, so a query finds the point where its icon is drawn.
- With 3D terrain, a live point stands on the ground at its position, and the terrain in front of it hides it, as it
  hides a circle of other data.
- A move of a live point does not keep the map from `idle`.

### Extrapolation

Without `extrapolate`, a point reaches a position only at the end of `glide`. A point fed once a second with
`glide: 1000` is drawn one interval behind: at 50 km/h, that is 13.9 m. With `extrapolate`, the map draws the point
where it is now. From each position, the point moves on in a straight line at the velocity of two properties of its
feature:

| Property | Unit |
|---|---|
| `speed` | Meters per second. |
| `heading` | Degrees clockwise from north. |

These are the units of `GeolocationCoordinates` in the browser, so `coords.speed` and `coords.heading` go into
`properties` as they are. GTFS Realtime calls the direction `bearing`: write it into `heading`.

```js
import {createMap} from '@map-jr/map-jr-gl';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
// The position of the device. `speed` and `heading` are null when the device
// does not know them, and the point then stops at each position.
const me = coords => ({
  type: 'Feature',
  id: 'me',
  properties: {speed: coords.speed, heading: coords.heading},
  geometry: {type: 'Point', coordinates: [coords.longitude, coords.latitude]},
});
let description = {
  style,
  initialView: {center: [-74.0035, 40.7066], zoom: 17},
  // The point moves on for at most 3 s after its last position, and a new
  // position blends in over 1 s.
  sources: {me: {type: 'geojson', live: {glide: 1000, extrapolate: 3000}}},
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

- A new position does not make the point jump. Over `glide`, the point turns from the path that it was on to the path
  of the new position (projective velocity blending). With `glide: 0`, it jumps to each new position and moves on
  from there.
- After `extrapolate` milliseconds without a new position, the point stops. When positions stop coming, the point can
  run past the last one by `speed` times `extrapolate`: 41.7 m at 50 km/h with `extrapolate: 3000`.
- At a turn or a stop, the point runs on past the corner or the place of the stop until the next position brings it
  back over `glide`.
- The map uses the time that the page receives a position: a position that is slow to reach the map thread (a busy tile worker, a loaded device) does not make the point lag. A feed whose positions are several seconds old draws the point
  behind by that time.
- A feature without a number in both `speed` and `heading` does not move on, and it glides as it does without
  `extrapolate`. A feature with a `speed` other than 0 and no `heading`, or a `heading` and no `speed`, gets the
  message [E14363](messages.md#e14363). A `speed` of 0 needs no `heading`, because `GeolocationCoordinates` gives none
  then.
- An `extrapolate` that is not a number above 0 gets the message [E4363](messages.md#e4363), and the points stop at
  each position.
- While a point moves on, the map draws a frame each frame, for at most `extrapolate` milliseconds after the last
  position. It does not keep the map from `idle`, and it still runs when the user asks for reduced motion.
- With [`follow`](#follow-and-onfollowend), the camera moves with the extrapolated point and stops when the point
  stops. `follow` does not turn the map with `heading`.

### The trail of a live point

With `trail`, a live source keeps the last positions of each point, and each `line` layer of the source draws them as a
line that ends where the point is drawn in every frame. The line has no gap behind the point and no part ahead of it,
also while the point glides and turns. The app sends the current positions in `data`, as without `trail`.

A point that the map does not have yet can bring its past positions in the feature member `trail`
(`trail: [[lng, lat], …]`, oldest first, next to `id`), and its trail starts with them. An example is the track of a
vehicle that a tracking API returns with its position. The member belongs to the main API (`@map-jr/map-jr-gl`), as
`live` does. MapLibre GL JS has no trail, so the compat entry has no form of it.

```js
import {createMap} from '@map-jr/map-jr-gl';

// A bus at its position, with the positions of the last minutes before it,
// oldest first.
const bus = {
  type: 'Feature',
  id: 'bus-12',
  properties: {},
  geometry: {type: 'Point', coordinates: [-73.9857, 40.7484]},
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
// Later positions come without `trail`: the map keeps the positions that it
// has.
const moved = {
  ...bus,
  geometry: {type: 'Point', coordinates: [-73.9846, 40.748]},
  trail: undefined,
};
setTimeout(() => map.patch({data: {buses: moved}}), 1000);
```

```js
import {createMap} from '@map-jr/map-jr-gl';

// A simulated GPS: a new position of the car each second.
let step = 0;
const nextPosition = () => [
  -74.0063 + 0.00012 * step,
  40.7041 + 0.00008 * step++,
];
const located = lngLat => ({
  type: 'Feature',
  id: 'car',
  properties: {},
  geometry: {type: 'Point', coordinates: lngLat},
});
const start = nextPosition();

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: start, zoom: 16},
  // Each point glides for 1 s and keeps its last 600 positions as a line.
  sources: {
    car: {type: 'geojson', live: {glide: 1000, trail: {positions: 600}}},
  },
  layers: [
    {
      id: 'car-trail',
      type: 'line',
      source: 'car',
      layout: {'line-join': 'round', 'line-cap': 'round'},
      paint: {'line-color': '#2f7fd1', 'line-width': 4},
    },
    {
      id: 'car-dot',
      type: 'circle',
      source: 'car',
      paint: {
        'circle-radius': 7,
        'circle-color': '#2f7fd1',
        'circle-stroke-width': 2,
        'circle-stroke-color': '#fff',
      },
    },
  ],
  data: {car: located(start)},
});
setInterval(() => map.patch({data: {car: located(nextPosition())}}), 1000);
```

- The vertices of the line are the places where the glides of the point started. A new position that is the same as
  the last vertex adds no vertex. The last piece of the line goes from the last vertex to the point, at the place where
  the point is drawn in the frame.
- The map reads the member `trail` only when it does not have the point yet: at its first position, or when the source
  gets `trail`. Later patches send only the position. A `trail` in them is ignored and does not replace the positions
  that the map keeps.
- The map reads the last `positions` entries of `trail` and adds the position of the point after them, so the line
  joins the point as if the positions had arrived one by one. A `trail` that is not a list of `[lng, lat]`
  positions of numbers, with a longitude from -360 to 360 and a latitude from -90 to 90, is left out with the message
  [E24587](messages.md#e24587). A `trail` in a source without `live.trail` gets the message [E14587](messages.md#e14587).
- A long `trail` is built over several frames from the point back. The newest block of up to 256 positions is drawn in
  the first frame, and the tiles of 8 older blocks each are built while the builds of the frame take less than 4 ms.
- The trail of a point is a `LineString` with the `id` and the properties of the point, so a filter and a value such as
  `['get', 'color']` work for each point. A point that leaves `data` loses its trail.
- `positions` counts the positions as they arrive, before the simplification below, so the line covers the same time on
  a straight road and on a winding one. A value above 10,000 keeps 10,000 and gets the message
  [E14361](messages.md#e14361). The development build warns with [E4361](messages.md#e4361) when the value is not a
  whole number of 0 or more. A new value of `positions` takes effect at once, with the positions that the map has.
- The map simplifies the line for each zoom, as a GeoJSON source does. It computes once how far each vertex moves the
  line, for each block of 256 positions that is finished, and at each zoom it draws the vertices that move the line by
  more than 0.375 pixels of a tile 512 pixels wide. From zoom 18 it draws every vertex. The newest block and the last
  piece are not simplified. On a walk of 1,200 positions with noise of about 2 m, zoom 12 draws about 15% of the
  vertices of zoom 18.
- A new position builds the newest block of the line again and not the whole line, so a long trail costs as much for
  each position as a short one. The trails of up to 8 points share their tiles on the GPU, so the newest blocks of the
  other points of the group are built with it, and a finished block joins a tile of up to 8 finished blocks, which is
  built again.
- The map builds the parts of the trails in the view and around it, up to half the size of the view on each side, and
  builds the others when the camera comes near them. So a new position of points far out of a view that is zoomed in
  builds nothing for them.
- While a point glides, the map builds the last pieces of the trails again in each frame, for the points in the view and
  within a tile of its edge only. A last piece that has moved by less than a quarter of a pixel on the screen since it was built
  is drawn again as it is, and when the point stops, the line ends at the point. So the cost of a frame grows with the points in view and not with all the points of the
  source.
- A new style builds the trails again before the next frame. New positions, new properties of a point and a new zoom
  level build the trails over the next frames, with about 4 ms of building in each frame, so that new positions for
  hundreds of points do not stop the map. Until a trail is built, the map draws its previous build, and the last piece
  of the line starts where that build ends, so the line has no gap.
- A segment longer than 4 tiles of the zoom is built only in and around the view, so a jump of the point across a
  continent at zoom 22 builds a few vertices and not one for each tile of the way. At a steep pitch the far part of such
  a segment can be missing. The line of a point has at most 131,072 vertices.
- `line-gradient` is not drawn on a trail, because the place along the whole line changes as the line grows. The line
  has its `line-color`, and the layer gets the message [E24361](messages.md#e24361).
- The dashes of `line-dasharray` start again at each block of 256 positions.
- Queries find the points of a live source and not its trail.
- With 3D terrain, the map drapes the trail on the ground as it drapes a line layer of tiles, so the trail lies on the
  terrain up to the point. While a point glides, the map draws the end of its trail into the ground every 100 ms and
  not in each frame, so the end of the line can be up to 100 ms of the glide behind the point.

## `follow` and `onFollowEnd`

`follow` names a point of a [`live`](#live) source. While it is set, the center of the camera is that point in every
frame, in the same frame as the point is drawn, so the point does not shake on the screen. Zoom, bearing and pitch
stay free, and a move that changes only them happens around the point.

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
    // The user dragged the map: stop following, so that the next position does
    // not move the camera.
    onFollowEnd: () =>
      map.update((description = {...description, follow: null})),
  }),
);
```

- A move that sets the center ends the follow, and the map then calls `onFollowEnd`. These moves are a drag, an arrow
  key without Shift (it pans), a call of `moveTo` with `center` or `bounds`, and a new
  [`view`](#view-and-onviewchange) with another center.
- A move that sets no center keeps the follow and zooms, turns or tilts the map around the point. These moves are the
  wheel, a pinch near the point, the zoom buttons and the compass of [`navigation()`](controls.md#navigation) (a click
  or a drag), the keys `+` and `-`, Shift with an arrow key, a double click or a double tap, a tap with two fingers, and
  a call of `moveTo` without `center` and `bounds`. A double click zooms around the point and not around the pointer.
- During the move of `follow` to the point (see below), each move of the camera ends the follow.
- A pinch is near the point when the distance from the point to the midpoint of the two fingers, where they land,
  is at most half the distance between the fingers or a quarter of the smaller side of the map, whichever is larger.
  Such a pinch zooms the map, and turns it when the fingers turn, around the point. It does not pan, and its zoom
  inertia after the release keeps the point at the center too. A pinch farther from the point zooms around the
  fingers and pans with their midpoint, so it ends the follow when it starts, as a drag does.
- Remove `follow` from the description in `onFollowEnd`. The map does not follow the same point again while `follow`
  stays the same; set `follow` again to follow it again.
- While the camera follows, the map calls `onViewChange` at each frame, as for any other move.
- The point of a source with [`heightMode`](#heightmode) is followed at its height: the center of the camera is the
  point in the air, and a move of `follow` to the point rises to that height.
  - When the follow ends, the center goes down to the ground under the middle of the screen and the camera stays
    where it is, so nothing moves on the screen. `state.view.zoom` then becomes lower, because the ground is farther
    from the camera than the point was.
  - With 3D terrain, the camera stays above the ground: for a point below the ground, the center rises above the
    point.
  - On the globe the center goes down to the ground as the globe appears, where a height of 10 km is a pixel or two.
- A move that only follows the point does not keep the map from `idle`: `state.idle` stays `true` once the tiles of
  the view have loaded, and `toBlob()` does not wait for the end of a glide.
- Before the point has a position in `data`, the camera does not move.

### Moving the camera to the point

`follow` also takes the options of [`moveTo`](map.md#moveto) other than `center`, `bounds`, `fitPadding` and
`fitMaxZoom`. With `duration` or `fly`, the camera moves to the point as `moveTo` would, and in each frame it aims at
the place where the point is drawn in that frame, so a moving point is reached at the end of the move without a jump.
The camera then holds the point.

With `zoom`, `bearing`, `pitch` or `roll`, the camera gets that view on the way. Without `duration` and `fly`, the
center jumps to the point and the other options apply at once.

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
// A click on the plane flies to it over 1.5 s, zooms in and tilts the map, and
// then follows it.
map.update(
  (description = {
    ...description,
    follow: {source: 'planes', id: 'N123', duration: 1500, zoom: 10, pitch: 55},
  }),
);
```

- Any move of the camera during the move ends the follow, also one that sets no center.
- `follow: null` during the move lets the move finish at the last place that it aimed at, and ends nothing else.
- `padding` is not an option of `follow`: the `padding` of the description applies, as for `moveTo`.
- A change of `follow` starts the move again, also when only an option of the move changes.
- With `fly` and no `duration`, the duration follows from the distance to the place of the point at the start.
- The compat entry (`@map-jr/map-jr-gl/maplibre-compat`) has no `follow`.

### `FollowInput`

| Field | Type | Description |
|---|---|---|
| `source` | `string` | The id of a GeoJSON source with the option `live`. |
| `id` | `string \| number` | The `id` of the feature in the data of the source. |
| `duration` | `number` | The duration of the move to the point in milliseconds, as in `moveTo`. Default `0`: the center jumps to the point. |
| `fly` | `boolean \| `[`FlyOptions`](map.md#flyoptions) | Whether the camera zooms out and back in on the way, as in `moveTo`. Default `false`. |
| `preload` | `number \| boolean` | How long the camera waits at the start, in milliseconds, for the tiles of the end view, as in [`moveTo`](map.md#preload-of-a-move); `true` waits up to 1000 ms. Default `false`. |
| `zoom`, `bearing`, `pitch`, `roll` | `number` | The view at the end of the move, as in `moveTo`. The current value when it is missing. |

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
| `'auto'` | In a worker when the browser can draw there, and on the main thread otherwise. A map with an element of [`overlay()`](map.md#overlay) draws on the main thread. |
| `'worker'` | In a worker when the browser can draw there, also with elements of `overlay()`. The map warns once when it draws on the main thread instead. |
| `'main'` | On the main thread. |

With `'auto'`, a map with an element of `overlay()` (a marker or a popup) draws on the main thread, because there the
element moves in the same frame as the map. From a worker it can trail an `easeTo`, a fling, a pinch or a zoom by about one
frame. Set `renderer: 'worker'` to keep the worker with elements of `overlay()`.

- A map that gets its first element before it starts to draw, for example from `overlay()` right after `createMap()`,
  draws on the main thread from its start.
- A map that gets it later moves to the main thread once no pointer is down and the camera stands still, so that a
  drag, a pinch, a wheel zoom or an `easeTo` in progress ends first (a movement that goes on for more than 10 seconds
  does not hold the move longer). The last picture of the worker stays on the screen until the new renderer has the
  tiles of the view, until the camera moves, or for 1 second at most. With the tiles in the HTTP cache, this took
  about 150 ms on an Apple M4.
- An element that is removed before the map starts to draw moves nothing.
- A map stays on the main thread when its last element is removed.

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
at its first custom layer (see [Custom layers](maplibre-differences.md#custom-layers)), and a map with `'auto'` at its
first `Marker` or `Popup`, as above.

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
