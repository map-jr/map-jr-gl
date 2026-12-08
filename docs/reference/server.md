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

A limit of
[Limits for requests](#limits-for-requests) rejects with its own code (`E20025`, `E3204`, `E30025`, `E40025`, `E60025`)
for every kind of request, except an elevation tile of 3D terrain and the ancestor of a raster tile.

| Request | 404 | 204 | Another status that is not successful | Network failure | A limit |
|---|---|---|---|---|---|
| The style, a TileJSON file, the data of a GeoJSON source | Rejects. | Rejects. | Rejects. | Rejects. | Rejects. |
| A PMTiles archive | Rejects. | Rejects. | Rejects. | Rejects. | Rejects. |
| A vector tile | An empty tile. | An empty tile. | Rejects. | Rejects. | Rejects. |
| A raster tile, with `inlineImages` | An empty tile, drawn as the part of an ancestor. | An empty tile, drawn as the part of an ancestor. | Rejects. | Rejects. | Rejects. |
| The ancestor of a missing raster tile | The hole stays, without a warning. | The hole stays, without a warning. | The hole stays, without a warning. | The hole stays, without a warning. | The hole stays, without a warning. |
| An elevation tile of a `hillshade` layer (see [Hillshade](#hillshade)) | An empty tile, drawn as the part of an ancestor. | An empty tile, drawn as the part of an ancestor. | Rejects. | Rejects. | Rejects. |
| An elevation tile of 3D terrain | The level above, else sea level. | The level above, else sea level. | The level above, else sea level, with the warning E3212. | The level above, else sea level, with the warning E3212. | The level above, else sea level, with the warning E3212. |
| The sprite JSON file, and with `inlineImages` the sprite image | Rejects. | Rejects. | Rejects. | Rejects. | Rejects. |
| An image of [`images`](#images) or of `metadata["map-jr:images"]` | Left out, with the warning E1300. | Left out, with the warning E1300. | Left out, with the warning E1300. | Rejects. | Rejects. |
| With `inlineImages`, the image of an `image` source | Left out, with the warning E3203. | Left out, with the warning E3203. | Rejects. | Rejects. | Rejects. |
| A glyph file of `glyphs` (see [Web fonts](#web-fonts)) | Estimated widths, with the warning E3689. | Estimated widths, with the warning E3689. | Estimated widths, with the warning E3689. | Estimated widths, with the warning E3689. | Estimated widths, with the warning E3689. |

The reasons for the differences are these:

- A tile server answers 404 or 204 for a tile that has no data, so such a tile is empty, as in the map. A tile that a
  PMTiles archive does not have is empty too.
- The render cannot draw the view as the style describes it without the style, a source or the sprite.
- An image of `images` is one icon, and the map loads it in the browser. An image source that the server does not
  have is left out, so that one missing picture does not stop the first view.
- A glyph file changes the widths of the labels and the height of their CJK characters. The server estimates the widths
  of its characters.
- Where an elevation tile fails, the ground takes its heights from the tile of the level above that loads, down to the
  `minzoom` of the source, and else it is at sea level, as in the map (see [3D terrain](#3d-terrain)).

A missing raster tile is drawn as the part of its nearest ancestor tile that loads, as the map does, down to the
`minzoom` of the source. The requests for ancestors count against `maxTiles`.

Without `inlineImages`, the server does not request a raster tile from a tile URL: the SVG links it. A linked tile that fails to load in the browser leaves a
hole in the first view until the map draws, and the render gives no warning. The map draws the part of an ancestor
tile there. Set `inlineImages: true`, or serve the tiles from a PMTiles archive, to get the same fallback in the first
view.

A `raster` layer whose tiles have alpha, in a turned or tilted view, on 3D terrain and on the globe, is drawn as one image of the
view that the server makes from the pixels of its tiles, so that the tiles meet without a dark line where they overlap.

The server does not request a tile that the SVG links (without `inlineImages`), so it cannot know whether the tile has alpha. In a
view without bearing and pitch, the tiles of such a layer meet edge to edge on whole pixels and add their colors with
`mix-blend-mode: plus-lighter`, so that no dark line shows where they meet. In a turned or tilted view, on 3D terrain and on the
globe, linked tiles with alpha keep a dark line where they overlap: set `inlineImages: true` for such a layer.

A tile that the built-in decoder cannot read, such as a palette PNG with `tRNS` or a lossy WebP, is drawn as a tile with alpha, but it
keeps dark lines where tiles overlap in a turned or tilted view, on 3D terrain and on the globe, even with `inlineImages: true`.
A `decodeImage` function that reads the tile removes the lines. The built-in decoder
reads 8-bit RGB(A) PNG and lossless WebP. Pass a `decodeImage` function to read the other formats.

The promise also rejects in these cases:

- A [limit for requests](#limits-for-requests) is reached, or the value of a limit is not valid.
- A key of `data` is the id of a source that is not a GeoJSON source.
- `tileZoomOffset` is not a whole number.
- `precision` is not a number from 0.01 to 10 (E3668).
- `width` or `height` is not a finite number greater than 0, for example a string, `NaN`, `0` or a negative number.
  The message names the option.
- The options have no `bounds` and lack `center`, `zoom` or both. This happens in JavaScript, or when TypeScript does
  not check the options.
- `center` has a longitude or a latitude that is not a finite number, `zoom`, `bearing` or `roll` is not a finite number,
  or `bounds` has a value that is not a finite number ([E3557](messages.md#e3557)). The message names the option.

A field of the options that the function does not read, such as `overlay` or a misspelled `allowHost`, has no effect. Each render function
warns once for each such field with [E3303](messages.md#e3303), and names the documented option for a near miss.
[E13303](messages.md#e13303) is the warning for `overlay`, markers, popups and controls, which the map adds in the browser.

Without `inlineImages`, the render does not load raster tiles or the images of `image` sources, except the raster
tiles of a PMTiles archive. The SVG links to them, and the browser of the visitor draws nothing for a link that
fails. The library gives no warning for such a link.

## `RenderOptions`

`RenderOptions` has the members in the table and a view, the type `RenderView`: either `center` and `zoom`, or
`bounds`. `bounds` overrides `center` and `zoom`, so options with `bounds` can leave them out. In TypeScript, options
without `bounds` and without both `center` and `zoom` do not compile, and at run time the render rejects with an
error that names what is missing.

The types `RenderOptionsBase`, `FirstViewOptionsBase` and `ImageOptionsBase` have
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
| `roll` | `number` | `0` | The roll of the view in degrees: the turn of the camera about its line of sight. |
| [`bounds`](#bounds-padding-and-viewpadding) | `LngLatBoundsInput` | | A box `[west, south, east, north]` to fit into the view. |
| [`padding`](#bounds-padding-and-viewpadding) | `PaddingInput` | `0` | Space in CSS pixels around `bounds` for the fit: one number, or `{top, right, bottom, left}`. |
| `fitMaxZoom` | `number \| null` | `maxZoom` of `renderFirstView`, else 22 | The highest zoom of the fit to `bounds`, as `initialView.fitMaxZoom` of the description. |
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
| `highDensity` | `boolean` | false in `renderToSVG`; in `renderToImage`, true when `pixelRatio` is above 1 | Whether the render uses the high-density (@2x) icon sheet and requests raster tiles at @2x. |
| `resolveImage` | `(name: string) => {svg: string; width: number; height: number} \| undefined` | | A function that returns an SVG icon for an image name that the sprite does not have, or `undefined` for a name that it does not handle. |
| [`overrides`](#overrides) | `false \| Record<string, `[`SSROverrides`](#overrides)`>` | | Changes for the server render, for each id of a style layer: the same values as `map-jr:ssr` in the metadata of a layer, for example `{building: {hidden: true}, 'road-minor': {minzoom: 15}}`. |
| `sources` | `Record<string, object>` | | Sources to add to the style, by id, as `sources` in the description of a map (`MapDescription`). |
| `layers` | `({id: string; before?: string} & Record<string, unknown>)[]` | | Layers to add to the layers of the style, as `layers` in the description of a map (`MapDescription`). |
| `sprite` | [`SpriteInput`](description.md#spriteinput)`[]` | | Sprites to add to the sprite of the style, as `sprite` in the description of a map (`MapDescription`): `[{id: 'pins', url: 'https://example.com/sprites/pins'}]`. |
| `terrain` | `object \| null` | | 3D terrain, as `terrain` in the description of a map (`MapDescription`). |
| `data` | `Record<string, unknown>` | | GeoJSON data for GeoJSON sources of the style, by the id of the source, as `data` in the description of a map. |
| [`fetch`](#fetch) | `typeof fetch` | `globalThis.fetch` | The function that the render uses for its requests. |
| `timeout` | `number` | `30000` | The time in milliseconds that all requests of one render can take together. |
| `requestTimeout` | `number` | `10000` | The time in milliseconds that one request can take, with its redirects and its body. |
| `maxBytes` | `number` | `0` | The largest body of one response in bytes, after decompression. |
| `maxTiles` | `number` | `1000` | The most tiles that the view can need from one source. |
| `allowHosts` | `string[]` | | The host names that the render can request, for example `['tiles.openfreemap.org']`, compared with the host of the URL without the port. |
| `decodeImage` | `ImageDecoder` | | A function that decodes images of another format than PNG and lossless WebP, such as lossy WebP. |
| [`tileZoomOffset`](#tilezoomoffset) | `number` | `0` | The number of zoom levels below the zoom of the render at which the server loads vector tiles, as a whole number. |
| `precision` | `number` | 1 in `renderFirstView` and `renderElement`; in `renderToSVG` and `renderToImage` 0.25, and 0.5 in a view with pitch, on 3D terrain and on the globe | The step in pixels of the render to which the points of fills and lines are rounded, from 0.01 to 10. |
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

A `center` with a longitude beyond a million degrees in either direction is wrapped into -180 to 180, which is the same place. The map wraps it in the same way. A longitude within that range is kept as it is given.

### `bounds`, `padding` and `viewPadding`

With `bounds`, the renderer fits the box into the view and uses neither `center` nor `zoom`, so the options can leave
them out. `padding` is the space in CSS pixels that the box keeps from each side. The fit zooms in up to `fitMaxZoom`,
else up to `maxZoom` of `renderFirstView`, else up to 22, as the map fits `initialView.bounds` up to `fitMaxZoom` or
else `maxZoom` of the description. Pass the same values as the description, so that the first view and the map agree.

The option `padding` of the render is `initialView.fitPadding` of the description, and it applies only to the fit. The
field `padding` of the description is the option `viewPadding`: it moves the center of the view, and the box fits into
the part that it leaves free.

A value of `viewPadding`, `renderWorldCopies`, `maxBounds` or `centerElevation` that has the wrong type or range gives
the warning [E3184](messages.md#e3184), and the render leaves that option out. `viewPadding` takes numbers of 0 or more,
and `centerElevation` takes -11000 to 100000 meters.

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
- The URL of an image whose answer is an SVG (its `content-type` is `image/svg+xml`, or its text starts with `<svg` or
  `<?xml`) is drawn as an SVG document given as text. The size comes from `width` and `height` or from the `viewBox`,
  the slots of a template are filled, and the markup is cleaned.
- The server fetches a URL when the size is missing, with `inlineImages`, or when the path ends in `.svg` or `.svgz`
  (a `data:image/svg` URL included). The request counts against the [limits for requests](#limits-for-requests). An answer of `image/svg+xml` of more
  than 200,000 bytes is not drawn and gets the warning E1300.
- A URL with a size, without `inlineImages`, and whose path does not end in `.svg` or `.svgz` is linked without a
  request. If it answers with an SVG, the browser draws it, and it is not a template.
- Any other image is not drawn, and the sprite image of its name is not drawn either. For a URL that answers with a
  status that is not successful, or an image that does not decode, the server writes the warning E1300. A network
  failure or a [limit for requests](#limits-for-requests) rejects the render, as the table of
  [Errors](#rendertosvg) says.

An image can come from another party, as a style can, and the SVG of the render goes into a page. So the server
writes only the parts of an SVG image that draw, and nothing of it can run script or load a document in the page:

- It keeps the drawing elements: `g`, `svg`, `defs`, `symbol`, `use`, the shapes (`path`, `rect`, `circle`,
  `ellipse`, `line`, `polyline`, `polygon`), `text`, `tspan`, `textPath`, the gradients, `stop`, `clipPath`, `mask`,
  `pattern`, `marker`, `image`, `filter` and the filter primitives other than `feImage`.
- It leaves out every other element with its content: `script`, `style`, `foreignObject`, `a`, `title`, `desc`, the
  animations (`animate`, `set` and the others), `iframe`, `embed`, `object`, any HTML element, and a name that has a
  prefix (`svg:script`) or another case (`SCRIPT`).
- A `style` element in a page styles the whole page, so the server does not write it. It writes each rule of a
  class (`.st0 { fill: #e30613 }`, as Adobe Illustrator exports it) into the `style` attribute of each element of
  that class. It leaves out the other rules (`path { … }`, `@media`), with the warning.
- It keeps the geometry and presentation attributes, `id`, `class` and `style`. It leaves out the event handlers
  (`onload` and the others), `xmlns` and every attribute that it does not know.
- It leaves out an attribute whose value has a `url()` that does not refer to an `#id` of the image, a CSS function
  that loads an image by a string (`image-set()`, `image()`, `src()` and `cross-fade()`), or a CSS escape.
- `href` and `xlink:href` (written as `href`) refer to an `#id`. In `image`, they can also refer to an image by an
  `http:`, `https:`, `data:image/` or relative URL, which the browser of the visitor requests. Any other `href` is left
  out.
- It leaves out comments, CDATA, declarations (`<!DOCTYPE …>` with the entities that it declares) and processing
  instructions. A reference to an entity other than `&amp;`, `&lt;`, `&gt;`, `&quot;`, `&apos;` and a character
  number stays as text. Markup that is not well-formed ends the image at that point, and an element that is not
  closed is closed at the end.

The map in the browser draws an SVG image as an image (`<img>`), where no script runs, so it draws the parts that
the server leaves out, such as an animation (its first frame) or a `foreignObject`. For each image of which the
server leaves out a part, each render writes the warning `E3227` with up to five of those parts. Parts that only an
editor or an assistive technology reads (`title`, `desc`, `metadata`, `role`, `data-*`, `aria-*` and the attributes
of Inkscape) are left out without the warning.

Each id that the server keeps in an SVG image then starts with the id of the image in the output, such as `i0-`, and so
does each reference to it (`url(#…)` and `href`). So two images that use the same id each keep their own gradient,
clip path or filter, and a reference to an id that the server left out finds no element, not an element of another
image.

### Web fonts

The labels name their font family in the SVG (`font-family`). The server loads no font file. It measures each label with the
widths of the glyph files of the style (`glyphs`), which the map draws with, and with an estimate of the widths where it has no
glyph file. The fonts come from `font-faces` of the style and from `fonts` of the options, as in the map.

The server moves each character of a glyph file that stands upright in a vertical label (CJK characters and Hangul,
punctuation included) up or down by the height at which the font of that file places its kana and ideographs, as the map
draws it. This holds in a vertical label (`text-writing-mode`), in a horizontal line of a point label, and in a label along a
line (`symbol-placement` of `line` or `line-center`), where each character moves across the line in its own direction.

| Entry | What it does with a web font |
|---|---|
| `renderFirstView`, `renderElement` and the `ssr` prop | Writes an `@font-face` rule for each font into the `<style>` element of the first view, so that the browser loads the file before the map takes over. |
| `renderToSVG` | Writes no `@font-face`. A standalone SVG shows the labels in the fonts of the page that shows it, or in the fallback font of `fontFamily`. |
| `renderToImage` | Draws the labels in the fonts that the renderer has. Register a font file with `renderer.registerFont(bytes)` of Takumi. |

For a style with `glyphs`, each render requests the glyph files of the text of the view with `fetch`, within its own
`allowHosts`, `timeout` and `requestTimeout`. It requests at most 32 glyph files in one render, and the labels of the
other files of that render have estimated widths, with the warning E3689.

The server reads at most 1 MB of each glyph file after decompression, or `maxBytes` when that is smaller. It aborts the
request of a larger file at that limit. It also aborts a request whose `Content-Length` header is above the limit,
before it reads the body.

The library keeps no glyph files between renders, so each render requests the files that it needs. To keep them, pass a
`fetch` that caches them: see [Cache the glyph files](#cache-the-glyph-files).

A glyph file that fails leaves the estimate below for its characters. Besides a request that fails, a glyph file fails
when it is empty, cut short or not a glyph file, or when a glyph has an advance above 255. A character that has no
glyph in its file also has the estimated width, with no warning.

The server writes one warning E3689 for each host of failed glyph files. It warns for the first 100 hosts in the
process, and then writes no more E3689 warnings.

The server takes the width of each character from the first row of this table that it matches:

| Characters | Width |
|---|---|
| A character of a glyph file that loaded, in a line with no character of Hebrew, Arabic, Thai, Lao, Tibetan, Myanmar, Khmer or a script of India | The advance in the glyph file, as in the map |
| Letters, digits and signs of ASCII, and accented Latin letters, with no glyph file, when the first name of `text-font` has the family `system-ui` (such as `system-ui Bold`) | About the mean width of the character in San Francisco, Segoe UI and Roboto at weight 400 and 24 px; 3% more for weight 500 and 600, and 5% more for weight 700 or more |
| Letters, digits and signs of ASCII, and accented Latin letters, with no glyph file, in any other font | The width of the character in Open Sans at weight 400, also for weight 600; 0.04 em more for weight 700 or more |
| Combining accents of Latin, vowel marks of Arabic, and bidi controls (U+200B to U+200F, U+202A to U+202E, U+2066 to U+2069) | 0 em |
| Ideographs, kana, Hangul, fullwidth forms, and the vertical forms of CJK punctuation | 1 em |
| Arabic letters that join only the letter before them (alef, dal, reh, waw and their forms, teh marbuta) or none (hamza) | 0.3 em |
| Other scripts, including the other Arabic letters | 0.54 em |

A line with a letter of Hebrew, Arabic, Syriac, Thaana, the scripts of India, Thai, Lao, Tibetan, Myanmar or Khmer takes
the estimate for each of its characters, because the map draws such a line with a font of the system.

The first view of `renderFirstView`, `renderElement` and the `ssr` prop draws the labels in a font of the page, which
is wider or narrower than the glyph files. So each straight line of two or more characters whose widths all come from
glyph files has the SVG attribute `textLength`, with the width that the map draws, letter spacing included. The
browser changes the space between the characters of the line to reach that width, and the label keeps its width when the
map takes over.

When the font of the page is narrower than the glyph files, the browser spreads the characters. When it is much wider,
the browser moves the characters closer, and they can overlap. For example, a label "Philadelphia" at 18 px with the
glyph files of Open Sans Semibold, drawn in Courier New, has characters that overlap by up to 2.6 px.

These lines keep the width of the font of the page:

- a label along a line, and a column of vertical text;
- a line with an image, a line of one character, and a line with a character that has no glyph file.

`renderToSVG` and `renderToImage` write no `textLength`.

A label in a font of other widths is drawn wider or narrower than the server computed, and so are the `icon-text-fit`
boxes around it.

The map measures and draws each label at 24 px and scales it to its size, and the first view does the same: each
`<text>` has `font-size="24"` and a `transform` that scales it to the size of the label, and the labels have
`text-rendering="geometricPrecision"`, without which Safari takes the widths of the size on the screen. A font whose
width changes with the size, such as San Francisco (the font of `system-ui` on macOS), therefore has the same width in
the first view as in the map.

`renderToSVG` and `renderToImage` draw each label at its size. On macOS a label of San Francisco at 12 px is about 9%
wider in their SVG than in the map.

A relative URL in `fonts` is left out: write an absolute URL. The first view keeps `http:`, `https:` and `data:` URLs only, and an `http:` or `https:` URL only when its host is in `allowHosts`
(the server does not load the font). It writes at most 64 rules, leaves out the other fonts and warns once (E3206).

### `overrides`

A style sets changes for the server render in the `metadata` of a layer, under the key `map-jr:ssr`. MapLibre GL JS
ignores this key.

```json
{
  "id": "building",
  "type": "fill",
  "source": "openmaptiles",
  "source-layer": "building",
  "metadata": {"map-jr:ssr": {"hidden": true}}
}
```

`overrides` sets the same changes by the id of the layer, for a style that you do not write yourself. A key of
`overrides` overrides the same key of `map-jr:ssr`, and the other keys of `map-jr:ssr` still apply.
`overrides: false` ignores every `map-jr:ssr` of the style, the one at the root of the style
([Defaults of the style](#defaults-of-the-style)) included.

<!-- ref:SSROverrides:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `hidden` | `boolean` | | Leave the layer out of server output. |
| `filter` | `unknown` | | An extra filter that features must also pass, e.g. to keep only major roads. |
| `minzoom` | `number` | | Replaces the `minzoom` of the layer in server output. |
| `maxzoom` | `number` | | Replaces the `maxzoom` of the layer in server output. |
| `paint` | `Record<string, unknown>` | | Paint properties for server output; each replaces the property of the same name of the layer, and the others stay. |
| `layout` | `Record<string, unknown>` | | Layout properties for server output; each replaces the property of the same name of the layer, and the others stay. |
| `simplify` | `number` | | How much of fills and lines to drop, in pixels (default 0.6; in `renderFirstView` 3 for fills, 2 for lines), or the size of a shaded pixel of a `hillshade` layer (default 1; 3 in `renderFirstView`). |
| `minSize` | `number` | | Drop features smaller than this many pixels (default 0.8; in `renderFirstView` 8 for fill and fill-extrusion layers). |
| [`precision`](#precision) | `number` | | The step in pixels to which the points of the fills and lines of the layer are rounded, from 0.01 to 10, as `precision` of the render. |
<!-- ref:SSROverrides:end -->

In `filter`, `["zoom"]` is the zoom of the render rounded down to a whole number. At zoom 13.5,
`["step", ["zoom"], false, 13, true]` passes and `[">=", ["zoom"], 13.5]` does not.

`simplify` drops the vertices of each ring of a fill and of each line by the method of Visvalingam-Whyatt. A vertex
goes when the triangle that it makes with its two neighbors has an area under (`simplify` / 2)² square pixels, and the
smallest triangle goes first. A spike or a zigzag is a thin triangle, so it goes before a corner of the outline.

The first and the last point of each ring and line stay. With a `simplify` of 0 or less, only a vertex that rounds to
the same point of the grid of [`precision`](#precision) as the one before it goes.

Before `minSize` and `simplify`, the lines of one tile and one layer that have the same paint and share an end point
are joined into one line, and a line is reversed where that makes the ends meet. Where more than two lines meet, the
line goes on along the one that turns least. `minSize` then tests each joined line, so the short pieces of a long road
stay.

Lines are joined in a view without pitch and in a first view (`renderFirstView`, `renderElement` and the `ssr` prop),
also with pitch. Some lines are not joined:

- `renderToSVG` and `renderToImage` with `pitch` draw each line in pieces of their own width, and they join no lines.
- A line with `line-dasharray`, `line-offset` or `line-gradient` is not joined, because the map starts the dashes, the
  offset and the gradient again for each line.
- A line of round caps and round joins is joined at a turn of up to 90°. A sharper turn is not joined, so two equal
  lines, or a line that goes back along another, stay two lines.
- With another `line-cap` or `line-join`, two lines are joined only where the outline of the join is at most half a
  pixel from that of the two caps that the map draws, so at a slight turn. With butt caps and a width of 4 pixels, that
  is a turn of up to 14°. Where the width depends on the feature, the turn is that of a width of 16 pixels (3.6° with
  butt caps).
- The line layers of one source, source layer, `filter` and [`precision`](#precision) are joined as the strictest of
  them allows, so that a casing and the line above it keep one shared path. When one of them is dashed, none of them is joined. Only the
  layers that the render draws count: a layer with `visibility: "none"`, one outside its `minzoom` and `maxzoom`, and
  one that `overrides` hides do not.
- At a point where more than eight lines end, no line is joined.
- Lines of two tiles are not joined. A road that crosses the edge of a tile is two lines there, and a `minSize` of more
  than a few pixels can leave out a short piece at the edge of a tile.

### Defaults of the style

`metadata["map-jr:ssr"]` at the root of the style sets defaults of the server render for all layers of the style.
MapLibre GL JS and the map in the browser ignore it.

```json
{
  "version": 8,
  "metadata": {"map-jr:ssr": {"precision": 2, "tileZoomOffset": 1}},
  "sources": {},
  "layers": []
}
```

| Name | Type | Description |
|---|---|---|
| `precision` | `number` | The step in pixels of the points of fills and lines, from 0.01 to 10, for each layer that sets no `precision`. See [`precision`](#precision). |
| `simplify` | `number` | How much of fills and lines to drop, in pixels, for each fill, fill-extrusion and line layer that sets no `simplify`. A `hillshade` layer does not take it. See `simplify` of [`overrides`](#overrides). |
| `minSize` | `number` | The size in pixels under which a feature of a fill, fill-extrusion or line layer is left out, for each layer that sets no `minSize`. See `minSize` of [`overrides`](#overrides). |
| `tileZoomOffset` | `number` | A whole number of 0 or more. The render loads vector tiles that many zoom levels lower. The option of the render comes first. See [`tileZoomOffset`](#tilezoomoffset). |

For each layer and each of `precision`, `simplify` and `minSize`, the render takes the first value that is set, in this
order:

1. The key of the layer in `overrides`.
2. The option `precision` of the render.
3. `map-jr:ssr` in the metadata of the layer.
4. `map-jr:ssr` at the root of the style.
5. The default of the function: see [`precision`](#precision), and `simplify` and `minSize` of [`overrides`](#overrides).

So a page can pass `precision: 2` and keep one layer at 1 pixel with `overrides: {water: {precision: 1}}`. `simplify` and
`minSize` have no option of the render, so for them `overrides` is the only value of the render, and it comes first.

A value of the style that is not a number in the range of its key is ignored with a warning (E13711), and the next
value in the list applies. A negative `tileZoomOffset` is such a value, because it would multiply the tile requests by
four for each step. `overrides: false` ignores the root of the style too.

A key that the render does not read warns E3711, and a `map-jr:ssr` that is not an object warns E23711 and is ignored.
In one render, each key warns once at the root, once in the layers and once in `overrides`, and the render writes at
most 20 of these warnings.

This render of OpenFreeMap Liberty rounds the points of all layers to 2 pixels, and those of the water to half a pixel.
It draws from the tiles of zoom 13:

```js
import {renderToSVG} from '@map-jr/map-jr-gl/server';

const style = await (
  await fetch('https://tiles.openfreemap.org/styles/liberty')
).json();
style.metadata = {
  ...style.metadata,
  'map-jr:ssr': {precision: 2, tileZoomOffset: 1},
};

const {svg} = await renderToSVG({
  style,
  center: [-74.0065, 40.7085],
  zoom: 14.3,
  width: 800,
  height: 500,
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
- A style sets a value of 0 or more in `metadata["map-jr:ssr"]` at its root
  ([Defaults of the style](#defaults-of-the-style)), so it can lower the number of tile requests and cannot raise it.
  The option of the render comes before it.

### `precision`

The points of fills and lines are written as whole numbers on a grid of `precision` pixels of the render, so a point
moves by up to half of `precision` in each direction. A larger step gives shorter numbers. The default depends on the
function:

| Function | Default | The step on the screen |
|---|---|---|
| `renderFirstView`, `renderElement`, the `ssr` prop | `1` | one CSS pixel, when the element has the size of the render |
| `renderToSVG`, `renderToImage` | `0.25` | a quarter of a CSS pixel, when the SVG is shown at its `width` and `height` |
| `renderToSVG`, `renderToImage` with `pitch`, `terrain` or the globe | `0.5` | half a CSS pixel |

The first view also drops vertices by its `simplify` of 2 pixels for lines and 3 for fills, which moves the outline
by more than the step of 1 pixel.

A first view that the page shows larger than the render shows the step larger by the same factor. This happens in an
element that is larger than `width` by `height`, and with `bounds`, where the picture fills the element. Pass the size
that the element has on most screens, or a smaller `precision`, for example `0.5` for an element twice as large.

A view with pitch, 3D terrain and the globe round the points on the screen to the step. As the option of the render,
a value outside 0.01 to 10 makes the render reject (E3668). In a layer, in `overrides` and at the root of the style,
such a value warns (E13711) and is ignored.

A layer sets a step of its own with `precision` in `map-jr:ssr` or in [`overrides`](#overrides), and a style sets the
step of all its layers at its root ([Defaults of the style](#defaults-of-the-style) has the order). The option of the
render overrides both, and a layer in `overrides` overrides the option. Two layers with different steps round the same point to different places, by up to half of
each step:

- A line and its casing can be up to half of the larger step off center, so the casing shows wider on one side.
- Two fills that meet along an edge can leave a gap or overlap there, up to half of the larger step wide.
- The two layers no longer share their paths, so the SVG writes the path data of each, and the line layers of one
  source, source layer and filter join their lines each as its own `line-cap` and `line-join` allow.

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
the order of the style, so that an editor such as Illustrator or Inkscape can tell the layers apart. The group of a
symbol layer has its icons and then its text, so a layer that comes after it in the style is drawn over its labels, as
in the map.

The SVG draws each icon with its `icon-opacity`. It draws an SDF icon of the sprite through an SVG filter, in its
`icon-color` and with the halo of `icon-halo-color`, `icon-halo-width` and `icon-halo-blur`. The filter first blurs the
distance field of the icon by 0.25 px of the image, because without the blur Safari applies the cutoff on the pixels of
the image, and a magnified icon, such as one with `icon-size` 2, has an edge in steps.

The SVG draws the halo of text as a stroke, and with `text-halo-blur` above 0 as a blurred copy of the text under the text.

The SVG shows an icon of the sprite as a part of the PNG of its sheet. With `inlineImages`, the server reads the size of
the sheet from the header of the PNG. Without `inlineImages`, the server does not fetch the PNG, and the `<image>` of the
sheet has no `width` and `height`, so that the browser uses the size of the PNG.

An icon that `icon-text-fit` scales is drawn with `image-rendering: pixelated`, as the map reads single pixels of the
image for it, when all of these are true:

- The view has no pitch, and the icon is not aligned with the map in pitch.
- `icon-size` is the constant 1 and `icon-rotate` is the constant 0.
- The `pixelRatio` of the image is that of the sheet: 2 for a sheet whose name ends in `@2x.png`, else 1.

The sharp drawing applies to an image whose `pixelRatio` matches its sheet. An upright icon of `pixelRatio` 1 is also
cut at whole pixels, which an icon of `pixelRatio` 2 is not. The SVG draws every other icon smoothed, including an SDF icon
and an image that the caller added.

A header that is
shorter than 24 bytes or is not the header of a PNG leaves the size that the icons of the JSON file reach.

The layer id is in `data-layer` and not in
`id`: an `id` must be unique in a document, the SVG already uses `c0`, `p0`, `i0`, `f0` and `sprite` as ids, and two SVGs on
one page share one set of ids. To show two maps on one page, use `renderFirstView`, whose ids differ between maps, or
show each SVG of `renderToSVG` in an `<img>` or as a file of its own.

## What the server renderer does not draw

The server renderer leaves out the things in the table. `renderToSVG`, `renderFirstView`, `renderElement` and
`renderToImage` draw the other layers. A map of `@map-jr/map-jr-gl` or of `@map-jr/map-jr-gl/maplibre-compat` draws
everything when it takes over in the browser.

| Not drawn | What the render shows |
|---|---|
| `color-relief` and `heatmap` layers | Nothing for that layer. |
| `circle-blur` above 0 | The circles with hard edges. The render writes one warning (`E3192`) for each layer that has it. |
| The projections `equal-earth`, `equirectangular` and those of `addProjection`, below the zoom where the map turns them into Mercator | The view in Mercator. The projection `identity` is drawn as the map draws it, and the globe as [The globe](#the-globe) says. |
| `raster` layers on `video` and `canvas` sources | Nothing for that layer. |
| `raster` layers on an `image` source whose `coordinates` are not a parallelogram in Mercator | Nothing for that layer. The render draws an `image` source when its third corner is within a pixel of where the map of the first, second and fourth corners puts it, at the zoom of the view. |
| `raster` layers on a PMTiles archive (`url: "pmtiles://…"`), in `renderFirstView` and `renderElement` without `inlineImages` | Nothing for that layer, and the render reads only the header of the archive. `renderToSVG` and `renderToImage` embed the tiles. |
| `fill-extrusion` layers with a height above 0 | The flat footprint, without walls and a roof. The first render with such a layer writes one warning (`E3194`) for the process. |
| `line-pattern` | Nothing for that layer. |
| Images that a page adds with `map.addImage` of `@map-jr/map-jr-gl/maplibre-compat` | Nothing. Pass them as [`images`](#images), or return them from `resolveImage`. |
| Images of `images` that are not SVG documents | Nothing for that image. |

The render applies `fill-translate`, `line-translate` and `circle-translate`, with their `-anchor` (`map` turns the offset with the
bearing, `viewport` does not), as a move in pixels of the screen. A `fill` or `line` tile moves with its clip, so the tiles stay joined.

The render applies `fill-layer-opacity` and `line-layer-opacity` of `fill` and `line` layers as `opacity`, and the `fill-layer-blend`,
`line-layer-blend` and `raster-layer-blend` of their layers as `mix-blend-mode`, on the `<g data-layer>` group of the layer. Overlapping
features form one surface, as in the map. A value of the blend that the style specification does not list is left out. A viewer that does
not support `mix-blend-mode` in SVG (some image converters) draws the layer without the blend.

The render applies `raster-hue-rotate`, `raster-saturation`, `raster-contrast`, `raster-brightness-min` and `raster-brightness-max`
of a `raster` layer as one `<feColorMatrix>` filter, composed in the order of the shader of the map, and applies `raster-resampling`
`nearest` as `image-rendering: pixelated`. Layers with the same values share one filter. A viewer that does not support SVG filters
(some image converters) draws the tiles without the adjustment. The render does not apply `raster-fade-duration`, because an SVG
is one still frame in which every tile has arrived.

The render draws `background-pattern`, `fill-pattern` and `fill-extrusion-pattern` (the footprint) as an SVG `<pattern>` of the
image of the sprite or of `images`. As in the map, the image repeats at its size divided by its `pixelRatio` in pixels of the
world at the whole zoom below the zoom of the render, from the corner of the world.

The render applies the opacity of the layer and ignores its color, except for an image of the sprite that is a distance field
(`sdf: true`), which a `fill-pattern` draws in its `fill-color`. A pattern whose image the sprite and `images` do not have draws
nothing, as in the map. These cases differ from the map:

- In a view with `pitch`, on the globe or on 3D terrain, the pattern of each tile is the affine map of the ground at the point of
  the tile nearest to the center of the view, and not the perspective of the map. The size of the image changes from tile to
  tile, so the images of two tiles can meet with a step at the edge of the tiles. The fixture `background-pattern/pitch` of the
  render tests differs in 22 % of its pixels from the map, and `projection/globe/background-pattern` in 32 %.
- A distance field with a `fill-color` that has a value for each feature is drawn as its picture, without the color.

Each render writes one warning (`E2434`) for each layer that it leaves out because of its type, its source or its `line-pattern`,
when the layer is visible at the zoom of the render. The warning names the id of the layer. To leave such a layer
out of the server render without the warning, set `overrides: {"<layer id>": {hidden: true}}` or return `false` for
its id from `layerFilter`.

The first render in one of these projections writes one warning (`E13208`) for the process. The map draws the
projection in the browser. The render writes no warning with the projection `{type: 'mercator'}`, which asks for the
Mercator picture:

| Function | What to write for the Mercator picture |
|---|---|
| `renderToSVG`, `renderToImage` | A style with `projection: {type: 'mercator'}`. |
| `renderFirstView` | The same, or the option `projection: {type: 'mercator'}`, which takes the place of the projection of the style. |
| `renderElement` | Nothing: the description is that of the map. The warning is written once. |

In `renderFirstView` with the `globe` control, the option `projection` also changes the state that the button shows,
so the button changes when the map takes over.

### Lines with `line-gradient`

A line with `line-gradient` has the colors of the gradient, and its `line-color` has no effect. The render draws the
line in bands of one color: at most 64 bands over the whole line, and each band at least 4 pixels long, so that a line
shorter than 8 pixels has one color. The `line-cap` of the layer is at the two ends of the line, and the lines of a
layer are drawn in the order of their features, as in the map.

A band of a `step` gradient ends at a stop. Where the stops are closer together than a 64th of the line or than 4
pixels, a band covers several stops and has the color at its middle.

These parts of a line with `line-gradient` differ from the map:

| Part | What the render shows |
|---|---|
| `line-dasharray` | The dashes have the lengths of a line without a gradient. The map measures them along the whole line. The paragraph after the table has an example. |
| Dashes with `line-cap: round` | The dashes have butt ends, except at the two ends of the line. |
| Dashes in a view with `pitch` | A dash can break where one band meets the next. |
| `line-offset` | The line has notches near the inner corners of a zigzag. |
| Colors of the gradient that are partly transparent | The faint parts show stripes where two bands overlap. |
| Two lines of one layer that cross, with `line-opacity` below 1 | The crossing has the opacity of one line. The map draws the crossing darker. |

The render makes each dash of a gradient line `line-width` times its value of `line-dasharray` long, in pixels, as on a
line without a gradient. The map measures the dashes of a gradient line along the whole line when the source has
`lineMetrics`. At a `line-width` of 6 with `line-dasharray: [2, 1]`, the render repeats the pattern every 18 pixels,
and the map every 4.5 pixels.

## Hillshade

The server renderer draws a `hillshade` layer as PNG images embedded in the SVG as data URIs. In a flat view it has one
image for each elevation tile of its `raster-dem` source. With `pitch`, with 3D terrain and on the globe it has one
image of the whole view.

The render loads the tiles that the map loads for the layer, decodes them with the `encoding` of the source, and shades
each pixel as the shader of the map does. The shading takes every paint property of the layer: `hillshade-method`,
`hillshade-illumination-direction`, `hillshade-illumination-altitude`, `hillshade-illumination-anchor` (with
`viewport`, the light turns with `bearing`), `hillshade-exaggeration`, `hillshade-shadow-color`,
`hillshade-highlight-color`, `hillshade-accent-color` and `resampling`.

- An elevation tile follows the rule of a raster tile in the [table of errors](#rendertosvg): a tile that the server
  does not have (HTTP 404 or 204) is drawn as the part of its nearest ancestor, and another failure rejects. The tiles
  count against `maxTiles`. When the source is also that of 3D terrain, the layer has the tiles of the ground, each
  loaded once, and a tile that fails has the warning E3212 of 3D terrain and is drawn as the part of an ancestor.
- With `pitch`, with 3D terrain and on the globe, the server draws each shaded tile into the image of the view
  through cells of the tile, each cell as two triangles. A tile has 8 by 8 cells, which follow the ground on 3D
  terrain. On the globe the cells are those of a raster tile, at most 1/16 of the world each. A cell that reaches past
  the near plane of the map is cut there, and its part in front of the near plane is drawn.
  - Each pixel of the view takes the shaded tile with smoothing (or the nearest pixel with `resampling: 'nearest'`)
    at the point that the perspective of its cell puts there. Where two cells cover one pixel, the cell nearer to the
    camera draws it.
  - The cells and the tiles meet without a line. The edge of the layer at the near plane and at the horizon of the
    globe has no anti-aliasing.
- The image of the view has 1.5 pixels for each shaded pixel along each side (see `simplify` below) and at most one
  for each pixel of the view: one in `renderToSVG` and `renderToImage`, and 0.5 in `renderFirstView` and
  `renderElement`. It has only the rows and the columns of the view that the tiles draw, and one more on each side.
  The SVG scales it to the view with smoothing.
- In a flat view the images of a hillshade have alpha, so the tiles cannot overlap as raster tiles do. Without
  `bearing`, the render puts the edges of the tiles on whole pixels, so that they meet without a line. With a bearing,
  a faint light line can show along the edges of the tiles.
- Each channel of a shaded tile is rounded to 32 levels (steps of 8 of 255), which changes a pixel by at most 4 of 255.
  The rounding makes the image about 20% smaller than 64 levels.
- The server shades only a box around the part of a tile that the view shows, so a tile of a source past its
  `maxzoom` gives a small image. A tile that the view does not show is not shaded. With `pitch`, with 3D terrain and
  on the globe, the box holds each point of the tile that a pixel of the image of the view samples.
- An image is large, because a hillshade has fine detail that PNG does not compress well.
  [Size and speed](../guide/size-and-speed.md#download-size) gives the size of one tile and of a view.
- [`simplify`](#overrides) of the layer (in `overrides` or `metadata["map-jr:ssr"]`) sets the size of one shaded pixel
  in pixels of the view. The default is 1 in `renderToSVG` and `renderToImage`, which shade each pixel of the
  elevation tile and give full detail. The default is 3 in `renderFirstView` and `renderElement`, because their bytes
  are in the page: a tile of 256 pixels that covers 256 pixels of the view then gives an image of 86 pixels, about a
  seventh of the size, which the SVG scales up with smoothing, so the relief is less sharp than in the map.
- A `simplify` of the layer applies to every render function.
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

The pieces make the SVG of a view with pitch larger: by about 4% (gzip) at zoom 15 and 7% at zoom 12 for a street style.
A line with `line-gradient` has one width in every render function, the mean width of the line on the screen, and its
dashes have one length. A circle with `circle-pitch-alignment: map` lies on the ground as an ellipse, as in the map.

A raster tile is cut into cells of at least a quarter of the tile on a side, and a cell can be up to about 15 px off
at pitch 60. A tile past the `maxzoom` of its source, whose image can be many times wider than the view, is cut further,
until each cell is within about 4 px of where the map draws it.

A tile is halved at most 1024 times, where the cells
farthest off are halved first. A cell that is still far off when the halvings end is left out, and the background shows
there. At zoom 15 over a source of `maxzoom` 10, a view of 4096 by 4096 px at pitch 85 leaves out 17 of the 920 cells
of its nearest tile.

A cell that reaches past the near plane of the map is cut into smaller cells, and the render draws those in front of
the near plane.

A part is at least 1/16384 of its tile on a side, so a tile more than about 14 levels past its `maxzoom`
can leave the bottom of the view empty. An `image` source on the globe is not cut, and its cells that reach past the
near plane are left out.

A view shows the horizon above a pitch of about 72 degrees, so `maxPitch` must be above its default of 60. The render then draws a linear gradient above the horizon line from `sky-color` to `horizon-color`, over `sky-horizon-blend` (default 0.8) times half the height, and draws the background only below the line, as the map does. A style without `sky` draws no sky. The render does not draw the fog on the ground (`fog-color`, `fog-ground-blend`, `horizon-fog-blend`). On the globe it draws the atmosphere and no sky (see [The globe](#the-globe)).

### 3D terrain

With 3D terrain (`terrain` of the style or of the options, with an `exaggeration` above 0), the server renderer draws
the layers on the ground, as the map draws them at rest:

- It loads the elevation tiles of the `raster-dem` source that the mesh of the ground of the map reads: for each tile of
  the ground, the tile one level less detailed, within the `minzoom` and the `maxzoom` of the source. It reads them with
  the `encoding` of the source. The height of the center comes from the level that the map reads at the center (one
  level less detailed than the zoom, rounded down), so that the camera is where the map puts it.
- Each point of a fill, a line and a circle, each anchor of a label and each corner of a raster cell is at the height of
  the ground times `exaggeration`. A raster tile is drawn in 8 by 8 cells, and each cell is two triangles that meet
  without a gap. The triangles of a raster layer are drawn from the farthest, so that a ridge hides the ground behind it. An edge of a fill or a line gets a point every 256 tile units, so that it follows the ground.
- An `image` source is drawn in cells as in [a view with pitch](#a-view-with-pitch), and each corner of a cell is at the
  height of the ground.
- With a `pitch` of 20 to 90 degrees, a point of a fill or a line that nearer ground hides moves onto the edge of that
  ground on the screen, so that a ridge covers the fills and lines behind it, as the depth buffer of the map does. The
  render finds that edge in vertical planes about 4 pixels apart, at distances 2% apart, so it can be a few pixels off.
  Below a pitch of 20 degrees the render hides nothing, because only ground steeper than about 50 degrees could hide anything there.
- At the same pitch, a circle whose center nearer ground hides is left out, by the same test.
- A label whose anchor the ground hides is left out at any pitch, as in the map.
- The center of the view is on the ground, or at `centerElevation` when it is given, as in the map.

The elevation tiles go through `fetch`, `allowHosts` and the other [limits for requests](#limits-for-requests). The
render loads them before the tiles of the other sources, because the view with the heights decides which of those
tiles it needs. It chooses them twice, before and after the center has its height, and the tiles of both choices count
against one `maxTiles`. When the view needs more, the render rejects with `E3243`, as for the other sources.

Where the server does not have an elevation tile (HTTP 404 or 204), the ground takes its heights from the tile of the
level above that loads, down to the `minzoom` of the source, and else it is at sea level, as in the map. The ground of
an elevation tile also takes the level above or sea level, and the render goes on, in these cases:

- its request fails, or `allowHosts`, `maxBytes` or `requestTimeout` refuses it;
- its image does not decode, or has more than 8192 pixels a side or 16 777 216 pixels in all.

The render then writes one warning (`E3212`) that names the first such tile. When an elevation tile reaches `timeout`,
the render goes on as well, but each request that the render makes after it reaches the same `timeout`, so the tiles
of a vector source then reject the render.

These parts differ from the map:

| Part | What the render shows |
|---|---|
| The ground | No fog or sky. A `hillshade` layer is drawn on the ground (see [Hillshade](#hillshade)). |
| A mountain next to the center | The camera stays where the view puts it. The map raises the camera when the ground under it is higher than the camera. |
| Circles | A circle is drawn whole, also its part behind a ridge, or left out when its center is behind a ridge (see above). The map hides each pixel of a circle with its depth buffer. |
| Two raster tiles of different zoom levels side by side | A thin gap or a step can show along the edge where they meet. |

## The globe

The server renderer draws the projections `globe` and `vertical-perspective`, and an `interpolate` of them with
`mercator`, with the globe of the map, so the first view is the view that the map shows when it takes over. The
projection is that of the style, or the option `projection` of `renderFirstView`, which takes its place. The globe
turns into Mercator at the zoom where the map turns it (from zoom 11 to 12 for `globe`), and the render draws Mercator
above that zoom.

- Each point of a fill, a line and a circle and each anchor of a label is where the map puts it on the sphere. An edge
  of a fill or a line gets a point every 1/128 of the world (about 2.8° of longitude), so that it follows the sphere.
- The horizon cuts the features. A line ends at the horizon, a fill is closed along the horizon, and a point or a
  label on the far side of the globe is not drawn. In a view with pitch, the near plane of the map also cuts them.
- The `background` layer fills the globe. Around the globe the SVG is transparent, as the canvas of the map is.
- A raster tile is drawn in cells of at most 1/16 of the world (16 by 16 cells for a tile of zoom 0, 8 by 8 for the
  other tiles), and each cell is two triangles. A tile past the `maxzoom` of its source has smaller cells: each is at
  most 128 pixels across, down to 32 by 32 cells for the tile, which is the grid that the map draws. Cells off the
  screen are left out. A corner of a cell behind the horizon is drawn at the nearest point of the horizon, so that the
  raster reaches the edge of the globe.
- An `image` source is drawn in the same way, in cells of at most 1/16 of the world on a side, when its corners are a
  parallelogram in Mercator (within a pixel at the zoom of the view). An `image` source whose corners are not is left
  out with the warning `E2434`.
- `bounds` fits the box on the globe, as `cameraForBounds` of the map does.
- With a `sky` in the style, the render draws the atmosphere over the globe with the scattering of the map, its
  `atmosphere-blend` and the `position` and `anchor` of `light`. Without a `sky`, it draws no atmosphere, as the map.
  The map adds the light of the atmosphere to the colors under it, so the SVG draws the light with
  `mix-blend-mode: plus-lighter`. A viewer of SVG that does not support that blend mode draws the light with the
  normal blend, which covers the colors under it more than the map does.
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

`node test/conformance/server-globe.mjs` compares six first views of a globe, from zoom 1 to zoom 10 and with a pitch
up to 60°, with the map in Chromium. It fails when a view differs from the map in more than 3 % of the pixels, or when
the Mercator render of the same view is nearer to the map than the globe by more than 0.1 points.

## Server render compared with the map

The recorded figures below compare the server render with the map. Each fixture of the render tests of MapLibre GL JS is drawn by the server renderer and compared with the same style drawn by a map of `@map-jr/map-jr-gl/maplibre-compat` in a browser with software GL. The numbers are the percent of pixels that differ.

The comparison leaves out the fixtures that the server renderer does not draw (see [the table above](#what-the-server-renderer-does-not-draw)) and the fixtures that are not a plain first view, such as those with operations. The figures are the lines of `test/conformance/render-server.json`, which `pnpm test:render-server` checks, and `pnpm status` writes this table from them.

A fixture is within 1 % or within 5 % when at most that percent of its pixels differ. The median is the median of the percents of the fixtures of the area. An area is the part of the fixture name before the first `-` or `/`, and areas with fewer than 10 fixtures are in "Other".

<!-- server-areas:start -->
| Area | Fixtures | Within 1 % | Within 5 % | Median |
|---|---:|---:|---:|---:|
| `background` | 17 | 16 | 16 | 0.0% |
| `circle` | 62 | 11 | 49 | 3.4% |
| `combinations` | 102 | 50 | 101 | 1.1% |
| `fill` | 78 | 40 | 74 | 0.9% |
| `geojson` | 24 | 18 | 24 | 0.0% |
| `hillshade` | 20 | 20 | 20 | 0.2% |
| `icon` | 133 | 85 | 111 | 0.0% |
| `line` | 139 | 56 | 113 | 1.5% |
| `projection` | 95 | 53 | 86 | 1.0% |
| `raster` | 36 | 27 | 28 | 0.0% |
| `regressions` | 65 | 36 | 61 | 0.9% |
| `sprites` | 10 | 10 | 10 | 0.0% |
| `symbol` | 30 | 26 | 29 | 0.3% |
| `terrain` | 22 | 3 | 13 | 4.1% |
| `text` | 257 | 40 | 150 | 4.1% |
| `visibility` | 19 | 14 | 18 | 0.0% |
| Other | 65 | 23 | 59 | 1.6% |
| All | 1174 | 528 | 962 | 1.4% |
<!-- server-areas:end -->

## `renderFirstView`

```ts
renderFirstView(
  options: FirstViewOptions,
): Promise<FirstViewResult>
```

Returns a [`FirstViewResult`](#firstviewresult). Its `html` is the first view of a map: the SVG of `renderToSVG`, and
the attribution in a box at the bottom right. With `controls`, it also has the controls of the map and their style
sheet. Put `html` into the element of the map, which needs a `position` that is not `static`.

The SVG of a first view has coarser shapes than that of `renderToSVG`, because its bytes are in the page. A fill or
fill-extrusion layer gets `simplify: 3` and `minSize: 8`, and a line layer gets `simplify: 2`, where `renderToSVG` and
`renderToImage` use 0.6 and 0.8. A `simplify` or `minSize` of the layer, in `map-jr:ssr` or
[`overrides`](#overrides), takes the place of these defaults.

In a view with pitch, a solid line of a first view has one width, where `renderToSVG` draws it in pieces that get thinner
farther from the camera (see [A view with pitch](#a-view-with-pitch)).

The SVG is in a box with `position: absolute; inset: 0; overflow: hidden`, and both have the attribute
`data-map-jr-ssr`. The SVG is centered in the element and placed as follows:

- With `center` and `zoom`, the SVG has the size of `width` and `height` (1:1), and the element crops it. When the
  element is wider or higher than the render, the SVG is scaled up as much as it needs to cover the element, and the
  live map then shows a larger area at the render's zoom.
- With `bounds`, the SVG is scaled to cover the element. It shows the area that the map shows when the map fits the
  bounds to an element of the shape of the render.

Each id of the SVG starts with `m` and two characters that are made from its content, such as `m2v` in `m2vc0`, so
that two maps on one page do not use each other's definitions.

The name has 1,296 values, so two different first views on one page have the same name with a chance of about 1 in
1,296. Then a reference of the second map reaches the definition with the same id in the first map (a clip path, a
shared path, an icon or a filter), so parts of the second map are cut off, missing or drawn with the shapes of the
first one until the live map replaces the first view.

The guide [Server rendering](../guide/server-rendering.md) shows the cases.

| Name | Type | Default | Description |
|---|---|---|---|
| `options` **required** | [`FirstViewOptions`](#firstviewoptions) | | The options of `renderToSVG`, the attribution to show, and the controls. |

### `FirstViewOptions`

`FirstViewOptions` has the options of [`RenderOptions`](#renderoptions), and these:

| Name | Type | Default | Description |
|---|---|---|---|
| `attribution` | `string \| string[] \| false` | the attribution of the sources that a visible layer uses | The attribution as HTML. `false` shows none, also with `controls`. |
| `colorScheme` | `'auto' \| 'light' \| 'dark'` | `'light'` | The colors of the attribution and the controls, and the scheme of the picture. With `'auto'`, the picture has both schemes (see [`colorScheme: 'auto'`](#colorscheme-auto)). |
| `controls` | `ControlSpec[]` | | The controls of the description, for example `[navigation(), scale()]`. With the option (also `[]`), the HTML has these controls and the attribution as markup. `custom()` controls are left out. |
| `locale` | `Record<string, string>` | | The texts of the controls, as `locale` of the description. It has an effect with `controls`. |
| `nonce` | `string` | | The nonce of a Content Security Policy with `style-src 'nonce-…'`. The position and size of the first view are rules of a style sheet that has it, not `style` attributes. |
| `minZoom`, `maxZoom` | `number` | `-2`, `22` | The limits of the zoom of the description. At a limit, the zoom button is disabled with `controls`. Without `fitMaxZoom`, `maxZoom` is the highest zoom of the fit to `bounds`. |
| `projection` | `{type?: string}` | | The projection of the description, which takes the place of the projection of the style. With `{type: 'globe'}`, the render draws the globe and the globe control is on. |
| `attributionOptions` | `{compact?: boolean; customAttribution?: string \| string[]}` | | The options of the attribution, as `attribution` of the description. It has an effect with `controls`. |
| `darkModeSelector` | `string` | | A CSS selector that matches an ancestor of the element of the map while the page is dark, for example `'.dark'`. With `colorScheme: 'auto'`, the picture, the attribution and the controls follow it. |

The HTML keeps only the text and the links to `http` and `https` URLs of the attribution.

Without `controls`, and with `'auto'`, the box of the credits follows the color scheme of the browser with the CSS function `light-dark()`, and a
browser without `light-dark()` shows the light colors. With `darkModeSelector`, two rules give the colors of the box
inside and outside an element that matches the selector. With `controls`, the style sheet has a copy of the dark
rules inside `@media (prefers-color-scheme: dark)`, or with `darkModeSelector` a copy that selects the controls inside
an element that matches the selector.

A `darkModeSelector` that is not a string, that is longer than 200 characters, or that has `<`, `>`, `{`, `}`, `;`, `@`,
`\`, a comment, or a quote or a bracket that is not closed warns (E1425) and matches nothing, so the first view is light, as the map is. `renderElement` then
gives the element the selector `:not(*)`.

A selector that only the browser cannot read, such as `'..dark'`, gives no
warning on the server, and it matches nothing in the first view and on the map, whose development build warns (E3232).

### `colorScheme: 'auto'`

With `colorScheme: 'auto'`, `renderFirstView` renders the view in the light and in the dark scheme and writes both as
one SVG. The light scheme is what `colorScheme: 'light'` renders, and the dark scheme is what `colorScheme: 'dark'`
renders: the other style of a pair `{light, dark}`, and the other value of the global state `color-scheme`. A page
with a dark color scheme shows the dark scheme from its first paint, and no script is needed.

- An element that both schemes have is in the SVG once. A color, an opacity, a line width or a dash pattern that
  differs is a CSS custom property with a name that starts with `--map-jr-`, whose value in the attribute is the light
  one.
- An element that only one scheme has, such as a layer of only one style of a pair, is in the SVG with a `display`
  that the dark scheme changes.
- One CSS rule has the values of the dark scheme. It is inside `@media (prefers-color-scheme: dark)`, which is what
  the map follows for `'auto'`. It selects the box of the SVG by the attribute `data-map-jr-scheme`, whose value is
  made from the rule, so two maps on one page do not share a rule unless their rules are equal.
- The rule is in a `<style>` element of `html`, which has the `nonce` when the options have one. A Content Security
  Policy that blocks the element leaves the light scheme.
- With `darkModeSelector`, the rule has that selector in front in place of the media query. For example
  `darkModeSelector: '.dark'` shows the dark scheme inside an element with the class `dark`, whatever the scheme of the
  browser is. A list such as `'.dark, [data-theme="dark"]'` matches any of its selectors. The attribution and the
  controls follow the same selector. The promise rejects for a selector that is empty, that has `<`, `>`, `{`, `}`,
  `;`, `@`, `\` or `/*`, or that leaves a quote or a bracket open.
- The value of `data-map-jr-scheme` is also made from `darkModeSelector`, and the controls and the attribution carry
  an attribute `data-map-jr-dark` made from it, so that two maps with other selectors on one page do not take each
  other's rules.
- The rule is also in `css` of the result, for a page that writes its styles into the head or into a style sheet
  and uses `markup` in place of `html`.
- When the two schemes do not differ, the picture is the one of `colorScheme: 'light'`, and there is no rule. This is
  also the case when `globalState` sets `color-scheme` for a style that is not a pair.

The second render uses the responses of the first, so the server makes a request once when both schemes need it.
`timeout` applies to each of the two renders, and `maxBytes` to each response. `tiles` and the attribution are those of both
schemes. A warning that both renders give is written once.

How much the dark scheme adds depends on how much the two schemes share: about 1% of the bytes of the SVG (gzip) for a
style that changes only its colors, and more than half for two styles with different layers. The guide
[Server rendering](../guide/server-rendering.md#follow-the-color-scheme-of-the-browser) has the numbers of four pairs of schemes.

Without `controls`, the HTML has the credits in a plain box and no controls. With `controls`, it has:

- The markup of the attribution and the controls, in the corners and the look of the map, and the style sheet of the
  controls. The markup has no `style` attribute.
- The scale with the length that it has at the center of the view, and the compass with the bearing of the view, also turned by the roll (unless `visualizeRoll` is `false`) and, with `visualizePitch: true`, tilted by the pitch, as the live control does.
- The attribution in the form that the map shows at the width of the element. It is folded to a button when the
  width of the element, rounded to a whole CSS pixel, is 640 or less (an element narrower than 640.5 pixels), and in
  full otherwise. The HTML has both forms, and a container query shows one, so the form does not depend on `width`.
  A browser without container queries shows the full form, at most as wide as the window less 30 pixels. With
  `attributionOptions.compact`, the HTML has only the form that it sets.
- The attribute `data-map-jr-ssr` on the SVG, the style sheet and the markup. The map removes them together when it
  takes over. Until then the controls of the map are hidden, and they are in the same places as the markup.

The buttons of the markup do nothing until the map takes over. The
[guide](../guide/server-rendering.md#controls-in-the-first-view) shows an example.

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

The list has no style and no TileJSON file: in a measurement, preload links for them did not make the map idle sooner
(see [Preload the first view](nuxt.md#preload-the-first-view)).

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

The map can request the tiles, the glyph files and the sprite from a worker, and the browser then gives the worker a
preloaded file from its HTTP cache. These files need a `Cache-Control` header that allows caching. Chromium writes the warning
"was preloaded using link preload but not used within a few seconds" for each of them, although it requests each file
once.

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

`DescriptionRenderOptions` has the options of [`RenderOptions`](#renderoptions) that the description does not give
(`timeout`, `overrides`, `label` and the others), and these:

| Name | Type | Default | Description |
|---|---|---|---|
| `width`, `height` | `number` | `800`, `500` | The size in CSS pixels that the element has on most screens. |
| `attribution` | `string \| string[]` | the attribution of the sources | The credits as HTML. `attribution: false` of the description still shows none. |
| `terrain` | `object \| null` | `terrain` of the description | The 3D terrain of the first view, as `terrain` of [`renderFirstView`](#renderfirstview). `null` renders the first view flat, while the map keeps the terrain of the description. |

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
| `terrain` | `object \| null` | | 3D terrain of the first view, as `terrain` of `renderFirstView`. |
| `attributes` | `Record<string, string>` | | More attributes of the element, by name, for example `{id: 'map', class: 'map', style: 'height:400px'}`. |
<!-- ref:ElementRenderOptions:end -->

`ElementRenderOptions` also accepts `overrides`, `layerFilter`, `tileZoomOffset`, `precision`, `inlineImages`, `highDensity`,
`label`, `resolveImage`, `fetch`, `decodeImage` and the [limits for requests](#limits-for-requests) of
`RenderOptions`. The element always has the style `display:block;position:relative;overflow:hidden`, and the text of
`attributes.style` follows it.

An entry of `attributes` whose name the element already has is left out, and the server
warns once per name (E2404): the attribute that the description writes (such as `zoom` or `nonce`) keeps its value, and of two entries with
the same name the first stays. Names are compared without letter case. Without `label`, the `aria-label` of the first view is `Map.Title` of the `locale` of
the description, and `'Map'` when the locale has none, as in the map in the browser.

## `renderToImage`

```ts
renderToImage(options: ImageOptions): Promise<ImageResult>
```

Draws the view as a JPEG, WebP or PNG image with `rasteriser`. It always embeds raster tiles and the icon sheet,
because the rasterizer cannot load linked images, so `ImageOptions` has no `inlineImages`. A JavaScript caller that passes it gets a warning once. The default of
`highDensity` is `true` when `pixelRatio` is more than 1, and a value that you pass overrides it.

| Name | Type | Default | Description |
|---|---|---|---|
| `options` **required** | [`ImageOptions`](#imageoptions) | | The options of `renderToSVG`, the rasterizer and the format. |

**Returns** a promise of [`ImageResult`](#imageresult). The promise rejects in the cases of
[`renderToSVG`](#rendertosvg), and when the rasterizer throws.

### `ImageOptions`

`ImageOptions` has every option of [`RenderOptions`](#renderoptions), and these:

<!-- ref:ImageOptions:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `rasteriser` **required** | `Rasteriser` | | The renderer that converts the SVG to an image. |
| `format` | `'jpeg' \| 'webp' \| 'png'` | `'jpeg'` | The format of the image. |
| `quality` | `number` | `75` | The quality of a `'jpeg'` or `'webp'` image, as the rasterizer reads it. |
| `pixelRatio` | `number` | `1` | The number of image pixels for one CSS pixel. |
<!-- ref:ImageOptions:end -->

The image has no accessible name, so `label` has no effect.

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

The decoders that `decodeImage` uses by default. `data` has the RGBA bytes of the image, and `bytes` is the file of
an elevation tile. Each returns the pixels of an image as RGBA bytes. Call one of them
from your own `decodeImage` to keep these formats and add another one.

Each decoder fails on an image whose header gives more than 8192 pixels a side or 16 777 216 pixels in all, because
another party writes the header. `decodePNG` also fails on an image whose data is shorter than its header needs, and it
reads no more of the data than that.

## The `ssr` prop of `<MapJr>`

The Vue component of `@map-jr/map-jr-gl/vue` renders the first view on the server when it has the prop `ssr`. The
value `true` renders with the defaults below. An object sets these options. When the render fails, the component renders the element without
the first view, writes the error to the console of the server, and emits it as `error` when it has a listener for `error`.

<!-- ref:MapJrSSROptions:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `terrain` | `object \| null` | | 3D terrain of the first view, as `terrain` of `renderFirstView`. |
| `width` | `number` | `800` | The width in CSS pixels that the map has on most screens. |
| `height` | `number` | `500` | The height in CSS pixels that the map has on most screens. |
| `overrides` | `false \| Record<string, `[`SSROverrides`](#overrides)`>` | | Changes for the server render, for each id of a style layer, as `overrides` of `renderToSVG`. |
| `attribution` | `string \| string[]` | the attribution of the sources | The attribution to show, as HTML. |
| `timeout` | `number` | `30000` | The time in milliseconds that all requests of the render can take together, as `timeout` of `renderToSVG`. |
| `requestTimeout` | `number` | `10000` | The time in milliseconds that one request can take, as `requestTimeout` of `renderToSVG`. |
| `maxBytes` | `number` | `0` | The largest body of one response in bytes, after decompression, as `maxBytes` of `renderToSVG`. |
| `allowHosts` | `string[]` | | The host names that the render can request, as `allowHosts` of `renderToSVG`. |
| `tileZoomOffset` | `number` | `0` | The number of zoom levels below the zoom of the render at which the server loads vector tiles, as `tileZoomOffset` of `renderToSVG`. |
| `precision` | `number` | `1` | The step in pixels to which the points of fills and lines are rounded, as `precision` of `renderFirstView`. |
| `label` | `string` | the text `Map.Title` of the prop `locale`, as the canvas of the map has it, else `'Map'` | The `aria-label` of the SVG, as `label` of `renderToSVG`. |
| `fetch` | `typeof fetch` | `globalThis.fetch` | The function that the render uses for its requests, as `fetch` of `renderToSVG`. |
| `maxTiles` | `number` | `1000` | The most tiles that the view can need from one source, as `maxTiles` of `renderToSVG`. |
| `inlineImages` | `boolean` | `false` | Whether raster tiles and the images of `image` sources are embedded as data URIs, as `inlineImages` of `renderFirstView`. |
| `decodeImage` | `ImageDecoder` | | A function that decodes images of another format than PNG and lossless WebP, such as lossy WebP, as `decodeImage` of `renderToSVG`. |
| `resolveImage` | `(name: string) => {svg: string; width: number; height: number} \| undefined` | | A function that returns an SVG icon for an image name that the sprite does not have, as `resolveImage` of `renderToSVG`. |
| `layerFilter` | `(layerId: string) => boolean` | | A function that returns `false` for the ids of style layers to leave out of the render, as `layerFilter` of `renderToSVG`. |
| `highDensity` | `boolean` | `false` | Whether the render uses the high-density (@2x) icon sheet and requests raster tiles at @2x, as `highDensity` of `renderToSVG`. |
<!-- ref:MapJrSSROptions:end -->

The prop `:attribution="false"` overrides `attribution` and shows none.

With `ssr: {terrain: null}`, the first view is flat, and the map keeps the 3D terrain of the prop `terrain`. A flat first view
loads no elevation tiles, so the server answers sooner and sends a smaller page. A first view with pitch can then show
a ridge a little away from where the map draws it.

The render uses the props `map-style`, `initial-view`, `view`, `sources`, `layers`, `terrain`, `sprite`, `data`,
`images`, `font-family`, `color-scheme`, `dark-mode-selector`, `global-state`, `controls`, `locale`, `nonce`, `min-zoom`, `max-zoom`, `max-pitch`,
`projection`, `attribution`, `padding`, `render-world-copies`, `max-bounds` and `center-elevation`, including `fitPadding` and
`fitMaxZoom` of `initial-view`.

The React component of `@map-jr/map-jr-gl/react` has the prop `firstView`: `html` of the result of `renderFirstView`. The
component reads it in its first render only.
