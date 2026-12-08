# Server rendering

The server renderer of `@map-jr/map-jr-gl/server` draws one view of a map as an SVG document, without WebGL and
without a browser. Use it to show a map in a page before the page script runs, to create an image for an email or a
link preview, and to export a map as SVG. It runs in Node.js, in Cloudflare Workers, in a browser and in each other
JavaScript runtime that has `fetch`. Every option and result is in the [reference](../reference/server.md).

## Render a map to SVG

This script for Node.js writes the view of Lower Manhattan to a file.

```js
import {writeFile} from 'node:fs/promises';
import {renderToSVG} from '@map-jr/map-jr-gl/server';

const {svg, attribution} = await renderToSVG({
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [-74.0065, 40.7085],
  zoom: 14.3,
  width: 800,
  height: 500,
});
await writeFile('manhattan.svg', svg);
console.log(attribution);
```

[`renderToSVG`](../reference/server.md#rendertosvg) loads the style, its tiles and its sprite, and returns the SVG,
the tile URLs of the view and the attribution of the sources that a visible layer uses at the zoom of the view. The attribution is a list of HTML strings, and a page
or an image that shows the map must show it too.

The SVG links to raster tiles and to the sprite. Set [`inlineImages: true`](../reference/server.md#renderoptions) to
embed them as data instead, for an SVG that is opened as a file or shown with an `<img>` element.
[`renderToImage`](#create-an-image) always embeds them and has no `inlineImages`.

A browser cannot load a `pmtiles://` URL, so the SVG cannot link to the raster tiles of a PMTiles archive.
`renderToSVG` and `renderToImage` always embed them. `renderFirstView` and `renderElement` leave a raster layer of an
archive out with the warning `E2434`, and the map draws the layer when it takes over.

With `inlineImages: true`, `renderFirstView` and `renderElement` embed the tiles of the archive too, as base64 text that
gzip does not make smaller. At 1280 by 800 pixels, the HTML of a first view with 30 embedded PNG tiles was 313,323
bytes after gzip, against 818 bytes for the same view with links to the tiles.

## Show the first view before the script runs

[`renderFirstView`](../reference/server.md#renderfirstview) returns an object. Its `html` is HTML for the element of the
map: the SVG, and the attribution over it. Its `tiles` are the URLs of the tiles of the view (see
[Load the tiles while the script loads](#load-the-tiles-while-the-script-loads)).

The page shows the HTML at once. The map then starts in the same element, and it removes the HTML when it has loaded
the tiles of its first view. With the option `controls`, the HTML also has the controls of the map, so that they are
on the page from the first paint (see [Controls in the first view](#controls-in-the-first-view)).

**Map Jr**

```js [Map Jr]
import {renderFirstView} from '@map-jr/map-jr-gl/server';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const view = {center: [-74.0065, 40.7085], zoom: 13.6};
const lib = 'https://unpkg.com/@map-jr/map-jr-gl@0.12.0/dist/map-jr-gl.js';

// Your server sends the string that page() returns as the HTML of the page.
export async function page() {
  // A failed render must not fail the page: the map then draws in the
  // browser.
  const {html, tiles} = await renderFirstView({
    style,
    ...view,
    width: 800,
    height: 500,
  }).catch(error => {
    console.error(error.message);
    return {html: '', tiles: []};
  });
  const preload = tiles
    .map(url => `<link rel="preload" as="fetch" crossorigin href="${url}">`)
    .join('\n');
  return `<!doctype html>
<head>
${preload}
</head>
<div id="map"
  style="position: relative; width: 800px; height: 500px">${html}</div>
<script type="module">
  import {createMap} from '${lib}';
  createMap('map', ${JSON.stringify({style, initialView: view})});
</script>`;
}
```

**Vue**

```vue [Vue]
<script setup>
import {MapJr} from '@map-jr/map-jr-gl/vue';
</script>

<template>
  <div style="height: 500px">
    <MapJr
      map-style="https://styles.map-jr.org/1/elevation-zero.json"
      :initial-view="{center: [-74.0065, 40.7085], zoom: 13.6}"
      :ssr="{width: 800, height: 500}"
    />
  </div>
</template>
```

**`<map-jr>`**

```html [<map-jr>]
<!doctype html>
<!-- page.html. The server writes the element in place of the last line. -->
<script
  type="module"
  src="https://unpkg.com/@map-jr/map-jr-gl@0.12.0/dist/element.js"
></script>
MAP
```

The Vue component renders the first view on the server when it has the [`ssr` prop](../reference/server.md#the-ssr-prop-of-mapjr).
Without the `ssr` prop, the server renders an empty element and the map draws in the browser.

For `<map-jr>`, [`renderElement`](../reference/server.md#renderelement) returns the element with its attributes and
the first view inside it. This function returns `page.html` with the element in place of its last line, `MAP`. Your server sends
its result as the HTML of the page:

```js
import {readFile} from 'node:fs/promises';
import {renderElement} from '@map-jr/map-jr-gl/server';

export async function page() {
  const element = await renderElement(
    {
      style: 'https://styles.map-jr.org/1/elevation-zero.json',
      initialView: {center: [-74.0065, 40.7085], zoom: 13.6},
    },
    // width and height set the size of the render. The CSS height in
    // attributes sets the size of the element.
    {
      width: 800,
      height: 500,
      attributes: {id: 'map', style: 'height: 500px'},
    },
  );
  return (await readFile('page.html', 'utf8')).replace('MAP', element);
}
```

With React, call `renderFirstView` on the server and pass its `html` to the `firstView` prop of `<MapJr>`. The
built files of `@map-jr/map-jr-gl/react` start with `'use client'`, so a server component of Next.js imports `MapJr`
from the entry and needs no client file of its own:

```jsx
// app/page.jsx, a server component
import {renderFirstView, firstViewOptions} from '@map-jr/map-jr-gl/server';
import {MapJr} from '@map-jr/map-jr-gl/react';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const initialView = {center: [-74.0065, 40.7085], zoom: 13.6};

export default async function Page() {
  // The description of the map: the same fields as the props of MapJr.
  const description = {style, initialView};
  const {html: firstView} = await renderFirstView(
    firstViewOptions(description),
  ).catch(() => ({html: '', tiles: []}));
  return (
    <div style={{height: 500}}>
      <MapJr mapStyle={style} initialView={initialView} firstView={firstView} />
    </div>
  );
}
```

[`firstViewOptions`](../reference/server.md#firstviewoptions) turns a description into the options of
`renderFirstView`, so that the page does not copy the fields by hand. It takes the size from its second argument
(`{width: 800, height: 500}` when not set).

The adapter for Svelte has no server rendering. Put the `html` of `renderFirstView` into the element of the map
(`{@html firstView}`), as in the main API. Make its options with `firstViewOptions(description)` from the same
description that the page passes to `mapJr`.

Two things go wrong most often:

- The server and the map have different styles or views. The page then shows one map and replaces it with
  another. Pass the server the same `style`, `sources`, `layers`, `data`, `images`, `colorScheme` and `globalState` as the map. Pass
  `center`, `zoom` and `bearing` of `initialView` as options of the same names, and its `bounds`, `fitPadding` and
  `fitMaxZoom` as `bounds`, `padding` and `fitMaxZoom`. Pass `padding`, `renderWorldCopies`, `maxBounds` and
  `centerElevation` of the description as `viewPadding`, `renderWorldCopies`, `maxBounds` and `centerElevation`. The Vue component
  and `renderElement` pass all of them themselves, and `firstViewOptions(description)` does the same for a page that
  calls `renderFirstView` (see [Show the first view before the script runs](#show-the-first-view-before-the-script-runs)).
- The element of the map has no `position`. The first view is positioned at `inset: 0`, so the element needs
  `position: relative` or another position that is not `static`. The Vue and React components and `<map-jr>` set it.

The first view of `renderFirstView` and `renderElement` is placed in the element as the map places its view. With
`center` and `zoom`, the map keeps the center and the zoom at any size of the element, and so does the first view:

- In an element that is as large as the render or smaller, the SVG has its own size (1:1) and is centered, and the
  element crops it. The live map shows the same area.
- In an element that is wider or higher than the render, the SVG is scaled up as much as it needs to cover the
  element, and it stays centered. The live map shows the render's zoom, so at the hand-off the view zooms out: the
  map shows a larger area than the first view, and its labels and lines are smaller.

With `bounds`, the map fits the bounds to the element, so its zoom depends on the size of the element. The SVG is
scaled to the size of the element and covers it, and it stays centered:

- In an element of the shape of the render, the first view shows the same area as the live map.
- In an element of another shape, the SVG is cropped on one axis, while the live map fits the bounds and shows more
  on that axis. With `padding`, the scale of the first view can also differ a little from that of the fit.

Set `width` and `height` to the size that the element has on most screens, so that the first view shows what the
live map shows. A render that is larger than the element costs bytes for the parts that the element crops.

## Follow the color scheme of the browser

With `colorScheme: 'auto'`, the first view has the light and the dark scheme of the style in one SVG, and the browser
shows the one that fits its color scheme from the first paint. The schemes are the two styles of a pair
`{light, dark}`, or one style that reads the global state `color-scheme`
(see [Color scheme](color-scheme.md)). The Vue component and `renderElement` pass the `colorScheme` and the
`darkModeSelector` of the description, and no option is needed.

**Map Jr**

```js [Map Jr]
import {renderFirstView} from '@map-jr/map-jr-gl/server';

// The colors of this style read the global state "color-scheme".
const {html} = await renderFirstView({
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  colorScheme: 'auto',
  center: [8.31, 47.05],
  zoom: 13,
  width: 1280,
  height: 800,
});
```

What both schemes share is in the SVG once, so the dark scheme costs little when the two differ only in colors. The
table has the size of the first view of four pairs at 1280 by 800 pixels (the view above), in bytes after gzip.

| The two schemes | Light scheme only | Both schemes |
|---|---|---|
| One style whose colors read `color-scheme` (`elevation-zero`) | 26,735 | 27,104 |
| The same style, with a dark form that also drops four layers, adds one, and changes a line width and a dash pattern | 26,735 | 30,384 |
| Two styles with the same layers (`positron` and `dark` of OpenFreeMap) | 143,759 | 146,995 |
| Two styles with different layers (`liberty` and `dark` of OpenFreeMap) | 130,254 | 205,619 |

The server renders the view twice. The second render uses the responses of the first, and it added 20 to 65 ms for
these four pairs on one laptop.

- A page that sets its scheme with a class, and not from the browser, passes the selector of its dark state:
  `darkModeSelector: '.dark'` shows the dark scheme of the picture, the attribution and the controls inside an element
  with the class `dark`. Set it as [`darkModeSelector`](../reference/description.md#darkmodeselector) of the
  description: `firstViewOptions`, `renderElement` and the Vue component pass it to the first view, and the map in the
  browser follows the same selector.
- A page that writes its styles into the head or into a style sheet uses `css` and `markup` of the result in place of
  `html` (see [`css` and `markup`](../reference/server.md#css-and-markup)). The rules belong to this render: they
  change when the style or the view changes.
- To send one scheme only, pass `colorScheme: 'light'` or `'dark'` to the render.

## Controls in the first view

Pass the `controls` of the description to `renderFirstView`, and the HTML has the attribution and the built-in
controls (`navigation()`, `scale()`, `fullscreen()`, `geolocate()`, `globe()`, `terrain()` and `colorScheme()` of
`@map-jr/map-jr-gl/controls`) as static markup, with the style sheet of the controls. Each control has the classes,
the corner and the look that it has in the map, so the map takes over with no visible change: the map removes the
markup and its style sheet together with the SVG, and shows its own controls in the same places.

```js
import {renderFirstView} from '@map-jr/map-jr-gl/server';
import {navigation, scale} from '@map-jr/map-jr-gl/controls';

const {html} = await renderFirstView({
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [-74.0065, 40.7085],
  zoom: 13.6,
  width: 800,
  height: 500,
  controls: [navigation(), scale()],
});
```

The Vue component and `renderElement` do this with the `controls`, `locale`, `nonce`, `minZoom`, `maxZoom`, `projection`
and `attribution` of the description, and no option is needed. With React or Svelte, call
`renderFirstView(firstViewOptions(description))`, which passes the same fields (`attribution: false` of the
description is `attribution: false` of the options, and its other `attribution` options are `attributionOptions`).
Without the helper, pass these fields to `renderFirstView` by hand.

- The scale has the length that it has at the center of the first view. The compass shows the bearing of the view and, as the live control does, the roll (unless `visualizeRoll` is `false`) and, with `visualizePitch: true`, the pitch.
- A button of the first view does nothing until the map takes over. When the map never takes over (the style does not
  load, or the script does not run), the markup stays, its buttons stay without effect, and the buttons of the map stay
  hidden. The map fires `error` for a style that does not load, and the page can listen for it and remove the markup. A control from `custom()` is left out, because
  the server cannot draw an element that the page makes.
- The attribution has the form that the map shows at the width of the element, whatever `width` the server renders
  at: folded to a button in an element narrower than 640.5 CSS pixels, and in full in a wider one. The reference of
  [`renderFirstView`](../reference/server.md#renderfirstview) has the exact rule.
- With `colorScheme: 'auto'`, the style sheet follows the color scheme of the browser, or `darkModeSelector` when the
  options have it, and the control `colorScheme()` has both icons, of which the browser shows one. The picture has
  both schemes (see [Follow the color scheme of the browser](#follow-the-color-scheme-of-the-browser)). The map in the
  browser follows the same [`darkModeSelector`](../reference/description.md#darkmodeselector) of the description, so
  on a page whose class and browser differ, the scheme does not change when the map takes over.
- With a [Content Security Policy](loading.md#content-security-policy), pass the `nonce` of the description. The
  position and size of the picture and of the credits are rules of a style sheet that has the nonce. Without a `nonce`,
  they are `style` attributes, which a policy with `style-src` and no `'unsafe-inline'` blocks. The element
  `<map-jr>` that `renderElement` writes still has a `style` attribute that the policy blocks.
- Each map carries its own copy of the style sheet of the controls, so the output for a page with several maps grows
  with each map.

The entry `@map-jr/map-jr-gl/maplibre-compat` has no description, so it has no server render of its own. Its controls
also have another look than those of the main API, which the markup has, so the markup of `controls` does not match
the controls of a map of that entry.

## Load the tiles while the script loads

The `tiles` of the result of `renderFirstView` and of `renderToSVG` are the vector tile URLs that the live map requests
for the same view. They leave out the tiles of a PMTiles archive, which the map reads with range requests of the
archive. Write a preload link for each one into the head of the page, and the browser loads the tiles at the same time
as the script:

```js
import {renderFirstView} from '@map-jr/map-jr-gl/server';

const {html, tiles} = await renderFirstView({
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [-74.0065, 40.7085],
  zoom: 13.6,
  width: 800,
  height: 500,
});
const head = tiles
  .map(url => `<link rel="preload" as="fetch" crossorigin href="${url}">`)
  .join('\n');
```

`renderToSVG` returns the same `tiles`, with the SVG and the attribution as separate values, for a page that places
them itself.

## Handle a render that fails

`renderToSVG`, `renderFirstView` and `renderToImage` reject when the style, a TileJSON file, a tile or the sprite
cannot be loaded. A tile with the status 404 or 204 is an empty tile, and the render continues. With
`inlineImages`, an `image` source whose image has the status 404 or 204 is left out with the warning E3203. In other
cases the renderer returns no part of a map. Catch the error and send the page without the first view: the map then
draws in the browser as it does without a server.

The Vue component and `renderElement` do this themselves. They write the error to the console of the server, and
the Vue component also emits it as `error` when it has a listener for `error`.

A host that does not answer delays the page by 10 seconds for one request and by 30 seconds at most for a render.
For a page that a visitor waits for, set a smaller [`timeout`](../reference/server.md#limits-for-requests). In the
Vue component, set it in the `ssr` prop: `:ssr="{timeout: 3000}"`.

```js
import {renderFirstView} from '@map-jr/map-jr-gl/server';

const {html, tiles} = await renderFirstView({
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [-74.0065, 40.7085],
  zoom: 13.6,
  width: 800,
  height: 500,
  timeout: 3000,
}).catch(error => {
  console.warn(error.message);
  return {html: '', tiles: []};
});
```

The renderer keeps no result and no tile. For the same options and the same tiles it returns the same SVG, so keep
the result in a cache by the style, the view and the size.

## Limit the requests of the server

The requests of a render come from your server. When the style or the view comes from a visitor or from another
party, limit the time, the size of a response and the hosts:

```js
import {renderToSVG} from '@map-jr/map-jr-gl/server';

const {svg} = await renderToSVG({
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [-74.0065, 40.7085],
  zoom: 14.3,
  width: 800,
  height: 500,
  timeout: 5000,
  requestTimeout: 2000,
  maxBytes: 4 * 1024 * 1024,
  allowHosts: ['styles.map-jr.org', 'tiles.openfreemap.org'],
});
```

The render rejects when a limit is reached, with a message that names the option. `allowHosts` must name every host
of the style: the host of the style, of its TileJSON files, of its tiles and of its sprite. `maxTiles` (default
`1000`) limits the tiles that the view can need from one source, and `width` and `height` are at most 16384 CSS
pixels. See [Limits for requests](../reference/server.md#limits-for-requests) for what each limit measures.

### Cache the requests of the server in a Vue or Nuxt page

The `ssr` prop of `<MapJr>` (`@map-jr/map-jr-gl/vue`) takes the same limits and a `fetch` function, which the render
uses for each request. A page can pass a `fetch` that caches the style, the tiles and the glyphs. In Nuxt, write the
function under `import.meta.server`, so that the client build drops it:

```vue
<script setup>
import {MapJr} from '@map-jr/map-jr-gl/vue';

const cache = new Map();
// The client build replaces `import.meta.server` with `false` and drops the
// function.
const ssr = import.meta.server
  ? {
      width: 800,
      height: 500,
      fetch: (url, init) => {
        const key = String(url);
        if (!cache.has(key)) cache.set(key, fetch(url, init));
        return cache.get(key).then(response => response.clone());
      },
    }
  : true;
</script>

<template>
  <MapJr
    map-style="https://styles.map-jr.org/1/elevation-zero.json"
    :initial-view="{center: [-74.0065, 40.7085], zoom: 14.3}"
    :ssr="ssr"
  />
</template>
```

In Nuxt, the option [`cache`](../reference/nuxt.md#cache-the-requests-of-the-server-render) of the module
`@map-jr/map-jr-gl/nuxt` does this for every `<MapJr ssr>` of the application, with the storage of Nitro, and the
page passes no `fetch`.

The browser renders the SVG that came from the server and does not read `ssr` again. A key of `ssr` that the page
does not list in [The `ssr` prop of `<MapJr>`](../reference/server.md#the-ssr-prop-of-mapjr) gets a warning with the
code E3303 from the server render.

## Make the server render smaller

The server render does not need all the detail of the live map, because the map draws over it a moment later. A
style sets changes for the server render in the metadata of a layer, under the key `map-jr:ssr`. MapLibre GL JS
ignores this key. The styles of `https://styles.map-jr.org/1/` already hide the road labels, the points of interest,
the buildings and the casings of the roads in the server render.

`renderFirstView` (and so `renderElement` and the `ssr` prop) also draws coarser shapes than `renderToSVG` for any
style: fill and fill-extrusion layers get `simplify: 3` and `minSize: 8`, and line layers get `simplify: 2`. On
OpenFreeMap Liberty at 1024 by 768 pixels, this makes the first view 27% to 44% smaller after gzip (see
[Size and speed](size-and-speed.md#download-size)). For more detail in a first view, set `simplify` and `minSize` of
the layer lower, for example `overrides: {water: {simplify: 0.6, minSize: 0.8}}`.

A style sets `simplify`, `minSize`, `precision` and `tileZoomOffset` for all its layers in `metadata["map-jr:ssr"]` at its root (see
[Defaults of the style](../reference/server.md#defaults-of-the-style)).

For a style that you do not write yourself, pass the same changes as `overrides`, by the id of the layer. The ids
and the `map-jr:ssr` entries are in the `layers` of the style JSON, which the URL of the style returns. A value of
`overrides` overrides the value of `map-jr:ssr` in the style. This render shows the road labels that the style hides:

```js
import {renderToSVG} from '@map-jr/map-jr-gl/server';

const {svg} = await renderToSVG({
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [-74.0065, 40.7085],
  zoom: 14.3,
  width: 800,
  height: 500,
  overrides: {road_label_1: {hidden: false}, road_label_2: {hidden: false}},
});
```

`overrides: false` renders the style with no server change, with every layer and label of the live map. See
[`overrides`](../reference/server.md#overrides) for each key.

The page [Tune the first view](https://map-jr.org/ssr) of the site renders the first view of a style in your browser
and gives the bytes of each layer, at several kinds of places and zooms. It suggests changes for the layers of the
style, and you copy the result as the `ssr` prop of `MapJr`, as the options of `renderFirstView` or as `map-jr:ssr`
for the layers of the style.

`tileZoomOffset: 2` builds the render from vector tiles of two zoom levels lower. The server then loads fewer tiles,
and the render has coarser shapes and fewer labels. Use it for a first view, not for an image that must look like the
live map. See [`tileZoomOffset`](../reference/server.md#tilezoomoffset).

## Create an image

[`renderToImage`](../reference/server.md#rendertoimage) converts the render to a JPEG, WebP or PNG image, for an email
or a link preview. It needs a `Renderer` of Takumi, a library that converts HTML and SVG to images, as
`rasteriser`. The library works with Takumi 2.20. On Node.js, install `@takumi-rs/core`:

```sh
npm install @takumi-rs/core
```

```js
import {writeFile} from 'node:fs/promises';
import {renderToImage} from '@map-jr/map-jr-gl/server';
import {Renderer} from '@takumi-rs/core';

const {image} = await renderToImage({
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [-74.0065, 40.7085],
  zoom: 14.3,
  width: 800,
  height: 500,
  rasteriser: new Renderer(),
  format: 'webp',
  pixelRatio: 2,
});
await writeFile('manhattan.webp', image);
```

The result also has `attribution`, the credits of the sources as a list of HTML strings, as `renderToSVG` returns it.
The image does not draw them, so show them next to the image in the page or the email.

In Nuxt, the component [`MapJrImage`](../reference/nuxt.md#static-images-mapjrimage) of the module puts such an image
into a page with its attribution, and the server renders and keeps the image.

On Cloudflare Workers, use the WebAssembly build `@takumi-rs/wasm`, and initialize it once for each instance of the
Worker. Wrangler imports a `.wasm` file as a `WebAssembly.Module` with its default rules:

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

With the WebAssembly build, use `format: 'jpeg'` or `'png'`. That build writes a WebP image only as a lossless image,
which is larger than its JPEG. One render takes a few hundred milliseconds of CPU time, so keep the image in a cache.

In Nuxt, the module `@map-jr/map-jr-gl/nuxt` chooses the build of Takumi for the Nitro preset and initializes it:
import `getRasteriser` from [`#map-jr-gl/rasteriser`](../reference/nuxt.md#images-on-the-server-map-jr-glrasteriser).

An SVG is sharp at each size, but its size grows with the detail of the map. An image has a size that changes little
with the detail, and its sharpness is set by `pixelRatio`.

## Memory

The numbers in this section come from one setup: Linux with glibc 2.39 (Ubuntu), 4 vCPUs, Node.js 22.23 and Takumi
2.20. The view is Paris at zoom 12 with the Liberty style of OpenFreeMap, 1280 × 800 pixels, with the tiles read from a
disk cache and a JPEG as the image. The numbers differ on other systems, in particular on musl and on macOS, which use
other allocators. Read them as an order of magnitude.

An idle Node.js process with the library loaded uses 55 MB of resident memory. The peak of one render, and of four
renders that start together, is in this table:

| Render                           | Resident memory at the peak | JavaScript heap at the peak |
| -------------------------------- | --------------------------- | --------------------------- |
| One `renderToSVG`                | 176 MB                      | 46 MB                       |
| One `renderToImage`              | 176 MB                      | 48 MB                       |
| Four `renderToSVG` in parallel   | 303 MB                      | 119 MB                      |
| Four `renderToImage` in parallel | 354 MB                      | 123 MB                      |

After each render, the JavaScript heap returns to 9 to 11 MB once the garbage collector has run. It did not grow over
60 renders of four different views in a row, so a render does not keep its tiles, its style or its result.

The resident memory of the process does not return to its value before the render, and it grows with the number of
renders. This table gives the highest resident memory of a process after 60 renders:

| Renders                            | Default       | `MALLOC_ARENA_MAX=2` | `MALLOC_ARENA_MAX=1` |
| ---------------------------------- | ------------- | -------------------- | -------------------- |
| 60 `renderToSVG`, one at a time    | 317 MB        | 298 MB               | 296 MB               |
| 60 `renderToImage`, one at a time  | 404 to 420 MB | 326 MB               | 306 MB               |
| 60 `renderToImage`, four at a time | 582 to 608 MB | 502 MB               | 482 MB               |

The growth of image renders is not a leak of the JavaScript heap. The native threads of Takumi allocate memory, and
glibc gives each thread its own memory arena. An arena keeps freed memory for reuse instead of returning it to the
system, so the resident memory adds up the high points of the threads.

On Linux with glibc, set the environment variable `MALLOC_ARENA_MAX` before the process starts, to limit the number of
arenas. `MALLOC_ARENA_MAX=2` bounds the resident memory of image renders, and `1` bounds it further. This guide did not
time the renders with the setting, so check the time of your renders when you use it.

```sh
MALLOC_ARENA_MAX=2 node server.js
```

With 150 `renderToImage` renders in a row, one at a time, over four views, the resident memory was 369 MB after 30
renders and 387 MB after 150 by default. With `MALLOC_ARENA_MAX=2` it was 294 MB after 30 renders and 319 MB after 150.
The option `cacheMaxBytes: 0` of Takumi did not lower the resident memory of 60 image renders: the peak was 420 MB, and
415 MB without the option. A run with other views, other sizes or more renders can reach other values.

Each render that runs at once adds to the memory. In these runs, each additional image render added about 60 MB, and
each additional SVG render about 40 MB. A server that renders images reaches about 400 MB after many renders in a row,
and more with parallel renders, so limit the number of renders that run at once.

## Export an SVG in the browser

`renderToSVG` also runs in a page. This module saves the view as an SVG file when the user clicks a button. Without
a bundler, map `@map-jr/map-jr-gl/server` to the file `dist/server.js` of the package with an import map.

```js
import {renderToSVG} from '@map-jr/map-jr-gl/server';

// The page has <button id="export">Save as SVG</button>.
document.querySelector('#export').addEventListener('click', async () => {
  const {svg} = await renderToSVG({
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    center: [-74.0065, 40.7085],
    zoom: 14.3,
    width: 800,
    height: 500,
    inlineImages: true,
  });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([svg], {type: 'image/svg+xml'}));
  link.download = 'manhattan.svg';
  link.click();
  // Some browsers cancel the download when the URL is revoked at once.
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
});
```

The style, the tiles and the sprite must allow requests from the page (CORS), as for the live map. To export the view
that a map shows, pass its `center`, `zoom` and `bearing`.

## Markers in the render

The server renderer draws the markers that a symbol layer draws. A marker of that kind is a point of `data` that a
layer with `icon-image` shows, with an SVG in [`images`](../reference/description.md#images). The server renderer
accepts `images`, `data` and `layers` with the same values as the map, and it fills the slots of an image that is a
template from the properties of each point. Every render function draws these markers, `renderToImage` included.
This example belongs to `@map-jr/map-jr-gl/server`.

```js
import {renderToSVG} from '@map-jr/map-jr-gl/server';

const pin =
  '<svg viewBox="0 0 24 31"><path fill="{{color}}" stroke="#fff" d="M12 30C12 30 2 17 2 11a10 10 0 0 1 20 0c0 6-10 19-10 19z"/></svg>';
const point = (color, lng, lat) => ({
  type: 'Feature',
  properties: {color},
  geometry: {type: 'Point', coordinates: [lng, lat]},
});

const {svg} = await renderToSVG({
  style: {version: 8, sources: {}, layers: []},
  center: [-74, 40.7],
  zoom: 11,
  width: 400,
  height: 300,
  images: {pin},
  data: {
    places: {
      type: 'FeatureCollection',
      features: [
        point('#d6453d', -74.006, 40.7128),
        point('#2f7fd1', -73.9857, 40.7484),
      ],
    },
  },
  layers: [
    {
      id: 'places',
      type: 'symbol',
      source: 'places',
      layout: {'icon-image': 'pin', 'icon-anchor': 'bottom'},
    },
  ],
});
console.log(svg.includes('#d6453d'), svg.includes('#2f7fd1'));
```

The render applies the collision rules of the layer. Without `icon-allow-overlap: true`, a marker that overlaps one
that is already placed is left out, so two points that are a few pixels apart give one marker. In a test of two such
points, the SVG had one icon without `icon-allow-overlap` and two with it.

The server renderer does not draw these, because they are elements of the page and not layers:

- The elements that [`map.overlay`](../reference/map.md#overlay) places, and the `Marker` and `Popup` of
  `@map-jr/map-jr-gl/maplibre-compat`. The renderer has no option for them.
- Anything else that the page script adds to the page, because the render has only what the style, `layers` and
  `data` describe.

The first view of the page shows the markers of the symbol layers. When the map takes over, it removes the first view
once it has loaded the tiles of its first view, and its own layers draw the same markers. The map adds the elements of
`overlay`, `Marker` and `Popup` when the code that creates them runs, so they appear after the first view and not with
it. To have a marker in the first view, draw it with a symbol layer.

## What the server renderer does not draw

The server renderer leaves out color relief and heatmap layers, `line-pattern`, and video and canvas sources. The live
map draws them when it takes over. [What the server renderer does not draw](../reference/server.md#what-the-server-renderer-does-not-draw)
lists each case and what the render shows instead.

A view with `pitch` is drawn with the projection of the map, up to `maxPitch` (60 by default). `renderToSVG` and
`renderToImage` draw lines thinner farther from the camera, as the map does. In a first view (`renderFirstView` and
`renderElement`), a solid line has one width. [A view with pitch](../reference/server.md#a-view-with-pitch) lists
each difference.

The first view of `renderFirstView` writes an `@font-face` rule for each web font of `font-faces` of the style and of
`fonts` of the description, so that it shows the labels in those fonts before the map loads
([Web fonts](../reference/server.md#web-fonts)). The SVG of `renderToSVG` has no `@font-face` and uses the fonts of the
page that shows it. Set `fontFamily` to the font of the live map.

The server measures each label with the glyph files of the style (`glyphs`), and it estimates the width of a character
that no glyph file has. Where labels are close together and the server estimated their widths, it can show a different
label than the live map shows. For an image, register the font files with `renderer.registerFont(bytes)` of Takumi before the
render. Text in a script that is not Latin needs this. In Nuxt, the option
[`image.fonts`](../reference/nuxt.md#fonts-of-the-labels-imagefonts) of the module registers fonts for `MapJrImage`.

## See also

- [The server renderer](../reference/server.md): every option, result and error.
- [The description](../reference/description.md): `sources`, `layers`, `data` and `images`, which the server renderer
  accepts with the same values.
