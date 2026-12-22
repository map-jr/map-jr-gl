# The server renderer

The entry `@map-jr/map-jr-gl/server` draws one view of a map as an SVG document or as an image, without WebGL. It
runs in Node.js, in Cloudflare Workers, in a browser and in each other JavaScript runtime that has `fetch`. See
[Server rendering](../guide/server-rendering.md) for how to show the result in a page.

```js
import {renderToSVG} from '@map-jr/map-jr-gl/server';

const {svg, tiles, attribution} = await renderToSVG({
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [-74.0065, 40.7085],
  zoom: 14.3,
  width: 800,
  height: 500,
});
```

## `renderToSVG`

```ts
renderToSVG(options: RenderOptions): Promise<RenderResult>
```

Draws the view that `options` describes. The renderer loads the style, its TileJSON files, the tiles of the view
and the sprite.

| Name | Type | Default | Description |
|---|---|---|---|
| `options` **required** | [`RenderOptions`](#renderoptions) | | The style, the view, the size and the other options. |

**Returns** a promise of [`RenderResult`](#renderresult).

**Errors.** A request that fails does what this table says for its kind. "Rejects" means that the promise rejects
with [E1163](messages.md#e1163), whose message names the kind of request and the URL, and gives the status or, for a
network failure, `no response`. The field `status` of that error has the HTTP status, or 0 for a network failure.
A style, a TileJSON or a GeoJSON file whose body is not JSON rejects with [E4073](messages.md#e4073), which names
the kind of request and the URL.

A limit of
[Limits for requests](#limits-for-requests) rejects with its own code (`E20025`, `E3204`, `E30025`, `E40025`, `E60025`)
for every kind of request, except an elevation tile of 3D terrain and the ancestor of a raster tile or of a vector tile.

| Request | 404 | 204 | Another status that is not successful | Network failure | A limit |
|---|---|---|---|---|---|
| The style, a TileJSON file, the data of a GeoJSON source | Rejects. | Rejects. | Rejects. | Rejects. | Rejects. |
| A PMTiles archive | Rejects. | Rejects. | Rejects. | Rejects. | Rejects. |
| A vector tile | An empty tile, or for a [`sparse`](description.md#sparse) source the part of an ancestor. | An empty tile. | Rejects. | Rejects. | Rejects. |
| The ancestor of a missing vector tile of a `sparse` source | The next ancestor. | The tile stays empty, without a warning. | The tile stays empty, without a warning. | The tile stays empty, without a warning. | The tile stays empty, without a warning. |
| A raster tile, with `inlineImages` | An empty tile, drawn as the part of an ancestor. | An empty tile, drawn as the part of an ancestor. | Rejects. | Rejects. | Rejects. |
| The ancestor of a missing raster tile | The hole stays, without a warning. | The hole stays, without a warning. | The hole stays, without a warning. | The hole stays, without a warning. | The hole stays, without a warning. |
| An elevation tile of a `hillshade` or `color-relief` layer (see [Hillshade and color relief](#hillshade-and-color-relief)) | An empty tile, drawn as the part of an ancestor. | An empty tile, drawn as the part of an ancestor. | Rejects. | Rejects. | Rejects. |
| An elevation tile of 3D terrain | The level above, else sea level. | The level above, else sea level. | The level above, else sea level, with the warning E3212. | The level above, else sea level, with the warning E3212. | The level above, else sea level, with the warning E3212. |
| The sprite JSON file, and with `inlineImages` the sprite image | Rejects. | Rejects. | Rejects. | Rejects. | Rejects. |
| An image of [`images`](#images) or of `metadata["map-jr:images"]` | Left out, with the warning E1300. | Left out, with the warning E1300. | Left out, with the warning E1300. | Rejects. | Rejects. |
| With `inlineImages`, the image of an `image` source | Left out, with the warning E3203. | Left out, with the warning E3203. | Rejects. | Rejects. | Rejects. |
| A glyph file of `glyphs` (see [Web fonts](#web-fonts)) | Estimated widths, with the warning E3689. | Estimated widths, with the warning E3689. | Estimated widths, with the warning E3689. | Estimated widths, with the warning E3689. | Estimated widths, with the warning E3689. |

A tile that a PMTiles archive does not have is an empty tile. A missing raster tile is drawn as the part of its
nearest ancestor tile that loads, down to the `minzoom` of the source, and the requests for ancestors count against
`maxTiles`.

A vector tile of a `sparse` source (the default in `@map-jr/map-jr-gl`) that answers 404 is built from its
nearest ancestor that the server has, cut to the tile and laid out at the zoom of the tile, as in the map. The render
requests each ancestor once for all of its children, and these requests also count against `maxTiles`. With
`sparse: false` the tile draws nothing.

Without `inlineImages`, the render does not load raster tiles or the images of `image` sources, except the raster
tiles of a PMTiles archive: the SVG links to them. A link that fails in the browser leaves a hole in the first view
until the map draws, with no warning. Set `inlineImages: true`, or serve the tiles from a PMTiles archive, to get the
fallback to an ancestor tile in the first view.

In a turned or tilted view, on 3D terrain and on the globe, raster tiles with alpha show a dark line where they
overlap in these cases:

- The tiles are linked. Set `inlineImages: true` for such a layer.
- The built-in decoder cannot read the tile, such as a palette PNG with `tRNS` or a lossy WebP. The built-in decoder
  reads 8-bit RGB(A) PNG and lossless WebP. Pass a `decodeImage` function that reads the other formats.

The promise also rejects in these cases:

- A [limit for requests](#limits-for-requests) is reached, or the value of a limit is not valid.
- A key of `data` is the id of a source that is not a GeoJSON source.
- `tileZoomOffset` is not a whole number.
- `precision` is not a number from 0.01 to 10 (E3668).
- `width` or `height` is not a finite number greater than 0.
- The options have no `bounds` and lack `center`, `zoom` or both.
- `center` has a longitude or a latitude that is not a finite number, `zoom`, `bearing` or `roll` is not a finite number,
  or `bounds` has a value that is not a finite number.

A field of the options that the render does not read, such as `overlay`, has no effect, and the render warns once for
it. The map adds markers, popups and controls in the browser.

## `RenderOptions`

`RenderOptions` has the members in the table and a view, the type `RenderView`: either `center` and `zoom`, or
`bounds`. `bounds` overrides `center` and `zoom`, so options with `bounds` can leave them out.

The types `RenderOptionsBase`, `FirstViewOptionsBase` and `ImageOptionsBase` contain
the members of `RenderOptions`, `FirstViewOptions` and `ImageOptions` without the required view. Use them for options
that get their view later, and for an `interface` that adds members: an `interface` cannot extend `RenderOptions`.

<!-- ref:RenderOptions:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| [`style`](#style) **required** | `unknown` | | The style: a style object, the URL of a style, or `{light, dark}` with one style or URL for each scheme, as `style` of `MapDescription`. |
| `colorScheme` | `ColorScheme` | | The color scheme that selects the style of `{light, dark}` in `style`, and the colors of the credits of `renderFirstView`. |
| `globalState` | `Record<string, unknown> \| null` | | Values for the `global-state` expressions of the style, by name, as `globalState` of `MapDescription`. |
| [`center`](#center) | `LngLatLike` | | The center of the view, `[lng, lat]`. |
| `zoom` | `number` | | The zoom level of the view. |
| `bearing` | `number` | `0` | The bearing of the view in degrees. |
| `pitch` | `number` | `0` | The pitch of the view in degrees, from 0 to `maxPitch`. |
| `maxPitch` | `number \| null` | `60` | The largest pitch in degrees, as `maxPitch` of the description. |
| `scaleFactor` | `number \| null` | `1` | How many times larger text and icons are drawn, as `scaleFactor` of the description. |
| `roll` | `number` | `0` | The roll of the view in degrees: the turn of the camera about its line of sight. |
| [`bounds`](#bounds-padding-and-viewpadding) | `LngLatBoundsInput` | | A box `[west, south, east, north]` to fit into the view. |
| [`padding`](#bounds-padding-and-viewpadding) | `PaddingInput` | `0` | Space in CSS pixels around `bounds` for the fit: one number, or `{top, right, bottom, left}`. |
| `fitMaxZoom` | `number \| null` | `22` | The highest zoom of the fit to `bounds`, as `initialView.fitMaxZoom` of the description. |
| [`viewPadding`](#bounds-padding-and-viewpadding) | `PaddingInput \| null` | `0` | Space in CSS pixels at the sides of the view that the map keeps free, as `padding` of the description: one number, or `{top, right, bottom, left}`. |
| `renderWorldCopies` | `boolean \| null` | `true` | Whether copies of the world are drawn beside it, as `renderWorldCopies` of the description. |
| `maxBounds` | `LngLatBoundsInput \| null` | | A box that the view cannot leave, as `maxBounds` of the description: `[[west, south], [east, north]]` or `[west, south, east, north]`. |
| `centerElevation` | `number \| null` | `0` | The height of the center of the view in meters above sea level, as `centerElevation` of the description, from -11000 to 100000. |
| `width` **required** | `number` | | The width of the render in CSS pixels, at most 16384 (E3500). |
| `height` **required** | `number` | | The height of the render in CSS pixels, at most 16384 (E3500). |
| [`images`](#images) | `Record<string, string \| {image: string; width?: number; height?: number}>` | | Images for the style layers, by name: an SVG document as a string, or `{image, width, height}` with the size in CSS pixels. |
| `fontFamily` | `string` | `'"Noto Sans", "Helvetica Neue", Arial, sans-serif'` | The CSS font family of labels. |
| `fonts` | `FontFaces` | | Web fonts for labels, by `text-font` name, as `fonts` of the description and `font-faces` of the style. |
| `label` | `string` | `'Map'` | The `aria-label` of the SVG, which has `role="img"`. |
| `layerFilter` | `(layerId: string) => boolean` | | A function that returns `false` for the ids of style layers to leave out of the render, for example dense building footprints. |
| `inlineImages` | `boolean` | `false` | Whether raster tiles, the images of `image` sources and the icon sheet are embedded as data URIs instead of linked. |
| `highDensity` | `boolean` | `false` | Whether the render uses the high-density (@2x) icon sheet and requests raster tiles at @2x. |
| `resolveImage` | `(name: string) => {svg: string; width: number; height: number} \| undefined` | | A function that returns an SVG icon for an image name that the sprite does not have, or `undefined` for a name that it does not handle. |
| [`overrides`](#overrides) | `false \| Record<string, `[`FirstViewOverrides`](#overrides)`>` | | Changes for the server render, for each id of a style layer: the same values as `map-jr:first-view` in the metadata of a layer, for example `{building: {hidden: true}, 'road-minor': {minzoom: 15}}`. |
| [`firstView`](#firstview) | `boolean \| `[`FirstViewSettings`](#firstview) | `false`; `true` in `renderFirstView` and `renderElement` | Whether the render applies the settings of the style for the first view, `metadata["map-jr:first-view"]` of its layers and of its root, and the coarser defaults of `simplify` and `minSize`. |
| `sources` | `Record<string, object>` | | Sources to add to the style, by id, as `sources` in the description of a map (`MapDescription`). |
| `layers` | `({id: string; before?: string} & Record<string, unknown>)[]` | | Layers to add to the layers of the style, as `layers` in the description of a map (`MapDescription`). |
| `sprite` | [`SpriteInput`](description.md#spriteinput)`[]` | | Sprites to add to the sprite of the style, as `sprite` in the description of a map (`MapDescription`): `[{id: 'pins', url: 'https://example.com/sprites/pins'}]`. |
| `terrain` | `object \| null` | | 3D terrain, as `terrain` in the description of a map (`MapDescription`). |
| `sky` | `object \| null` | | The sky, as `sky` in the description of a map (`MapDescription`). |
| `light` | `object \| null` | | The light, as `light` in the description of a map (`MapDescription`). |
| `data` | `Record<string, unknown>` | | GeoJSON data for GeoJSON sources of the style, by the id of the source, as `data` in the description of a map. |
| [`fetch`](#fetch) | `typeof fetch` | `globalThis.fetch` | The function that the render uses for its requests. |
| `timeout` | `number` | `30000` | The time in milliseconds that all requests of one render can take together. |
| `requestTimeout` | `number` | `10000` | The time in milliseconds that one request can take, with its redirects and its body. |
| `maxBytes` | `number` | `0` | The largest body of one response in bytes, after decompression. |
| `maxTiles` | `number` | `1000` | The most tiles that the view can need from one source. |
| `allowHosts` | `string[]` | | The host names that the render can request, for example `['tiles.openfreemap.org']`, compared with the host of the URL without the port. |
| `decodeImage` | `ImageDecoder` | | A function that decodes images of another format than PNG and lossless WebP, such as lossy WebP. |
| [`tileZoomOffset`](#tilezoomoffset) | `number` | `0` | The number of zoom levels below the zoom of the render at which the server loads vector tiles, as a whole number. |
| `precision` | `number` | `0.25`; `0.5` with pitch, 3D terrain or the globe | The step in pixels of the render to which the points of fills and lines are rounded, from 0.01 to 10. |
<!-- ref:RenderOptions:end -->

### `style`

| Form | What the renderer does |
|---|---|
| The URL of a style | Loads the style from that URL. |
| A style object | Draws it. |
| `{light, dark}`, each a URL or a style object | Draws `dark` when `colorScheme` is `'dark'`, and `light` otherwise. |

The server cannot read the color scheme of the browser. With `colorScheme: 'auto'`, `renderToSVG` and `renderToImage`
select `light`, and `renderFirstView` and `renderElement` render both schemes
(see [`colorScheme: 'auto'`](#colorscheme-auto)).

### `center`

A longitude beyond a million degrees in either direction is wrapped into -180 to 180, as the map wraps it. A smaller
longitude is used as it is given.

### `bounds`, `padding` and `viewPadding`

With `bounds`, the renderer fits the box into the view and uses neither `center` nor `zoom`. `padding` is the space in
CSS pixels that the box keeps from each side. The fit zooms in up to `fitMaxZoom`, else up to `maxZoom` of
`renderFirstView`, else up to 22. Pass the same values as the description, so that the first view and the map agree.

| Option of the render | Field of the description | What it does |
|---|---|---|
| `padding` | `initialView.fitPadding` | Applies only to the fit. |
| `viewPadding` | `padding` | Moves the center of the view, and the box fits into the part that it leaves free. |

A value of `viewPadding`, `renderWorldCopies`, `maxBounds` or `centerElevation` that has the wrong type or range is
left out with a warning. `viewPadding` takes numbers of 0 or more, and `centerElevation` takes -11000 to 100000 meters.

```js
import {renderToSVG} from '@map-jr/map-jr-gl/server';

const {svg} = await renderToSVG({
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  bounds: [-74.02, 40.7, -73.97, 40.72],
  padding: 20,
  width: 800,
  height: 500,
});
```

### `images`

Each value is an SVG document as a string, or `{image, width, height}` with the size in CSS pixels. Without a size,
the size is that of the `viewBox` of the SVG, then that of its `width` and `height` attributes, and 24 by 24 pixels
when it has neither. An SVG with slots (`{{color}}`) is a template, as in [`images`](description.md#images) of the
description.

An image of `images` or of `metadata["map-jr:images"]` of the style takes the place of the sprite image of the same
name, as in the map. The server draws it as follows:

- An SVG document is drawn.
- The URL of an image is drawn when a symbol layer names it literally and its size is given or the server can decode
  it (PNG, or lossless WebP, unless `decodeImage` is given). The SVG links to the URL, or embeds it with `inlineImages`.
- The URL of an image whose answer is an SVG document is drawn as an SVG document given as text: the size comes from
  `width` and `height` or from the `viewBox`, and the slots of a template are filled.
- The server fetches a URL when the size is missing, with `inlineImages`, or when the path ends in `.svg` or `.svgz`
  (a `data:image/svg` URL included). The request counts against the [limits for requests](#limits-for-requests). An
  SVG answer of more than 200,000 bytes is not drawn, with a warning.
- A URL with a size, without `inlineImages`, and whose path does not end in `.svg` or `.svgz` is linked without a
  request. If it answers with an SVG, the browser draws it, and it is not a template.
- Any other image is not drawn, and the sprite image of its name is not drawn either. For a URL that answers with a
  status that is not successful, or an image that does not decode, the server writes the warning E1300. A network
  failure or a [limit for requests](#limits-for-requests) rejects the render, as the table of
  [Errors](#rendertosvg) says.

An SVG image can come from another party, and the SVG of the render goes into a page. So the server writes only the
parts of an SVG image that draw, and nothing of it can run script or load a document in the page:

- It keeps the drawing elements: `g`, `svg`, `defs`, `symbol`, `use`, the shapes, `text`, `tspan`, `textPath`, the
  gradients, `stop`, `clipPath`, `mask`, `pattern`, `marker`, `image`, `filter` and the filter primitives other than
  `feImage`.
- It leaves out every other element with its content, such as `script`, `style`, `foreignObject`, `a`, the
  animations and any HTML element.
- It writes each rule of a class in a `style` element (`.st0 { fill: #e30613 }`, as Adobe Illustrator exports it) into
  the `style` attribute of each element of that class, and leaves out the other rules (`path { … }`, `@media`).
- It keeps the geometry and presentation attributes, `id`, `class` and `style`. It leaves out the event handlers and
  every attribute that it does not know, and an attribute whose value has a `url()` that does not refer to an `#id`
  of the image, a CSS function that loads an image by a string (`image-set()` and the others), or a CSS escape.
- `href` and `xlink:href` refer to an `#id`. In `image`, they can also refer to an `http:`, `https:`, `data:image/`
  or relative URL, which the browser of the visitor requests. Any other `href` is left out.
- It leaves out comments, declarations such as `<!DOCTYPE …>`, and processing instructions. An element with a prefix
  (`svg:script`) or in another case (`SCRIPT`) is left out too. Markup that is not well-formed ends the image at that
  point.

The map in the browser draws an SVG image as an `<img>`, so it draws the parts that the server leaves out, such as an
animation (its first frame) or a `foreignObject`. For each image of which the server leaves out a part that draws, each
render writes the warning `E3227` with up to five of those parts. Parts that only an editor or an assistive technology
reads (`title`, `desc`, `metadata`, `role`, `data-*`, `aria-*`) are left out without the warning.

### Web fonts

The labels name their font family in the SVG (`font-family`). The server loads no font file. It measures each label with the
widths of the glyph files of the style (`glyphs`), which the map draws with, and with an estimate of the widths where it has no
glyph file. The fonts come from `font-faces` of the style and from `fonts` of the options, as in the map.

| Entry | What it does with a web font |
|---|---|
| `renderFirstView`, `renderElement` and the `ssr` prop | Writes an `@font-face` rule for each font into the `<style>` element of the first view, so that the browser loads the file before the map takes over. |
| `renderToSVG` | Writes no `@font-face`. A standalone SVG shows the labels in the fonts of the page that shows it, or in the fallback font of `fontFamily`. |
| `renderToImage` | Draws the labels in the fonts that the renderer has. Register a font file with `renderer.registerFont(bytes)` of Takumi. |

For a style with `glyphs`, each render requests the glyph files of the text of the view with `fetch`, within the
[limits for requests](#limits-for-requests) of the render. A character that a face of `font-faces` or `fonts` covers (by its
`unicode-range`) needs no glyph file: the render estimates its width, requests no file for it and lists none in `resources`.

The map skips the file when the face loads and requests it when the face fails to load. The render loads no font, so it
treats every such face as covering. The glyph files have these limits:

- A render requests at most 32 glyph files. The labels of the other files have estimated widths, with the warning
  E3689.
- The server reads at most 1 MB of each glyph file after decompression, or `maxBytes` when that is smaller, and aborts
  a larger file.
- The library keeps no glyph files between renders. To keep them, pass a `fetch` that caches them: see
  [Cache the glyph files](#cache-the-glyph-files).

A glyph file that fails to load or to read gives its characters estimated widths, with one warning E3689 for each
host, for the first 100 hosts in the process. A character that has no glyph in its file also has an estimated width, with no warning. A line with a letter of
Hebrew, Arabic, Syriac, Thaana, the scripts of India, Thai, Lao, Tibetan, Myanmar or Khmer has estimated widths for
all its characters, because the map draws such a line with a font of the system.

Without a glyph file, the estimated width of a letter, digit or sign of ASCII or Latin is that of Open Sans (that of
San Francisco, Segoe UI and Roboto when the first name of `text-font` has the family `system-ui`), a CJK character
is 1 em, and a character of any other script is 0.54 em.

The first view of `renderFirstView`, `renderElement` and the `ssr` prop draws the labels in a font of the page. So
that a label keeps its width when the map takes over, each straight line of two or more characters whose widths all
come from glyph files has the SVG attribute `textLength`, with the width that the map draws. The browser changes the
space between the characters to reach that width. In a page font that is much wider than the glyph files, the
characters can overlap.

A label along a line, a column of vertical text, and a line with an image, with one character
or with a character that has no glyph file keep the width of the page font. `renderToSVG` and `renderToImage` write no
`textLength`.

A label in a font of other widths than the server computed is drawn wider or narrower, and so are the
`icon-text-fit` boxes around it.

The server also breaks a label into lines by its own widths, and the map breaks it by the font that the browser uses.
When the font of the visitor is wider than the table and a label is near its `text-max-width`, the map breaks a label
that the first view draws as one line, and the label changes when the map takes over.

For example, "Schuylkill Expressway" at 11 px is 120.8 px in DejaVu Sans, which is over the default `text-max-width`
of 10 ems (110 px). The server cannot know the font of the visitor. For a label that must not change, give it a
`text-max-width` that is wide enough for the widest font that it can meet.

The first view draws each label at 24 px and scales it to its size, as the map does, so a font whose width changes with
the size, such as San Francisco (`system-ui` on macOS), has the same width in the first view as in the map.
`renderToSVG` and `renderToImage` draw each label at its size: on macOS, a label of San Francisco at 12 px is about 9%
wider in their SVG than in the map.

A relative URL in `fonts` is left out: write an absolute URL. The first view keeps `http:`, `https:` and `data:` URLs only, and an `http:` or `https:` URL only when its host is in `allowHosts`
(the server does not load the font). It writes at most 64 rules, leaves out the other fonts and warns once (E3206).

### `overrides`

A style sets changes for the first view in the `metadata` of a layer, under the key `map-jr:first-view`. MapLibre GL JS
and the map in the browser ignore this key. `renderFirstView` and `renderElement` apply it. `renderToSVG` and
`renderToImage` draw the style as the map draws it, and apply the key only with the option [`firstView`](#firstview).

```json
{
  "id": "building",
  "type": "fill",
  "source": "openmaptiles",
  "source-layer": "building",
  "metadata": {"map-jr:first-view": {"hidden": true}}
}
```

`overrides` sets the same changes by the id of the layer, for a style that you do not write yourself. It applies in
every render, with or without `firstView`. A key of `overrides` overrides the same key of `map-jr:first-view`, and the
other keys of `map-jr:first-view` still apply.
`overrides: false` ignores every `map-jr:first-view` of the style, the one at the root of the style
([Defaults of the style](#defaults-of-the-style)) included.

<!-- ref:FirstViewOverrides:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `hidden` | `boolean` | | Leave the layer out of server output. |
| `filter` | `unknown` | | An extra filter that features must also pass, e.g. to keep only major roads. |
| `minzoom` | `number` | | Replaces the `minzoom` of the layer in server output. |
| `maxzoom` | `number` | | Replaces the `maxzoom` of the layer in server output. |
| `paint` | `Record<string, unknown>` | | Paint properties for server output; each replaces the property of the same name of the layer, and the others stay. |
| `layout` | `Record<string, unknown>` | | Layout properties for server output; each replaces the property of the same name of the layer, and the others stay. |
| `simplify` | `number` | `0.6`; `1` on a `hillshade` or `color-relief` layer | How much of fills and lines to drop in pixels, or the size of a computed pixel of a `hillshade` or `color-relief` layer. |
| `minSize` | `number` | `0.8` | Drop features smaller than this many pixels. |
| [`precision`](#precision) | `number` | | The step in pixels to which the points of the fills and lines of the layer are rounded, from 0.01 to 10, as `precision` of the render. |
<!-- ref:FirstViewOverrides:end -->

In `filter`, `["zoom"]` is the zoom of the render rounded down to a whole number. At zoom 13.5,
`["step", ["zoom"], false, 13, true]` passes and `[">=", ["zoom"], 13.5]` does not.

`simplify` drops the vertices of fills and lines that change the shape least: a vertex goes when the triangle that it
makes with its two neighbors has an area under (`simplify` / 2)² square pixels. The first and the last point of each
ring and line stay. With a `simplify` of 0 or less, only a vertex that rounds to the same point of the grid of
[`precision`](#precision) as the one before it goes.

The defaults in the table are those of `renderToSVG` and `renderToImage`. `renderFirstView`, `renderElement` and a
render with [`firstView`](#firstview) use larger values of `simplify` and `minSize`: see [`renderFirstView`](#renderfirstview) and [Hillshade and color relief](#hillshade-and-color-relief).

Before `minSize` applies, the render joins the lines of one tile and one layer that have the same paint and meet end
to end with a slight turn, so the short pieces of a long road stay. Lines of two tiles are not joined, so a `minSize`
of more than a few pixels can leave out a short piece of a road at the edge of a tile. A line with `line-dasharray`,
`line-offset` or `line-gradient` is not joined, nor is a line of `renderToSVG` or `renderToImage` with `pitch`.

### Defaults of the style

`metadata["map-jr:first-view"]` at the root of the style sets defaults of the first view for all layers of the style.
A render applies it when it applies the key of the layers: `renderFirstView`, `renderElement`, and `renderToSVG` and
`renderToImage` with [`firstView`](#firstview). MapLibre GL JS and the map in the browser ignore it.

```json
{
  "version": 8,
  "metadata": {"map-jr:first-view": {"precision": 2, "tileZoomOffset": 1}},
  "sources": {},
  "layers": []
}
```

| Name | Type | Description |
|---|---|---|
| `precision` | `number` | The step in pixels of the points of fills and lines, from 0.01 to 10, for each layer that sets no `precision`. See [`precision`](#precision). |
| `simplify` | `number` | How much of fills and lines to drop, in pixels, for each fill, fill-extrusion and line layer that sets no `simplify`. A layer of elevation tiles does not take it. See `simplify` of [`overrides`](#overrides). |
| `minSize` | `number` | The size in pixels under which a feature of a fill, fill-extrusion or line layer is left out, for each layer that sets no `minSize`. See `minSize` of [`overrides`](#overrides). |
| `tileZoomOffset` | `number` | A whole number of 0 or more. The render loads vector tiles that many zoom levels lower. The option of the render comes first. See [`tileZoomOffset`](#tilezoomoffset). |

For each layer and each of `precision`, `simplify` and `minSize`, the render takes the first value that is set, in this
order:

1. The key of the layer in `overrides`.
2. The option `precision` of the render.
3. `map-jr:first-view` in the metadata of the layer.
4. An object of the option [`firstView`](#firstview).
5. `map-jr:first-view` at the root of the style.
6. The default of the function: see [`precision`](#precision), and `simplify` and `minSize` of [`overrides`](#overrides).

So a page can pass `precision: 2` and keep one layer at 1 pixel with `overrides: {water: {precision: 1}}`. `simplify` and
`minSize` have no option of the render, so for them `overrides` comes first.

A value of the style that is not a number in the range of its key, a negative `tileZoomOffset` included, is ignored
with a warning (E13711), and the next value in the list applies. `overrides: false` ignores the root of the style too.
A key that the render does not read warns E3711. In one render, each key warns once at the root, once in the layers and
once in `overrides`, and the render writes at most 20 of these warnings.

This render of OpenFreeMap Liberty applies the settings of the first view. It rounds the points of all layers to
2 pixels, and those of the water to half a pixel, and it draws from the tiles of zoom 13:

```js
import {renderToSVG} from '@map-jr/map-jr-gl/server';

const style = await (
  await fetch('https://tiles.openfreemap.org/styles/liberty')
).json();
style.metadata = {
  ...style.metadata,
  'map-jr:first-view': {precision: 2, tileZoomOffset: 1},
};

const {svg} = await renderToSVG({
  style,
  center: [-74.0065, 40.7085],
  zoom: 14.3,
  width: 800,
  height: 500,
  firstView: true,
  overrides: {water: {precision: 0.5}},
});
```

### `tileZoomOffset`

A positive value builds the render from vector tiles of that many zoom levels lower: with `2`, a render at zoom 12
draws tiles of zoom 10. The render then loads fewer tiles and has coarser shapes and fewer labels. A value of `1` can
make the SVG larger, because some layers of a lower zoom have more features.

A negative value builds the render from tiles of a higher zoom, for finer shapes. Each step loads about four times as
many tiles.

- The zoom of the tiles stays within the `minzoom` and `maxzoom` of the source.
- Raster and GeoJSON sources keep the zoom of the render.
- The style is evaluated at the zoom of the render, so the filters, the widths and the other values of the zoom are
  those of the live map.
- The `tiles` of the result are the tiles of the zoom of the render, which the live map requests.
- A style can set a value of 0 or more at its root ([Defaults of the style](#defaults-of-the-style)). The option of the
  render overrides it.

### `precision`

The points of fills and lines are written as whole numbers on a grid of `precision` pixels of the render, so a point
moves by up to half of `precision` in each direction. A larger step gives shorter numbers. The default depends on the
function:

| Function | Default | The step on the screen |
|---|---|---|
| `renderFirstView`, `renderElement`, the `ssr` prop | `1` | one CSS pixel, when the element is as large as the render |
| `renderToSVG`, `renderToImage` | `0.25` | a quarter of a CSS pixel, when the SVG is shown at its `width` and `height` |
| `renderToSVG`, `renderToImage` with `pitch`, `terrain` or the globe | `0.5` | half a CSS pixel |

The first view also drops vertices by its `simplify` of 2 pixels for lines and 3 for fills, which moves the outline
by more than the step of 1 pixel.

A first view that the page shows larger than the render shows the step larger by the same factor. This happens in an
element that is larger than `width` by `height`, and with `bounds`, where the picture fills the element. Pass the size
that the element has on most screens, or a smaller `precision`, for example `0.5` for an element twice as large.

As the option of the render, a value outside 0.01 to 10 makes the render reject (E3668). In a layer, in `overrides`
and at the root of the style, such a value is ignored with a warning.

A layer sets a step of its own with `precision` in `map-jr:first-view` or in [`overrides`](#overrides), and a style sets the
step of all its layers at its root ([Defaults of the style](#defaults-of-the-style) has the order). Two layers with
different steps round the same point to different places, by up to half of each step:

- A line and its casing can be up to half of the larger step off center, so the casing shows wider on one side.
- Two fills that meet along an edge can leave a gap or overlap there, up to half of the larger step wide.
- The two layers no longer share their paths, so the SVG is larger.

### `firstView`

`firstView` says whether `renderToSVG` and `renderToImage` apply the settings of the style for the first view:
`metadata["map-jr:first-view"]` of each layer ([`overrides`](#overrides)) and of the root of the style
([Defaults of the style](#defaults-of-the-style)), and the larger defaults of `simplify` and `minSize` of
[`renderFirstView`](#renderfirstview). These settings make the SVG or the image lighter: a style can hide layers and
labels in them, so the result shows less than the map.

| Value | What the render does |
|---|---|
| `false` or absent | It draws the style as the map draws it. This is the default of `renderToSVG` and `renderToImage`. |
| `true` | It applies the settings and the larger defaults. This is the default of `renderFirstView` and `renderElement`. |
| `FirstViewSettings` | It applies them too, and the values of the object come before those of the root of the style, for all layers. |

<!-- ref:FirstViewSettings:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `precision` | `number` | | The step in pixels to which the points of fills and lines are rounded, from 0.01 to 10, as `precision` of the render. |
| `simplify` | `number` | | How much of fills and lines to drop in pixels, for each fill, fill-extrusion and line layer that sets no `simplify`. |
| `minSize` | `number` | | The size in pixels under which a feature of a fill, fill-extrusion or line layer is left out, for each layer that sets no `minSize`. |
| `tileZoomOffset` | `number` | | The number of zoom levels below the zoom of the render at which the server loads vector tiles, as a whole number of 0 or more. |
<!-- ref:FirstViewSettings:end -->

`firstView: false` in `renderFirstView` or `renderElement` draws all the layers of the style in the first view, with
the defaults of `simplify` and `minSize` of `renderToSVG`. The first view keeps its other differences, such as the
default `precision` of 1. Changes for one layer go into [`overrides`](#overrides).

With `overrides: false`, the render ignores the key of the style, and an object of `firstView` still applies. A value
that is not a boolean or an object is ignored with the warning E33711, and an object with a key that the render does
not read warns E3711.

This example renders the lighter image of the style `elevation-zero`, with the points rounded to 2 pixels:

```js
import {renderToSVG} from '@map-jr/map-jr-gl/server';

const {svg} = await renderToSVG({
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [-74.0065, 40.7085],
  zoom: 13.6,
  width: 800,
  height: 500,
  firstView: {precision: 2},
});
```

### `fetch`

The renderer calls `fetch` for the style, the TileJSON files, the tiles, the sprite, the glyph files and the PMTiles
archives. Pass a
function to add a cache or a limit for the number of requests at the same time: the renderer limits neither. The
[limits for requests](#limits-for-requests) also apply to the requests of this function.

With `allowHosts`, the renderer calls `fetch` with `redirect: 'manual'` and follows at most 5 redirects itself. A
function that follows a redirect itself makes the request to the new host before the renderer can check it. The
renderer then rejects the response when its `url` has a host that is not in `allowHosts`.

### Cache the glyph files

The renderer calls `fetch` for a glyph file with the URL as a string and an `init` that has only a `signal`, and with
`allowHosts` also `redirect: 'manual'`. This `fetch` keeps the glyph files of all renders in the process, by their URL:

```js
import {renderToSVG} from '@map-jr/map-jr-gl/server';

const glyphFiles = new Map();

async function cachingFetch(input, init) {
  const url = String(input);
  // A glyph file has a URL that ends in its range, such as /0-255.pbf.
  if (!/\/\d+-\d+\.pbf$/.test(new URL(url).pathname)) return fetch(input, init);
  let bytes = glyphFiles.get(url);
  if (!bytes) {
    const response = await fetch(input, init);
    if (!response.ok) return response;
    bytes = new Uint8Array(await response.arrayBuffer());
    glyphFiles.set(url, bytes);
  }
  return new Response(bytes);
}

const {svg} = await renderToSVG({
  style: 'https://demotiles.maplibre.org/style.json',
  center: [0, 20],
  zoom: 2,
  width: 800,
  height: 500,
  fetch: cachingFetch,
});
```

A server that renders the styles of other parties bounds the size of the `Map`, for example by removing the oldest URL
above 500 files, and keeps one cache for each party whose `fetch` can answer a URL with other bytes. The
[limits for requests](#limits-for-requests) apply to a response of the cache, as to any response of `fetch`.

### Limits for requests

| Name | Type | Default | Description |
|---|---|---|---|
| `timeout` | `number` | `30000` | The render rejects when all requests together take longer, counted from the start of the render. |
| `requestTimeout` | `number` | `10000` | The render rejects when one request takes longer, from its start to the end of its body, with its redirects. |
| `maxBytes` | `number` | `0` (no limit) | The render rejects when the body of one response is larger after decompression, or its `content-length` is larger. |
| `allowHosts` | `string[]` | every host | The render rejects when a request or a redirect goes to a host that is not in the list. |
| `maxTiles` | `number` | `1000` | The render rejects (E3243) when the view needs more tiles than this from one source, as a large `width` or `height` can. `0` sets no limit. |

When a time limit ends, the renderer aborts the request. A time of `0` sets no limit.

The decoded images of one render hold at most 67 108 864 pixels together (256 MB of RGBA, 256 tiles of 512 pixels). The
images are the raster tiles that the render decodes, the elevation tiles and the image sources. `maxBytes` does not bound
the pixels, because it counts the bytes of the body, and a small PNG can declare 16 777 216 pixels.

The render counts the size in the header of a PNG or lossless WebP image before it decodes the image, and the size of
another image when `decodeImage` returns it. An image past this budget fails with E14079 and the render goes on, as for an
image that does not decode. An elevation tile warns with E3212, which names its URL and gives E14079 as the error.

The PMTiles reader asks for at most 64 MB in one range request, and decompresses a directory, the metadata or a tile to at
most 64 MB. A larger part fails alone with E4079, which names the archive and the part.

Each name of `allowHosts` is compared with the complete host name of the URL, without the port and the scheme.
`example.com` does not allow `tiles.example.com`. `allowHosts` compares names only, and not the IP address of a
name. Without `inlineImages`, the SVG links to raster tiles and to the sprite, which the browser of the visitor
loads, and `allowHosts` does not check these links. The URL of an `<image>` inside an SVG image stays a link with
`inlineImages` too, and `allowHosts` does not check it either.

`allowHosts` treats each scheme of URL as this table says, for a request and for the target of a redirect. The URL can
be in any place where the style or the options name one: the style, a source, the tiles, the sprite, `images`, an
image source or a PMTiles archive.

A request that goes out goes to `fetch`. Without a `fetch` option, that is the `fetch` of the runtime. The `fetch` of
Node loads `http:`, `https:`, `data:` and `blob:` URLs, and for a URL of another
scheme the render rejects with E1163, which names the kind of request and the URL.

| Scheme | With `allowHosts` | Without `allowHosts` |
|---|---|---|
| `http:`, `https:` | The request goes out when the host is in the list. | The request goes out. |
| `data:` | The request goes out, because the URL reaches no host. `maxBytes` and the time limits still apply. | The request goes out. |
| `blob:` | The render rejects with a message that names the URL (E3204), because a `blob:` URL reads a blob that the process of the server made. | The request goes out. |
| `file:` without a host, such as `file:///data/style.json` | The render rejects with a message that names the URL. | The request goes out, and the `fetch` of Node rejects it. |
| `file:` with a host, such as `file://127.0.0.1/etc/hosts`, and other schemes such as `ftp:` | The render rejects with a message that names the URL (E3204), even when the host is in the list. | The request goes out, and the `fetch` of Node rejects it. |

A `fetch` that the options pass decides itself which schemes it loads, and with `allowHosts` it receives only `http:`,
`https:` and `data:` URLs.

A negative number, or a host name with a scheme, a port, a path, an `@` or an IPv6 address in brackets, makes the render reject with a message that
names the option.

## `RenderResult`

<!-- ref:RenderResult:start -->
| Name | Type | Description |
|---|---|---|
| `svg` | `string` | The SVG document of the render. |
| `tiles` | `string[]` | The URLs of the tiles of the view, except the tiles of a PMTiles archive. |
| `attribution` | `string[]` | The credits of the sources that a visible layer uses at the zoom of the view, as HTML. |
<!-- ref:RenderResult:end -->

The SVG has the attribute `data-map-jr-ssr`, and its style is `position: absolute; inset: 0; width: 100%;
height: 100%`. A map of `@map-jr/map-jr-gl` or of `@map-jr/map-jr-gl/maplibre-compat` removes each element with
`data-map-jr-ssr` from its container when it has loaded the tiles of its first view.

The SVG groups the output of each style layer that draws something in the view as `<g data-layer="<layer id>">`, in
the order of the style, so that an editor such as Illustrator or Inkscape can tell the layers apart.

An icon that `icon-text-fit` scales is drawn with `image-rendering: pixelated`, as the map does, when the view has no
pitch, `icon-size` is the constant 1, `icon-rotate` is the constant 0, and the `pixelRatio` of the image is that of
its sheet (2 for a sheet whose name ends in `@2x.png`, else 1). The SVG draws every other icon smoothed.

A smoothed icon that `icon-text-fit` scales fades at its edge into one transparent pixel of the image, as it does in the
map and in MapLibre GL JS, and the halo of an SDF icon reaches into that pixel.

The SVG draws each icon with its `icon-opacity`, and an SDF icon of the sprite in its `icon-color` with the halo of
`icon-halo-color`, `icon-halo-width` and `icon-halo-blur`. It draws the halo of text, and blurs it when `text-halo-blur`
is above 0.

Two SVGs of `renderToSVG` on one page use the same ids for their definitions. To show two maps on one page, use
`renderFirstView`, whose ids differ between maps, or show each SVG of `renderToSVG` in an `<img>` or as a file of its
own.

## What the server renderer does not draw

The server renderer leaves out the things in the table. `renderToSVG`, `renderFirstView`, `renderElement` and
`renderToImage` draw the other layers. A map of `@map-jr/map-jr-gl` or of `@map-jr/map-jr-gl/maplibre-compat` draws
everything when it takes over in the browser.

| Not drawn | What the render shows |
|---|---|
| `heatmap` layers | Nothing for that layer. |
| `circle-blur` above 0 | The circles with hard edges. The render writes one warning (`E3192`) for each layer that has it. |
| The projections `equal-earth`, `equirectangular`, `albers`, `lambert-conformal-conic` and those of `addProjection`, below the zoom where the map turns them into Mercator | The view in Mercator. The projection `identity` is drawn as the map draws it, and the globe as [The globe](#the-globe) says. |
| `raster` layers on `video` and `canvas` sources | Nothing for that layer. |
| `raster` layers on an `image` source whose `coordinates` are not a parallelogram in Mercator | Nothing for that layer. The render draws an `image` source when its third corner is within a pixel of where the map of the first, second and fourth corners puts it, at the zoom of the view. |
| `raster` layers on a PMTiles archive (`url: "….pmtiles"`), in `renderFirstView` and `renderElement` without `inlineImages` | Nothing for that layer, and the render reads only the header of the archive. `renderToSVG` and `renderToImage` embed the tiles. |
| `fill-extrusion` layers with a height above 0 | The flat footprint, without walls and a roof. The first render with such a layer writes one warning (`E3194`) for the process. |
| `line-pattern` | Nothing for that layer. |
| Images that a page adds with `map.addImage` of `@map-jr/map-jr-gl/maplibre-compat` | Nothing. Pass them as [`images`](#images), or return them from `resolveImage`. |
| Images of `images` that are not SVG documents | Nothing for that image. |

The render draws the layer blends (`fill-layer-blend`, `line-layer-blend`, `raster-layer-blend`) with the CSS
`mix-blend-mode`, and the paint properties `raster-hue-rotate`, `raster-saturation`, `raster-contrast`,
`raster-brightness-min` and `raster-brightness-max` with an SVG filter. A viewer of SVG that does not support these,
such as some image converters, draws the layer without the blend or the adjustment.

These patterns differ from the map:

- In a view with `pitch`, on the globe or on 3D terrain, the images of `background-pattern`, `fill-pattern` and
  `fill-extrusion-pattern` have one size in each tile, so the images of two tiles can meet with a step at the edge of
  the tiles.
- An image of the sprite that is a distance field (`sdf: true`), in a `fill-pattern` whose `fill-color` has a value for
  each feature, is drawn without the color.

Each render writes one warning (`E2434`) for each layer that it leaves out because of its type, its source or its `line-pattern`,
when the layer is visible at the zoom of the render. The warning names the id of the layer. To leave such a layer
out of the server render without the warning, set `overrides: {"<layer id>": {hidden: true}}` or return `false` for
its id from `layerFilter`.

The first render in a projection of the table writes one warning (`E13208`) for the process. To render the Mercator
picture with no warning:

| Function | What to write for the Mercator picture |
|---|---|
| `renderToSVG`, `renderToImage` | A style with `projection: {type: 'mercator'}`. |
| `renderFirstView` | The same, or the option `projection: {type: 'mercator'}`, which takes the place of the projection of the style. |
| `renderElement` | Nothing: the description is that of the map. The warning is written once. |

In `renderFirstView` with the `globe` control, the option `projection` also changes the state that the button shows,
so the button changes when the map takes over.

### Lines with `line-gradient`

The render draws a line with `line-gradient` in bands of one color: at most 64 bands over the whole line, and each band
at least 4 pixels long, so that a line shorter than 8 pixels has one color. Where the stops of a `step` gradient are
closer together than that, a band covers several stops and has the color at its middle.

These parts of a line with `line-gradient` differ from the map:

| Part | What the render shows |
|---|---|
| `line-dasharray` | Each dash is `line-width` times its value long, as on a line without a gradient. The map measures the dashes along the whole line. |
| Dashes with `line-cap: round` | The dashes have butt ends, except at the two ends of the line. |
| Dashes in a view with `pitch` | A dash can break where one band meets the next. |
| `line-offset` | The line has notches near the inner corners of a zigzag. |
| Colors of the gradient that are partly transparent | The faint parts show stripes where two bands overlap. |
| Two lines of one layer that cross, with `line-opacity` below 1 | The crossing is as opaque as one line. The map draws the crossing darker. |

## Hillshade and color relief

The server renderer draws a `hillshade` layer and a `color-relief` layer as PNG images embedded in the SVG, one for
each elevation tile, with every paint property of the layer. A `color-relief` layer has the colors that the map
draws: each pixel mixes the colors of the two stops of `color-relief-color` around its elevation, and the alpha of the
image has `color-relief-opacity`.

The images of a hillshade are large, because a hillshade has fine detail that PNG does not compress well:
[Size and speed](size-and-speed.md#download-size) gives the size of one tile and of a view.

- An elevation tile follows the rule of a raster tile in the [table of errors](#rendertosvg). When the source is also
  that of 3D terrain, a tile that fails gives the warning E3212 of 3D terrain and is drawn as the part of an ancestor.
- [`simplify`](#overrides) of the layer (in `overrides` or `metadata["map-jr:first-view"]`) sets the size of one shaded or
  colored pixel in pixels of the view, in every render function. The default is 1 in `renderToSVG` and `renderToImage`, which gives
  full detail. The default is 3 in `renderFirstView`, `renderElement` and a render with [`firstView`](#firstview): the image is about a seventh of the size,
  and the relief, or the edges between the colors, is less sharp than in the map.
- In a flat view with a bearing, a faint light line can show along the edges of the tiles.
- `hidden: true` in `overrides` leaves the layer out, requests no elevation tile for it and writes no warning. The map
  draws the layer when it takes over.

## A view with pitch

The server renderer draws a view with `pitch` with the projection of the map, so the fills, lines, circles, rasters and
labels of the first view are where the map draws them when it takes over. These parts differ from the map:

| Part | What the render shows |
|---|---|
| A `pitch` above `maxPitch` | The view at a pitch of `maxPitch` (60 without it), as the map clamps it. |
| Lines | In `renderToSVG` and `renderToImage`, the width changes in steps of about 9%. In a first view, a solid line has one width. The map changes it smoothly (see below the table). |
| Raster tiles | Drawn in triangles with one affine transform each. A point of the image is within about 4 px of where the map draws it, or farther in a high pitch (see below the table). For 3D terrain, see below. |
| `image` sources | Drawn on the tiles that a `raster` source of 512 px has in the view, with 8 by 8 cells of two triangles for each tile. A cell that the image does not reach is left out. |
| The `sky` of the style | A gradient above the horizon, without the fog on the ground and the atmosphere (see below). |

In a view with pitch, the render functions draw lines as follows:

| Render | A solid line | A dashed line |
|---|---|---|
| `renderToSVG`, `renderToImage` | Drawn in pieces. The pitch foreshortens the width of each piece as in the map, so the line is thinner farther from the camera. | Drawn in pieces, with dashes on the ground as in the map and one length in pixels for each piece. |
| `renderFirstView`, `renderElement` | One width, the mean width of the line on the screen, because the bytes of a first view are in the page. | Drawn in pieces, as in `renderToSVG`. |

The pieces make the SVG of a view with pitch a few percent larger. A line with `line-gradient` has one width in every
render function, the mean width of the line on the screen, and its dashes have one length.

A raster tile can be up to about 15 px off at pitch 60. In a very high pitch with a tile far past the `maxzoom` of its
source, some parts of the tile are left out and the background shows there. A tile more than about 14 levels past its
`maxzoom` can leave the bottom of the view empty.

A view shows the horizon above a pitch of about 72 degrees, so `maxPitch` must be above its default of 60. The render
then draws the `sky` of the style as a gradient above the horizon, from `sky-color` to `horizon-color`. A style
without `sky` draws no sky. The render does not draw the fog on the ground (`fog-color`, `fog-ground-blend`,
`horizon-fog-blend`). On the globe it draws the atmosphere and no sky (see [The globe](#the-globe)).

### 3D terrain

With 3D terrain (`terrain` of the style or of the options, with an `exaggeration` above 0), the server renderer draws
the layers on the ground, as the map draws them at rest:

- Each point of a fill, a line and a circle, each anchor of a label and each raster tile and `image` source is at the
  height of the ground times `exaggeration`.
- With a `pitch` of 20 degrees or more, nearer ground hides the fills and lines behind it, and a circle whose center
  it hides is left out. The edge of a ridge can be a few pixels off. Below a pitch of 20 degrees the render hides
  nothing.
- A label whose anchor the ground hides keeps its room in the placement, as in the map. It is drawn faint when its anchor
  is a little behind the ground, and it is left out when the ground hides it.
- The center of the view is on the ground, or at `centerElevation` when it is given, as in the map.

The elevation tiles go through `fetch`, `allowHosts` and the other [limits for requests](#limits-for-requests), and
they count against `maxTiles`.

Where an elevation tile is missing (HTTP 404 or 204), fails, is refused by a limit or does not decode, the ground
takes its heights from the tile of the level above that loads, down to the `minzoom` of the source, and else it is at
sea level, as in the map. The render goes on, and for a failure other than 404 or 204 it writes one warning (`E3212`)
that names the first such tile.

An elevation tile that reaches `timeout` uses up the time of the render, so the tiles of a vector source then reject
it.

These parts differ from the map:

| Part | What the render shows |
|---|---|
| The ground | No fog or sky. A `hillshade` layer is drawn on the ground (see [Hillshade and color relief](#hillshade-and-color-relief)). |
| A mountain next to the center | The camera stays where the view puts it. The map raises the camera when the ground under it is higher than the camera. |
| Circles | A circle is drawn whole, also its part behind a ridge, or left out when its center is behind a ridge (see above). The map hides each pixel of a circle with its depth buffer. |
| Two raster tiles of different zoom levels side by side | A thin gap or a step can show along the edge where they meet. |

## The globe

The server renderer draws the projections `globe` and `vertical-perspective`, and an `interpolate` of them with
`mercator`, with the globe of the map, so the first view is the view that the map shows when it takes over. The
projection is that of the style, or the option `projection` of `renderFirstView`, which takes its place. The globe
turns into Mercator at the zoom where the map turns it (from zoom 11 to 12 for `globe`), and the render draws Mercator
above that zoom.

- Each feature, raster tile and `image` source is where the map puts it on the sphere, and the horizon cuts them. An
  `image` source whose corners are not a parallelogram in Mercator is left out with the warning `E2434`.
- The `background` layer fills the globe. Around the globe the SVG is transparent, as the canvas of the map is.
- `bounds` fits the box on the globe, as `cameraForBounds` of the map does.
- With a `sky` in the style, the render draws the atmosphere over the globe with its `atmosphere-blend` and the
  `position` and `anchor` of `light`. It draws the atmosphere under the first symbol layer that has labels in view and
  under the layers above it, as the map does (see
  [MapLibre differences](maplibre-differences.md#the-atmosphere-of-the-globe-and-the-labels)). Without a `sky`, it
  draws no atmosphere, as the map. A viewer of SVG that does not support `mix-blend-mode: plus-lighter` draws the light
  of the atmosphere over the colors under it, more opaque than the map does.
- With 3D terrain, each point is at the height of the ground on the sphere, as in a Mercator view.
- A fill that reaches the north or south edge of the world (85.05°) goes on to the pole, as the map draws the caps of
  the poles.

These parts differ from the map:

| Part | What the render shows |
|---|---|
| The atmosphere | Radial gradients with the colors of the map, averaged on each side of the edge of the sunlight, which is a straight line. The map draws the color of each pixel. |
| The atmosphere in a view with pitch where the horizon passes behind the camera (from about zoom 6 at a pitch of 60) | Not drawn. |
| The sky | Not drawn, because the render draws the atmosphere instead. The map draws the sky from the edge of the sphere with the opacity 1 - `atmosphere-blend`. |
| Raster tiles | They end at 85.05° north and south, and the background shows past that. The map draws the edge of a tile on to the pole. |
| A fill with `fill-outline-color` | The outline is also drawn along the horizon, where the render closes the fill. |
| A line with a round or square `line-cap`, at the horizon | The cap reaches past the edge of the globe. |
| From zoom 11 to 12 (`globe`) | The background fills the view, and there is no atmosphere. |

## Server render compared with the map

The table compares the server render with the map. Each fixture of the render tests of MapLibre GL JS is drawn by the
server renderer and by a map of `@map-jr/map-jr-gl/maplibre-compat`, and the numbers are the percent of pixels that
differ. The fixtures that the server renderer does not draw (see
[the table above](#what-the-server-renderer-does-not-draw)) are left out. An area is the part of the fixture name
before the first `-` or `/`, and areas with fewer than 10 fixtures are in "Other".

<!-- server-areas:start -->
| Area | Fixtures | Within 1 % | Within 5 % | Median |
|---|---:|---:|---:|---:|
| `background` | 17 | 16 | 16 | 0.0% |
| `circle` | 62 | 11 | 49 | 3.4% |
| `combinations` | 105 | 53 | 104 | 1.0% |
| `fill` | 78 | 40 | 74 | 0.9% |
| `geojson` | 24 | 18 | 24 | 0.0% |
| `hillshade` | 20 | 20 | 20 | 0.2% |
| `icon` | 133 | 85 | 111 | 0.0% |
| `line` | 139 | 56 | 113 | 1.5% |
| `projection` | 95 | 53 | 86 | 1.0% |
| `raster` | 36 | 30 | 31 | 0.0% |
| `regressions` | 65 | 36 | 61 | 0.9% |
| `resampling` | 10 | 10 | 10 | 0.0% |
| `sprites` | 10 | 10 | 10 | 0.0% |
| `symbol` | 30 | 26 | 29 | 0.3% |
| `terrain` | 22 | 3 | 13 | 4.1% |
| `text` | 257 | 41 | 151 | 4.1% |
| `visibility` | 21 | 16 | 20 | 0.0% |
| Other | 65 | 23 | 60 | 1.6% |
| All | 1189 | 547 | 982 | 1.3% |
<!-- server-areas:end -->

## `renderFirstView`

```ts
renderFirstView(
  options: FirstViewOptions,
): Promise<FirstViewResult>
```

Returns a [`FirstViewResult`](#firstviewresult). Its `html` is the first view of a map: the SVG of `renderToSVG`, and
the attribution in a box at the bottom right. With `controls`, it also contains the map's controls and their style
sheet. With `controlsOnly: true`, it has no SVG (see [Without the picture](#without-the-picture)). Put `html` into the element
of the map, which needs a `position` that is not `static`.

The SVG of a first view has coarser shapes than that of `renderToSVG`, because its bytes are in the page. A fill or
fill-extrusion layer gets `simplify: 3` and `minSize: 8`, and a line layer gets `simplify: 2`, where `renderToSVG` and
`renderToImage` use 0.6 and 0.8. A `simplify` or `minSize` of the layer, in `map-jr:first-view` or
[`overrides`](#overrides), takes the place of these defaults. A first view also applies `map-jr:first-view` of the
style, which `renderToSVG` and `renderToImage` apply only with [`firstView`](#firstview). `firstView: false` draws the
first view without them.

In a view with pitch, a solid line of a first view has one width, where `renderToSVG` draws it in pieces that get thinner
farther from the camera (see [A view with pitch](#a-view-with-pitch)).

The SVG is in a box with `position: absolute; inset: 0; overflow: hidden`, and both have the attribute
`data-map-jr-ssr`. The SVG is centered in the element and placed as follows:

- With `center` and `zoom`, the SVG is as large as `width` and `height` (1:1), and the element crops it. When the
  element is wider or higher than the render, the SVG is scaled up as much as it needs to cover the element, and the
  live map then shows a larger area at the render's zoom.
- With `bounds`, the SVG is scaled to cover the element. The live map starts at the center and the zoom that the SVG
  shows, so that the hand-off does not move the map. On an element of another shape than the render, both crop the
  same part of the bounds. A new size of the element after the hand-off fits the bounds again, unless the map has
  moved since it started.

The ids of the SVG differ between maps, so two first views can share a page.

See [Render on the server](../guide/server-rendering.md) for examples.

| Name | Type | Default | Description |
|---|---|---|---|
| `options` **required** | [`FirstViewOptions`](#firstviewoptions) | | The options of `renderToSVG`, the attribution to show, and the controls. |

### `FirstViewOptions`

`FirstViewOptions` contains the options of [`RenderOptions`](#renderoptions), and these:

| Name | Type | Default | Description |
|---|---|---|---|
| `attribution` | `string \| string[] \| false` | the attribution of the sources that a visible layer uses | The attribution as HTML. `false` shows none, also with `controls`. |
| `colorScheme` | `'auto' \| 'light' \| 'dark'` | `'light'` | The colors of the attribution and the controls, and the scheme of the picture. With `'auto'`, the picture has both schemes (see [`colorScheme: 'auto'`](#colorscheme-auto)). |
| `controls` | `ControlSpec[]` | | The controls of the description, for example `[navigation(), scale()]`. With the option (also `[]`), the HTML has these controls and the attribution as markup. See [Controls in the first view](#controls-in-the-first-view). |
| `locale` | `Record<string, string>` | | The texts of the controls, as `locale` of the description. It has an effect with `controls`. |
| `nonce` | `string` | | The nonce of a Content Security Policy with `style-src 'nonce-…'`. The position and size of the first view are rules of a style sheet that has it, not `style` attributes. |
| `minZoom`, `maxZoom` | `number` | `-2`, `22` | The limits of the zoom of the description. At a limit, the zoom button is disabled with `controls`. Without `fitMaxZoom`, `maxZoom` is the highest zoom of the fit to `bounds`. |
| `projection` | `{type?: string}` | | The projection of the description, which takes the place of the projection of the style. With `{type: 'globe'}`, the render draws the globe and the globe control is on. |
| `attributionOptions` | `{compact?: boolean; customAttribution?: string \| string[]}` | | The options of the attribution, as `attribution` of the description. It has an effect with `controls`. |
| `darkModeSelector` | `string` | | A CSS selector that matches an ancestor of the element of the map while the page is dark, for example `'.dark'`. With `colorScheme: 'auto'`, the picture, the attribution and the controls follow it. |
| `controlsOnly` | `boolean` | `false` | Whether the HTML has only the controls of `controls` and the attribution, with no picture of the view. Without `controls`, it has the attribution only. See [Without the picture](#without-the-picture). |

The HTML keeps only the text and the links to `http` and `https` URLs of the attribution.

With `'auto'` and without `darkModeSelector`, the credits and the controls follow the color scheme of the browser. A
browser without the CSS function `light-dark()` shows the box of the credits in the light colors.

A `darkModeSelector` that is not a string, that is longer than 200 characters, or that has `<`, `>`, `{`, `}`, `;`,
`@`, `\`, a comment, or a quote or a bracket that is not closed matches nothing, with a warning, so the first view is
light, as the map is. A selector that only the browser cannot read, such as `'..dark'`, matches nothing in the first
view and on the map, with no warning on the server.

### Controls in the first view

The first view writes each built-in control of `controls` as markup in the corner where the map puts it. For `styles()`,
it writes the closed button, so the controls keep their places when the map takes over. The list of styles opens only in
the map. The first view leaves out `custom()` controls.

### Without the picture

With `controlsOnly: true`, the HTML has the attribution and, with `controls`, the controls and their style sheet, as
above, and no SVG. Without the option `controls`, the HTML has the attribution in a plain box. With `controls: []`, it has
the attribution control and its style sheet.

The render reads the style, the TileJSON of each source and the header and the metadata of each PMTiles archive for
the credits and the view. It requests no tile, no GeoJSON file and no image, and `tiles` of the result is empty.
`resources` lists the files of the sprite. The scale and the compass show the values for the view of the options.

The map removes the markup when it has loaded its first view, as with the picture. Until then the element shows no
map, and the canvas stays hidden. With `controls` (also an empty list), the controls of the map stay hidden too.

### `colorScheme: 'auto'`

With `colorScheme: 'auto'`, `renderFirstView` renders the view in the light and in the dark scheme and writes both as
one SVG. The light scheme is what `colorScheme: 'light'` renders, and the dark scheme is what `colorScheme: 'dark'`
renders: the other style of a pair `{light, dark}`, and the other value of the global state `color-scheme`. A page
with a dark color scheme shows the dark scheme from its first paint, and no script is needed.

- What both schemes share is in the SVG once. The dark scheme adds about 1% to the SVG (gzip) for a style that
  changes only its colors, and more than half for two styles with different layers.
- One CSS rule sets the values of the dark scheme. It is inside `@media (prefers-color-scheme: dark)`, which is what
  the map follows for `'auto'`. Two maps on one page do not share a rule unless their rules are equal.
- The rule is in a `<style>` element of `html`, which has the `nonce` when the options have one. A Content Security
  Policy that blocks the element leaves the light scheme.
- With `darkModeSelector`, the rule has that selector in front in place of the media query. For example
  `darkModeSelector: '.dark'` shows the dark scheme inside an element with the class `dark`, whatever the scheme of the
  browser is. A list such as `'.dark, [data-theme="dark"]'` matches any of its selectors. The attribution and the
  controls follow the same selector.
- The rule is also in `css` of the result, for a page that writes its styles into the head or into a style sheet
  and uses `markup` in place of `html`.
- When the two schemes do not differ, the picture is the one of `colorScheme: 'light'`, and there is no rule. This is
  also the case when `globalState` sets `color-scheme` for a style that is not a pair.

The second render uses the responses of the first, so the server makes a request once when both schemes need it.
`timeout` applies to each of the two renders, and `maxBytes` to each response. `tiles` and the attribution are those
of both schemes.

Without `controls`, the HTML has the credits in a plain box and no controls. With `controls`, it has:

- The markup of the attribution and the controls, in the corners and the look of the map, and the style sheet of the
  controls. The markup has no `style` attribute.
- The scale with the length that it has at the center of the view, and the compass with the bearing of the view, also turned by the roll (unless `visualizeRoll` is `false`) and, with `visualizePitch: true`, tilted by the pitch, as the live control does.
- The attribution in the form that the map shows at the width of the element, whatever `width` the render has: folded
  to a button in an element narrower than 640.5 CSS pixels, and in full otherwise. A browser without container queries
  shows the full form. With `attributionOptions.compact`, the HTML has only the form that it sets.
- The attribute `data-map-jr-ssr` on the SVG, the style sheet and the markup. The map removes them together when it
  takes over. Until then the controls of the map are hidden, and they are in the same places as the markup.

The buttons of the markup do nothing until the map takes over. The
[guide](../guide/server-rendering.md#show-controls-and-dark-mode-in-the-image) shows an example.

**Returns** a promise of a [`FirstViewResult`](#firstviewresult). The promise rejects in the cases of
[`renderToSVG`](#rendertosvg).

### `FirstViewResult`

| Name | Type | Description |
|---|---|---|
| `html` | `string` | The HTML of the first view, for the element of the map. It is a `<style>` element with `css`, when there is any, and then `markup`. |
| `css` | `string` | The CSS rules of the first view, or `''` when it has none. See [`css` and `markup`](#css-and-markup). |
| `markup` | `string` | The HTML of the first view without its `<style>` element. |
| `tiles` | `string[]` | The URLs of the tiles of the view, as `tiles` of [`RenderResult`](#renderresult). Write them as `<link rel="preload" as="fetch" crossorigin>` so that the browser loads them early. |
| `resources` | [`FirstViewResource[]`](#firstviewresource) | The glyph files and the sprite that the map in the browser loads for the first view. Write them as preload links too. |

### `FirstViewResource`

A file of `resources`. The list has each of these files once:

- the glyph file of each font stack and range of 256 characters of the text of the labels in the tiles of the view, when the style has `glyphs`;
- the JSON file and the image of each sheet of the sprite, at the pixel ratios 1 and 2, when the style has a sprite.

The list has no style and no TileJSON file, because preload links for them do not make the map idle sooner.

| Name | Type | Description |
|---|---|---|
| `url` | `string` | The URL of the file. |
| `type` | `'Glyphs' \| 'SpriteJSON' \| 'SpriteImage'` | The kind of the file, by the names of the resource types of `transformRequest`. |
| `pixelRatio` | `1 \| 2` | Only for a file of the sprite. The map loads the files of `2` (`@2x`) when the pixel ratio of the screen is above 1, and the files of `1` otherwise. |

The map requests each file with `fetch`, without credentials for another origin. A preload link that the browser
reuses has the same mode, so write `<link rel="preload" as="fetch" crossorigin="anonymous">`. Give each file of the
sprite a `media` query, so that the browser loads only the files of its pixel ratio:

```ts
import {renderFirstView} from '@map-jr/map-jr-gl/server';

const {html, tiles, resources} = await renderFirstView({
  style: 'https://tiles.openfreemap.org/styles/liberty',
  center: [2.35, 48.85],
  zoom: 12,
  width: 800,
  height: 500,
});
const attr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
const media = (ratio?: number) => {
  if (!ratio) return '';
  const query =
    ratio > 1 ? '(min-resolution: 1.01dppx)' : '(max-resolution: 1dppx)';
  return ` media="${query}"`;
};
const link = (r: {url: string; pixelRatio?: number}) =>
  '<link rel="preload" as="fetch" crossorigin="anonymous"' +
  ` href="${attr(r.url)}"${media(r.pixelRatio)}>`;
const links = [...tiles.map(url => ({url})), ...resources].map(link).join('');
// Write `links` into the head of the page and `html` into the element of the
// map.
```

The files need a `Cache-Control` header that allows caching, because the map can request them from a worker, which
reads a preloaded file from the HTTP cache. Chromium writes the warning "was preloaded using link preload but not used
within a few seconds" for each of them, although it requests each file once.

### `css` and `markup`

A page that puts `html` into the element of the map needs neither. They are the two parts of `html`, for a page that
writes its styles into the head or into a style sheet: put `css` there, and `markup` into the element.

`css` has these rules, each only when the first view has it:

| Rule | When |
|---|---|
| The dark scheme of the picture | With `colorScheme: 'auto'`, when the two schemes differ. |
| The style sheet of the controls | With `controls`. |
| The position and size of the picture and of the credits | With a `nonce`. Without one, they are `style` attributes of `markup`. |

- The rules belong to one render. They change when the style, the view, the size or the controls change.
- The map removes `markup` when it takes over. It does not remove rules that the page wrote somewhere else, and they
  select nothing after that.
- A `<style>` element that the page writes for `css` needs the nonce of the page under a Content Security Policy.

## `firstViewOptions`

```ts
firstViewOptions(
  description: MapDescription,
  options?: DescriptionRenderOptions,
): FirstViewOptions
```

Turns a description (`MapDescription`) into the options of [`renderFirstView`](#renderfirstview), so that a page
passes its description once: `renderFirstView(firstViewOptions(description))`. The function reads the same fields as
[`renderElement`](#renderelement) and the Vue component do:

- the view: `initialView` and `view`, with the `bounds` of `initialView` when `view` is not set, and `padding`,
  `renderWorldCopies`, `maxBounds` and `centerElevation`;
- the content: `style`, `images`, `sources`, `layers`, `terrain`, `sprite`, `data`, `fontFamily`, `fonts`, `colorScheme`, `darkModeSelector` and
  `globalState`;
- the first view: `controls`, `locale`, `nonce`, `minZoom`, `maxZoom`, `maxPitch`, `projection` and `attribution`.

A field that is `null` counts as not set. Without a view, the center is `[0, 0]` and the zoom is `0`. The result is
a plain object, so `{...firstViewOptions(description), timeout: 3000}` changes an option. The function does not
render and does not check the style.

| Name | Type | Default | Description |
|---|---|---|---|
| `description` **required** | `MapDescription` | | The description of the map, as for `createMap`. |
| `options` | `DescriptionRenderOptions` | | The options that the description does not give. See the next table. |

`DescriptionRenderOptions` contains the options of [`RenderOptions`](#renderoptions) that the description does not give
(`timeout`, `overrides`, `label` and the others), and these:

| Name | Type | Default | Description |
|---|---|---|---|
| `width`, `height` | `number` | `800`, `500` | The size in CSS pixels that the element has on most screens. |
| `attribution` | `string \| string[]` | the attribution of the sources | The credits as HTML. `attribution: false` of the description still shows none. |
| `terrain` | `object \| null` | `terrain` of the description | The 3D terrain of the first view, as `terrain` of [`renderFirstView`](#renderfirstview). `null` renders the first view flat, while the map keeps the terrain of the description. |
| `controlsOnly` | `boolean` | `false` | Whether the first view has only the controls and the attribution, with no picture of the view. Without `controls`, it has the attribution only. See [Without the picture](#without-the-picture). |

## `renderElement`

```ts
renderElement(
  description: MapDescription,
  options?: ElementRenderOptions,
): Promise<string>
```

Returns the markup of the element `<map-jr>` of `@map-jr/map-jr-gl/element`, with the first view inside it.

| Name | Type | Default | Description |
|---|---|---|---|
| `description` **required** | [`MapDescription`](description.md) | | The description of the map. |
| `options` **required** | [`ElementRenderOptions`](#elementrenderoptions) | | The size of the render, the attributes of the element, and the other options of the render. |

The element has an attribute for each field of the description that has one. The page sets each other field, such
as `layers`, `data` or a style object, as a property of the element, with the same value. The render uses `style`,
the view of `view` or `initialView`, `sources`, `layers`, `terrain`, `sprite`, `data`, `images`, `fontFamily`, `fonts`,
`colorScheme`, `darkModeSelector`, `globalState`, `controls`, `locale`, `nonce`, `minZoom`, `maxZoom`, `maxPitch`, `projection`, `attribution`, `padding`,
`renderWorldCopies`, `maxBounds` and `centerElevation` of the description. The controls of the description are drawn in
the first view (see [`renderFirstView`](#renderfirstview)).

The element has no attribute for `bounds`. When `initialView` has `bounds` and the description has no `view`, the
element gets the attributes `center` and `zoom` of the view that fits `bounds` and `fitPadding` into the part of `width` by
`height` that `padding` leaves free, up to `fitMaxZoom` or else `maxZoom`, so the map starts at the view of the first view. A property `initialView` that the page sets on the element
overrides these attributes (see [the element](element.md#mapjrelement)).

**Returns** a promise of the markup as a string. When the render fails, the promise resolves to the element without
the first view, and the console of the server has the error.

**Errors.** The promise rejects when a name of `attributes` is not the name of an attribute, or starts with `on`.

### `ElementRenderOptions`

<!-- ref:ElementRenderOptions:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `width` | `number` | `800` | The width in CSS pixels that the element has on most screens. |
| `height` | `number` | `500` | The height in CSS pixels that the element has on most screens. |
| `attribution` | `string \| string[]` | | The credits to show, when the server must not take them from the sources of the style. |
| `controlsOnly` | `boolean` | `false` | Whether the first view has only the controls and the attribution, with no picture, as `controlsOnly` of `renderFirstView`. |
| `terrain` | `object \| null` | | 3D terrain of the first view, as `terrain` of `renderFirstView`. |
| `attributes` | `Record<string, string>` | | More attributes of the element, by name, for example `{id: 'map', class: 'map', style: 'height:400px'}`. |
<!-- ref:ElementRenderOptions:end -->

`ElementRenderOptions` also accepts `overrides`, [`firstView`](#firstview), `layerFilter`, `tileZoomOffset`, `precision`, `inlineImages`, `highDensity`,
`label`, `resolveImage`, `fetch`, `decodeImage` and the [limits for requests](#limits-for-requests) of
`RenderOptions`. The element always has the style `display:block;position:relative;overflow:hidden`, and the text of
`attributes.style` follows it.

An entry of `attributes` whose name the element already has, compared without letter case, is left out with a
warning: the attribute that the description writes (such as `zoom` or `nonce`) keeps its value. Without `label`, the
`aria-label` of the first view is `Map.Title` of the `locale` of the description, and `'Map'` when the locale has none,
as in the map in the browser.

## `renderToImage`

```ts
renderToImage(options: ImageOptions): Promise<ImageResult>
```

Draws the view as a JPEG, WebP or PNG image with `rasteriser`. It always embeds raster tiles and the icon sheet,
because the rasterizer cannot load linked images, so `ImageOptions` has no `inlineImages`. The default of
`highDensity` is `true` when `pixelRatio` is more than 1, and a value that you pass overrides it.

| Name | Type | Default | Description |
|---|---|---|---|
| `options` **required** | [`ImageOptions`](#imageoptions) | | The options of `renderToSVG`, the rasterizer and the format. |

The size of the image in pixels is `width` and `height` times `pixelRatio`, each rounded to a whole number and at least 1. A `width` of
`333` at `pixelRatio: 1.5` gives an image of 500 pixels. `quality` is rounded to a whole number too.

**Returns** a promise of [`ImageResult`](#imageresult). The promise rejects in the cases of
[`renderToSVG`](#rendertosvg), when `quality` is not a number from 0 to 100, and when the rasterizer throws.

### `ImageOptions`

`ImageOptions` has every option of [`RenderOptions`](#renderoptions), and these:

<!-- ref:ImageOptions:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `rasteriser` **required** | `Rasteriser` | | The renderer that converts the SVG to an image. |
| `format` | `'jpeg' \| 'webp' \| 'png'` | `'jpeg'` | The format of the image. |
| `quality` | `number` | `75` | The quality of a `'jpeg'` or `'webp'` image, as the rasterizer reads it: a number from 0 to 100 (E4261), rounded to a whole number. |
| `pixelRatio` | `number` | `1` | The number of image pixels for one CSS pixel. |
| `projection` | `{type?: unknown} \| null` | | The projection of the description, which takes the place of the projection of the style, as in `renderFirstView`. |
<!-- ref:ImageOptions:end -->

The image has no accessible name, so `label` has no effect.

### Images on Cloudflare Workers

Use the WebAssembly build of Takumi, `@takumi-rs/wasm`, and start it once for each instance of the Worker. Use the
format `'jpeg'` or `'png'`, because this build writes only large, lossless WebP images.

```js
import {renderToImage} from '@map-jr/map-jr-gl/server';
import init, {Renderer} from '@takumi-rs/wasm';
import wasm from '@takumi-rs/wasm/takumi_wasm_bg.wasm';

let rasteriser;

export default {
  async fetch() {
    if (!rasteriser) {
      await init({module_or_path: wasm});
      rasteriser = new Renderer();
    }
    const {image, contentType} = await renderToImage({
      style: 'https://styles.map-jr.org/1/elevation-zero.json',
      center: [-74.0065, 40.7085],
      zoom: 14.3,
      width: 800,
      height: 500,
      rasteriser,
      format: 'jpeg',
    });
    return new Response(image, {headers: {'content-type': contentType}});
  },
};
```

### Memory of a server that creates images

A Node.js server that creates many images can use 400 MB of memory. On Linux, set the environment variable
`MALLOC_ARENA_MAX=2` to use less, and limit how many renders run in parallel.

### `ImageResult`

<!-- ref:ImageResult:start -->
| Name | Type | Description |
|---|---|---|
| `image` | `Uint8Array` | The bytes of the image, in the format of `format`. |
| `contentType` | `string` | The media type of the image, for example `image/jpeg`, for the `Content-Type` header. |
| `tiles` | `string[]` | The URLs of the tiles that the render used, as in `RenderResult`. |
| `attribution` | `string[]` | The credits of the sources that a visible layer uses at the zoom of the view, as HTML, as in `RenderResult`. |
<!-- ref:ImageResult:end -->

## `decodePNG` and `decodeWebPLossless`

```ts
decodePNG(
  bytes: Uint8Array,
): Promise<{width: number; height: number; data: Uint8Array}>
decodeWebPLossless(bytes: Uint8Array): {
  width: number;
  height: number;
  data: Uint8Array;
}
```

```ts
// Pixels is {width, height, data}
type ImageDecoder = (bytes: Uint8Array) => Pixels | Promise<Pixels>;
```

The decoders that the render uses when `decodeImage` is not set. `bytes` is the file of an image, and `data` of the
result has its RGBA bytes. Call one of them from your own `decodeImage` to keep these formats and add another one.

Each decoder fails on an image whose header gives more than 8192 pixels a side or 16 777 216 pixels in all.
`decodePNG` also fails on an image whose data is shorter than its header needs.

## The `ssr` prop of `<MapJr>`

The Vue component of `@map-jr/map-jr-gl/vue` renders the first view on the server when it has the prop `ssr`. The
value `true` renders with the defaults below. An object sets these options. When the render fails, the component renders the element without
the first view, writes the error to the console of the server, and emits it as `error` when it has a listener for `error`.

<!-- ref:MapJrSSROptions:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `terrain` | `object \| null` | | 3D terrain of the first view, as `terrain` of `renderFirstView`. |
| `controlsOnly` | `boolean` | `false` | Whether the first view has only the controls and the attribution, with their style sheet, and no picture, as `controlsOnly` of `renderFirstView`. |
| `width` | `number` | `800` | The width in CSS pixels that the map has on most screens. |
| `height` | `number` | `500` | The height in CSS pixels that the map has on most screens. |
| `overrides` | `false \| Record<string, `[`FirstViewOverrides`](#overrides)`>` | | Changes for the server render, for each id of a style layer, as `overrides` of `renderToSVG`. |
| `attribution` | `string \| string[]` | the attribution of the sources | The attribution to show, as HTML. |
| `timeout` | `number` | `30000` | The time in milliseconds that all requests of the render can take together, as `timeout` of `renderToSVG`. |
| `requestTimeout` | `number` | `10000` | The time in milliseconds that one request can take, as `requestTimeout` of `renderToSVG`. |
| `maxBytes` | `number` | `0` | The largest body of one response in bytes, after decompression, as `maxBytes` of `renderToSVG`. |
| `allowHosts` | `string[]` | | The host names that the render can request, as `allowHosts` of `renderToSVG`. |
| `tileZoomOffset` | `number` | `0` | The number of zoom levels below the zoom of the render at which the server loads vector tiles, as `tileZoomOffset` of `renderToSVG`. |
| `precision` | `number` | `1` | The step in pixels to which the points of fills and lines are rounded, as `precision` of `renderFirstView`. |
| `label` | `string` | `Map.Title` of the prop `locale`, else `'Map'` | The `aria-label` of the SVG, as `label` of `renderToSVG`. |
| `fetch` | `typeof fetch` | `globalThis.fetch` | The function that the render uses for its requests, as `fetch` of `renderToSVG`. |
| `maxTiles` | `number` | `1000` | The most tiles that the view can need from one source, as `maxTiles` of `renderToSVG`. |
| `inlineImages` | `boolean` | `false` | Whether raster tiles and the images of `image` sources are embedded as data URIs, as `inlineImages` of `renderFirstView`. |
| `decodeImage` | `ImageDecoder` | | A function that decodes images of another format than PNG and lossless WebP, such as lossy WebP, as `decodeImage` of `renderToSVG`. |
| `resolveImage` | `(name: string) => {svg: string; width: number; height: number} \| undefined` | | A function that returns an SVG icon for an image name that the sprite does not have, as `resolveImage` of `renderToSVG`. |
| `layerFilter` | `(layerId: string) => boolean` | | A function that returns `false` for the ids of style layers to leave out of the render, as `layerFilter` of `renderToSVG`. |
| `highDensity` | `boolean` | `false` | Whether the render uses the high-density (@2x) icon sheet and requests raster tiles at @2x, as `highDensity` of `renderToSVG`. |
<!-- ref:MapJrSSROptions:end -->

The prop `:attribution="false"` overrides `attribution` and shows none.

With `ssr: {terrain: null}`, the first view is flat, and the map keeps the 3D terrain of the prop `terrain`. A flat
first view loads no elevation tiles, so the server answers sooner and sends a smaller page.

The value `'controls'` renders only the controls and the attribution, with their style sheet, and no picture. It is
short for `{controlsOnly: true}` (see [Without the picture](#without-the-picture)). Another string writes a warning on the
server, and the component renders no first view.

The render uses the props `map-style`, `initial-view`, `view`, `sources`, `layers`, `terrain`, `sprite`, `data`,
`images`, `font-family`, `color-scheme`, `dark-mode-selector`, `global-state`, `controls`, `locale`, `nonce`, `min-zoom`, `max-zoom`, `max-pitch`,
`projection`, `attribution`, `padding`, `render-world-copies`, `max-bounds` and `center-elevation`, including `fitPadding` and
`fitMaxZoom` of `initial-view`.

The React component of `@map-jr/map-jr-gl/react` has the prop `firstView`: `html` of the result of `renderFirstView`. The
component reads it in its first render only.
