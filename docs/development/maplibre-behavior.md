# MapLibre behavior

This file is for contributors. It has the exact record of each difference from
[MapLibre GL JS](https://maplibre.org/maplibre-gl-js/docs/) version 6, with the measurements and the decisions. It is not
on the docs site. Users read [Differences from MapLibre GL JS](../migrate/maplibre-differences.md), which has only the
differences that need other code or that a user of the map sees.

A section that says "this is a decision and will stay" is not a fault: ask the owner before you change that behavior.

## What this library adds

### Equal Earth and equirectangular projections

- **MapLibre GL JS:** The projection `type` does not have `equal-earth` or `equirectangular`, and the map draws Mercator for them. `addProjection` needs a `tileMatrixSet`, so the tiles of every source must use the registered projection.
- **This library:** The two names draw the Mercator tiles in the new projection, in both entries, and turn into Mercator between zoom 4 and 8 by default. See [`projection`](../reference/description.md#projection). `addProjection` of both entries also accepts a projection with `glsl` and no `tileMatrixSet`, and draws the Mercator tiles in it. The `sky` of the style has no effect in these projections.

### Albers and Lambert conformal conic projections

- **MapLibre GL JS:** The projection `type` does not have `albers` or `lambert-conformal-conic`, and the map draws Mercator for them.
- **This library:** The two names, with the fields `center` and `parallels` of the projection, draw the Mercator tiles in the Albers equal-area conic and the Lambert conformal conic projection, in both entries, and turn into Mercator between zoom 4 and 8. Below zoom 4, `lambert-conformal-conic` draws only the hemisphere of its parallels. See [`projection`](../reference/description.md#projection). Mapbox GL JS names them `albers` and `lambertConformalConic`; the name `lambertConformalConic` is not accepted, and the map draws Mercator for it with a warning. `getProjection` returns the projection as it was given, and `projectiontransition` gives the name without `center` and `parallels`.

### Worker rendering

The renderer can run in a worker. The option is `renderer: 'auto'`, `'worker'` or `'main'`.

### Server rendering

`renderToSVG` and `renderToImage` draw a map without a browser. See [Server rendering](../guide/server-rendering.md).

### SVG images

`addImage` accepts an SVG string. The image is sharp on each screen. Its size in CSS pixels is the size of its `viewBox`, or else of its `width` and `height` attributes, or 24 by 24.

`load` and `idle` wait until an SVG string that you pass to `addImage` is drawn for the first time, for at most 10 s.

### Many icons

A symbol layer draws an icon that is always shown (no text, `icon-allow-overlap`) at a cost per frame that does not grow with the number of icons. Such an icon is not hidden by ground in front of it with 3D terrain, does not fade in, and is drawn below the labels of the symbol layers next to its layer (those with no other visible layer between them) unless its layer is above each layer with labels. See [Which icons are fast](../examples/many-markers.md).

### SVG templates

An SVG string with slots (`{{name}}`) is a template. Each feature gives the slots their values, from its properties or from `params` of the `image` expression: `['image', 'pin', {params: {color: ['get', 'color']}}]`. MapLibre GL JS does not have `params`. See [An image that is a template](../reference/description.md#an-image-that-is-a-template).

### The global state property `color-scheme`

A map of `@map-jr/map-jr-gl` sets the global state property `color-scheme` of the style to `'light'` or `'dark'`, the resolved `colorScheme` of the description. The compat entry does not set it. The name is not reserved in the MapLibre style specification: MapLibre GL JS shows such a style with the default in `state` of the style, so give one (`state: {'color-scheme': {default: 'light'}}`). See [Dark mode](../guide/color-scheme.md).

### `queryFeatures`, `querySource`

Find features, with the meaning that they have in `@map-jr/map-jr-gl`. `querySource(sourceId, at, options)` reads the tile data of one source, and you do not need a style layer. `queryFeatures(at, options)` gives what the style layers draw. See [Queries](../reference/map.md#queryfeatures).

### `queryElevation`

Gives the elevation at a position from a `raster-dem` source. On a map of `@map-jr/map-jr-gl`, a `LineString` gives
the elevation profile of the route; the method of a compat map takes one position or one point of the screen. See
[Elevation profile of a route](../reference/map.md#elevation-profile-of-a-route).

### Queries of tile data without a map

`querySource(source, at, options)` and `queryElevation(source, at, options)` of `@map-jr/map-jr-gl` read the features
of a vector source and the heights of a `raster-dem` source from their tiles, with no map, in a page, a worker or
Node. A `LineString` given to `queryElevation` gives the profile of a route, with the distance of each sample from the
start.

MapLibre GL JS has no such function: its `querySourceFeatures` and `queryTerrainElevation` are methods of a map
that read only the tiles that the map has loaded. The compat entry does not export them. See
[`querySource`](../reference/exports.md#querysource) and [`queryElevation`](../reference/exports.md#queryelevation).

### Contour source

`type: 'contour'` makes contour lines from an elevation source. See [3D terrain](../guide/terrain.md).
Unlike maplibre-contour, it leaves out a tile whose lines would cross the cells of its grid more than 1,000,000 times
(for example elevation tiles read with the wrong `encoding`), and it warns one time for each source id on the page.

### The source property `geometrySeed`

- **MapLibre GL JS:** A paint value comes from the id and the properties of a feature, so all polygons of one feature look the same. Tiles that merge many buildings into one feature draw them in one color.
- **This library (both entries):** `geometrySeed: true` on a `vector` source gives each polygon, line and point of a feature a number of its own as the property `$seed`, which the paint properties of a layer and the layout properties of a `symbol` layer read. MapLibre GL JS accepts the option and does not read it. See [`geometrySeed`](../reference/description.md#geometryseed).

### The GeoJSON option `heightMode`

- **MapLibre GL JS:** Lines and circles of a GeoJSON source lie on the ground. `heightMode` is a draft of the style specification ([maplibre/maplibre-style-spec#1993](https://github.com/maplibre/maplibre-style-spec/issues/1993)).
- **This library (both entries, except where stated):** `heightMode: 'ground'` or `'absolute'` draws the `line` and `circle` layers of the source at the third coordinate of each point, in meters above the terrain or above sea level. In the main entry (`@map-jr/map-jr-gl`) this includes the points and the trails of a `live` source; the compat entry has no `live` source. Symbols, fills and heatmaps stay on the ground, and a query finds a raised feature where it would be on the ground. See [`heightMode`](../reference/description.md#heightmode).

### The source property `preload`

- **MapLibre GL JS:** A source loads its tiles only while a visible layer draws from it at the zoom of the view. The style specification has no `preload`.
- **This library (both entries):** `preload: true` on a `vector`, `raster`, `raster-dem` or `geojson` source loads and builds the tiles of the view also while no visible layer draws from it, so that a layer of the source that is shown or added later draws without a request. The map does not wait for these tiles before `idle` or `load`. The server render (`renderToSVG`, `renderToImage`) draws one image and ignores `preload`. See [`preload`](../reference/description.md#preload).

### PMTiles

A source URL that ends in `.pmtiles` reads a PMTiles archive. You do not need a plugin. The form `pmtiles://https://example.com/world.pmtiles` still works, and it is the only form that MapLibre GL JS with the `pmtiles` protocol reads, so a style that must also run there keeps the prefix. The zoom range and the bounds in the header of the archive limit the tile requests; `minzoom`, `maxzoom` and `bounds` in the style take precedence over them.

The reader asks for at most 64 MB in one range request, and it decompresses a directory, the metadata or a tile to at most
64 MB. A larger part fails alone with the error E4079, which names the archive and the part; the other tiles of the
archive still load. MapLibre GL JS with the `pmtiles` plugin has no such limit.

### The paint property `line-dash-offset`

- **MapLibre GL JS:** The style specification has no property that moves the dashes of a line. MapLibre GL JS reports
  `line-dash-offset` as an unknown property and rejects the style.
- **This library:** `@map-jr/map-jr-gl`, `@map-jr/map-jr-gl/maplibre-compat` and the server renderer accept `line-dash-offset`, a paint property of a `line`
  layer that moves its dashes along the line. Its value is a number in line widths, the unit of `line-dasharray`, and
  the default is `0`. A value that grows moves the dashes toward the end of the line, in the order of its coordinates.
  The value also moves the image of `line-pattern`.
  - The value is the same for the whole layer: it can depend on the zoom, and a value with `get` or `feature-state` gets a
    warning in the development build. A change of the value transitions as other paint values do and builds no tile.
  - An item of [`animations`](../reference/description.md#animations) moves it in a loop: `paint: {'line-dash-offset': [0, 7]}` on a
    layer with `'line-dasharray': [3, 4]` moves the dashes by one period in each pass, with no jump at the end of the pass.
    See [Move the dashes of a line](../guide/animation.md#move-the-dashes-of-a-line).
  - In SVG and in the canvas 2D API, a positive dash offset moves the dashes toward the start of the path, which is the
    other direction.
  - A style that has it works in MapLibre GL JS only after the property is removed, so a style written for the compat
    entry that must also load there leaves it out.

### Changes for the server in the style

`metadata["map-jr:first-view"]` on a layer changes that layer only in the first view of the server (`renderFirstView`, `renderElement`, the `ssr` prop, and `renderToSVG` and `renderToImage` with the option `firstView`). At the root of the style, it sets defaults of the first view for all layers. See [Settings in the style](../reference/server.md#settings-in-the-style).

### Images in the style

`metadata["map-jr:images"]` holds the images of a style by name. A value is an SVG document, the URL of an image (relative to the URL of the style) or `{image, width, height}`. Both entries and the server renderer draw these images, and MapLibre GL JS ignores the key.

An image of the style overrides the image of the sprite, and an image from `images` or `addImage` overrides the image of the style. A style can have 500 images of 200,000 characters each. `setMissingStyleImageResolver` gets only names that the style does not have.

### `toBlob({type, quality, width, height, pixelRatio})`

Gives the map as an image: it waits until the map is idle, draws one frame and resolves to a `Blob` of the canvas, with both renderers. With `width`, `height` or `pixelRatio`, a hidden map draws the image at that size. Use it instead of `preserveDrawingBuffer`, which has no effect (see "Reading the canvas" in [What is different](#what-is-different)).

### Frame data

The `stats` event gives the frames per second and the work for each frame.

### `supported()`

A function of the module. It returns `false` in a browser without WebGL2. MapLibre GL JS has no such function. A map that cannot start fires one `error` and shows a message in the container (the class is `map-jr-unavailable`). See [A browser without WebGL2](../reference/browser-support.md).

### Controls without a CSS file

The library adds the styles for its controls to the root node of the container, so a map inside a shadow root has styled controls. You change the colors with `--map-control-*` custom properties. The rules for the buttons and links of the controls use one class of specificity, as in MapLibre GL JS, so a page rule for `button`, `a` or `svg` does not change them and a page rule for a button needs two classes.

The other rules (the groups, the attribution, the scale, the icons) have no specificity, so a page rule with one class, such as `.maplibregl-ctrl-group {background: #010101}`, wins. The map option `nonce` sets the nonce of a strict `style-src` on the `<style>` element that a browser without constructed style sheets gets. See [Content Security Policy](../reference/loading.md#content-security-policy).

### The look of the controls

The controls of the compat entry keep the look of MapLibre GL JS, except that the popup of both entries fades and grows from its tip when it opens and closes (`animate: false` turns this off).

### A grid while tiles load

Where the view has no tile to draw yet, nor a tile of another zoom level that stands in, the map can draw a faint grid of
small squares fixed to the ground, so that a movement shows before the tiles arrive. MapLibre GL JS shows the background there.

The grid is on by default in `@map-jr/map-jr-gl` ([`loadingGrid`](../reference/description.md#loadinggrid) of the description) and
off in `@map-jr/map-jr-gl/maplibre-compat`, where the option `loadingGrid` of `new Map` or `setLoadingGrid(true)` turns it on.
The tiles of a source that only `hillshade` or `color-relief` layers use do not count as tiles to draw, so the grid also shows
under the shading.

### `preload`

The compat entry (`@map-jr/map-jr-gl/maplibre-compat`) can load the tiles of a view before the camera goes there.
MapLibre GL JS 6.21 has neither form.

- `map.preload(view, {timeout})` requests the tiles of a view and returns a promise of `true` when they have arrived,
  or of `false` after `timeout` (default 5000 ms) or when a newer call or a move came first. `view` takes the fields of
  `jumpTo`, or `bounds` with the `padding` and `maxZoom` of the fit, as in `fitBounds`.
- The option `preload` of `jumpTo`, `easeTo`, `flyTo`, `fitBounds`, `fitScreenCoordinates`, `panTo`, `panBy`, `zoomTo`,
  `zoomIn`, `zoomOut`, `rotateTo`, `resetNorth` and `resetNorthPitch` makes the camera wait at the start until the tiles of the end view have arrived (and, for a flight,
  the coarse tiles of its path). A number is the longest wait in milliseconds, and `true` waits up to 1000 ms. A move
  that ends a running move or gesture ignores the option.
- A `jumpTo` with `preload` that waits is an ease of 1 ms: its events fire when the camera moves after the wait,
  and not during the call as for other jumps.

Both work as [`preload`](../reference/map.md#preload) and the option [`preload`](../reference/map.md#preload-of-a-move) of `moveTo` of the main entry.

### Larger text and icons for the whole map

[`scaleFactor`](../reference/description.md#scalefactor) of the description draws the text and the icons of every symbol layer
that many times larger and places the labels again, without a reload of the style. MapLibre GL JS has no such option:
a style there scales its sizes with a [`global-state`](../reference/description.md#globalstate) expression in `text-size` and
`icon-size`, which builds the tiles again. The name follows the experimental option `scaleFactor` and the method
`setScaleFactor` of Mapbox GL JS, which `@map-jr/map-jr-gl/maplibre-compat` also has.

The layer properties `text-size-scale-range` and `icon-size-scale-range` of Mapbox GL JS, which limit the factor for
each layer, are not supported.

## What is different

### The size of the canvas element

- **MapLibre GL JS:** The canvas element is as large as the container in CSS pixels, so `getCanvas().clientWidth` and `clientHeight` are the size of the container.
- **This library:** The canvas element is the pixel ratio times as large as the container and is scaled down with a CSS transform. In the compat entry (`@map-jr/map-jr-gl/maplibre-compat`), `getCanvas().clientWidth` and `clientHeight` return the size of the container, as in MapLibre GL JS. `getBoundingClientRect()` of the canvas also gives the size of the container. `offsetWidth` and `offsetHeight` stay the pixel ratio times the size of the container, and `style.width` and `style.height` are percentages (the pixel ratio times 100). The canvas of the main API (`@map-jr/map-jr-gl`) has no such override.

### The attribution after a change of the global state

- **MapLibre GL JS:** A source appears in the attribution when a `visibility` expression of the global state shows its layers. When the state hides them again, the source stays in the attribution until the next change of a source (MapLibre GL JS 6.17).
- **This library:** The attribution names a source while one of its layers is visible, and drops it when the state hides its layers again.

### The HTML of an attribution

- **MapLibre GL JS:** The `attribution` of a source and the `customAttribution` option are HTML. The control removes the elements and attributes that are not on an allow list (formatting elements, `a`, `img` and others, with `http`, `https` and `mailto` URLs) and shows the rest.
- **This library:** The attribution control keeps only the text and the links (`<a>`) to `http` and `https` URLs, and it removes every other element and attribute, so `<img>`, `<b>` and a `mailto:` link become plain text or disappear. A link opens in a new tab with `rel="noopener noreferrer"`. The attribution that `renderToSVG` returns is cleaned in the same way.

### The default of the attribution

- **MapLibre GL JS:** Without the map option `attributionControl`, the attribution is compact at every width: a button "i" and the credits, which are open at the start and close at the first drag of the map. With `attributionControl: {}`, `true` or a `new AttributionControl()` without `compact`, the attribution is compact only while the map is at most 640 CSS pixels wide (MapLibre GL JS 6.21).
- **This library:** The compat entry (`@map-jr/map-jr-gl/maplibre-compat`) does the same. The main API (`@map-jr/map-jr-gl`) has no default of its own: without [`attribution`](../reference/description.md#attribution), or without its `compact`, the attribution is compact only while the map is at most 640 CSS pixels wide.

### The look of the attribution button

- **MapLibre GL JS:** The button of the compact attribution is 24 by 24 CSS pixels and shows an SVG icon (a ring with an "i") as a background image.
- **This library:** The compat entry (`@map-jr/map-jr-gl/maplibre-compat`) shows a ring with an "i" of its own drawing, so the shape differs a little. The icon takes the `color` of the control. The button is 28 by 28 CSS pixels (36 on a touch screen). The text of the attribution is 12px, as in MapLibre GL JS. The closed pill is therefore 28 CSS pixels high (24 in MapLibre GL JS) with a rounder end, and it has a thin ring of 1.5px around it, which MapLibre GL JS does not draw. The links of the credits have no underline until the pointer is over them, as in MapLibre GL JS. The main API (`@map-jr/map-jr-gl`) underlines them.

### Text

- **MapLibre GL JS:** Text uses the glyph files of the style (`glyphs`), Arabic included.
- **This library:** Text uses the glyph files too. Characters that the files do not have (most ideographs, emoji) and the scripts that the browser shapes (Arabic, Hebrew, Indic scripts) use a font of the browser, or a web font of `fonts`. A label in Arabic can therefore be wider than in MapLibre GL JS and break into more lines with `text-max-width`. Along a line (`symbol-placement` `line` or `line-center`), MapLibre GL JS places each glyph on the line, Arabic included, and this library places each word of such a script whole: a label bends between its words and a word stays straight. A long word on a tight curve therefore stands off the line more than in MapLibre GL JS. The option `localIdeographFontFamily` of `new Map()` and of `setStyle` (`@map-jr/map-jr-gl/maplibre-compat`) has no effect.
- **Web fonts in `font-faces`, malformed range:** MapLibre GL JS skips a malformed part of a `unicode-range` with a warning and keeps the valid parts. This library drops the whole face (an `error` event, E494), and the glyph files draw its characters.
- **Web fonts in `font-faces`, no answer:** A label that a face covers stays blank while the face loads. MapLibre GL JS waits for a face that never answers. This library waits 30 s, then fires `error` (E10494), and the glyph files draw the label.

### Tokens and property values in text

- **A token that names a member of `Object.prototype`:** In `text-field` and `icon-image`, MapLibre GL JS replaces a token such as `{constructor}`, `{toString}` or `{__proto__}` with the inherited value when the feature has no property of that name, so it draws text such as `function Object() { [native code] }`. This library replaces such a token only with a property that the feature has, so the token gives no text, and `queryRenderedFeatures` agrees with what is drawn.
- **A property value that cannot become text:** A GeoJSON property can be an object whose own `toString` and `valueOf` are not functions, such as `{"toString": 1, "valueOf": 1}`. MapLibre GL JS throws when a token of `text-field` or `icon-image` reads such a value (an `error` event). This library gives no text for such a token, and it writes the warning E4272 once. The other features of the source are drawn.
- **An object or an array in text:** An expression of `text-field` (`get`, `concat` or `format`) draws an object or an array as JSON in both libraries (`{"a":1}`, `[1,2]`). A `{name}` token draws `String` of the value in both libraries (`[object Object]`, `1,2`). `upcase` and `downcase` give no text for an object or an array in both libraries, and this library writes the warning E4295 once.
- **`upcase` and `downcase` of a number or a boolean:** MapLibre GL JS fails the type check and draws no text (maplibre-gl 6.21.0, with `upcase` and `downcase` tried on `5` and `true`). This library changes the case of the text of the value, for example `5` or `TRUE`.

### A `line-dasharray` for each feature

- **MapLibre GL JS:** The features of a layer are drawn in the order of the tile, or of `line-sort-key`.
- **This library:** A line layer whose `line-dasharray` differs between features draws the features of each value together. Without a sort key, overlapping lines that have different values can therefore be drawn in another order than in MapLibre GL JS. A pattern that differs between features keeps the order of the features.

### Dashes on a source with `lineMetrics: true`

- **MapLibre GL JS:** The size of the dashes depends on the zoom and on the length of the line, with or without `line-gradient` (6.23.1). Dashes that should repeat every 40 px repeat every 17.8 px at zoom 4 and every 284 px at zoom 8.
- **This library:** The dashes have the size that the style asks for, with `line-gradient` too.

### `line-dasharray` with more than 16 values

- **MapLibre GL JS:** A dash pattern of any length is drawn, as far as its line atlas has room.
- **This library:** The line draws the first 16 values of `line-dasharray`. The development build of the main API writes the warning E4420 once for each layer that has more.

### Order of symbol layers

With 3D terrain, the labels of all symbol layers draw above every layer on the ground, where MapLibre GL JS draws each symbol layer at its position in the layer list.

### The atmosphere of the globe and the labels

On the globe with a `sky`, both entries and the server render draw the atmosphere after the layers below the first
symbol layer that has labels or icons in view. The labels, the icons and the layers above that symbol layer draw over
it. MapLibre GL JS draws the atmosphere after all layers, so it lightens the labels near the edge of the globe. With 3D
terrain, the map draws the atmosphere over all layers on the ground and under the labels.

### A heatmap below an opaque layer

A heatmap is drawn over an opaque fill or background layer above it, as in MapLibre GL JS, but the layers between the heatmap and that opaque layer are drawn below the heatmap, where MapLibre GL JS draws them over it.

### Labels outside the view

- **MapLibre GL JS:** A label is placed when its box reaches into the view grown by 100 pixels on each side, wherever its anchor is.
- **This library (both entries):** The same rule applies to a label at a point whose anchor is at most 300 pixels outside the view. A label at a point whose anchor is further out is not placed, even when a large `text-offset` or `icon-offset` would bring its box into the view. A label along a line is placed only when its anchor is at most 100 pixels outside the view.

### Labels of polygons past the `maxzoom` of a source

- **MapLibre GL JS:** Past the `maxzoom` of a vector source, a tile is cut into squares, and each polygon has a label at a point for each square that it reaches into. A building across an edge of the squares has two or more. `queryRenderedFeatures` returns the polygon once for each of these labels.
- **This library (both entries):** Only a polygon that is wider than 1024 pixels or taller than 768 pixels has a label for each square, at the same places. A smaller polygon has one label. A query returns the polygon once. A tile is cut into at most 16 by 16 squares, so more than 4 levels past the `maxzoom` of the source the squares are larger than those of MapLibre GL JS. A tile also has a limit of work and of 4,096 labels for these squares, and a polygon that does not fit has one label.

### Labels along a slanted line on the globe

- **MapLibre GL JS:** On the globe, the line of a label (`symbol-placement: line`) is divided into small cells before `text-max-angle` is tested, and the points are rounded to whole tile units. Where a slanted line crosses a row and a column of cells one unit apart, the rounded line turns by about 25° one way and back, and a label over that place fails the default `text-max-angle` of 45°. A long, straight, slanted line can lose some or all of its labels at low zoom: the line from (-60, 20) to (60, 60) at zoom 1.6 has no label with the text "Slanted line label" (MapLibre GL JS 6.21).
- **This library (both entries):** `text-max-angle` tests the turns of the line itself, so a straight line gets its labels on the globe as on Mercator.

### Icons and sizes of labels

Each of these is a decision and will stay.

- **A fitted icon with `text-variable-anchor`:** Along a line, MapLibre GL JS hides one with `icon-rotation-alignment: viewport`. At a point, where `icon-pitch-alignment` and `text-pitch-alignment` differ, it draws the icon far from its text. This library draws the icon around its text (#5648).
- **The size that a fitted icon fits:** MapLibre GL JS fits it to the `text-size` at the next zoom level, this library to the text that is drawn (#5724).
- **A `text-size` of the zoom alone that gets smaller with the zoom:** MapLibre GL JS draws the text at most at the size of the next zoom level, this library at the size of the style. Other labels along a line can show (#5726).
- **`icon-offset` along a line:** For an icon that turns with the line, MapLibre GL JS adds 1/24 of the offset a second time. This library does not (#5768).
- **A fitted icon with an `icon-size` of 0.01 to 0.03:** MapLibre GL JS draws almost none, this library fits it to the text (#5769).
- **A negative `icon-text-fit-padding` larger than both sides of the text:** MapLibre GL JS draws a mirrored box. This library draws no icon for an image without `stretchX` and `stretchY` (#5779).

### Feature queries

- **MapLibre GL JS:** `queryRenderedFeatures` and `querySourceFeatures` return an array.
- **This library:** The two methods take the same arguments and return the same features, but the complete result is a promise. Add `await`. The promise is a decision and will stay.
- Without `await`, the value is an array that can lack features, such as labels and the features of vector tiles that no earlier query asked about. A `click`, `dblclick` or `contextmenu` listener that queries `e.point` gets the features. When an array lacked features, the map fires `idle` again, so code that queries on `idle` gets them on its next call.
- A feature of a GeoJSON source is in the result once, where MapLibre GL JS returns it once for each tile that it touches.

### Queries of buildings

- **MapLibre GL JS:** A query of a `fill-extrusion` layer with `fill-extrusion-translate` moves the point along the ground, so a tall building on a pitched map is found beside the place where it is drawn. The order of buildings that are parts of one `MultiPolygon` follows the first part. A rectangle that reaches above the horizon, such as the whole map at a pitch of 72, can find few of its buildings or none.
- **This library:** A building is found where it is drawn, and the order follows the part under the point. A rectangle finds the buildings in it at each pitch. A height that depends on the zoom and on the feature is that of the zoom of the map, as in MapLibre GL JS. While the zoom changes, a building keeps its height until the zoom has been still for a moment, and the awaited result finds it with that height. For other points and buildings, the features and their order are those of MapLibre GL JS: the nearest building first.

### Queries on a `GeometryCollection`

- **MapLibre GL JS:** A `GeometryCollection` feature comes back as one result for each of its parts and each layer that draws the feature. When a part is a line or a polygon that crosses the edge of a tile, the result has one copy of that part for each tile that it crosses. A line of a collection with a point, drawn by a circle layer and a line layer, gives six results on a view where the line crosses two tiles.
- **This library:** The result has one entry for each part and each layer, so the same view gives four results. Code that counts the results of a `GeometryCollection` must not depend on the number of tiles.

### Feature state

- **MapLibre GL JS:** A change of feature state shows in the next frame. A string `id` of a GeoJSON feature is read with `parseInt`, so a string that is not a decimal integer needs `promoteId`.
- **This library:** A change shows after a short time, because the map builds the tiles of the source again for the layers that read feature state. A string `id` of a GeoJSON feature stays a string unless it is a decimal integer, so `setFeatureState` takes it without `promoteId`.

### Style changes

- **MapLibre GL JS:** Applied step by step.
- **This library:** A paint value that is the same for all of a layer is applied immediately. Other changes build the tiles of that source again. The old tiles stay on the screen until the new tiles are ready.

### `loaded()` while the camera jumps

- **MapLibre GL JS:** `loaded()` is `false` from a camera change until the next render, and `true` after that render when no tile is missing.
- **This library:** After a `jumpTo`, `loaded()` and `areTilesLoaded()` are `false` until the map draws the jump, or until the next frame of the page when that comes first, and then the latest report of the engine decides, as with `setData` of a GeoJSON source. With the worker renderer that report can be a frame or two behind, so for that time `loaded()` can be `true` although the jump needs new tiles. A map that has not been idle once does not fire `load` while the page calls `jumpTo` in each frame, because `idle` waits for 200 ms without a camera change. After a camera change, `loaded()` can also be `true` before the labels are placed: this library places labels after the camera stops, and MapLibre GL JS places them in the frame that it draws. A page that needs the labels in an image waits for `idle`.

### A new style with other layer ids

This applies to both entries: `update()` with another `style`, a change of `colorScheme` between two styles, and `setStyle`.

- **MapLibre GL JS:** The map draws the new style immediately. The tiles on the screen have nothing for its new layers, so the map shows the background of the new style alone until the tiles are built again (1 or 2 frames in Chromium for a source of one tile).
- **This library:** When more than half of the layers of the new style are new layers that draw a source, the map keeps the last picture until the tiles in the view are built again, the camera moves, or 2 s have passed. The map fires no `render` event and no `idle` event while it keeps the picture. A tile that the map still loads from the server does not hold the picture. A new `geometrySeed` on the same source builds its tiles again in place, without a new request for them.

### 3D terrain

While the elevation tile under the center loads, this library keeps the last picture for up to 3 s, where MapLibre GL JS draws the map at height 0. The map fires no `render` event and no `idle` event while it keeps the picture. An elevation tile whose request fails is requested again, and MapLibre GL JS does not request it again.

This library keeps the heights of 3D terrain as 16-bit numbers, which take half the memory of floats. The mesh of the ground, the camera and `queryTerrainElevation` of `@map-jr/map-jr-gl/maplibre-compat` have heights that are rounded by at most 3.2 cm, before the `exaggeration`. An elevation tile whose heights span more than 4,096 m keeps its exact heights. `queryElevation` reads the elevation tile itself and does not round.

### A changed paint value of the ground with 3D terrain

- **MapLibre GL JS 6.23:** The ground (`background`, `fill`, `line`, `raster`, `hillshade` and `color-relief` layers) is drawn at the start of the transition and not again, so it keeps the old value until something else draws it again. With the duration 0 it takes the new value.
- **This library:** The ground takes the new value at once, or after the `delay` of the transition, with no steps between. Each step would draw every tile of the ground in view again. On a map at rest, the whole ground changes in one frame. While the camera moves, one or two tiles change in each frame, so that the movement stays smooth. The other layers move to their new values as without terrain.

### The tiles of the ground with 3D terrain

The ground has at most the 96 tiles nearest to the camera, so a view with much relief or a high pitch can show a lower level of detail at some distance than MapLibre GL JS shows. This is a decision and will stay.

Both draw the ground into a picture of each ground tile, of 1024 or 2048 pixels at a whole zoom. Between whole zooms on a screen with a device pixel ratio of 2 or more, this library draws a larger picture, of up to 2048 pixels, so that the ground has at least 1.68 pixels of the picture for each CSS pixel. MapLibre GL JS keeps the size, so that at zoom x.9 the edges of fills and lines on the ground show as steps on a phone.

The larger pictures take more memory of the GPU. In a view of 375 × 812 CSS pixels at a pixel ratio of 3, the pictures take up to 67 MB at pitch 0 and 145 MB at pitch 60, where they took 45 MB and 117 MB with the fixed size.

### Camera

The main API (`@map-jr/map-jr-gl`) has no option for the field of view and keeps the default of MapLibre GL JS, 36.87 degrees. The compat entry has `setVerticalFieldOfView`.

### Miter joins longer than about 2

- **MapLibre GL JS:** A miter join whose length is more than 127/63 (about 2.02) times the line width breaks into a notch.
- This library draws the full miter up to `line-miter-limit`.

### `line-gradient` and the GeoJSON option `lineMetrics`

- **MapLibre GL JS:** A line layer with `line-gradient` needs a GeoJSON source with `lineMetrics: true`. Without it, the style fails to load with the error "layer specifies a line-gradient, which requires a GeoJSON source with `lineMetrics` enabled", and the map draws nothing.
- This library measures the lines of each GeoJSON source that a `line-gradient` layer uses, so the gradient is drawn whether `lineMetrics` is `true`, `false` or missing. It accepts `lineMetrics`, does not need it and does not warn when it is missing, in either entry. A `line-gradient` on a source that is not GeoJSON is not supported, and the development build and `validateStyle` of the compat entry report the text of MapLibre GL JS for it.
- `line-trim-offset` of Mapbox GL JS (not part of MapLibre GL JS) is not supported. To trim a line by its progress, use a `step` on `line-progress` in `line-gradient`, and move its stop with `setPaintProperty` or `update()`: see [Trim a route by its progress](../examples/trim-route.md).

### The tiles of the ground far below the center

This applies without 3D terrain, when the center of the map is above the ground (`elevation` with `centerClampedToGround: false`, or `follow` of a point of a source with `heightMode` in `@map-jr/map-jr-gl`), at a pitch up to about 60°.

- **MapLibre GL JS:** Every tile has the zoom level of the center, so a view from high above the ground takes very many tiles. At zoom 18 and a pitch of 55, with the center at 8,700 m, a source with `maxzoom` 18 takes 32,284 tiles (6.21.0, a map of 1060 by 850 pixels).
- **This library (both entries):** The tiles have the zoom level of the same camera with its center on the ground, which is 14 tiles for that view. The layers and their values still take the zoom of the center. `coveringTiles` of the compat entry returns these tiles.

### A small `tileSize` and very large polygons

- **MapLibre GL JS:** A source with a `tileSize` below 16 fails with the error "tileSize must be a number of at least 16". A polygon is triangulated however long that takes.
- This library takes a `tileSize` below 64 (or one that is not a number) as 64, and warns once for each source. The triangulation of one polygon stops after a number of steps that grows with its points (30 million and 1,000 for each point). A valid polygon does not reach that limit, but a polygon of tens of thousands of points that crosses itself can, and its fill then has gaps. The cut of fills for the globe stops after 262,144 vertices in one tile, and the fills that are left in that tile are drawn without the cut.

### The pixel ratio

Without the option `pixelRatio`, the canvas follows `devicePixelRatio` up to 3 in both entries, where MapLibre GL JS has no limit.

### The `renderWorldCopies` option

- **MapLibre GL JS:** With `renderWorldCopies: false` or `setRenderWorldCopies(false)`, the view stays inside -180 to 180 degrees of longitude, and the zoom rises until the world is as wide as the view. Only the tiles of one world load, markers and popups are not wrapped to the copy of the world nearest the center, and the `background` layer is drawn over that world only.
- This library does the same in both entries (`renderWorldCopies` of the description in `@map-jr/map-jr-gl`), with one difference: on a map that is not tilted, the `background` layer fills the whole view, so past the antimeridian a rotated view shows the background color where MapLibre GL JS shows the color of the page. A tilted map draws the `background` layer over that world only, as MapLibre GL JS does.

### The `cooperativeGestures` option

The behavior and the hint are those of MapLibre GL JS. For a touch with one finger, `cooperativegestureprevented` fires from 150 ms after the finger touches the map, and not when a second finger has touched by then; MapLibre GL JS fires it for each movement of one finger.

### An image source with a corner past longitude 180

- **MapLibre GL JS:** A corner of `coordinates` with a longitude above 180 (or below -180) fails. The map throws an error such as `x=16, y=8, z=4 outside of bounds` and never fires `idle`.
- **This library (both entries):** The image is drawn at the longitudes that the corners give, past the antimeridian, and the map does not throw. A page that also runs with MapLibre GL JS keeps each corner within -180 to 180, and covers an area across the antimeridian with two image sources, one on each side of it.

### A vector tile that the server does not have, and the source property `sparse`

- **MapLibre GL JS:** A vector source is not sparse unless it sets `sparse: true`, the default of the style specification. A tile that the server answers with 404 then draws nothing. With `sparse: true`, it draws the nearest ancestor in its place. When a tile expires and answers 404 on its reload, MapLibre GL JS draws nothing there.
- **`@map-jr/map-jr-gl`:** A vector source is sparse unless the style, `sources` or its TileJSON sets `sparse: false`, so a tile that answers 404 draws the nearest ancestor by default. A page that must draw nothing there sets `sparse: false` on the source.
- **`@map-jr/map-jr-gl/maplibre-compat`:** The default is `false`, as in MapLibre GL JS.
- **This library (both entries):** A sparse tile that expires and answers 404 on its reload draws the ancestor too.

### A tile whose request fails

- **MapLibre GL JS:** The failure fires `error` once. The tile is not requested again while it stays in the view. It
  is requested again when it leaves the view and comes back, or when the source loads again (MapLibre GL JS 6.17).
- **This library:** A tile whose request fails with a network error or an HTTP status 408, 429 or 5xx is requested again
  after 0.5 s, 1 s and 2 s, or after the `Retry-After` header of the answer when that is longer (at most 60 s). The first failure fires `error`, as in MapLibre GL JS, and the retries fire none. `idle` waits
  for the retries.
- After the fourth failure, the map is idle without the tile, and the tile is requested again every 15 s while the
  view or the overview needs it. These later requests run in the background: they do not make the map leave `idle`,
  they fire no `error` when they fail, and a tile that one of them loads is drawn.
- A status 4xx other than 404, 408 and 429, a rejection by a custom protocol, an error of `transformRequest` and a raster tile
  whose image cannot be decoded are final, as in MapLibre GL JS.

### A file or an image above a size bound

- **MapLibre GL JS:** A tile, a style, a TileJSON file, a GeoJSON file and an image are read and decoded at any size (MapLibre GL JS 6.17).
- **This library (both entries):** Each of these files has a bound on its bytes, and each image has a bound on its pixels
  (see [Size bounds of files](../reference/description.md#size-bounds-of-files)). A file above its bound fails alone, as a failed request does, and
  the map goes on without it. No tile, TileJSON file, GeoJSON file or sprite in common use reaches a bound.

### A glyph file whose request fails

- **MapLibre GL JS:** The labels draw the characters of the file with the fonts of the device. The map fires no `error` and does not request the file again.
- **This library:** The labels draw the characters with the fonts of the device too. The main entry (`@map-jr/map-jr-gl`) fires `error` once for each file. In both entries, a file that fails with a network error or an HTTP status 5xx is requested again in the background, up to 12 times, and the labels then use its glyphs.

### A tile that expires

A tile is requested again when its `Cache-Control` or `Expires` header says that it is out of date, as in MapLibre GL JS. When that request fails, this library keeps the old tile and requests it again after 1 s, 2 s, 4 s and so on, and MapLibre GL JS does not request it again. The option `refreshExpiredTiles` belongs to the compat entry only.

### GeoJSON sources

Without the option `buffer`, a tile of a GeoJSON source keeps 128 pixels past its edges in the compat entry, as in MapLibre GL JS, and 16 pixels in the main entry (`@map-jr/map-jr-gl`). In the main entry it keeps 128 pixels too when a line layer of the source has a `line-offset` of more than 8 pixels or one that is an expression.

A geometry with `null` where a ring, a line or a position belongs (`{"type": "Polygon", "coordinates": [null]}`, a `null` position in a `LineString`, `{"type": "MultiPoint", "coordinates": [null]}`) fails the whole source in MapLibre GL JS. It fires `error` and draws none of the features of the source (maplibre-gl 6.21.0).

Text where an array belongs (`{"type": "Polygon", "coordinates": ["abc"]}`) does not fail the source in MapLibre GL JS, which draws the other features. In both cases this library leaves out the feature with the bad part, writes the warning E4280 once, and draws the other features of the source.

As in MapLibre GL JS, a geometry with no `coordinates` or with an empty array of them is skipped and does not fail the source, a coordinate written as a string (`"1.5"`) is read as a number, each position of a `MultiPoint` is a point of its own in a cluster, and `getClusterLeaves` with a `limit` of 0 returns 10 leaves.

A feature is left out whole. A `GeometryCollection` with one bad part draws none of its parts, including the valid ones, where MapLibre GL JS fails the source for a `null` part.

A position with a coordinate that is not a finite number (`[0, Infinity]`, `[NaN, 1]`, `[1]`, or text that is not a number) does not fail the source in MapLibre GL JS, and it writes no warning. This library leaves out the feature, writes the warning E4283 once, and draws the other features. A coordinate that is a string of digits (`["1", "2"]`) is read as a number in both.

### `Marker` and `Popup`

- **Default pin:** `Marker` without `element` has the anchor `center` and the offset `[0, -14]` in `@map-jr/map-jr-gl/maplibre-compat`, as in MapLibre GL JS, so the tip is 6.5 pixels below the position. A `Marker` of the main entry (`@map-jr/map-jr-gl`) has the anchor `bottom` and the offset `[0, 0]`, so the tip is on the position.
- **MapLibre GL JS:** Rotation, pitch alignment, offsets, class names.
- This library does the same methods. `pitchAlignment: 'map'` lays a marker on the ground of a map with pitch, and `'auto'` takes the value of `rotationAlignment`, as in MapLibre GL JS. The markers of the description (`MapDescription`) of `@map-jr/map-jr-gl` have no rotation or pitch alignment and stay upright on the screen. `Popup` has the options `focusAfterOpen`, `closeOnMove`, `trackPointer`, `subpixelPositioning` and `padding` with the defaults of MapLibre GL JS, and the methods `trackPointer()`, `setSubpixelPositioning()` and `setPadding()`. A popup without `anchor` chooses its anchor as MapLibre GL JS does: `top` when it is closer than its height to the padded top edge, `bottom` when it is that close to the padded bottom edge, and `left` or `right` when it is closer than half its width to the padded left or right edge. The parts combine (`top-left`, for example), and a popup that is near no edge takes `bottom`. `Marker` has the option `subpixelPositioning` (default `false`) and the method `setSubpixelPositioning()`, which returns the marker, as in MapLibre GL JS. With the default, the marker is on fractions of a pixel while the map moves and on a whole pixel after `moveend`, and `setLngLat()` writes a whole pixel even while the map moves, as in MapLibre GL JS. A popup without `subpixelPositioning` is on whole pixels in every frame, as in MapLibre GL JS. An element of `overlay()` of `@map-jr/map-jr-gl` is placed at subpixel positions in every frame and is never rounded to whole pixels. A popup that follows the pointer moves with the mouse and not with a touch, as in MapLibre GL JS. With `renderer: 'auto'` (the default), a marker or popup moves in the same frame as the map, as in MapLibre GL JS. With `renderer: 'worker'`, it does so during a drag, but it can trail an `easeTo`, `flyTo`, a fling or a pinch by about one frame. A symbol layer never trails. See [How closely an element of the page follows the map](../reference/map.md#overlay).

### `LngLat` and `LngLatBounds`

`LngLat`, `LngLatBounds` (with `intersects`, `adjustAntiMeridian` and `fromLngLat`) and their `convert` methods give the results of MapLibre GL JS:

- `wrap()` keeps 180 and turns -180 into 180.
- `LngLat.convert(['1', '2'])` makes numbers.
- `LngLatBounds.convert(null)` and `extend(null)` return `null` and the bounds.
- `setSouthWest()` and `setNorthEast()` keep a copy.

A longitude or latitude that is not a number, a latitude outside -90 to 90 and an argument of `LngLat.convert()` that is no position throw an `Error` whose message starts with `[map-jr-gl]`. MapLibre GL JS throws `Invalid LngLat…` for the first two. Main-entry methods that build a `LngLat` from the map state use the same class.

One difference stays: `extend()` replaces the corners of the bounds with new `LngLat` objects, and MapLibre GL JS changes the objects in place. A corner that code got from `getSouthWest()` before the call does not change.

### Trusted Types

- MapLibre GL JS passes the attribution and the URL of its worker through the policy of `setTrustedTypesPolicy`, and
  `Popup.setHTML` does not use that policy. Without a policy, a page with `require-trusted-types-for 'script'` blocks
  its worker and its attribution.
- This library also passes the HTML of `Popup.setHTML` through that policy. Without a policy, it uses its own policy
  `map-jr-gl` for its icons, its attribution and its worker files, so that such a page works with no call. See
  [Trusted Types](../reference/loading.md#trusted-types).

### Private members that wrappers read

- **MapLibre GL JS:** `Marker._map`, `Marker._lngLat`, `Map._controls` are internal fields.
- **This library:** `Marker._map`, `Marker._lngLat` and `Map._controls` exist as read-only getters with the same values. `map.style` exists before the style has loaded (with `_loaded` `false`), has `updateImage` (svelte-maplibre-gl reads it), and has `_loaded`, and `tileManagers` (also named `sourceCaches`, as in MapLibre GL JS 5) with one entry for each source; the entry has only `_source` with `id`, `type` and `vectorLayerIds`, the ids of `vector_layers` of the TileJSON of a vector source (Maputnik reads them). `map.style.projection.subdivisionGranularity` has `fill`, `line`, `tile` and `stencil`, each with `getGranularityForZoomLevel(z)`, and `circle`, with the values of MapLibre GL JS 6.17 for the projection of the style (the example page "Add a custom layer with tiles to a globe" reads it); the map draws a custom layer only while the projection is Mercator. `map.transform` and `getTransformForUpdate()` (also `_getTransformForUpdate()`, and `_stop(true)`, which is `stop()`) give a copy of the camera with `center`, `zoom`, `bearing`, `pitch`, `roll`, `elevation` and `isPaddingEqual`, which svelte-maplibre-gl reads. `map._requestManager` has one member, `_transformRequestFn`, the function of `transformRequest` or `null` (`@watergis/maplibre-gl-export` reads it); it has no `transformRequest` method. Other private members do not exist.

### TypeScript types

- MapLibre GL JS exports types and classes such as `MapMouseEvent`, `StyleSpecification`, `GeoJSONSource`.
- This library exports types with the same names (`src/compat/compat-types.ts`). `MapMouseEvent`, `MapTouchEvent` and `MapWheelEvent` are also values: `e instanceof MapMouseEvent` tests the `type` of the event (`click`, `mousemove` and the other mouse events; `touchstart`, `touchmove`, `touchend`, `touchcancel`; `wheel`), because the events that the map fires are plain objects, and `new MapMouseEvent(type, data)` makes an object to pass to `fire`. The other event names are types only: you cannot use them with `new` or `instanceof`. The source names are also values for `instanceof`, which tests the `type` of the source, and `new` does not make a source. `new Event(type, data)` works, but the events that the map fires are not instances of `Event`. The style types do not check each property: `LayerSpecification` accepts any string as `type` and any names in `paint` and `layout`. `map.on`, `map.once` and `map.off` give the listener the event type that belongs to the name of the event (`MapEventType`, `MapLayerEventType`), and an event name that is not in those lists gets an event of the type `any`. The `Geometry` type has a `GeometryCollection` member, as the GeoJSON types of MapLibre GL JS do, but the geometry of a feature from `queryRenderedFeatures` or `querySourceFeatures` is never a `GeometryCollection`: the query returns each part as its own feature. A GeoJSON source accepts a `GeometryCollection`. The compat types accept values that are typed with `maplibre-gl`, such as a `StyleSpecification`, a layer, a source or a filter. The reverse direction does not work: a value typed with the compat entry is not always assignable to a type of `maplibre-gl`, and a compat `MapLayerMouseEvent` is not assignable to the one of react-map-gl. A project that uses react-map-gl therefore keeps `maplibre-gl` installed and imports its types from `maplibre-gl`.

### `addImage`

- MapLibre GL JS accepts images and pixel data.
- This library accepts the same, and also an SVG string or a URL. It returns a promise.

### `addImage` with a name that exists

- **MapLibre GL JS:** `addImage` keeps the image that has the name and fires an `error` event with the message `An image named "a" already exists.`. The new image is not stored, but its `onAdd(map, id)` still runs. `updateImage` replaces an image.
- **This library (`@map-jr/map-jr-gl/maplibre-compat`):** `addImage` replaces the image and fires no `error` event. When the old image has `onRemove()`, it runs before `onAdd(map, id)` of the new image. This holds on the main and the worker renderer.

### `addImage` with pixels of the wrong length

- **MapLibre GL JS:** `addImage` throws a `RangeError` when `data` does not have `width × height × 4` values (`mismatched image size`), and it does not call `onAdd` or `render()`. A `Uint8ClampedArray` or an `ImageData` is not checked.
- **This library (`@map-jr/map-jr-gl/maplibre-compat`):** `addImage` throws an `Error` with the message `[map-jr-gl] E2233 addImage("name"): the data has 3 values, but an image of 1×1 needs 4 …` before `onAdd` and `render()`, and it changes nothing. It also checks a `Uint8ClampedArray` and an `ImageData`.
- **This library (`@map-jr/map-jr-gl`):** `addImage` returns a promise that rejects with the same message.

### `addImage` of an image from another origin without CORS

- **MapLibre GL JS:** `addImage` throws the `SecurityError` of the browser, because the pixels of the image cannot be read.
- **This library (`@map-jr/map-jr-gl/maplibre-compat`):** `addImage` adds nothing and fires an `error` event with the message `[map-jr-gl] E24073 addImage("name"): the image comes from another origin without CORS …`. The promise that it returns resolves.
- **This library (`@map-jr/map-jr-gl`):** the same message reaches `onError`.

### Images that draw themselves

- **MapLibre GL JS:** An image with `render()` (`StyleImageInterface`) gets `onAdd(map, id)`, and `render()` before each frame that uses the image. A `true` result uploads `data` again without a repaint. `setStyle` does not call `onRemove()`: with the default `diff` the image stays, and with `diff: false` the image is gone (`hasImage` is `false`) and `onRemove()` is not called. `remove()` does not call `onRemove()` either.
- **This library (`@map-jr/map-jr-gl/maplibre-compat`):** `onAdd(map, id)` runs when the image is added. `render()` runs at each frame that the map draws while a layer uses the image: an icon of a tile in view, a pattern of a tile in view, or a pattern of a layer that is visible. An image that no layer uses gets no call, as in MapLibre GL JS. With `renderer: 'main'` it runs before the frame, and the new pixels show in that frame, as in MapLibre GL JS. With the worker renderer the frame does not wait for the page, and the new pixels show one frame later. A `true` result sends `data` again only when the pixels changed. New pixels do not make the map draw more frames, so call `map.triggerRepaint()` to animate, as in MapLibre GL JS. With the worker renderer, pixels that arrive while no frame is planned get one frame that shows them and does not call `render()`. When something else asks for that frame before it runs (a tile that arrives, a command), the frame calls `render()` as usual. `onRemove()` runs on `removeImage` and on `addImage` with the same name. `remove()` stops the calls of `render()` and does not call `onRemove()`, as in MapLibre GL JS. `setStyle` keeps the images that `addImage` added with `diff` (the default) and drops them with `diff: false` (`hasImage` is `false`, `render()` is not called again); neither calls `onRemove()`.

### `easeTo`, `flyTo`

- Both accept an `easing` function and an `offset`.
- Both accept both, as MapLibre GL JS does. `offset` ([x, y] or {x, y}, in CSS pixels) puts `center` at that distance from the center of the view at the end, also with `bearing` and `pitch`. The library samples the `easing` function at 65 points when the call is made and interpolates linearly between them, so a curve with a change that is narrower than 1/64 of the duration is smoothed.
- `flyTo` zooms out and back in along the curve of MapLibre GL JS 6.17 (van Wijk and Nuij), with the options `curve`, `speed`, `screenSpeed`, `minZoom` and `maxDuration`; without `duration`, the duration follows from the distance. When the system asks for reduced motion and `essential` is not `true`, `flyTo` jumps, as in MapLibre GL JS.
- At the start of a flight that zooms out by 5 zoom levels or more, `flyTo` (and `fitBounds` when it flies) requests at most 20 tiles along the path, 3 zoom levels coarser than the view, so that the frames of the flight have tiles to draw. MapLibre GL JS 6.21 requests no tiles ahead of a flight. A flight from New York to Tokyo with the style `https://styles.map-jr.org/1/elevation-zero.json` downloaded 1.0 to 1.4 MB more in a test. The camera does not wait for these tiles: the option `preload` of `moveTo` of `@map-jr/map-jr-gl` waits, and the compat entry has no such option.
- During an animation of the camera (`easeTo`, `flyTo`, `fitBounds`), the map requests a missing tile of the view only when the view still draws it at the time when the tile is expected to arrive, or else the nearest tile up to 3 zoom levels coarser than that view draws. The expected time is the average time that tiles took to arrive, or longer while a tile has been on its way longer than that. MapLibre GL JS requests the tiles of each view that the camera passes and cancels those that leave the view. On a flight from New York to Tokyo at 9 Mbps in a test, this library sent 41 requests and canceled 1, where it sent about 1,200 and canceled 98% before.
- `around` is a position (a `LngLatLike`), as in MapLibre GL JS: the place stays under its screen point from before the call while the zoom, bearing and pitch change. `easeTo` reads it. `flyTo` reads it only when it jumps for reduced motion; otherwise it ignores it, as MapLibre GL JS does.
- `fitBounds` and `fitScreenCoordinates` fly in the same way, or ease as `easeTo` does when the options set `linear`, as in MapLibre GL JS.

### Events

- **MapLibre GL JS:** Event classes.
- **This library:** Simple objects with `type`, `target`, `point` and `lngLat`. `point` (and each of `points` of touch events) is a `Point`, as is the result of `project()`. The `originalEvent` of a touch event is a `PointerEvent` with the lists `touches`, `targetTouches` and `changedTouches` of a `TouchEvent`, as arrays, and each finger that moves fires its own `touchmove`.

### `drag` events with the worker renderer

- **MapLibre GL JS:** `drag` fires once in each frame in which the drag moved the camera.
- **This library:** With the worker renderer, `drag` fires once for each camera update from the worker, after the `move` of that update. When frames are slow, several pointer moves can share one update, so the map fires fewer `drag` events than MapLibre GL JS. Each `drag` carries the camera of its update. With the main renderer, `drag` fires once for each frame, as in MapLibre GL JS.

### `render` events with the worker renderer

- **MapLibre GL JS:** `render` fires once for each frame. A `render` listener that takes longer than a frame slows the drawing of the map to the pace of the listener.
- **This library:** With both renderers, `render` fires once for each frame, and in each `render` the camera of the page (`project()`, `getZoom()`, the markers) is that of the last frame that the map drew. With the worker renderer, the worker draws no frame while the `render` listeners of the last frame run, so a listener that takes longer than a frame slows the drawing of the map to its pace, as in MapLibre GL JS. A resize of the map is the exception: its frame is drawn immediately, so it can reach the canvas while the listeners of the frame before run, and its own `render` comes after them. A map without a `render` listener draws at the pace of the worker, also while the page is busy. This holds again as soon as the last `render` listener is gone, whether `off`, `unsubscribe()` or a `once` that has fired removed it.

### A hidden page

- **MapLibre GL JS:** A map draws no frame while the page is hidden, so `load`, `idle` and `moveend` of an animation
  come when the page shows again.
- **This library:** With the main renderer, the same. With the worker renderer, a map on a hidden page draws its first
  view, a move of the camera and a new style, and fires their events. It draws no frame for new data until the page shows
  again, so `render`, `sourcedata` and `idle` after `setData` come then. A call of `toBlob()`, or of `once('idle')`
  without a listener, makes it draw the new data on the hidden page. See
  [A map on a hidden page](../reference/description.md#a-map-on-a-hidden-page).

### Data events of tiles

- **MapLibre GL JS:** `data` and `sourcedata` fire with `dataType: 'source'` and `e.tile` for each tile that loads. `e.tile` is a `Tile` object.
- This library does the same events fire for each tile that loads, after a listener for `data` or `sourcedata` has been added (tiles that loaded before do not fire). `e.tile` is a plain object with `tileID` (`canonical` with `z`, `x`, `y` and `key`, `overscaledZ`, `wrap` that is always `0`, `key`) and `state` that is `'loaded'`; it has no other member of the `Tile` class. This is a decision and will stay. `e.coord` is the same `tileID`, and `e.source` is the result of `getSource(sourceId)`.

### Events for one layer

- **MapLibre GL JS:** `map.on('click', layerId, fn)` calls the listener synchronously.
- In this library the same call works, also with an array of layer ids (`map.on('mouseenter', ['a', 'b'], fn)`). A second argument that is neither a layer id, an array of layer ids nor a function makes `on` throw a `[map-jr-gl]` error. The event fires shortly after the pointer event. This applies to `click`, `mousemove`, `mouseenter` and `mouseleave`. The listeners for `mousedown`, `mouseup`, `dblclick`, `contextmenu`, `touchstart` and `touchend` run right after the listeners of the map for the same event, with the features that `queryRenderedFeatures(e.point, {layers})` has at that moment (see "Feature queries"), so `e.preventDefault()` in a `mousedown` listener stops the drag pan. For a `mousedown` of a mouse on a feature of a vector layer, where the answer of the engine is not there yet (the pointer did not rest for 50 ms before), the map holds the drag until the engine has answered, for 300 ms at most, and then calls the listener: the moves and the release of the mouse wait for it, and `e.preventDefault()` still stops the pan. The other types and `touchstart` call the listener only with an answer that is already there. A listener for another event type with a layer id (such as `touchmove`, `touchcancel` or `mouseover`) is accepted and never called, and the development build writes one warning for each such type.

### Interaction handlers

- **MapLibre GL JS:** `map.dragPan`, `map.scrollZoom`, `map.boxZoom` and others, each with `enable()` and `disable()`.
- This library does the same objects are available: `dragPan`, `scrollZoom`, `doubleClickZoom`, `dragRotate`, `touchZoomRotate`, `touchPitch`, `keyboard`, `boxZoom`. `isActive()` is `true` during the gesture for `dragPan` (from the press of the mouse button, or from the first movement of one finger), `dragRotate` (from the first movement of a rotate drag), `touchZoomRotate` (a pinch, or a double tap held and dragged), `touchPitch` (a tilt with two fingers, or with three while `cooperativeGestures` is on) and `boxZoom` (from the press of the mouse button with Shift held). `dragPan` is also active during a pinch. It is `false` again when a pointer of the gesture lifts, and during the movement that follows a drag. `scrollZoom.isActive()` is `true` from a wheel event until 200 ms after the zoom has ended (for a mouse wheel, about 400 ms after the last event). `doubleClickZoom.isActive()` is `true` after a double tap only until the next task. As in MapLibre GL JS, `doubleClickZoom.isActive()` is `false` for a double click of the mouse, and `keyboard.isActive()` is always `false`. `isActive()` of `cooperativeGestures` always returns `false`. Box zoom works as in MapLibre GL JS: a drag with Shift held and the left mouse button draws a box, zooms to it, and fires `boxzoomstart`, `boxzoomend` (with `boxZoomBounds`) or `boxzoomcancel`. Box zoom does not work with touch input. With `interactive: false`, every handler is off, and the map still fires `click`, `mousemove` and the events of layers, as in MapLibre. The `interactive` option of `@map-jr/map-jr-gl` behaves the same, and it also takes an object of gestures, such as `{scrollZoom: false}`, which MapLibre GL JS does not accept (there, write `scrollZoom: false` as an option of its own, which this entry also reads).

### Rotate drag (the right mouse button, or Ctrl with the left one)

- **MapLibre GL JS:** More than 100 pixels above or below the center of the map, the map turns by the angle that the pointer makes around that center. Nearer to the center, the map turns by 0.8 degrees for each pixel sideways: a drag to the right increases the bearing below the center and decreases it above the center. The map pitches by 0.5 degrees for each pixel up. After the drag, the map turns on with inertia. With the option `rollEnabled: true`, a drag with Ctrl and the right button rolls the map by 0.3 degrees for each pixel sideways, with the sign flipped above the center, and with inertia; without it, that drag only pitches the map. The compass of `NavigationControl` turns the map by the angle around the center of the button.
- **This library:** In both entries, the drag turns and pitches the map by the same angles as MapLibre GL JS 6.17.0. After a drag that is released while it moves, the map turns and pitches on with the inertia of MapLibre GL JS 6.21. The speed is that of the last 60 ms. The pitch goes at most 90 degrees per second and decelerates by 1000 degrees per second. The bearing goes at most 1200 degrees per second, slows with friction that halves its speed every 140 ms, and does not go on after a turn slower than 60 degrees per second.
- **This library, roll drag:** As in MapLibre GL JS, a drag with Ctrl and the right button pitches the map and does not turn it, in both entries. Only `@map-jr/map-jr-gl/maplibre-compat` has the map option `rollEnabled` (default `false`): with `true`, that drag also rolls the map by 0.3 degrees for each pixel sideways (the sign flips above the center of the map). The main entry has no roll drag, and it has no inertia for the roll in either entry.
- **This library, options:** The options `rotateSpeed`, `pitchSpeed` and `aroundCenter`, an object as `dragPan` or `dragRotate`, and the options of `map.dragPan.enable(options)` and `map.dragRotate.enable(options)` have no effect. Each warns once for any object, and for a value other than the default. As in MapLibre GL JS, a drag with Ctrl and the left button pans the map while `dragRotate` is disabled.
- **This library, compass:** The compass of both entries turns the map by 0.4 degrees for each pixel sideways, and a drag to the right decreases the bearing: an angle around the center of the button makes the map jump when the pointer passes near that center.

### `setWorkerUrl`

- MapLibre GL JS sets the URL of the worker file of MapLibre GL JS.
- This library sets `workerUrl` of `configure`. The URL must point to `map-jr-gl-worker.js`. A URL whose file name contains `maplibre-gl` and `worker` (such as `maplibre-gl-worker.mjs`) is ignored with one warning, and `getWorkerUrl()` then still returns `''`. Remove the call: the library finds its worker file itself.

### Requests

- **MapLibre GL JS:** The `transformRequest` option and `addProtocol`.
- This library does the same. The functions run on the page. A protocol named `pmtiles` is not used: the library reads `pmtiles://` URLs itself, and `addProtocol('pmtiles', …)` warns once in the development build. Remove that call. A tile of a `raster` or `raster-dem` source, an image of `loadImage`, of `addImage` with a URL or of an `image` source, and the image of a sprite have the request type `image`, as in MapLibre GL JS, and the protocol can answer with an `ImageBitmap`, an `HTMLImageElement` or the bytes of an image file. `transformRequest` receives the requests of `loadImage` with the resource type `Image`, as in MapLibre GL JS.

### `Marker`, `Popup`

- **MapLibre GL JS:** Full API.
- **This library:** `Popup.addTo(map)` on a popup that is open on that map fires `close` and then `open`, as in MapLibre GL JS, and plays no opening animation, so a popup that calls `addTo` on each `mousemove` does not flicker. A repeated call keeps one `closeOnClick` listener. `addTo` on another map while the popup is open fires `close` and then `open` too, and plays the animation there, as does `addTo` after `remove()`. The usual parts of the API: position, popup, drag, anchor, offset. `Map.remove()` removes the popups and the markers of the map from the page, and each open popup fires `close`, as in MapLibre GL JS. `offset` and `setOffset` take `[x, y]`, `{x, y}` or a `Point`. `getOffset()` returns a `Point`, as in MapLibre GL JS. As in MapLibre GL JS, `Marker.setPopup` gives a popup that has no `offset` of its own the offset that clears the marker: for the default pin, an offset for each anchor (for the anchor `bottom`, `[0, -38.1]`), and for an element of your own, the `offset` of the marker. As in MapLibre GL JS, `Marker.addTo` on a marker that is on a map closes its open popup first, and `Marker.setLngLat` also moves a closed popup. `getLngLat()` gives the longitude of the copy of the world that the map draws the marker or popup on (190 for a marker at -170 on a map centered at 170). A number as the `offset` of a popup on a corner anchor moves it by round(|offset| / √2) on each axis. A popup adds nothing to the page until it has a position and content, and `getMaxWidth()` returns `'240px'` by default while the popup is open and `undefined` before and after. The default pin has the role `img`, or `button` while it is draggable or has a popup. A marker takes `tabindex="0"` while it is draggable or has a popup, unless its element has a `tabindex` of its own, and an arrow key moves a draggable marker that has the focus (the default pin or an element of your own) by 1 pixel (10 with Shift) with the events `dragstart`, `drag` and `dragend`. The tabindex that the marker set goes when it is not draggable and has no popup. A marker has the classes `maplibregl-marker-anchor-*` and, while it is draggable, `maplibregl-marker-draggable`. An element of your own that gets a popup also gets the role `button` when it has no role, where MapLibre GL JS leaves its role alone.

### The Escape key in a `Popup`

- MapLibre GL JS does not close the popup. An application adds a listener for the key.
- This library closes a popup that has a close button while the keyboard focus is inside the popup, as a click on the button does: the popup fires `close`, and the focus returns to the marker of the popup, or to the canvas of the map. The popup calls `preventDefault()` and `stopPropagation()` on that `keydown` event. A popup with `closeButton: false` does not react, and neither does a popup whose content called `preventDefault()` on the event.

### `addImage` with an image that draws with WebGL

- **MapLibre GL JS:** An image whose `data` has `renderWithWebGL` (`StyleImageWebGLData`) draws `width` × `height` premultiplied pixels at `x`, `y` of the texture of the icons, with the WebGL context of the map. The call comes before the first frame that uses the image, and again when `render()` returns `true`.
- **This library (`@map-jr/map-jr-gl/maplibre-compat`):** The same, with the WebGL context of the map and the texture of the images that `addImage` added. The GL state before the call is that of a custom layer, and the map restores its own state after the call. The image needs the renderer on the main thread: a map that draws in a worker starts again on the main thread at the first such image, as it does at its first custom layer (see [Custom layers](#custom-layers)). The call comes before the first frame after the image gets its place in the texture, also when no layer uses it, and again when `render()` returns `true` while a layer uses the image. A lost WebGL context calls `onRemove()` of the image, and the restored context calls `onAdd(map, id)` and draws the image again. `updateImage` with such an image, or with pixels for such an image, replaces the image as `addImage` does: `onRemove()` of the old image and `onAdd(map, id)` of the new one run. `getImage` returns transparent pixels of the size of the image. The main entry (`@map-jr/map-jr-gl`) does not accept such an image: `addImage` rejects with E464.

### `updateImage`

- MapLibre GL JS replaces the pixels of an image in place and keeps its options. New pixels of another size fire an `error` event, and the image stays as it was. A name that has no image also fires an `error` event. Pixels with the wrong number of values raise no error, and the image becomes blank.
- This library replaces the pixels in place and keeps the options, as MapLibre GL JS does, and the icons keep their places. It accepts a URL and an SVG string as `addImage` does, and it returns a promise. Pixels, ImageData and drawables are sent to the map at the end of the task, so of several calls in one task only the last is drawn.
- New pixels of another size fire an `error` event (E2242) and the image stays as it was, as in MapLibre GL JS. The size is compared when the first image was pixels, a canvas, an image element or a bitmap.
- Pixels with the wrong number of values throw E2233 from the call, and the image stays as it was. A name that has no image fires an `error` event with the text of MapLibre GL JS ("The map has no image with that id…") and changes nothing, as in MapLibre GL JS.

### `getImage`

- MapLibre GL JS returns the decoded RGBA pixels.
- This library returns `{width, height, data: Uint8Array}` RGBA pixels for an image added as pixels, a canvas, an image element or a bitmap. For an image added as a URL or as SVG text, `data` is the string that `addImage` was given.

### `setStyle`

- MapLibre GL JS returns the map.
- This library returns a promise that settles when the new style has loaded.

### `setGlobalStateProperty`

- **MapLibre GL JS:** Before the style has loaded, `setGlobalStateProperty` throws an error. A new style from `setStyle` resets the values that were set when its `state` differs from the `state` of the old style, or with `diff: false`. With an equal `state`, or when neither style has one, the values stay (measured with 6.21.0).
- **This library:** The option `globalState` of `new Map()` and of `setStyle` sets values, and `setStyle` sets the value of `new Map()` again when it gets none, as MapLibre GL JS does. A value that `setGlobalStateProperty` set stays in every case. `setGlobalStateProperty` works before the style has loaded, and the value applies when the style loads. The values stay across `setStyle` and take precedence over the `state` defaults of the new style. To return a name to the style's default, set it to `null`.

### `setFeatureState`, `getFeatureState` without an `id`

- Both fire `error`.
- Both warn once. `setFeatureState` changes nothing, and `getFeatureState` returns `{}`.

### `coveringTiles`

- MapLibre GL JS returns `OverscaledTileID` objects.
- This library returns plain objects with the same fields: `{canonical: {z, x, y, key}, wrap, overscaledZ, key}`.

### Touch gestures

- **MapLibre GL JS:** You can configure each gesture.
- This library does the same gestures. `touchZoomRotate` and `touchPitch` have `enable()`, `disable()` and `isEnabled()`, and the constructor options of the same names turn them off. `touchZoomRotate.disableRotation()` keeps the pinch zoom and stops the rotation. After a pinch that is released while it zooms or turns, the map zooms and turns on with the inertia of MapLibre GL JS around the center of the fingers, in one ease, and `zoomend` and `moveend` fire when it ends. The speed is that of the last 60 ms: the zoom goes at most 1400 levels per second and decelerates by 20 levels per second, and the bearing goes at most 1200 degrees per second and slows with friction that halves its speed every 140 ms, as after a rotate drag. As in MapLibre GL JS, that ease keeps the place under the center of the fingers where it is, so the movement of the center does not go on, and a pinch that neither zooms nor turns at its release goes on with the pan inertia of a drag. As in MapLibre GL JS, a pinch ends when its first finger lifts: the zoom inertia and `moveend` come then, and the finger that stays down can start a drag of its own. A pinch whose center has moved fires `zoomend` at that lift, and its drag goes on with the other finger until it lifts.

### Expressions

- MapLibre GL JS checks the types.
- This library does not check the types. An expression that is not correct can give no error. This difference is a decision and will stay in the production build. Checks in the development build are possible later. `number-format` with a `locale` that is not text, or with a `locale`, a `currency`, a `unit` or a number of fraction digits that `Intl.NumberFormat` of the browser does not accept gives the number as plain text (`1234.5`), and each such expression writes one warning. A zoom-based `step` or `interpolate` that is nested in another expression, a second one in the same expression, and a `["zoom"]` that is not the input of one (for example `["/", ["zoom"], 10]`) are drawn as they read, where MapLibre GL JS rejects the style, or the call of `addLayer`, `setPaintProperty` or `setLayoutProperty`. The development build of `@map-jr/map-jr-gl` writes one warning for each such property, with the layer and the property. The development build of `@map-jr/map-jr-gl/maplibre-compat` fires `error` with the text of MapLibre GL JS (for example `layers.roads.paint.line-width: "zoom" expression may only be used as input to a top-level "step" or "interpolate" expression.`), once for each layer, property and value, and keeps the style. The production builds of both entries say nothing.
- `<`, `<=`, `>` and `>=` compare two numbers or two strings, as in MapLibre GL JS. Any other pair of values, such as a missing property and a number (`["<=", ["get", "ref_length"], 6]` on a feature without `ref_length`) or a string and a number, is an error: a filter does not match the feature, and a layout or paint property takes its default. A missing value where a boolean is expected (in `!`, `all`, `any` and the conditions of `case`, for example `["case", ["feature-state", "hover"], 2, 1]` before the state is set) is the same error, and these expressions pass an error on, as in MapLibre GL JS. Write `["boolean", ["feature-state", "hover"], false]` for a state that may not be set. The other run-time errors of MapLibre GL JS give a value in this library (for example `["number", null]` gives 0, and `coalesce` goes on to its next value after an error), and nothing warns.
- `within` and `distance` give the results of MapLibre GL JS. Their code is the file `map-jr-gl-worker-within.js`, which loads when the style of a map uses one of them; the tiles of that map wait for it. When it does not load, the map writes one warning that names the file, and draws on with `false` for `within` and `NaN` for `distance`. A filter of `querySourceFeatures` or `queryRenderedFeatures` that uses one also loads the part.
- `fill-extrusion-rounded-corner-distance` rounds the corners of an extrusion, and `fill-rounded-corner-distance` rounds the corners of a fill, as MapLibre GL JS 6.21 does. A tile rounds each corner with the distance at the zoom of the tile. The code of both is the file `map-jr-gl-worker-corners.js`, which loads when a fill-extrusion layer or a fill layer of the style has a value other than 0; the tiles of that map wait for it. When it does not load, the map writes one warning that names the file, and the corners stay sharp.

### Style validation

- MapLibre GL JS reports errors in the style.
- This library does not validate the style. It writes a warning for each layer or property that it cannot draw. As in MapLibre GL JS, three calls fire `error` and change nothing: `addLayer` with an id that exists, `addLayer` with a source that the style does not have, and `removeSource` of a source that a layer uses. Four calls throw: `addSource` with an id that exists, `addSource` with a source that has no `type`, `removeSource` of a source that the style does not have, and `addLayer` with a source object when the style has a source with the id of the layer. That the production build does not validate the style is a decision and will stay. The development build (`dist/*.dev.js`) checks the required fields of the style: the `id`, `type` and `source` of a layer, the `source-layer` of a layer of a vector source, the `type` of a source, `data` of a GeoJSON source, and `urls` and `coordinates` of an image or video source. It also checks the types of the values: a layer `type` that the style specification does not have, `minzoom` and `maxzoom`, a source of the wrong type for a layer (for example `layer "hills" requires a raster-dem source` for a `hillshade` or `color-relief` layer), and each paint and layout value that is not an expression or a function (an enum value, a color, a number and its minimum and maximum, a boolean, and an array and its length). It checks each expression of a paint or layout property as MapLibre GL JS compiles it: an unknown operator, the number and the types of the arguments, a result type that does not fit the property (for example `Expected number but found string instead.`), a data expression (such as `["get", "w"]`) for a property that takes none, and `"feature-state"` in a layout property. As MapLibre GL JS does, it computes an expression whose arguments are constants, and it reports a constant that does not convert to the type of the property (for example `Could not parse color from value 'nope'` for `["coalesce", "nope", "red"]` as a color). For each fault it fires `error` with the text of MapLibre GL JS 6.17, once for each place and text, and draws what it can, where MapLibre GL JS does not load the style. As in MapLibre GL JS, the map option `validateStyle: false` turns these checks off, and the option `validate` of `setStyle` applies to that style and wins over the map option. It checks the `filter` of a layer (the legacy syntax, such as `filter array for operator "==" must have 3 elements`, and the types of an expression) and that the output values of an expression of `text-font` are literals. It also reports a legacy filter that is mixed into an expression as a warning on the console, with the text of MapLibre GL JS, as MapLibre GL JS does (no `error` event fires, and the layer is drawn), and it checks each value of `icon-image`, `text-field` and `text-variable-anchor-offset`, including the value of each stop of a function. It also checks the structure of a function: its `type` and `property`, the length, the order and the key type of its stops, and a kind of function that the property does not support. It checks the value of a stop only for those three properties.
- The development build checks the values of each source with the text of MapLibre GL JS. It checks the type of each property (for example `string expected, number found` for `url`), the minimum and maximum of a number, `promoteId`, the `filter` of a GeoJSON source and the `coordinates` of an image or video source. It reports an unknown property, a `raster-dem` property of the `custom` encoding used with another encoding, and an unknown source `type`. It accepts a `contour` source (an extension of this library) and checks the type of each of its properties and reports an unknown one. It reports a canvas source, as MapLibre GL JS does for a style, and it checks the map expression and the reduce expression of each property of `clusterProperties` of a source with `cluster: true`.
- A layer whose legacy property `ref` names no layer, or names a layer that has `ref` itself, is left out in both entries, and the map fires `error` once with a message that names the layer. MapLibre GL JS does not load such a style.
- One bad part of a style is left out in both entries, and the rest of the style loads: a layer whose paint, layout or filter value cannot be compiled (warning E4070), a source whose `tiles` or TileJSON has no list of tile URLs (an `error` event with E14070), an entry of a `sprite` list without a `url` (E34070), a face of `font-faces` whose URL or `unicode-range` cannot be read (E24070) and an icon of a sprite index that is not an object with numbers. MapLibre GL JS does not load a style that fails validation. An expression nested more than 1000 levels deep is such a bad value. `join`, `slice` and `index-of` on a feature value of the wrong type give no value (`index-of` gives -1), where MapLibre GL JS also gives the default of the property after an evaluation error.
- A paint or layout property that the style specification does not have for the type of the layer (for example `circle-radious`) has no effect in both entries, where MapLibre GL JS rejects the style, or the call of `addLayer`, `setPaintProperty` or `setLayoutProperty`. The development build of `@map-jr/map-jr-gl` writes one warning for each layer and property, and the development build of `@map-jr/map-jr-gl/maplibre-compat` fires `error` with the text of MapLibre GL JS (`layers.<id>.paint.circle-radious: unknown property "circle-radious"`). Both name the nearest property of that layer type when one is near, such as `circle-radius`. The production build checks nothing. A property in the wrong group (a layout property in `paint`) is not reported, and the map reads it from either group.

### Reading the canvas

- **MapLibre GL JS:** `canvasContextAttributes: {preserveDrawingBuffer: true}` keeps the image, so `getCanvas().toDataURL()` works at any time.
- **This library:** `preserveDrawingBuffer` has no effect, and `new Map()` warns once and names `map.toBlob()` (see the next row). With the worker renderer, `drawImage(map.getCanvas())`, `createImageBitmap(map.getCanvas())`, `getCanvas().toDataURL()` and `getCanvas().toBlob()` give the last frame once the map has fired `idle`, and at any time after that. In WebKit, a read inside the `render` listener of the first frame gives a blank image, and a read at `idle` or later gets the frame. With the main renderer, the browser may clear the drawing buffer after each frame, so they give the frame reliably only inside a `render` listener (call `triggerRepaint()` to get one). With `canvasContextAttributes: {antialias: true}`, the main renderer keeps the last frame in the canvas, so they give it at any time after `idle` as well. Use `map.toBlob()`, which works with both renderers and waits for the tiles. Read the canvas after `idle`, not after `loaded()` returns true.

### Options and layers with no effect

- **MapLibre GL JS:** 
- **This library:** The constructor options `projection` (which MapLibre GL JS 6.17 does not have either: use the style or `setProjection`), `canvasContextAttributes` (other than `antialias`), and `logoPosition` have no effect. Each writes one warning. For `canvasContextAttributes` and `logoPosition`, this is a decision and will stay. The globe: the root property `projection` of a style, `setProjection` and `GlobeControl` take `globe`, `vertical-perspective` and expressions of them, and `getProjection` returns the projection of the style as it was given, or `undefined` when the style has none, as in MapLibre GL JS. `projectiontransition` fires with `newProjection` for each new style and when the name of the projection changes. The code of a globe, of a flat projection or of a projection of `addProjection` can load on demand, so right after `setProjection` the methods `project` and `unproject` still use Mercator (MapLibre GL JS changes them immediately), and `move` fires when the code has loaded and they use the new projection. On the globe, 3D terrain is drawn on the sphere and the camera looks at the ground under the center, as in MapLibre GL JS; the camera is not lifted clear of a mountain beside the center, and positions on the screen away from the center (labels, `queryRenderedFeatures`, `unproject`) are those of a sphere at the height of the center, `fill-extrusion` layers stand along the normal of the sphere and are lit along it as in MapLibre GL JS, and their roofs and walls are cut along the grid of the globe so that they follow the sphere, as in MapLibre GL JS, `maxBounds` has no effect (as in MapLibre GL JS), a drag turns the globe as MapLibre GL JS 6.17 does (the center after a drag agrees within 0.3°), and `queryRenderedFeatures` is less exact near the horizon. On the globe, `jumpTo`, `easeTo`, `flyTo`, `panBy` and `setCenter` without a `zoom` keep the size of the globe and change the zoom, as in MapLibre GL JS, and `flyTo` follows MapLibre's curve on the globe (the lowest zoom of a flight agrees within 0.01). A drag toward a pole at `minZoom` stops at `minZoom`, where MapLibre GL JS goes slightly below it (to about -2.035 against -2). On the globe below zoom 5, the map often loads tiles of a lower level than MapLibre GL JS 6.17, so that the map needs fewer requests and is idle sooner; this is a decision and will stay. At latitude 0 and pitch 0 on a map of 497×509 pixels, with a device pixel ratio of 1 or 2, a vector source of 512-pixel tiles loads the level of MapLibre GL JS at zoom 0.5, 1 and 1.5, and one level lower at zoom 2.5 (zoom 1 where MapLibre GL JS loads zoom 2). A raster source of 256-pixel tiles loads one level lower at zoom 0.5, 1 and 2.5 (zoom 1 for zoom 2, zoom 3 for zoom 4), and two levels lower at zoom 1.5 (zoom 1 where MapLibre GL JS loads zoom 3). On a map of 1000×700 pixels at zoom 2.5, a vector source loads four tiles of zoom 1 where MapLibre GL JS loads eight tiles of zoom 2. Above zoom 5 the tiles north and south of the center can also be one level lower than in MapLibre GL JS. On the globe the map does not load a tile whose ground is more than 60 pixels outside the view, so that the labels of a tile at the edge still reach the screen. MapLibre GL JS 6.17 culls a volume around each tile instead, so in some views the two load a different number of tiles at the edge (at zoom 5.5, latitude 75 and pitch 60 on a map of 1000×700 pixels, this library loads 17 tiles and MapLibre GL JS loads 16). A switch from Mercator to the globe shows the globe when the tiles of the view are built again with the cut for the globe (or after 1 s at most), so the edge of the globe does not show the background in wedges; MapLibre GL JS does not wait and shows such wedges for a moment. The switch also waits until the browser has compiled the shaders of the globe (4 s at most), so that the first frame of the globe does not wait for them. A label whose anchor turns behind the globe is not drawn from that frame on; MapLibre GL JS 6.17 hides it only at its next placement and fades it out, so that during a fast drag its labels show through the globe for a moment (for 160 ms or more in a drag at 1500 px/s). The server renderer draws the globe through the globe of the map, with the differences that "The globe" in [server.md](../reference/server.md#small-differences-from-the-map) lists. A name that is not built in and that `addProjection` has not registered (for example `EPSG:2193`) writes a different warning, and the map draws Mercator. `NavigationControl` follows `visualizePitch` as MapLibre GL JS does: by default (false) dragging the compass only rotates the map, a click resets only the bearing, and the compass does not show the pitch; with `visualizePitch: true` the compass shows the pitch, dragging it also pitches the map, and a click resets the bearing, the pitch and the roll, as `resetNorthPitch` does. As in MapLibre GL JS, the compass also turns with the roll unless `visualizeRoll` is `false`. A drag of more than 3 pixels that ends on the compass does not reset the bearing. A drag that starts on the compass turns the map as a drag on the map with the right mouse button does: 0.4 degrees of bearing for each pixel sideways, wherever the pointer is. MapLibre GL JS turns the map by the angle of the pointer around the center of the compass, which changes little once the pointer is far from it. The map option `fadeDuration` (other than 300) has no effect and writes one warning, because labels fade for a fixed time. The map option `pitchWithRotate: false` has no effect and writes one warning, because a drag with the right mouse button always turns and tilts the map. The option `locationOccludedOpacity` of `Popup` has no effect, and writes one warning per page when it is given. A `Marker` on the far side of the globe, or behind 3D terrain, takes `opacityWhenCovered` (default 0.2) and the class `maplibregl-marker-covered`, as in MapLibre GL JS. Behind 3D terrain the map tests the position on the ground at each move, where MapLibre GL JS tests at most every 100 ms and lifts the point by a negative `offset`. A covered marker keeps its popup, where MapLibre GL JS closes the popup and does not open it on a click. On the globe, 3D terrain does not cover a marker. The option `occludedOpacity` of Mapbox GL JS is `occludedOpacity` of `overlay()` in the main API, and the compat `Marker` takes `opacityWhenCovered` for it. `setStyle` always replaces the whole style, as MapLibre GL JS does with `diff: false`. The option `diff: true` (the default of MapLibre GL JS) gives the same style, but without the shorter update, and it writes no warning, because wrappers such as react-map-gl pass it on every style change. The events are those of MapLibre GL JS 6.17. With `diff`, a style that is equal to the style of the map, apart from `center`, `zoom`, `bearing`, `pitch` and `roll`, changes nothing and fires no event. Any other style, including one with another sprite or one changed paint value, fires `style.load` once. With `diff: false`, every style fires `style.load`.

### `setTransformCameraUpdate`

- MapLibre GL JS calls the function when the camera changes and draws the camera that it returns. A function that always returns a different camera (for example `bearing + 1`) runs once for each change, so the map still goes idle. react-map-gl 8 gives every map such a function, so that a controlled map (`viewState` with `onMove`) never draws a camera that differs from `viewState`.
- This library does the same when the map draws on the main thread (`renderer: 'main'`): it calls the function before a frame in which the camera changed and draws the camera that it returns, so a controlled react-map-gl map whose `onMove` limits the latitude never draws a camera past the limit. Each step of a drag and of its inertia starts from the camera that the gesture asked for, and the function is applied to that camera, so a function that returns `bearing + 1` turns the map by 1 degree during a drag and not by 1 degree for each step. That holds until the gesture ends, also when the pointer rests in it, and a wheel event less than 200 ms after the `moveend` of a wheel zoom goes on with that zoom. The next gesture starts from the camera that was drawn. A call of `setTransformCameraUpdate` does not change the camera of a map at rest. A drag also ends at that camera: the `move` and `dragend` events of the release and `getCenter()` give the camera that the function returned. At the `moveend` of a drag, a wheel zoom, a pinch or an ease, this library calls the function again with the camera that it was given in the last frame. When the result differs from the camera of that frame, the map jumps to it and fires a second `moveend`. A controlled map whose state changed in the listener of the last `move` therefore ends at that state, where MapLibre GL JS 6.21 ends at the camera of the last frame, one step behind the state. A function that returns `bearing + 1` returns the camera of the last frame again, so it causes no jump. A state that changes a task after the last `move` arrives after the `moveend`, and the map goes there at the next change of the camera, as in MapLibre GL JS.
- With the worker renderer (the default), the camera is in the worker. A jump (`jumpTo`, `setCenter`, `setZoom`, `setBearing`, `setPitch`, `setRoll`, `setPadding`, and `easeTo` or `flyTo` with no animation) applies the function to its camera before its events fire, as in MapLibre GL JS, so it fires one `moveend` and a function that returns `bearing + 1` turns the map by 1 degree at each jump, also at a jump to the same camera or one that changes only the padding or the roll. During an animation or a gesture, this library calls the function after each `move` event and does not apply what it returns. When that movement ends (`moveend`), it calls the function again and jumps to the camera that it returns, with a second `moveend`, where MapLibre GL JS fires one. The `moveend` of that jump does not call the function again, so a function that returns `bearing + 1` turns the map by 1 degree at the end of such a movement. A resize also ends a movement here, so each call of `resize()` and each change of the size of the container turns such a map by 1 degree, where MapLibre GL JS does not call the function. A controlled react-map-gl map works when `onMove` sets `viewState` to `e.viewState`, and a change of `viewState` from outside moves the map. When `onMove` changes the camera (for example when it limits the latitude), the map draws the camera of the gesture, and goes to the camera of `viewState` when the movement ends. The map writes one warning the first time the function changes the camera, and no warning for a map where it does not. Pass `renderer: 'main'`, or use the option `maxBounds` to keep the map in a region.
- When the function throws, or returns a camera with a `center`, `zoom`, `bearing`, `pitch` or `roll` that is not a finite number (for example `NaN`), this library ignores that result and writes one warning in the development build. MapLibre GL JS lets the error of a function that throws leave the call, and throws "Invalid LngLat" for a center that is `NaN`.

### A listener that throws

- **MapLibre GL JS:** The error leaves `fire`, and the listeners after it do not get the event.
- **This library:** Each listener gets the event, and what a listener threw is an `error` event.

### The move events of a lost WebGL context

- **MapLibre GL JS:** At `webglcontextrestored` the handler calls `resize()`, so a map at rest fires `movestart`, `move`, `resize` and `moveend` before `webglcontextrestored`, and a map that moves fires `resize`.
- **This library:** The compat entry (`@map-jr/map-jr-gl/maplibre-compat`) calls `resize()` before `webglcontextrestored` in the same way. The main API (`@map-jr/map-jr-gl`) fires only `webglcontextrestored`, and a map at rest fires no `movestart` or `moveend` for the restart. An ease that runs at the loss fires one `moveend` at its end, as in MapLibre GL JS.

### A query and `remove()`

- **MapLibre GL JS:** The result is synchronous.
- **This library:** The promise of a query that has no answer yet, or that is asked after `remove()`, rejects with the error `[map-jr-gl] E10022 The query has no answer: the map was removed.` After a lost WebGL context it rejects in the same way, and the message says to ask again. A result whose promise nobody awaits gives no unhandled rejection.

### The workers after `remove()`

- **MapLibre GL JS:** `remove()` of the last map of the page ends the workers immediately.
- **This library (both entries):** The tile workers end 3 s after the last map of the page was removed (`remove()`, or `destroy()` of the main entry). A map that is created in that time uses them and does not wait for new workers to start. A map with another `workerUrl`, `createWorker` or `tileWorkers` ends them and starts its own.

### `strict`

- **MapLibre GL JS:** 
- **This library:** The constructor option `strict: true` makes each of these warnings and `error` events an error that is thrown. Use it in tests and while you change from MapLibre GL JS. The default is `false`.
- The warnings of `@map-jr/map-jr-gl/maplibre-compat` for mistakes and for options and methods that have no effect are in the development build only (the `development` export condition, `dist/*.dev.js`), as the checks of the main API are. The production build writes none of them. A row on this page that says that an option or a call has no effect and warns means the development build for the warning.
- With `strict: true`, an option or a method that has no effect throws in both builds. In the production build the message is `[map-jr-gl] E90 <option or method> has no effect.` and leaves out the advice.
- The checks of mistakes that only the development build has do not throw in the production build, even with `strict: true`. These are an unknown option of `new Map()` (`zom` for `zoom`), a `fonts` or `addFonts()` value that is not an object of font faces, and the `error` events for an expression with `["zoom"]` where MapLibre GL JS does not accept it. Run the tests with the development build to catch them.
- The warnings of the map that both entries share for a mistake of configuration (`maxPitch` above 180, a `pixelRatio` that is not a number above 0, `configure({tileWorkers})` after the tile workers exist) or for a call that has no effect (`addProtocol('pmtiles')`) are in the development build only too. Warnings about a logic error at run time, such as those of `setFeatureState` with a text id or of `setCenterElevation(NaN)`, are in both builds.

### CSS class names

- **MapLibre GL JS:** `maplibregl-*`
- **This library:** `map-jr-*`. In `@map-jr/map-jr-gl/maplibre-compat`, each element also has the `maplibregl-*` name, so stylesheets and plugins for MapLibre GL JS continue to work. A map of `@map-jr/map-jr-gl` has only the `map-jr-*` names, also when a compat map is on the same page, so a stylesheet of MapLibre GL JS on the page does not change its look. A map of `@map-jr/map-jr-gl` whose description has [`plugins`](../reference/description.md#plugins) also has the `maplibregl-*` names, for the stylesheets of its plugins. In `@map-jr/map-jr-gl/maplibre-compat`, the container has `maplibregl-map`, the canvas has `maplibregl-canvas`, and the buttons of the controls have `maplibregl-ctrl-zoom-in`, `maplibregl-ctrl-zoom-out`, `maplibregl-ctrl-compass`, `maplibregl-ctrl-fullscreen`, `maplibregl-ctrl-geolocate` and `maplibregl-ctrl-terrain`. There is no `maplibregl-canvas-container` element: `getCanvasContainer()` returns the container. As in MapLibre GL JS, that element has `maplibregl-touch-drag-pan` while `dragPan` is enabled and `maplibregl-touch-zoom-rotate` while `touchZoomRotate` is enabled. There is no `maplibregl-control-container` element either: the four corners of the controls (`maplibregl-ctrl-top-left` and the others) are children of the container, so a selector that contains `.maplibregl-control-container` matches nothing. That the compat entry has neither element is a decision and will stay. A popup has no `maplibregl-popup-anchor-*` class, and its tip is a rotated square inside the box of the popup, so CSS that targets the anchor classes or styles the tip as a border triangle has no effect. As in MapLibre GL JS, each button has a `maplibregl-ctrl-icon` child, the fullscreen button has `maplibregl-ctrl-shrink` in place of `maplibregl-ctrl-fullscreen` while the map fills the screen, the terrain button has `maplibregl-ctrl-terrain-enabled` in place of `maplibregl-ctrl-terrain` while the map has terrain (the `map-jr-*` base names stay), and the geolocate button has the `maplibregl-ctrl-geolocate-*` state names. A control from a plugin gets the `map-jr-*` names when you add it. As in MapLibre GL JS, the container sets the font (`12px/1.3 system-ui, sans-serif`, where MapLibre uses Helvetica Neue) and the controls inherit it, and the canvas of an interactive map has `maplibregl-interactive` and shows the `grab` cursor, or `grabbing` while a button is down.

### `setStyle` in the constructor

- **MapLibre GL JS:** The constructor calls `this.setStyle(options.style)`, so a subclass or a patch of `Map.prototype.setStyle` sees the first style.
- **This library:** The constructor loads the first style without a call of `setStyle`. A patched `setStyle` runs only for later calls. To change the first style, change `options.style` before you construct the map. This is a decision and will stay.

### Images added at run time

- **MapLibre GL JS:** 
- **This library:** All images that `addImage` adds share one texture of 2048 by 2048 pixels. A raster image (pixels, a canvas, a PNG file) takes its own size in it, as in MapLibre GL JS. An SVG image takes its size in device pixels, so it takes four times its area on a screen with a pixel ratio of 2. When a new image finds no free place, the map packs all of its images again; when they still do not fit, it reports one error, and later images are not drawn. Remove images that the map no longer needs.

### Methods of sources

- **MapLibre GL JS:** `getSource()` returns an object of a source class with methods for its type.
- **This library:** `getSource()` returns the specification of the source with these methods added. A GeoJSON source has `setData`, `getData`, `updateData`, `getBounds`, `setClusterOptions`, `getClusterExpansionZoom`, `getClusterChildren` and `getClusterLeaves`, which give promises, and `getClusterOptions`. An image source has `updateImage` and `setCoordinates`. A video source has `getVideo`, `play`, `pause`, `seek` and `setCoordinates`. A canvas source has `getCanvas`, `play`, `pause` and `setCoordinates`. A vector, raster or raster-dem source has `setTiles`, `setUrl` and `reload` (see [Source methods](#source-methods)). The object is a new copy at each call.

### Methods of controls

- **MapLibre GL JS:** Each control class has its own methods, for example `GeolocateControl.trigger`.
- **This library:** Each control has `onAdd` and `onRemove`. `AttributionControl`, `ScaleControl`, `GlobeControl` and `LogoControl` also have `getDefaultPosition`, `ScaleControl` has `setUnit('metric'

### `addControl` with a value that is not a control

- MapLibre GL JS fires `error` when a position is given. Without a position, `addControl(undefined)` throws a `TypeError`.
- **This library:** In `@map-jr/map-jr-gl/maplibre-compat`, fires `error` and returns the map, with or without a position. A position that does not exist throws an error that names it, before `onAdd` runs; MapLibre GL JS calls `onAdd` and then throws a `TypeError`.

### The `locale` option

- MapLibre GL JS changes the UI strings, with keys such as `'NavigationControl.ZoomIn'` (see `src/ui/default_locale.ts` of MapLibre GL JS). A missing key keeps the English text.
- This library does the same keys as MapLibre GL JS 6.17.0, for the buttons of the controls, the units of `ScaleControl` and the hint of `cooperativeGestures`. A missing key keeps the English text of this library, which differs from MapLibre's in places (the compass is "Reset bearing to north"). `map._getUIString(key)` returns the text of the option, or `undefined` for a key that the option does not have. The close button of `Popup` (`Popup.Close`) and the name of the default `Marker` (`Marker.Title`) take the text when they are added to the map; a `Marker` with an element of your own keeps its attributes. The `aria-label` of the canvas takes `Map.Title` when the map is made. A value that is not an object writes a warning and is ignored.

### `FullscreenControl`

- MapLibre GL JS uses the Fullscreen API, and falls back to "pseudo fullscreen" (the class `maplibregl-pseudo-fullscreen`, which makes the container fill the window) where the browser has none, or with `pseudo: true`.
- This library does the same, with the options `pseudo` and `container` (the element that goes fullscreen, by default the container of the map) and the same class (that element has `map-jr-pseudo-fullscreen` too). `fullscreenstart` and `fullscreenend` fire in both modes. The control does not use the prefixed `webkitRequestFullscreen`, so Safari on an iPad older than 16.4 gets the pseudo fullscreen. Removing the control ends a pseudo fullscreen. As in MapLibre GL JS, `cooperativeGestures` is off while the map is fullscreen (in both modes), and on again when it leaves fullscreen if it was on before.

### `GeolocateControl`

- MapLibre GL JS can track the position, shows a dot at it, and draws an accuracy circle.
- **This library:** Without `trackUserLocation`, moves the map to the position once per click or `trigger()` call, and shows the dot and the circle there, as in MapLibre GL JS. With `trackUserLocation`, the button turns tracking on and off as in MapLibre GL JS: the map follows the position until it moves for another reason, and a click returns to the position. The button gets the classes `maplibregl-ctrl-geolocate-waiting`, `-active`, `-active-error`, `-background` and `-background-error`, and `showUserLocation` (default `true`) shows the element `maplibregl-user-location-dot`. `showAccuracyCircle` (default `true`) also shows the element `maplibregl-user-location-accuracy-circle`, whose diameter is twice `coords.accuracy` in meters at the current zoom and latitude, as in MapLibre GL JS. As in MapLibre GL JS, the circle is never shown when `showUserLocation` is `false`. The circle stays round when the map is pitched, where MapLibre GL JS lays it flat on the map. The control fires `geolocate`, `error`, `outofmaxbounds`, `trackuserlocationstart`, `trackuserlocationend`, `userlocationfocus` and `userlocationlostfocus` on itself (`on`, `off`, `once`), and `geolocate` also on the map. A position outside `maxBounds` fires `outofmaxbounds` and does not move the map. The code of tracking and of the dot loads on demand at the first click or `trigger()` call, so the first step of tracking happens once that file has loaded. With `zoom`, the map zooms in to it. Without it, the map fits the accuracy circle with `fitBounds` and `fitBoundsOptions`, as in MapLibre GL JS. The default of `fitBoundsOptions` is `{maxZoom: 15}`, and a `fitBoundsOptions` that you pass replaces it as a whole, so `{padding: 10}` fits with no limit of the zoom. With `zoomToUserAccuracy: false` (default `true`), the map keeps its zoom and moves to the position with `flyTo`, or with `easeTo` when `fitBoundsOptions.linear` is set, as in MapLibre GL JS.
- **`geolocate()` of `@map-jr/map-jr-gl/controls`:** The text above holds for the main entry too, with these differences. An `error` of the control also goes to `onError`. Without `trackUserLocation`, there is no dot. With it, the dot and the accuracy circle are a point of a `live` source that the map draws in the canvas, with no page elements and no `maplibregl-user-location-*` classes. The circle lies flat on the map, as in MapLibre GL JS. Each new position glides from the last one in 1 second, where MapLibre GL JS moves the dot with no animation. While tracking is locked, the camera follows the gliding dot as `follow` of the description does: the first position moves the camera with `zoom` or the fit of the accuracy circle, and later positions move only the center, where MapLibre GL JS moves and fits the camera again at each position. See [`geolocate()`](../reference/controls.md#geolocate).

### Plugins

- **MapLibre GL JS:** 
- **This library:** A plugin that only uses public methods usually works. A plugin that reads `map.style` or `map.painter` does not.

### Members that are not available

- **MapLibre GL JS:** Every class has its public members.
- **This library:** In the development build (the `development` export condition, `dist/*.dev.js`), reading a public member of the MapLibre class that `Map`, `Marker`, `Popup` or a control of `@map-jr/map-jr-gl/maplibre-compat` does not have warns once for each name. Reading `map.transform` says that it is private state of MapLibre GL JS and what to call instead. Symbols and names that start with `_` or `$` do not warn. The value is `undefined`, and the production build does not warn.

### `maxPitch`, `setMaxPitch`

- **MapLibre GL JS:** Up to 180. Above 90 the camera looks up and is placed with `setCenterElevation`.
- **This library:** Up to 180; a higher value writes one warning and gives 180, where MapLibre GL JS throws an error. Above 90 the camera looks up, and `setCenterElevation` (after `setCenterClampedToGround(false)`) places it as in MapLibre GL JS. Above the horizon the map draws the `sky` of the style, or nothing when the style has none.

### `unproject`

- **MapLibre GL JS:** A point of the screen gives the position where its line of sight meets the plane of the map center, or with 3D terrain the first ground along it. Above the horizon that position is behind the camera.
- **This library:** The same in Mercator: the positions agree within 0.0001° at pitch 60 to 120, above, at and below the horizon. With 3D terrain, a point below the horizon gives the nearest ground along the line of sight, which can differ from MapLibre GL JS near the horizon. `getBounds` takes the top corners of the screen at the horizon when the horizon is in view, as MapLibre GL JS does. With 3D terrain, `getBounds` takes the four corners on the plane at the height of the map center, as MapLibre GL JS does, so a mountain at the top of the screen can be partly outside the box.

### The root property `sky`, `setSky`, `getSky`

- MapLibre GL JS draws a gradient above the horizon, fog on the ground (since 6.22 also without 3D terrain and on the globe), and the atmosphere around the globe. The values can change with a transition.
- **This library:** In Mercator, the map draws the gradient from `sky-color` to `horizon-color` above the horizon (`sky-horizon-blend`), and on the ground the fog (`fog-color`, `fog-ground-blend`, `horizon-fog-blend`) above a pitch of 60. The fog is that of MapLibre GL JS 6.23, in Mercator and on the globe, with and without 3D terrain. It covers the ground as a layer does, so a translucent `fog-color` lets the ground through. It lies over the last visible `background`, `fill`, `line`, `raster`, `hillshade` or `color-relief` layer and under the layers after it, and buildings that are drawn before it hide it. With 3D terrain all ground layers are drawn before the buildings and the labels, so the fog lies under every symbol layer. During the change from the globe to Mercator (zoom 11 to 12), MapLibre GL JS also blends the fog above the horizon of Mercator into the sky; this library does not, so a band of a few pixels there keeps `horizon-color`. The values can be zoom functions and expressions with global state. A change of the values takes effect with no transition. On the globe the map draws the sky as MapLibre GL JS 6.17 does: the gradient starts at the edge of the sphere instead of the horizon of Mercator, in proportion to the change from Mercator to the globe, and it is drawn only where a ray passes through the atmosphere, with the opacity 1 - `atmosphere-blend`. Over the globe it draws the atmosphere as MapLibre GL JS does: the scattering of the light of the sun, whose direction comes from the `position` and `anchor` of `light`, with the opacity `atmosphere-blend` (default 0.8) times the change from Mercator to the globe, fading out as the camera comes within 1 000 km of the ground, and blended with `screen` as in MapLibre GL JS since 6.23. A style with no `sky` draws no atmosphere, as in MapLibre GL JS. The 20 render tests of `atmosphere-blend` and `projection/globe/atmosphere` (3D terrain included) match. The `sky` also takes `space-color`, `star-intensity` and `milky-way-intensity`, three properties that MapLibre GL JS does not have. On the globe they fill the space around the sphere and draw stars and the Milky Way there, and in Mercator they do the same above the horizon, behind the gradient of `sky-color` and `horizon-color` (see [`sky`](../reference/description.md#sky)); the server renderer draws none of them. The server renderer draws the gradient from `sky-color` to `horizon-color` above the horizon of a view with pitch, with `sky-horizon-blend`, and draws no fog (`fog-color`, `fog-ground-blend`, `horizon-fog-blend`). On the globe it draws no sky and draws the atmosphere with the colors of the map averaged around the globe (see [server.md](../reference/server.md#small-differences-from-the-map)). In the compat entry, `setSky`, and `setStyle` with `diff` (the default), change the properties of the sky that they give, and the map keeps drawing the other ones, as in MapLibre GL JS 6.23. `getSky` and `getStyle().sky` give the object of the last call, not the values that the map draws. A call that only repeats values of that object changes nothing, and a call with a property that is `undefined` or `null` fires `error`. A call of `setSky` or `setLight` with a wrong value fires `error` and changes nothing in the development build, as in MapLibre GL JS, and the production build takes the value. `setSky(null)` removes the sky, and `getSky` then returns `null`; MapLibre GL JS 6.23 rejects `null` and removes the sky with `setSky()`. A sky that the style lacks makes `getSky` return `undefined`. In `@map-jr/map-jr-gl`, the field [`sky`](../reference/description.md#sky) of the description replaces the `sky` of the style, and so do the fields [`light`](../reference/description.md#light) and [`transition`](../reference/description.md#transition) for the root properties of the same names.

### Custom layers

- **MapLibre GL JS:** `addLayer` takes a custom layer (`CustomLayerInterface`, `type: 'custom'`) on every map.
- **This library:** `addLayer` takes a custom layer on every map. A custom layer needs the renderer on the main thread. A map that draws in a worker (`renderer: 'auto'`, the default, or `'worker'`) starts again on the main thread at its first custom layer, in the same way as after a lost WebGL context but without the events `webglcontextlost` and `webglcontextrestored`. The map keeps its camera, style, sources, images, feature state, terrain, sky, markers, popups, controls and listeners, and `map.renderer` becomes `'main'`. The new engine loads its tiles again, so the map shows them again after a short time, and a query that waits for the engine at that moment (for example `queryRenderedFeatures` of the compat entry with a promise) rejects. To avoid the second start, pass `renderer: 'main'` to `new Map()` when the page adds custom layers. `onAdd(map, gl)` runs once, with the context of the renderer on the main thread. The code of custom layers loads with `import()` at the first custom layer of a map, so `onAdd` does not run inside `addLayer` as in MapLibre GL JS, and the first `render` comes later. In Chromium with software WebGL (no GPU), it came after 0.13 to 0.19 s on a map with `renderer: 'main'` (3 runs) and after 0.35 to 0.85 s on a map that moves from the worker to the main thread (3 runs). In all 6 runs, `render` of the layer had run before the first `idle` after `addLayer`, so `map.once('idle', …)` after `addLayer` waits for the first draw. Code that reads the canvas right after `addLayer` should wait for `idle`. `onRemove(map, gl)` runs on `removeLayer` and on `remove()`. As in MapLibre GL JS 6.17, `setStyle` keeps the custom layers with `diff` (the default), each before the layer that came after it, and drops them with `diff: false`; neither calls `onRemove`. `render(gl, args)` gets the same fields as in MapLibre GL JS 6 for the Mercator projection: `defaultProjectionData.mainMatrix` (for the x, y and z of a `MercatorCoordinate`), `modelViewProjectionMatrix`, `projectionMatrix`, `nearZ`, `farZ`, `fov`, `shaderData` and `getProjectionData`. The matrices are `Float64Array`s. They put a point on the same pixel as in MapLibre GL JS, but some values are close and not equal: the near and the far plane are those of this library (at pitch 0 on a map 300 pixels high, `nearZ` and `farZ` are 45 and 1800, where MapLibre GL JS gives 6 and 454.5), so the depth rows of `projectionMatrix` and of the other matrices differ; a height in `mainMatrix` is 0.11 % lower; and the depth range of a `'3d'` layer is 0 to 1, where MapLibre GL JS uses 0 to 0.99915. `prerender(gl, args)` runs directly before `render` of the same layer, and not before the whole frame. A layer with `renderingMode: '3d'` draws with the depth test and shares the depth buffer with 3D terrain and with the fill-extrusion layers below it; a fill-extrusion layer above it does not see its depth. On the globe without 3D terrain the depth buffer also holds the sphere, as in MapLibre GL JS, so the globe hides the parts of the layer that are behind it. A custom layer follows the rule of "Order of symbol layers" above, and with 3D terrain it draws in 3D, below all labels. After the code of the layer, also after `onAdd` and `onRemove`, the map restores the GL state that it needs. After a lost WebGL context, the map restores it and the custom layers keep their places: `onAdd` runs again with the new context, and `render` gets that context. (MapLibre GL JS does not call `onAdd` again.) `getStyle()` leaves custom layers out, and `getLayer(id).implementation` is the object of the layer, as in MapLibre GL JS. On the globe (below zoom 12, and while the map changes between the globe and Mercator), `render` gets the data of the globe, as in MapLibre GL JS 6.17: `shaderData` has the variant `globe`, the define `#define GLOBE` and a prelude with the functions of MapLibre's globe prelude (`projectTile`, `projectTileWithElevation`, `projectTileFor3D`, `projectToSphere`, `projectLineThickness` and the uniforms `u_projection_*`), and `defaultProjectionData` and `getProjectionData` give the matrix from the unit sphere to clip space, the plane of the horizon as `clippingPlane`, the globeness as `projectionTransition` (`getProjectionData` gives 0 unless `applyGlobeMatrix` is true, as MapLibre GL JS does) and the Mercator matrix as `fallbackMatrix`. With `vertical-perspective` from zoom 10, `getProjectionData` with `applyGlobeMatrix` gives a matrix and a plane that start from a point of the tile, as in MapLibre GL JS 6.23, and `tileOrigin` and `tileOriginPosition` name that point: a layer must set the uniforms `u_projection_tile_origin` and `u_projection_tile_origin_position` too. `modelViewProjectionMatrix` is the matrix of the unit sphere. The depth is not that of MapLibre GL JS: it is the depth of the `fill-extrusion` layers on the globe, so that a `'3d'` custom layer and the buildings below it hide each other. It is a projection with a very far plane: `farZ` is 2^25 times `nearZ`, which is a small number of pixels (MapLibre GL JS gives 0.5 and the distance of the camera plus the diameter of the globe); the 2D functions of the prelude give the depth of MapLibre's horizon plane, as in MapLibre GL JS. The globe prelude leaves out the cut at the antimeridian of a tile at zoom 0 and the animation of the poles during the change to Mercator. In the flat projections `equal-earth` and `equirectangular`, and in those of `addProjection` with `glsl`, `render` gets the same fields and prelude functions on the plane of the projection, and `shaderData` keeps the variant `globe`. `projectToSphere` returns x and y in radii of the sphere and, in z, the longitude from the central meridian in half turns. The first value of `clippingPlane` is that meridian in radians. A point more than 180 degrees of longitude from the map center does not appear across the antimeridian. `calculateCameraOptionsFromTo` also works on the plane. With 3D terrain, a layer that has `renderToTerrainTile(gl, {tileID, width, height})` draws into the picture of each ground tile instead of on the screen, as in MapLibre GL JS 6.17: `render` does not run, and `prerender` still runs in each frame. Clip space (-1, -1) is the south-west corner of the tile and (1, 1) its north-east corner, and the depth and the stencil test are off. The map keeps the pictures, so `renderToTerrainTile` runs again when a picture is drawn again, and after the layer changes its number `terrainTileRevision` and calls `map.triggerRepaint()`. `width` and `height` are the size of the picture: 1024 or 2048 pixels, or 512 for a picture that is first drawn while the camera moves. MapLibre GL JS draws the ground as tiles of twice the size of the elevation tiles, with pictures of 1024 pixels for an elevation source of 256-pixel tiles and 2048 for one of 512-pixel tiles. The ground tiles of this library are always tiles of 512 pixels. With 512-pixel elevation tiles, most of them are a level finer than those of MapLibre GL JS, and their pictures of 1024 pixels have the same detail as MapLibre's pictures of 2048. A ground tile whose level is the same in both libraries gets 2048 pixels, so that a pixel of its picture covers the same ground as in MapLibre GL JS. In a tilted view, these are the tiles away from the center. At most 16 tiles of a view get 2048 pixels. With 3D terrain, `prerender` gets `renderTerrainHeightMap({texture, width, height, bounds})`, as in MapLibre GL JS 6.21, and `render` does not get it. It draws the heights of the ground tiles of the frame into the texture: red is the height in meters with the exaggeration, alpha is 1 where a ground tile has heights and 0 elsewhere, the first row is the south edge, and `bounds` is `[minX, minY, maxX, maxY]` in `MercatorCoordinate` units. The texture must be one that a framebuffer can draw into, such as `RGBA32F` after `gl.getExtension('EXT_color_buffer_float')`. The heights come from the elevation tile under each ground tile, read for each pixel between the four nearest heights; MapLibre GL JS reads them at the corners of a grid of 128 by 128 cells for each tile, so a value can differ a little between two corners of that grid. After the call, the framebuffer of the canvas and its viewport are bound again, together with the other defaults that the layer gets before `prerender`. The code of custom layers is a file that loads with the first custom layer. `MercatorCoordinate` is exported with `fromLngLat`, `toLngLat`, `toAltitude` and `meterInMercatorCoordinateUnits`, and gives the values of MapLibre GL JS. `createTileMesh(options, forceIndicesSize)` is exported and gives the same vertices and indices as in MapLibre GL JS 6.17 (the example page "Add a custom layer with tiles to a globe" calls it).

### The layer type `color-relief`

- **MapLibre GL JS:** `color-relief-color` is an `interpolate` expression of `["elevation"]`. The color between two stops is a linear mix, also when the expression names another interpolation.
- This library does the same, with up to 2048 stops. The stops after these are not used. MapLibre GL JS keeps stops at even steps when there are more stops than the largest texture of the GPU holds, and warns. A `color-relief-color` that is not an `interpolate` expression, or that is missing, draws nothing, as in MapLibre GL JS. The development build of the main API (`@map-jr/map-jr-gl`) warns once for each layer in both cases. A `raster-dem` source with `encoding: 'custom'` uses `redFactor`, `greenFactor`, `blueFactor` (default 1) and `baseShift` (default 0) for every layer of the source; when one of them is not a finite number, the library warns and reads the source as `mapbox`. The server renderer does not draw the layer.

### `hillshade-method` `multidirectional`

- **MapLibre GL JS:** The number of lights is the number of values of `hillshade-highlight-color`. There is no limit.
- **This library:** The layer has a light for each value of the longest list of `hillshade-illumination-direction`, `hillshade-illumination-altitude`, `hillshade-highlight-color` and `hillshade-shadow-color`. The layer draws at most 8 lights: with more, it writes one warning and draws the first 8.

### `map.painter` and `GPUInitializationError`

- **MapLibre GL JS:** The map has a `painter`. When WebGL cannot start, the constructor throws a `GPUInitializationError`.
- **This library:** The map has no `painter`, so a check such as `if (!map.painter) throw new GPUInitializationError(...)` throws for every map, and `supported()` gives the answer that such a check looks for. In the development build (the `development` export condition, `dist/*.dev.js`), reading `map.painter` warns once per map and says what to write instead; the value is `undefined` in both builds. `@map-jr/map-jr-gl/maplibre-compat` exports `GPUInitializationError` (also on the default export). When the map cannot start, the constructor does not throw: the map fires `error` with a `GPUInitializationError` and shows a message in the container.

### `fill-extrusion-roof-color`

- **MapLibre GL JS:** MapLibre GL JS 6.23 accepts the property and does not draw it: the roofs have `fill-extrusion-color`.
- **This library:** The property of the style specification 27.1.0 colors the roofs of a `fill-extrusion` layer, and the walls keep `fill-extrusion-color`. It takes a color, an expression of the zoom or of the feature, and a transition (`fill-extrusion-roof-color-transition`). Unset, the roofs have `fill-extrusion-color`. With `fill-extrusion-pattern` the property has no effect, and the roofs show the image. The roof gets the light of the layer and the opacity of `fill-extrusion-opacity`, as `fill-extrusion-color` does. The server renderer draws the footprint in `fill-extrusion-color`.

### `fill-extrusion-roof-shape`, `fill-extrusion-roof-direction` and `fill-extrusion-roof-height`

- **MapLibre GL JS:** MapLibre GL JS 6.23 accepts the properties and does not draw them: the roofs stay flat.
- **This library:** The properties of the style specification 27.1.0 give each building of a `fill-extrusion` layer a roof. The specification marks them as experimental (see [maplibre-style-spec#2013](https://github.com/maplibre/maplibre-style-spec/issues/2013)), so their names or meaning can change in a later version of the specification, and this library then follows. The roof is inside `fill-extrusion-height`: the height is the top of the roof, and the eaves are lower. The roof faces take `fill-extrusion-roof-color` and the light of the layer.

  | Property | Values | Unset |
  |---|---|---|
  | `fill-extrusion-roof-shape` (layout) | `flat`, `skillion`, `gabled`, `hipped`, `half_hipped`, `pyramidal`, `mansard`, `gambrel`, `saltbox`, `round`, `dome`. | `flat`. An unknown value draws `flat` and warns in the development build. |
  | `fill-extrusion-roof-direction` (layout) | The bearing of the main slope in degrees clockwise from 0 to 360, as `roof:direction` of OpenStreetMap. | The ridge runs along the longer side of the roof frame. |
  | `fill-extrusion-roof-height` (paint) | Meters from the eave line to the highest point, 0 or more. `0` draws a flat roof. The roof height is at most `fill-extrusion-height` minus `fill-extrusion-base`. | A height from a pitch of the shape: 15 degrees for `skillion`, 45 degrees for `mansard`, `gambrel` and `dome`, and 30 degrees for the others. |

  The shapes, the roof frame and the default heights follow the draft [maplibre-gl-js#9213](https://github.com/maplibre/maplibre-gl-js/pull/9213), so that a map looks the same in both libraries once MapLibre GL JS draws roofs. The roof frame is the smallest rectangle that holds the convex hull of the footprint. A footprint of more than 10000 vertices gets a flat roof. Each property takes a value or an expression of the zoom or of the feature.

  A `fill-extrusion-roof-height` that is the same for the whole layer applies when the map draws, and it has a transition (`fill-extrusion-roof-height-transition`). A value that reads the feature builds the tiles of the layer again when the feature changes, and then it has no transition. A change from 0 to a larger value, or between set and unset, also builds the tiles again. The other two properties always build the tiles again.

  The code is a part of the worker, `map-jr-gl-worker-roofs.js`. Each tile worker loads it once when a layer has a `fill-extrusion-roof-shape` other than `flat`, and the tiles of that map wait for it. When the part does not load, the map writes one warning that names the file, and the roofs stay flat.

  A building that crosses the edge of a tile takes its roof from the outline of the whole building, so that the ridge does not break at the edge. A GeoJSON source reads the outline from the whole feature. A vector source collects it from the neighboring tiles by the id of the feature. An overzoomed tile takes the outline from the tile that it is cut from.

  A vector source requests the neighboring tiles only when a layer of the source has a roof shape other than the constant `flat`. Each tile is requested once, and the tile workers share its bytes. At zoom 15 and pitch 45 of the demo style on a map of 1000×800 pixels, a gabled layer makes 16 requests instead of 8.

  A piece gets a flat cap at half of `fill-extrusion-roof-height`, or a flat roof at the top of the walls when the layer does not set it, if the feature has no id, a neighboring tile is missing or fails to load, the building lies in more than 2 by 2 tiles, or the shape is `dome`.

  `queryRenderedFeatures`, `queryFeatures`, clicks and hovers treat a building with a roof shape as the box of its full `fill-extrusion-height`, as they do without a roof: a point on a sloped roof finds the building, and so does a point in the space above the eaves where the roof is lower than the top of the box. (Measured in Chromium on a gabled roof: the points that find the building are the same with and without the roof shape.)

  On the globe, at the zoom levels where the tiles are cut for the sphere, the roofs stay flat, and the development build warns once for each layer. From zoom 12, where the map draws Mercator, the roofs show. The server renderer draws the flat footprint and warns once for the process when a layer has a roof shape other than `flat`.

## What is not available

Properties:

- Dashes and round or square caps of a line with `line-gap-width` in the server renderer. Its SVG draws such a line as one stroke of the gap and two widths, with a mask of the gap that cuts out the middle. The mask is solid and has butt ends, so the gap stays closed along a dash and at the end of a round or square cap.
- Circle stroke and blur in the server renderer. Its SVG (`renderToSVG`) draws the stroke of each circle from `circle-stroke-color`, `circle-stroke-width` and `circle-stroke-opacity`, and a data expression gives each feature its own value. As MapLibre GL JS does, the SVG does not apply `circle-opacity` to the stroke. It does not apply `circle-blur`, because SVG has no small equivalent that every viewer draws the same way, and the render warns once for each layer that has it (E3192). The SVG does draw `line-blur`, as a Gaussian blur of the lines of each tile with a stroke narrower by the blur and a deviation of 0.4 times the blur in pixels. A `line-blur` that differs between features takes the value of the first feature of the tile, and the render warns once for each layer (E3306).
- Image patterns in the server renderer. Its SVG draws `background-pattern`, `fill-pattern` and `fill-extrusion-pattern` (the footprint) as a `<pattern>` placed as the map places it, and leaves out a layer with `line-pattern` with the warning E2434. In a view with pitch, on the globe or on 3D terrain, the pattern of each tile is flat on that tile and does not follow the perspective of the map within the tile. An image with `sdf: true` and a `fill-color` that has a value for each feature is drawn without the color. See [server.md](../reference/server.md).
- `line-round-limit` in the server renderer. Its SVG does not apply the property, because SVG has no equivalent, so a round join rounds every corner.
- `line-offset` in the server renderer. Its SVG moves each corner of the line along its miter, and uses the normal of the first segment where the miter would be longer than about 2.8 times the offset. The offset is in pixels of the image, so it does not follow the pitch of a tilted map.
- `text-writing-mode` at a point is read as in MapLibre GL JS: text with an ideograph, kana or Hangul is also laid out in columns, and the placement tries the writing modes in the order of the list. Text with an image or with sections of its own (`format`) is laid out in columns too: an image stands upright and takes its height down the column. Vertical text stays horizontal on the ground of a tilted map (`text-pitch-alignment` `map`). The development build of the main API warns one time for each layer that has `vertical` and `text-pitch-alignment` `map`, whatever the pitch. Arabic in a column is shaped by the browser, as in horizontal text (see [Text](#text)). The SVG of the server renderer draws a column with `writing-mode="vertical-rl"`, so its punctuation and its spacing come from the viewer.
- Text along a line with `text-keep-upright` `true` and an ideograph, kana or Hangul stands in a column where the line is steeper than 45 degrees on the screen, as in MapLibre GL JS: its upright glyphs are one em apart, the column reads down, and its punctuation takes the vertical form ("“" becomes "﹁"). Text with sections (`format`) or images keeps the horizontal form of its punctuation in a column.
- `text-pitch-alignment` and `icon-pitch-alignment` with `map` at a point, and `icon-pitch-alignment` with `map` or `auto` along a line, are approximations. Along a line, `auto` takes the value of `icon-rotation-alignment`, and the `auto` of that property is `map` there. The symbol lies on the ground with a perspective that is taken near its anchor to the second order, so a large symbol near the horizon can differ from MapLibre GL JS by a few pixels at its far edge, and an icon moved by `icon-offset` does not lean toward the horizon as it does in MapLibre GL JS. Images inside text and icons with `icon-text-fit` lie on the ground in the same way. The SVG output of the server renderer (`renderToSVG`) draws point text, icons and images inside text with `map` on the ground in the same way, and it draws images inside text. In the SVG, text along a line and an icon with `icon-text-fit` lie on the ground of a view with pitch, as in the map.
- Map-aligned point symbols on the globe. MapLibre GL JS places each corner of a map-aligned symbol on the sphere at its own latitude, so the symbol is a trapezoid that is wider on the side nearer the equator. This library draws a map-aligned icon in the same way: each corner is on the sphere, and the plane of the horizon cuts the icon as in MapLibre GL JS. The collision box of an icon and the box that `queryRenderedFeatures` finds for it still use a second-order approximation of the sphere around the center of the icon.
- Map-aligned point text on the globe. This library places each corner of text with a second-order approximation of the sphere around the center of its text block. A corner up to about 60 pixels from the anchor is within 1 pixel of the sphere, and a corner farther away is farther off.
- Glyphs of text along a line on the ground of the globe. MapLibre GL JS places each corner of a glyph on the sphere. This library places each corner with a second-order approximation of the sphere around the point of the glyph on the line: for text of 30 pixels at 40° S at zoom 0, each corner of a box of one em on the baseline is within 1 pixel of the sphere. The server renderer (`renderToSVG`) draws each glyph and each image inside the text with one affine map, because SVG text takes only an affine transform. That map is the nearest to the second order over the glyph, so for the same text a corner of a glyph lies up to about 2.6 pixels from the sphere at zoom 0, and up to about 1.4 pixels at zoom 1.
- Text along a line on the ground of the globe (`text-pitch-alignment` `map`, the default along a line) whose line reaches behind the horizon. As in MapLibre GL JS the label is placed when some of its glyphs are in front of the horizon, and it takes space with the longest run of glyphs in front. MapLibre GL JS cuts each glyph at the plane of the horizon. This library leaves out each glyph whose center is behind the horizon, and draws the others whole. Text along a line on the screen (`viewport`) is hidden when one of its glyphs is behind the horizon, as in MapLibre GL JS.
- `symbol-z-order` sorts the symbols within each tile by the y of their anchor in the tile, turned with the map, as MapLibre GL JS does. The order is found at each placement (about four times a second while the map moves), so it can lag behind a map that rotates. Icons without text that always show (`icon-allow-overlap` with no `text-field`, at a point) keep their order while the map turns, and are sorted again in the first frame after the turn.
- `symbol-avoid-edges` has no effect, as in MapLibre GL JS 6.17, which does not read it. The development build of the main API warns one time for each layer that has it.
- `fill-extrusion-ambient-occlusion-ground-intensity` and `-ground-radius` of the style specification 27.3.0 have no effect, as in MapLibre GL JS 6.23, which accepts them and does not draw them. The development build of the main API warns one time for each layer and property.
- `heatmap-geometry-mode` of the style specification 27.5.0 has no effect, as in MapLibre GL JS 6.23, which accepts the property and draws each vertex as a point. The development build of the main API warns one time for each layer that has `line` or `polygon`.
- The light property `shadow-intensity` of the style specification 27.3.0 has no effect, and the map draws no shadows. The development build of the main API warns one time for each map whose light has it.
- The root property `centerAltitude` of a style has no effect, as in MapLibre GL JS 6.17, which does not read it. The development build of the main API warns one time for each map whose style has it.
- The source property `volatile` has no effect, as in MapLibre GL JS 6.17, which does not read it. The development build of the main API warns one time for each source that has `volatile: true`.
- The transition of a first icon halo. A symbol layer whose icons get a halo where they had none (`icon-halo-width` from 0, or a first `icon-halo-color`) shows it when the tiles are built again, with no transition, and nothing warns. Other paint transitions are available: see [Paint transitions](../reference/map.md#update).
- `vertical-align` in `format` text in the server renderer. Its SVG (`renderToSVG`) draws each line in one size on one baseline.

Layers that the server renderer does not draw:

- The layer type `heatmap`

Other:

- Parts of a projection of `addProjection` with a tile grid (a CRS). A map in one renders on the main thread; a map that renders in a worker moves to the main thread when its style gets one. The expression `within` tests positions in Mercator, `maxBounds` is fitted by its corners, and 3D terrain and custom layers are not adapted to it. A line or a polygon of a GeoJSON source that reaches past the edge of the projection (the south pole of a north polar projection) is not moved onto a latitude inside it, as MapLibre GL JS 6 does. `addProjection` and `removeProjection` write an error for a mistake and do not throw. The workers of this library have only `self.setProjectionHandler` for a script of `importScriptInWorkers`, and `importScriptInWorkers` before the first map resolves immediately, where MapLibre GL JS starts its workers and waits for the script. Nothing warns.
- Parts of the projection `identity`. The expression `within` tests positions in Mercator, and 3D terrain and custom layers are not adapted to it. Nothing warns.
- The map option `terrainSkirtLength` of `@map-jr/map-jr-gl/maplibre-compat` takes `"auto"` (the default) and `"none"`, as in MapLibre GL JS 6.20: `"auto"` hangs a skirt of a fifth of a tile at the zoom of the view from the edges of each terrain tile, and `"none"` draws no skirts. A number has no effect and writes a warning. MapLibre GL JS 6.20 also draws the skirts of `"auto"` for a number, without a warning.
- An option of `new Map()` of `@map-jr/map-jr-gl/maplibre-compat` that is not an option of MapLibre GL JS 6.17 or of this library has no effect. The development build suggests the known name for a misspelled option, and it says nothing for a name that is not close to one (wrappers pass their own props).
- The right-to-left text plugin. The browser draws right-to-left text correctly without it, so `setRTLTextPlugin` is accepted and does nothing. This is a decision and will stay.
- Parts of the debug drawing of `@map-jr/map-jr-gl/maplibre-compat` (`showCollisionBoxes`, `showPadding`, `showTileBoundaries`, `showOverdrawInspector`). The map draws each of them as MapLibre GL JS does, with these differences:
  - `showTileBoundaries` draws the red border of each tile and not the text with the ID and the size of the tile.
  - `showCollisionBoxes` draws the boxes and circles of all symbol layers over the map, after the last layer. MapLibre GL JS draws them of each symbol layer above that layer. Within that drawing, the map keeps the order of MapLibre GL JS: for each symbol layer from the bottom up, the boxes of the text of each tile, then its circles, then the boxes of its icons. The boxes are where the last placement put them, and they move at the next placement, which comes at most a quarter of a second after the camera moves. Of a label with several anchors (`text-variable-anchor`) that collision hid, the map draws the box of the first anchor that it tried, faintly; MapLibre GL JS draws a faint box for each anchor. Of a label whose text collision hid, the map draws the box of its icon in red, as MapLibre GL JS does, except for an icon that `icon-text-fit` fits to the text: the map draws no box for that icon.
  - `showOverdrawInspector` counts each fragment that a draw call writes. A layer with an opacity below 1 that the map draws into a picture of its own first counts in that picture and again when it is added to the map.
  - The code of the debug drawing loads on demand when one of the options is first set to `true` (the file `map-jr-gl-worker-debug.js` next to the worker, or a chunk of the page script), so the first frame with it can come a moment later.

## Map methods

The camera methods of the entry `@map-jr/map-jr-gl/maplibre-compat` (`jumpTo`, `easeTo`, `flyTo`, `fitBounds`, `fitScreenCoordinates`, `panTo`, `panBy`, `zoomTo`, `zoomIn`, `zoomOut`, `rotateTo`, `resetNorth`, `resetNorthPitch`, `snapToNorth`, `setCenter`, `setZoom`, `setBearing`, `setPitch` and `setPadding`) take `eventData` as the last argument, as in MapLibre GL JS. Its fields are on the `move`, `zoom`, `rotate` and `pitch` events of that move, from `movestart` to `moveend`. A later camera call replaces it.

As in MapLibre GL JS, `jumpTo`, `setCenter`, `setZoom`, `setBearing`, `setPitch`, `setPadding`, and `easeTo`, `flyTo` and `fitBounds` with `duration: 0` and without `around`, fire all the events of their move before they return, and the engine's later report of the same move fires no second `move`.

As in MapLibre GL JS, the events of eases and jumps wait in one queue, also during a gesture. When a listener of these events calls `jumpTo`, `easeTo`, `flyTo` or `stop`, the events of that call fire after every listener has got the event that is firing: first the end events and the `moveend` of the ease that it replaces, then its own `movestart`. A listener that moves the map in every `movestart`, `move` or `moveend` therefore never ends, also when it ignores its own events with a variable that it sets back right after the call. The events of a gesture, of `resize` and of `setVerticalFieldOfView` do not wait.

As in MapLibre GL JS, an `easeTo`, `flyTo` or `fitBounds` that is called during a mouse drag does not stop the drag. The call fires `movestart` for the ease, and `zoomstart`, `rotatestart` and `pitchstart` for each axis that it changes. The end of the ease fires `moveend`, and the release of the pointer fires `dragend` and a second `moveend`. During a turn with the right button, the release fires `rotateend` in place of `dragend`.

A release while the ease runs fires `dragend` and `moveend`, and the ease then ends with its own `moveend` and no second `movestart`.

A camera call in a listener of an event of the drag itself can still fire other events than MapLibre GL JS does.

The options `zoomSnap` and `zoomSnapOffset` and their methods work as in MapLibre GL JS: with a `zoomSnap` above 0, the zoom of `jumpTo`, `easeTo`, `flyTo` and `zoomIn` or `zoomOut` goes to the nearest multiple of it plus the offset, and `cameraForBounds` and `fitBounds` go to the one below. The double click, the double tap, the keys and the navigation buttons move by `zoomSnap` when it is above 1. A turn of a mouse wheel and the inertia of a pinch end at the next one in their direction. A trackpad, and a pinch that ends without inertia, do not snap.

`setEventedParent(parent, data)` passes each event of the map to `parent.fire` while `parent.listens(type)` is true, as one object with the fields of the event and of `data` (an object, or a function that returns one). The parent gets a `click` after the listeners of the map.

The methods `calculateCameraOptionsFromTo`, `calculateCameraOptionsFromCameraLngLatAltRotation` and `calculateAnchoredCameraOptions` compute camera options without changing the map, with the math of MapLibre GL JS, on a globe as well. When `calculateAnchoredCameraOptions` changes the zoom on a globe, it puts the place under the screen point exactly, and does not blend toward the estimate that MapLibre GL JS uses for a place more than 45° of longitude from the center or near the horizon. `calculateCameraOptionsFromCameraLngLatAltRotation` returns the `roll` that it is given.

`setTransformConstrain(fn)` and the option `transformConstrain` replace the constraint of the camera, as in MapLibre GL JS: `fn(lngLat, zoom)` returns `{center, zoom}`, and `null` restores the default, which keeps the view inside the world and inside `maxBounds`. `minZoom` and `maxZoom` still apply. The function needs `renderer: 'main'`. With the option and no `renderer`, the map draws on the main thread. On a map that draws in a worker, `setTransformConstrain(fn)` has no effect and warns once.

`coveringTiles({tileSize, minzoom, maxzoom, roundZoom})` returns the tiles that the library loads for the view, synchronously, as objects with the fields `canonical` (`z`, `x`, `y`, `key`), `wrap`, `overscaledZ` and `key`. The objects are plain and lack the methods of MapLibre's `OverscaledTileID`, and that is a decision and will stay. `key` is a string, not MapLibre's number.

`overscaledZ` equals `canonical.z`, as in MapLibre GL JS for this method. The default of `maxzoom` is 30.

A pitched view takes the tiles that MapLibre GL JS takes: one zoom up to the pitch where MapLibre GL JS starts to vary it (78.5° less half the field of view, at most 60°), and a zoom that falls with the distance from the camera above that pitch. MapLibre GL JS can take one more tile at an edge of a pitched view that is outside the view on the ground; this library leaves it out.

A globe uses the tile cover of this library, which can choose other tiles at the edges than MapLibre GL JS.

`setSourceTileLodParams(maxZoomLevelsOnScreen, tileCountMaxMinRatio, sourceId?)` changes the level of detail of a pitched view for one source, or for all sources of the style when `sourceId` is left out, with the rule of MapLibre GL JS: each value below 1 counts as 1, and an unknown `sourceId` throws an error. The parameters apply above a pitch of 60° and with 3D terrain, as in MapLibre GL JS, and then near tiles can go deeper than the zoom of the center, up to the `maxzoom` of the source.

Without them, the default values of MapLibre GL JS apply (9.314 and 3). The parameters stay with the source ID when the style changes, while MapLibre GL JS drops them with a new source object. `coveringTiles` does not use them.

<!-- api:start -->
The table counts the 141 public methods of the MapLibre `Map` class in the entry `@map-jr/map-jr-gl/maplibre-compat`. The lists below it have the names.

| Methods of `Map` | Number | Share |
|---|---:|---:|
| Available | 141 | 100.0% |
| Accepted, with no effect | 0 | 0.0% |
| Not available | 0 | 0.0% |
| Only in this library | 22 |  |
| Internal to MapLibre GL JS, not counted | 15 |  |

- **Available:** `addControl`, `addImage`, `addLayer`, `addSource`, `addSprite`, `areTilesLoaded`, `calculateAnchoredCameraOptions`, `calculateCameraOptionsFromCameraLngLatAltRotation`, `calculateCameraOptionsFromTo`, `cameraForBounds`, `coveringTiles`, `easeTo`, `fire`, `fitBounds`, `fitScreenCoordinates`, `flyTo`, `getAnisotropicFilterPitch`, `getBearing`, `getBounds`, `getCameraTargetElevation`, `getCanvas`, `getCanvasContainer`, `getCenter`, `getCenterClampedToGround`, `getCenterElevation`, `getContainer`, `getFeatureState`, `getFilter`, `getFontFaces`, `getGlobalState`, `getGlyphs`, `getImage`, `getLayer`, `getLayersOrder`, `getLayoutProperty`, `getLight`, `getMaxBounds`, `getMaxPitch`, `getMaxZoom`, `getMinPitch`, `getMinZoom`, `getPadding`, `getPaintProperty`, `getPitch`, `getPixelRatio`, `getProjection`, `getRenderWorldCopies`, `getRoll`, `getSky`, `getSource`, `getSprite`, `getStyle`, `getStyleUrl`, `getTerrain`, `getTransformRequest`, `getVerticalFieldOfView`, `getZoom`, `getZoomSnap`, `getZoomSnapOffset`, `hasControl`, `hasImage`, `isMoving`, `isRotating`, `isSourceLoaded`, `isStyleLoaded`, `isZooming`, `jumpTo`, `listImages`, `listens`, `loadImage`, `loaded`, `moveLayer`, `off`, `on`, `once`, `panBy`, `panTo`, `project`, `queryRenderedFeatures`, `querySourceFeatures`, `queryTerrainElevation`, `redraw`, `refreshTiles`, `remove`, `removeControl`, `removeFeatureState`, `removeImage`, `removeLayer`, `removeSource`, `removeSprite`, `resetNorth`, `resetNorthPitch`, `resize`, `rotateTo`, `setAnisotropicFilterPitch`, `setBearing`, `setCenter`, `setCenterClampedToGround`, `setCenterElevation`, `setEventedParent`, `setFeatureState`, `setFilter`, `setFontFaces`, `setGlobalStateProperty`, `setGlyphs`, `setLayerZoomRange`, `setLayoutProperty`, `setLight`, `setMaxBounds`, `setMaxPitch`, `setMaxZoom`, `setMinPitch`, `setMinZoom`, `setMissingStyleImageResolver`, `setPadding`, `setPaintProperty`, `setPitch`, `setPixelRatio`, `setProjection`, `setRenderWorldCopies`, `setRoll`, `setSky`, `setSourceTileLodParams`, `setSprite`, `setStyle`, `setTerrain`, `setTransformCameraUpdate` (with `renderer: 'main'`), `setTransformConstrain`, `setTransformRequest`, `setVerticalFieldOfView`, `setZoom`, `setZoomSnap`, `setZoomSnapOffset`, `snapToNorth`, `stop`, `triggerRepaint`, `unproject`, `updateImage`, `zoomIn`, `zoomOut`, `zoomTo`
- **Accepted, with no effect** (a value that the library cannot do gives one warning): none
- **Only in this library:** `addFonts`, `animating`, `getAttributions`, `getTransformForUpdate`, `inView`, `isLocationOccluded`, `isPitching`, `isRolling`, `overlaid`, `preload`, `preloadView`, `queryElevation`, `queryFeatures`, `querySource`, `setCursor`, `setLoadingGrid`, `setScaleFactor`, `setStyleRoot`, `shownLng`, `sourceBase`, `toBlob`, `turnPending`
- **Not available:** none
- **Internal to MapLibre GL JS, not counted** (the declaration tags the method `@internal`, or only the class `Camera` has it, which the package does not export): `applyStateChange`, `applyUpdatedState`, `cameraForScreenBox`, `captureRotationPivot`, `followTerrain`, `getStateForUpdate`, `holdElevation`, `isHoldingElevation`, `isPitching`, `isRolling`, `migrateProjection`, `orbitRotationPivot`, `releaseElevation`, `setConstrainOverride`, `setProjectionTransition`
<!-- api:end -->

## Source methods

`map.getSource(id)` in the entry `@map-jr/map-jr-gl/maplibre-compat` returns an object with the source's specification, its `id` and these methods. In the entry `@map-jr/map-jr-gl`, a vector, raster or raster-dem source is the plain specification without methods.

In the compat entry, the object of each source type has the event methods `on`, `once`, `off` and `fire`, as in MapLibre GL JS. The listeners belong to the source of that ID on that map, so they stay when `getSource(id)` is called again, and `removeSource(id)` removes them. As in MapLibre GL JS, `on` returns a `Subscription`. The source gets these events, and the map also gets each of them:

| Event on the source | Event on the map | When |
|---|---|---|
| `dataloading` | `sourcedataloading`, `dataloading` | The source starts to load: `addSource`, each new source of a style, and `setData` or `updateData` of a GeoJSON source. |
| `data` | `sourcedata`, `data` | The source has loaded, its data has changed, or a tile of it has loaded (`tile`). The source gets one `data` for each `sourcedata` of the map with its ID. |
| `error` | `error` | A tile, a TileJSON, a GeoJSON URL, a PMTiles archive or an image of an image source fails to load. |

The events differ from MapLibre GL JS in these ways:

- The `target` of the event on the source is not the object that `getSource` returned. As in MapLibre GL JS, the `data` and `dataloading` events on the source have no `sourceId`, `isSourceLoaded` or `source`.
- After `setData` or `updateData`, the map and the source fire `sourcedata` and `data` (`data` on the source) with `sourceDataType: 'metadata'` and `isSourceLoaded: true`, then with `sourceDataType: 'content'` and `isSourceLoaded: false`, and then without `sourceDataType` and with `isSourceLoaded: true`. MapLibre GL JS fires the same two events. Both libraries also fire one event with `tile` for each tile of the source that is loaded again with the new data. This library also loads the tile at zoom 0 of each source to stand in for missing tiles. That tile fires no event with `tile`, when it loads or when it loads again, until the view needs it. The events with `sourceDataType` come once the new data is drawn. A source gets no `sourceDataType` events when the style loads, and the main entry (`@map-jr/map-jr-gl`) has no `sourceDataType`.
- The source gets no `dataloading` for each tile, and no `dataabort`.
- A video or canvas source gets no `error` of its own: the map gets it.
- `fire` on the source calls the listeners of the source only, and the event does not reach the map.

### `vector`, `raster`, `raster-dem`

- **Available:** `setTiles(tiles)`, `setUrl(url)`. Each one replaces the tiles of the source (the other of `tiles` and `url` is removed) and loads them again. A TileJSON that fails to load gives an `error` event, and the layers of the source are not drawn. An argument of the wrong type throws an error. `reload()` loads the tiles of the source again, as `map.refreshTiles(id)` does, and returns nothing. MapLibre GL JS 6.17 has no `reload`: the method is here for code that was written for Mapbox GL JS. `loaded()` gives what `map.isSourceLoaded(id)` gives, and `serialize()` gives a copy of the specification. `minzoom`, `maxzoom` and `tiles` give the values of the specification. A source with a TileJSON `url` gives the values of its TileJSON after that has loaded, and `undefined` before.
- **Not available:** `load`, `hasTile`, `setSourceProperty`, `setPremultiplyAlpha`, `loadTile`, `abortTile`, `unloadTile`, `hasTransition`, `bounds`, `tileBounds`, `scheme` and `map`. For `load`, `hasTile`, `loadTile`, `abortTile`, `unloadTile`, `hasTransition` and `map`, this is a decision and will stay. The members that the specification does not give (`scheme`, `tileSize`, `encoding`) have no default value.

### `contour`

MapLibre GL JS has no `contour` source. The object of `getSource(id)` contains the members of the specification, `loaded()`, `serialize()` and the event methods `on`, `once`, `off` and `fire`. It has no `setTiles`, `setUrl` or other method that changes the options (`thresholds`, `multiplier`, `overzoom`, `maxzoom`).

In the compat entry (`@map-jr/map-jr-gl/maplibre-compat`), call `map.setStyle()` with the new options, or call `removeLayer` for each layer of the source and `removeSource`, and then call `addSource` and `addLayer` again. Each of these draws the lines again. In the main entry (`@map-jr/map-jr-gl`), call `update()` with the new options of the source. See [Draw contour lines](../guide/terrain.md#draw-contour-lines).

### `geojson`

- **Available:** `setData`, `getData`, `updateData`, `getClusterExpansionZoom`, `getClusterChildren`, `getClusterLeaves`. `updateData` rejects the promise with a message, and changes nothing, when a feature in `add` has no `id` (or no property that the `promoteId` of the source names), because the diff cannot tell such a feature from the others. `setClusterOptions({cluster, clusterMaxZoom, clusterRadius})` changes the options that it is given, builds the clusters again and gives a promise. An argument that is not an object rejects the promise with a message. `getClusterOptions()` gives the three options, with the defaults `false`, `maxzoom - 1` (17 without `maxzoom`) and 50. `getBounds()` gives a promise of the `LngLatBounds` of all positions of the data, and empty bounds for data without positions. It loads a URL as `getData` does. `loaded()` and `serialize()` work as on a tile source.
- **Not available:** `load`, `loadTile`, `abortTile`, `unloadTile`, `shouldReloadTile`, `hasTransition`, `workerOptions` and `map`. For all of these except `shouldReloadTile`, this is a decision and will stay. `minzoom`, `maxzoom`, `tileSize` and `promoteId` have no default value.

### `image`

- **Available:** `updateImage`, `setCoordinates`
- **Not available:** `getImage` and the other members of MapLibre's `ImageSource`

### `video`

- **Available:** `getVideo()` returns the `<video>` element. `play()`, `pause()` and `seek(seconds)` act on that element. The code of video sources (a file shared with canvas sources) loads with the first style that has a video source, and until it has loaded, `getSource(id)` returns the specification without these methods. That is one request after the style with the source has loaded; MapLibre GL JS has the methods from the start. `setCoordinates` moves the corners. As in MapLibre GL JS, the video is muted, plays in a loop and starts when the source is added. A video of another origin needs CORS headers. When none of `urls` loads, the map fires `error`. The URLs do not go through `transformRequest`. A frame reaches the map only when the video shows a new one, so a paused video costs nothing. As in MapLibre GL JS, while a video plays `loaded()` is `false`, `idle` does not fire and `isMoving()` is unchanged; after `pause()` the map fires `idle`. `areTilesLoaded()` is `false` for a moment after each frame, where MapLibre GL JS gives `true`. `seek` outside the range that the video can seek does not fire `error`.
- **Not available:** `hasTransition`, `prepare` and `serialize`. For `hasTransition`, `prepare` and `serialize`, this is a decision and will stay.

### `canvas`

- **Available:** `canvas` is the id of a `<canvas>` of the page or the element. As in MapLibre GL JS, the map copies the canvas when the source is added, and in each frame of the page while the source plays. With `animate: true` (the default) it plays from the start; with `animate: false` it is copied once, until `play()`. `pause()` copies it one more time and stops. While it plays, `loaded()` is `false` and `idle` does not fire; after `pause()` the map fires `idle`. `getCanvas()` returns the element. A canvas that the page does not have, or a canvas of width or height 0, fires `error`. The code is the file of video sources, loaded with the first style that has one of them; until it has loaded, `getSource(id)` returns the specification without these methods.
- **Not available:** A change of the size of the canvas while it is paused is not copied. `hasTransition`, `prepare` and `serialize`. For `hasTransition`, `prepare` and `serialize`, this is a decision and will stay.

## Types

The entry `@map-jr/map-jr-gl/maplibre-compat` exports types under the names of MapLibre GL JS 6.23 (`src/compat/compat-types.ts`). Each type describes what this library accepts, so a type can have fewer members than the type of MapLibre GL JS. The row "TypeScript types" in [What is different](#what-is-different) describes the event, source and style types.

These types differ from MapLibre GL JS:

| Type | In this library |
|---|---|
| `GeolocateControlOptions` | It has `zoom`. |
| `LogoControlOptions` | `compact` has no effect and writes one warning. This library has no logo. This is a decision and will stay. |
| `Offset` | It is a number, a `PointLike` (`[x, y]`, `{x, y}` or a `Point`), or an object with a `PointLike` for some of the anchors. MapLibre GL JS requires all anchors in that object. |
| `Listener` | Its type parameter is the type of the event, and the default is `MapLibreEvent`. |
| `FullscreenControlEventType`, `GeolocateControlEventType`, `PopupEventType`, `EventTypeMap` | An event is a plain object with `type` and `target`, and not an instance of the class `Event`. The event of `geolocate` has `coords` and `timestamp`, and the event of `error` has `code` and `message`. |
| `DragPanOptions`, `DragRotateOptions`, `AroundCenterOptions` | They have no effect and warn once: `enable(options)` of a handler turns it on, and an object as the option `dragPan` or `dragRotate` of `new Map()` counts as `true`. |
| `UpdateImageOptions` | It has `url` and `coordinates`, and no `image`. |
| `CanvasSourceSpecification` | The type exists. The library draws canvas sources (see `canvas` in "Source methods"). |
| `StyleImageInterface` | With the worker renderer, the pixels of `render` show one frame later. See [Images that draw themselves](#images-that-draw-themselves) and [`addImage` with an image that draws with WebGL](#addimage-with-an-image-that-draws-with-webgl). |
| `StyleImageData` | It has only `data`, which is what `map.addImage` accepts. |
| `StyleOptions` | `localIdeographFontFamily` has no effect in `map.setStyle`; this is a decision and will stay. `globalState` works (see `setGlobalStateProperty`). `validate` works only in the development build. |
| `ResourceType` | It is a union of strings and not a `const enum`. It also has `Font`. |
| `AddProtocolAction` | It is the type `ProtocolFunction` of this library: the request has `url`, `type` and `headers`, and the result has `data`. |
| `CustomLayerProjectionData`, `ProjectionData` | `ProjectionData` has no type parameters, and the matrices are `Float32Array` or `Float64Array`. |

The entry does not export these names of MapLibre GL JS:

- **`Actor`, `ActorMessage`, `IActor`, `Dispatcher`, `GlobalDispatcher`, `GlobalDispatcherEventType`, `MessageHandler`, `CustomMessageHandler`, `MessageType`, `RequestResponseMessageMap`, `WorkerGlobalScopeInterface`, `WorkerTileResult`, `LoadTileResult`**: They belong to the workers of MapLibre GL JS. The workers of this library load a script of the page only with `importScriptInWorkers`. This is a decision and will stay.
- **`Painter`, `Bucket`, `Tile`, `TileMesh`, `CreateTileMeshOptions`, `IndicesType`, `FeatureIndex`, `CollisionBoxArray`, `StyleLayer`, `PaintPropertyEntry`, `ImageAtlas`, `AlphaImage`, `DashEntry`, `GlyphMap`, `GlyphPosition`, `GlyphPositions`, `StyleGlyph`, `TextFit`, `RendererProjectionData`, `ProjectionMatrix`, `Mat4f32`, `Mat4f64`, `WebGLContextAttributesWithType`**: They are internals of the renderer of MapLibre GL JS, which this library does not have. This is a decision and will stay.
- **`OverscaledTileID`, `UnwrappedTileIDLiteral`, `CanonicalTileRange`, `CoveringTilesOptions`, `CalculateTileZoomFunction`, `ProjectionDataParams`, `CRS`, `TileMatrixSet`**: They describe the tiles and the tile grid inside MapLibre GL JS. This is a decision and will stay.
- **`SourceClass`, `SourceEventType`, `EventedParentData`**: A source of this library is not a class and fires no events of its own, so `addSourceType(name, SourceType)` exports as a function that adds no source type: it returns a resolved promise, and the development build warns once (E1926). This library has no custom source types. This is a decision and will stay.
- **`Event` as the class of fired events**: `new Event(type, data)` works, but the events that the map fires are plain objects, so `instanceof Event` is false for them.
- **`AJAXError`, `EdgeInsets`, `GeolocateEvent` as the classes of the library's own objects**: The three classes exist for `new` and `instanceof`, and a failed request gives an `AJAXError` with `status` and `url` (the URL before `transformRequest`, where MapLibre GL JS has the URL after it), but with an empty `statusText`, an empty `body` and the message of this library, and `instanceof GeolocateEvent` tests only the `type` of the event. `EdgeInsets` has only its four fields and none of the methods. `prewarm` and `clearPrewarmedResources` are accepted and do nothing, because the workers start with the first map. They do not warn, unlike other names that have no effect.
- **`Handler`, `HandlerResult`, `BoxZoomHandlerOptions`, `BoxZoomEndHandler`**: The library has no custom handlers, and its handlers have only `enable`, `disable`, `isEnabled` and `isActive`.
- **`DragPanHandler`, `DragRotateHandler`, `DoubleClickZoomHandler`, `KeyboardHandler`, `ScrollZoomHandler`, `BoxZoomHandler`, `CooperativeGesturesHandler`, `TwoFingersTouchPitchHandler`, `TwoFingersTouchZoomRotateHandler`, `TwoFingersTouchRotateHandler`, `TwoFingersTouchZoomHandler`, `Style` as working classes**: The entry exports these names so that `import {DragPanHandler} from 'maplibre-gl'` links (`@maptiler/sdk` 5.0.0 imports them), and `map.dragPan instanceof DragPanHandler` is true, likewise for `dragRotate`, `doubleClickZoom`, `keyboard`, `scrollZoom`, `boxZoom`, `cooperativeGestures`, `touchPitch` and `touchZoomRotate` (`TwoFingersTouchZoomRotateHandler`). The classes cannot make a handler: `new` and the methods of an instance do nothing, and the development build warns once for each class (E1925). `TwoFingersTouchRotateHandler` and `TwoFingersTouchZoomHandler` are the parts of `touchZoomRotate` in MapLibre GL JS, which this library does not have, and `Style` is the class of `map.style`, which this library does not have: `instanceof` of these three is false for every object.
- **`AnchoredCameraOptions`, `CameraUpdateTransformFunction`, `TransformConstrainFunction`**: `setTransformCameraUpdate` works with `renderer: 'main'` (see [`setTransformCameraUpdate`](#settransformcameraupdate)), and `setTransformConstrain` works too. The package does not export these types.
- **`StyleImage`, `StyleImageSource`, `ImageSourceImage`, `ImageSourceWarp`**: The images of the style of the renderer and the `image` and `warp` of an image source are not available.
- **`CustomTerrainRenderInput`, `TerrainHeightMapTarget`**: `renderToTerrainTile` and `renderTerrainHeightMap` of a custom layer work (see [Custom layers](#custom-layers)), but the package does not export these types.
- **`AddProtocolResponseData`, `GetResourceResponse`, `ExpiryData`**: A protocol function returns `{data}`. Use `ProtocolFunction` or `AddProtocolAction`.
- **`Complete`, `RequireAtLeastOne`, `DistributiveKeys`, `DistributiveOmit`**: They are helper types for the declarations of MapLibre GL JS.
