# Server renderer

The entry `@map-jr/map-jr-gl/server` draws a map without a browser. It runs in Node.js, in Cloudflare Workers and in
every other JavaScript runtime with `fetch`. `renderToSVG` also runs in a browser, for example to
[save a map as an SVG file](../examples/print.md#save-the-map-as-an-svg-file). See
[Render on the server](../guide/server-rendering.md) for step-by-step examples.

| Function | What it returns |
|---|---|
| [`renderFirstView`](#renderfirstview) | HTML that shows an image of the map in a page until the map has loaded |
| [`firstViewOptions`](#firstviewoptions) | The options of `renderFirstView` for the description of a map |
| [`renderElement`](#renderelement) | A `<map-jr>` element with such an image inside |
| [`renderToImage`](#rendertoimage) | A JPEG, WebP or PNG file |
| [`renderToSVG`](#rendertosvg) | An SVG document |

In a Vue component, use [the `ssr` prop](#the-ssr-prop-of-mapjr).

## `renderFirstView`

```ts
renderFirstView(
  options: FirstViewOptions,
): Promise<FirstViewResult>
```

```js
import {renderFirstView} from '@map-jr/map-jr-gl/server';

const {html} = await renderFirstView({
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [-74.0065, 40.7085],
  zoom: 13.6,
  width: 800,
  height: 400,
});
const page = `
  <div id="map" style="position: relative; height: 400px">${html}</div>
  <script type="module" src="/app.js"></script>`;
```

Create the map in the same element, with the same style and view. The map removes the image when it has loaded its first
tiles.

The image shows less detail than the map, because its data is part of the page. See [`firstView`](#firstview) to change
this.

### `FirstViewOptions`

`renderFirstView` accepts every option of [`RenderOptions`](#renderoptions), and these:

<!-- ref:FirstViewOptions:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `attribution` | `string \| string[] \| false` | | The attribution as HTML, instead of that of the sources, or `false` for none. |
| `controls` | `ControlSpec[]` | | The controls of the map, for example `[navigation(), scale()]`. |
| `controlsOnly` | `boolean` | `false` | Whether the HTML has only the controls and the attribution, and no image. |
| `locale` | `Record<string, string> \| null` | | The texts of the controls. |
| `nonce` | `string \| null` | | The nonce of a Content Security Policy with `style-src 'nonce-…'`. |
| `minZoom` | `number \| null` | | The lowest zoom level of the map, at which the button to zoom out is disabled. |
| `maxZoom` | `number \| null` | | The highest zoom level of the map, at which the button to zoom in is disabled. |
| `projection` | `{type?: unknown} \| null` | | The projection, which replaces that of the style. |
| `attributionOptions` | [`AttributionOptions`](description.md#attribution)` \| null` | | The options of the attribution control, such as `{compact: true}`. |
| `darkModeSelector` | `string \| null` | | The CSS selector of the element that your site marks in dark mode, for example `'.dark'` for `<html class="dark">`. |
<!-- ref:FirstViewOptions:end -->

With `colorScheme: 'auto'`, the image contains the light and the dark colors, and CSS selects one. Set
`darkModeSelector` to the same value as on the map.

### `FirstViewResult`

<!-- ref:FirstViewResult:start -->
| Name | Type | Description |
|---|---|---|
| `html` | `string` | The HTML for the element of the map. |
| `css` | `string` | The CSS of `html`, for a page that writes its styles somewhere else. |
| `markup` | `string` | The HTML without its `<style>` element, for a page that uses `css`. |
| `tiles` | `string[]` | The URLs of the tiles in view. |
| `resources` | [`FirstViewResource`](#firstviewresource)`[]` | The font and icon files that the map loads for this view. |
<!-- ref:FirstViewResult:end -->

Under a Content Security Policy, pass the nonce of your policy as `nonce`. If your page must collect its styles in the
head, write `css` there, and put `markup` into the element instead of `html`.

### `FirstViewResource`

<!-- ref:FirstViewResource:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `url` **required** | `string` | | The URL of the file. |
| `type` **required** | `'Glyphs' \| 'SpriteJSON' \| 'SpriteImage'` | | The kind of the file: a font file, or the list or the image of the icons. |
| `pixelRatio` | `1 \| 2` | | For an icon file, `2` for screens with a pixel ratio above 1, and `1` for other screens. |
<!-- ref:FirstViewResource:end -->

The browser loads the map sooner when the page names these files in its head. This function writes the links for `tiles`
and `resources`:

```js
function preloadLinks({tiles, resources}) {
  const start = '<link rel="preload" as="fetch" crossorigin';
  const link = (url, media = '') =>
    `${start} href="${url.replaceAll('&', '&amp;')}"${media}>`;
  // An icon file is for one kind of screen only.
  const media = {
    1: ' media="(max-resolution: 1dppx)"',
    2: ' media="(min-resolution: 1.01dppx)"',
  };
  return [
    ...tiles.map(url => link(url)),
    ...resources.map(({url, pixelRatio}) => link(url, media[pixelRatio])),
  ].join('');
}
```

The servers of these files must send a `Cache-Control` header that allows caching. Otherwise the browser loads each file
twice.

### Show only the controls

Set `controlsOnly: true` to write the controls and the attribution without an image. The server then loads no tiles, so
it answers faster, and the controls are in their places before the map appears:

```js
import {navigation} from '@map-jr/map-jr-gl/controls';
import {renderFirstView} from '@map-jr/map-jr-gl/server';

const {html} = await renderFirstView({
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [-74.0065, 40.7085],
  zoom: 13.6,
  width: 800,
  height: 400,
  controls: [navigation()],
  controlsOnly: true,
});
```

## `firstViewOptions`

```ts
firstViewOptions(
  description: MapDescription,
  options?: DescriptionRenderOptions,
): FirstViewOptions
```

`firstViewOptions` turns the [description](description.md) of a map into the options of `renderFirstView`. The image
then has the same view, data, layers, controls and colors as the map. Pass what the description does not contain, such
as the size of the image, as the second argument:

```js
import {firstViewOptions, renderFirstView} from '@map-jr/map-jr-gl/server';

const description = {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.0065, 40.7085], zoom: 13.6},
};
const {html} = await renderFirstView(
  firstViewOptions(description, {width: 1200, height: 400, timeout: 3000}),
);
```

The second argument accepts the options of [`renderElement`](#elementrenderoptions), except `attributes`.

## `renderElement`

```ts
renderElement(
  description: MapDescription,
  options?: ElementRenderOptions,
): Promise<string>
```

`renderElement` returns the HTML of a [`<map-jr>` element](element.md) with the image inside:

```js
import {renderElement} from '@map-jr/map-jr-gl/server';

const html = await renderElement(
  {
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    initialView: {center: [-74.0065, 40.7085], zoom: 13.6},
  },
  {width: 800, height: 400, attributes: {id: 'map', style: 'height: 400px'}},
);
```

The element has an attribute for each simple field, such as the center and the URL of the style. In the browser, set the
fields that are objects, such as `layers` and `data`, as properties of the element, with the same values.

When the render fails, `renderElement` returns the element without an image and writes the error to the console. The map
then appears when its script has loaded.

### `ElementRenderOptions`

`renderElement` accepts these options, and the options of [`RenderOptions`](#renderoptions) that are not part of the
description, such as `timeout` and `overrides`:

<!-- ref:ElementRenderOptions:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `width` | `number` | `800` | The width in CSS pixels that the map has on most screens. |
| `height` | `number` | `500` | The height in CSS pixels that the map has on most screens. |
| `attribution` | `string \| string[]` | | The attribution as HTML, instead of that of the sources. |
| `controlsOnly` | `boolean` | `false` | Whether the HTML has only the controls and the attribution, and no image. |
| `terrain` | `object \| null` | | 3D terrain of the image, or `null` for a flat image, while the map keeps the terrain of the description. |
| `attributes` | `Record<string, string>` | | More attributes of the element, for example `{id: 'map', style: 'height: 400px'}`. |
<!-- ref:ElementRenderOptions:end -->

## `renderToImage`

```ts
renderToImage(options: ImageOptions): Promise<ImageResult>
```

`renderToImage` creates an image file. It needs a `Renderer` of the library Takumi, from `@takumi-rs/core` in Node.js:

```js
import {renderToImage} from '@map-jr/map-jr-gl/server';
import {Renderer} from '@takumi-rs/core';

const {image, contentType} = await renderToImage({
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [-74.0065, 40.7085],
  zoom: 13.6,
  width: 800,
  height: 500,
  pixelRatio: 2,
  rasteriser: new Renderer(),
});
```

This image is 1600 by 1000 pixels, for sharp text on a high-density screen. Show the `attribution` of the result next to
the image, or set `attribution: true` to draw the attribution into the image.

### `ImageOptions`

`renderToImage` accepts every option of [`RenderOptions`](#renderoptions) except `inlineImages`, and these:

<!-- ref:ImageOptions:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `rasteriser` **required** | `Rasteriser` | | The `Renderer` of Takumi, which creates the image. |
| `format` | `'jpeg' \| 'webp' \| 'png'` | `'jpeg'` | The format of the image. |
| `quality` | `number` | `75` | The quality of a `'jpeg'` or `'webp'` image, from 0 to 100. |
| `pixelRatio` | `number` | `1` | The number of image pixels for one CSS pixel. |
| `projection` | `{type?: unknown} \| null` | | The projection, which replaces that of the style. |
| `attribution` | `boolean \| string \| string[]` | `false` | The attribution to draw in the bottom right corner of the image: `true` for the attribution of the sources in view, or your own text. |
<!-- ref:ImageOptions:end -->

To draw labels and the attribution in your own font, register the font file with `renderer.registerFont(bytes)` of Takumi.

### `ImageResult`

<!-- ref:ImageResult:start -->
| Name | Type | Description |
|---|---|---|
| `image` | `Uint8Array` | The bytes of the image. |
| `contentType` | `string` | The value for the `Content-Type` header, for example `image/jpeg`. |
| `tiles` | `string[]` | The URLs of the tiles in view. |
| `attribution` | `string[]` | The attribution of the sources in view, as HTML. |
<!-- ref:ImageResult:end -->

### Create images on Cloudflare Workers

Use the WebAssembly package `@takumi-rs/wasm`, and start it once for each Worker. This package creates lossy images only
as JPEG:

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
    });
    return new Response(image, {headers: {'content-type': contentType}});
  },
};
```

### Limit the memory of a server

A Node.js server that creates many images can use 400 MB of memory. On Linux, set the environment variable
`MALLOC_ARENA_MAX=2` to reduce this, and limit how many images your server creates at the same time.

## `renderToSVG`

```ts
renderToSVG(options: RenderOptions): Promise<RenderResult>
```

`renderToSVG` returns an SVG document. Each layer of the style is a group in the document, so you can edit the layers in
Illustrator or Inkscape:

```js
import {writeFile} from 'node:fs/promises';
import {renderToSVG} from '@map-jr/map-jr-gl/server';

const {svg, attribution} = await renderToSVG({
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [-74.0065, 40.7085],
  zoom: 13.6,
  width: 800,
  height: 500,
  inlineImages: true,
});
await writeFile('new-york.svg', svg);
```

To show two of these maps on one page, use an `<img>` element for each file. Two SVG documents inside one HTML page
contain the same ids, so one map can show a pattern of the other.

### `RenderResult`

<!-- ref:RenderResult:start -->
| Name | Type | Description |
|---|---|---|
| `svg` | `string` | The SVG document. |
| `tiles` | `string[]` | The URLs of the tiles in view. |
| `attribution` | `string[]` | The attribution of the sources in view, as HTML. |
<!-- ref:RenderResult:end -->

## `RenderOptions`

Every function accepts these options. Set `width`, `height`, and either `bounds` or both `center` and `zoom`. The fields
of the [description](description.md) with the same name work the same way.

<!-- ref:RenderOptions:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `style` **required** | `unknown` | | The style: a style object, the URL of a style, or `{light, dark}` with one of them for each color scheme. |
| `colorScheme` | `ColorScheme` | | The color scheme to draw: `'light'`, `'dark'` or `'auto'`. |
| `globalState` | `Record<string, unknown> \| null` | | Values for the `global-state` expressions of the style, by name. |
| `center` | `LngLatLike` | | The center of the view, `[lng, lat]`. |
| `zoom` | `number` | | The zoom level of the view. |
| `bearing` | `number` | `0` | The bearing of the view in degrees. |
| `pitch` | `number` | `0` | The pitch of the view in degrees, from 0 to `maxPitch`. |
| `maxPitch` | `number \| null` | `60` | The largest pitch in degrees. |
| `scaleFactor` | `number \| null` | `1` | How many times larger text and icons are drawn. |
| `roll` | `number` | `0` | The roll of the view in degrees. |
| `bounds` | `LngLatBoundsInput` | | A box `[west, south, east, north]` to fit into the view. |
| `padding` | `PaddingInput` | `0` | The space in CSS pixels between `bounds` and the sides of the image: one number, or `{top, right, bottom, left}`. |
| `fitMaxZoom` | `number \| null` | `22` | The highest zoom level for a view of `bounds`. |
| `viewPadding` | `PaddingInput \| null` | `0` | The space in CSS pixels that the map keeps free at its sides, which is `padding` in the description. |
| `renderWorldCopies` | `boolean \| null` | `true` | Whether copies of the world are drawn beside it. |
| `maxBounds` | `LngLatBoundsInput \| null` | | The box that the view cannot leave. |
| `centerElevation` | `number \| null` | `0` | The height in meters above sea level of the point at the center, from -11000 to 100000. |
| `width` **required** | `number` | | The width in CSS pixels, at most 16384. |
| `height` **required** | `number` | | The height in CSS pixels, at most 16384. |
| [`images`](#images) | `Record<string, string \| {image: string; width?: number; height?: number}>` | | Images for the layers, by name: an SVG document as a string, or `{image, width, height}`. |
| `fontFamily` | `string` | `'sans-serif'` | The CSS font family of labels. |
| `fonts` | `FontFaces` | | Web fonts for labels, by their name in `text-font`. |
| `label` | `string` | `'Map'` | What the map shows, for screen readers. |
| `layerFilter` | `(layerId: string) => boolean` | | A function that returns `false` for the id of each layer to leave out. |
| `inlineImages` | `boolean` | `false` | Whether the SVG contains the raster tiles and the icons, instead of links to them. |
| `highDensity` | `boolean` | `false` | Whether icons and raster tiles are loaded in high density (@2x). |
| `resolveImage` | `(name: string) => {svg: string; width: number; height: number} \| undefined` | | A function that returns an SVG icon for an image name that the sprite does not have. |
| [`overrides`](#overrides) | `false \| Record<string, `[`FirstViewOverrides`](#overrides)`>` | | Changes of layers for the server render, by the id of the layer. |
| [`firstView`](#firstview) | `boolean \| `[`FirstViewSettings`](#firstview) | `false`, and `true` in `renderFirstView` and `renderElement` | Whether the image shows less detail, by the settings of the style for a first view. |
| `sources` | `Record<string, object>` | | Sources to add to the style, by id. |
| `layers` | `({id: string; before?: string} & Record<string, unknown>)[]` | | Layers to add to the style. |
| `sprite` | [`SpriteInput`](description.md#spriteinput)`[]` | | Sprites to add to the style, for example `[{id: 'pins', url: 'https://example.com/sprites/pins'}]`. |
| `terrain` | `object \| null` | | 3D terrain, which replaces the `terrain` of the style, or `null` for none. |
| `sky` | `object \| null` | | The sky, which replaces the `sky` of the style, or `null` for none. |
| `light` | `object \| null` | | The light, which replaces the `light` of the style, or `null` for the default light. |
| `data` | `Record<string, unknown>` | | GeoJSON data, by the id of the source. |
| `fetch` | `typeof fetch` | `globalThis.fetch` | The function that loads each file. |
| `timeout` | `number` | `30000` | The most time in milliseconds for all requests of one render. |
| `requestTimeout` | `number` | `10000` | The most time in milliseconds for one request. |
| `maxBytes` | `number` | `0` | The largest response in bytes, after decompression, or `0` for no limit. |
| `maxTiles` | `number` | `1000` | The most tiles from one source. |
| `allowHosts` | `string[]` | | The host names that the render can request, for example `['tiles.openfreemap.org']`. |
| `decodeImage` | `ImageDecoder` | | A function that decodes images other than PNG and lossless WebP. |
| `tileZoomOffset` | `number` | `0` | How many zoom levels lower than usual the vector tiles are, as a whole number. |
| `precision` | `number` | `0.25`, and `0.5` with pitch, 3D terrain or the globe | The grid in pixels to which the points of fills and lines are rounded, from 0.01 to 10. |
<!-- ref:RenderOptions:end -->

### Fit an area into the image

`bounds` replaces `center` and `zoom`. `padding` keeps space between the area and the sides of the image:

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

These two options have another name in the description:

| Option of the render | Field of the description |
|---|---|
| `padding` | `initialView.fitPadding` |
| `viewPadding` | `padding` |

### `images`

Pass an SVG document as a string, or `{image, width, height}` with an SVG document or a URL. An SVG with slots, such as
`{{color}}`, is a template. See [`images`](description.md#images) to use templates.

The server draws only the shapes, text and gradients of an SVG document. It leaves out scripts, event handlers,
animations and embedded HTML, so an SVG document from another party cannot run code in your page.

### Fonts

The browser shows the labels in the fonts of `font-faces` in the style and of `fonts`. Write absolute URLs, because the
image can be on another page than the map. For [`renderToImage`](#imageoptions), register the font files with Takumi.

The server measures the text without the font files. A label can therefore change its line breaks when the map replaces
the image. To avoid this, give the label a larger `text-max-width`.

### `overrides`

`overrides` changes layers in the image and not on the map. Hide small details to make the page smaller:

```js
import {renderFirstView} from '@map-jr/map-jr-gl/server';

const {html} = await renderFirstView({
  style: 'https://tiles.openfreemap.org/styles/liberty',
  center: [-74.0065, 40.7085],
  zoom: 14.3,
  width: 800,
  height: 500,
  overrides: {
    building: {hidden: true},
    water: {precision: 0.5},
  },
});
```

See [Tune the first view](https://map-jr.org/ssr) to find the largest layers of your style. Each layer accepts these
changes:

<!-- ref:FirstViewOverrides:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `hidden` | `boolean` | | Whether to leave the layer out. |
| `filter` | `unknown` | | One more filter that features must pass, for example to keep only major roads. |
| `minzoom` | `number` | | The `minzoom` of the layer on the server. |
| `maxzoom` | `number` | | The `maxzoom` of the layer on the server. |
| `paint` | `Record<string, unknown>` | | The paint properties to change. |
| `layout` | `Record<string, unknown>` | | The layout properties to change. |
| `simplify` | `number` | `0.6`, and `1` on a `hillshade` or `color-relief` layer | How much of the shape of fills and lines to drop, in pixels, or the size of one pixel of a `hillshade` or `color-relief` layer. |
| `minSize` | `number` | `0.8` | The size in pixels under which a fill or a line is left out. |
| `precision` | `number` | | The grid in pixels to which the points of the fills and lines of the layer are rounded, from 0.01 to 10. |
<!-- ref:FirstViewOverrides:end -->

The defaults of `simplify` and `minSize` are larger in `renderFirstView` and `renderElement`:

| Layer | `simplify` | `minSize` |
|---|---|---|
| `fill`, `fill-extrusion` | `3` | `8` |
| `line` | `2` | `0.8` |
| `hillshade`, `color-relief` | `3` | |

### Settings in the style

If you write the style yourself, you can store these changes in the style. A layer has them in its `metadata`, and the
`metadata` of the style has the defaults for all layers. The map in the browser ignores these settings.

```json
{
  "version": 8,
  "metadata": {"map-jr:first-view": {"precision": 2, "tileZoomOffset": 1}},
  "sources": {},
  "layers": [
    {
      "id": "background",
      "type": "background",
      "metadata": {"map-jr:first-view": {"hidden": true}}
    }
  ]
}
```

A layer accepts the keys of [`overrides`](#overrides), and the style accepts the keys of
[`FirstViewSettings`](#firstview). An option that you pass to the function replaces the setting of the style.
`overrides: false` ignores all settings of the style.

### `firstView`

`firstView` selects how much detail the image shows:

| Value | What the image shows |
|---|---|
| `true` | Less detail: the [settings in the style](#settings-in-the-style) and the larger defaults of `simplify` and `minSize` apply. This is the default of `renderFirstView` and `renderElement`. |
| `false` | The style as the map draws it. This is the default of `renderToSVG` and `renderToImage`. |
| `FirstViewSettings` | Less detail, with these values for all layers. |

<!-- ref:FirstViewSettings:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| [`precision`](#precision) | `number` | | The grid in pixels to which the points of fills and lines are rounded, from 0.01 to 10. |
| `simplify` | `number` | | How much of the shape of fills and lines to drop, in pixels, for each layer that sets no `simplify`. |
| `minSize` | `number` | | The size in pixels under which a fill or a line is left out, for each layer that sets no `minSize`. |
| [`tileZoomOffset`](#tilezoomoffset) | `number` | | How many zoom levels lower than usual the vector tiles are, as a whole number of 0 or more. |
<!-- ref:FirstViewSettings:end -->

### `tileZoomOffset`

With `tileZoomOffset: 1`, the server loads the vector tiles of one zoom level lower. The image then needs fewer tiles
and has coarser shapes and fewer labels. A negative number loads more detailed tiles, and each step needs about four
times as many.

### `precision`

`precision` rounds the points of fills and lines to a grid. A larger grid makes the SVG smaller, and a smaller grid
makes the shapes more exact. The default is `1` pixel in `renderFirstView` and `renderElement`.

When your page shows the image larger than `width` and `height`, the steps of the grid also become larger. Pass the size
that the map has on most screens.

### Cache the files of a render

The server requests the style, the tiles, the icons and the font files again for each render. Pass a `fetch` function to
keep them. This function keeps every file for the life of the process:

```js
import {renderToSVG} from '@map-jr/map-jr-gl/server';

const files = new Map();

async function cachedFetch(input, init) {
  const url = String(input);
  if (!files.has(url)) {
    const response = await fetch(input, init);
    if (!response.ok) return response;
    files.set(url, {
      body: await response.arrayBuffer(),
      type: response.headers.get('content-type') ?? '',
    });
  }
  const {body, type} = files.get(url);
  return new Response(body, {headers: {'content-type': type}});
}

const {svg} = await renderToSVG({
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [-74.0065, 40.7085],
  zoom: 13.6,
  width: 800,
  height: 500,
  fetch: cachedFetch,
});
```

If your server renders many different places, limit the number of files in the cache.

### Limit the requests

When your users choose the style or the data, limit which servers the render can reach and how much it loads:

```js
import {renderToSVG} from '@map-jr/map-jr-gl/server';

async function renderUserStyle(style) {
  return renderToSVG({
    style,
    center: [-74.0065, 40.7085],
    zoom: 13.6,
    width: 800,
    height: 500,
    allowHosts: ['styles.map-jr.org', 'tiles.openfreemap.org'],
    timeout: 5000,
    maxBytes: 5_000_000,
    maxTiles: 50,
  });
}
```

`allowHosts` contains complete host names: `example.com` does not allow `tiles.example.com`. It compares names and not
IP addresses, so also block the requests of the server to your internal network.

Without `inlineImages`, the SVG contains links to raster tiles and icons. The browser of the user loads these links, and
`allowHosts` does not check them.

## Handle a failed render

The promise rejects when a needed file does not load, or at a [limit](#limit-the-requests). The error of a failed
request has the HTTP status in `status`, or `0` when the server could not be reached. The error of a time limit has no
`status`.

| File | When it does not load |
|---|---|
| The style, a source, the GeoJSON data, the icons | The promise rejects. |
| A tile that the server does not have (404) | The image shows the tile of a lower zoom level, or an empty place. |
| A tile that fails for another reason | The promise rejects. |
| A tile of 3D terrain | The ground is less exact or flat there. |
| A font file of `glyphs` | The server estimates the width of the text. |
| An image of `images` that the server does not have | The image shows no icon there. |

`renderElement` and the [`ssr` prop](#the-ssr-prop-of-mapjr) do not reject. They leave out the image.

## What the server renderer does not draw

The image does not show these parts of a style. The map draws them when it replaces the image:

| Not drawn | What the image shows |
|---|---|
| `heatmap` layers | Nothing |
| `line-pattern` | Nothing |
| `fill-extrusion` layers with a height above 0 | The outline of the building on the ground |
| `circle-blur` above 0 | Circles with sharp edges |
| `raster` layers on `video` and `canvas` sources | Nothing |
| `raster` layers on an `image` source that is not a parallelogram | Nothing |
| `raster` layers on a PMTiles archive, in `renderFirstView` and `renderElement` | Nothing, unless you set `inlineImages: true` |
| Projections other than Mercator and the globe | The view in Mercator |

The server writes a warning for each layer that it leaves out. Set `overrides: {'my-layer': {hidden: true}}` to leave a
layer out without the warning.

### Small differences from the map

Some parts look a little different in the image:

| Part of the map | What the image shows |
|---|---|
| Lines in a tilted view | In `renderFirstView`, a line has the same width near and far. |
| Raster tiles in a tilted view | Parts of a tile can be a few pixels from their place. |
| The fog on 3D terrain | It covers the ground up to the horizon, and not the mountains above it. |
| Hills in front of a label or a circle | A circle is complete or hidden. The map can show a part of it. |
| `line-gradient` | The colors change in small steps. |
| `hillshade` | In `renderFirstView`, the shading is less sharp. |
| The globe | The edge of the sunlight is a straight line, and there is no sky and no fog. |

## The `ssr` prop of `<MapJr>`

In Vue and Nuxt, the prop `ssr` renders the image on the server:

```vue
<script setup>
import {MapJr} from '@map-jr/map-jr-gl/vue';
</script>

<template>
  <div style="height: 400px">
    <MapJr
      :ssr="{width: 1200, height: 400, timeout: 3000}"
      map-style="https://styles.map-jr.org/1/elevation-zero.json"
      :initial-view="{center: [-74.0065, 40.7085], zoom: 13.6}"
    />
  </div>
</template>
```

| Value | What the server renders |
|---|---|
| `ssr` | An image of 800 by 500 pixels, with the controls and the attribution |
| `ssr="controls"` | The controls and the attribution without an image |
| `:ssr="{…}"` | The image with the options below |

The image uses the other props of the component, such as `layers`, `data` and `controls`. When the render fails, the
page has no image, and the component emits `error` on the server.

<!-- ref:MapJrSSROptions:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `terrain` | `object \| null` | | 3D terrain of the image, or `null` for a flat image, while the map keeps the prop `terrain`. |
| `controlsOnly` | `boolean` | `false` | Whether the server renders only the controls and the attribution, and no image. |
| `width` | `number` | `800` | The width in CSS pixels that the map has on most screens. |
| `height` | `number` | `500` | The height in CSS pixels that the map has on most screens. |
| `overrides` | `false \| Record<string, `[`FirstViewOverrides`](#overrides)`>` | | Changes of layers for the server render, by the id of the layer. |
| `attribution` | `string \| string[]` | the attribution of the sources | The attribution as HTML, instead of that of the sources. |
| `timeout` | `number` | `30000` | The most time in milliseconds for all requests of one render. |
| `requestTimeout` | `number` | `10000` | The most time in milliseconds for one request. |
| `maxBytes` | `number` | `0` | The largest response in bytes, after decompression, or `0` for no limit. |
| `allowHosts` | `string[]` | | The host names that the render can request, for example `['tiles.openfreemap.org']`. |
| `tileZoomOffset` | `number` | `0` | How many zoom levels lower than usual the vector tiles are, as a whole number. |
| `precision` | `number` | `1` | The grid in pixels to which the points of fills and lines are rounded, from 0.01 to 10. |
| `label` | `string` | `Map.Title` of the prop `locale`, else `'Map'` | What the map shows, for screen readers. |
| `fetch` | `typeof fetch` | `globalThis.fetch` | The function that loads each file. |
| `maxTiles` | `number` | `1000` | The most tiles from one source. |
| `inlineImages` | `boolean` | `false` | Whether the image contains the raster tiles and the icons, instead of links to them. |
| `decodeImage` | `ImageDecoder` | | A function that decodes images other than PNG and lossless WebP. |
| `resolveImage` | `(name: string) => {svg: string; width: number; height: number} \| undefined` | | A function that returns an SVG icon for an image name that the sprite does not have. |
| `layerFilter` | `(layerId: string) => boolean` | | A function that returns `false` for the id of each layer to leave out. |
| `highDensity` | `boolean` | `false` | Whether icons and raster tiles are loaded in high density (@2x). |
<!-- ref:MapJrSSROptions:end -->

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

The server decodes elevation tiles, and it can decode PNG and lossless WebP. For tiles in another format, pass
`decodeImage`, and call these functions for the formats that the server knows. `data` contains the RGBA bytes of the
image:

```js
import {decodePNG, renderToSVG} from '@map-jr/map-jr-gl/server';
import sharp from 'sharp';

async function decodeImage(bytes) {
  // A PNG file starts with the byte 0x89.
  if (bytes[0] === 0x89) return decodePNG(bytes);
  const {data, info} = await sharp(bytes)
    .ensureAlpha()
    .raw()
    .toBuffer({resolveWithObject: true});
  return {width: info.width, height: info.height, data};
}

const {svg} = await renderToSVG({
  style: 'https://styles.map-jr.org/1/elevation.json',
  center: [7.6586, 45.9763],
  zoom: 11,
  width: 800,
  height: 500,
  decodeImage,
});
```

## Server render compared with the map

This table shows how close the image is to the map, for the test styles of MapLibre GL JS. The numbers are the
percentage of pixels that differ.

<!-- server-areas:start -->
| Area | Fixtures | Within 1 % | Within 5 % | Median |
|---|---:|---:|---:|---:|
| `background` | 19 | 18 | 18 | 0.0% |
| `circle` | 62 | 11 | 49 | 3.4% |
| `combinations` | 105 | 53 | 104 | 1.0% |
| `fill` | 94 | 57 | 91 | 0.6% |
| `filter` | 10 | 4 | 10 | 1.1% |
| `geojson` | 25 | 18 | 25 | 0.0% |
| `hillshade` | 27 | 26 | 26 | 0.1% |
| `icon` | 138 | 88 | 117 | 0.0% |
| `line` | 154 | 69 | 129 | 1.5% |
| `projection` | 109 | 58 | 93 | 1.0% |
| `raster` | 50 | 43 | 45 | 0.0% |
| `regressions` | 68 | 38 | 64 | 0.9% |
| `resampling` | 10 | 10 | 10 | 0.0% |
| `sky` | 29 | 17 | 24 | 0.4% |
| `sprites` | 10 | 10 | 10 | 0.0% |
| `symbol` | 33 | 29 | 32 | 0.4% |
| `terrain` | 31 | 6 | 18 | 3.9% |
| `text` | 267 | 44 | 161 | 4.0% |
| `visibility` | 21 | 16 | 20 | 0.0% |
| Other | 53 | 24 | 48 | 1.3% |
| All | 1315 | 639 | 1094 | 1.1% |
<!-- server-areas:end -->
