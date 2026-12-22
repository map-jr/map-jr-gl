# Nuxt

The module `@map-jr/map-jr-gl/nuxt` sets up the [Vue components and composables](vue.md) of `@map-jr/map-jr-gl/vue`
in Nuxt. With the module, Vite loads the tile workers in development. The module requires `@nuxt/kit` 3 or 4 as a peer dependency. The module has three options,
[`cache`](#cache-the-requests-of-the-server-render), [`preload`](#preload-the-first-view) and [`image.fonts`](#fonts-of-the-labels-imagefonts), under the key `mapJr` in `nuxt.config.ts`. Any other key has no
effect, and the module warns once when Nuxt starts ([E1241](messages.md#e1241)).

```ts
// nuxt.config.ts
export default defineNuxtConfig({modules: ['@map-jr/map-jr-gl/nuxt']});
```

```vue nuxt
<!-- app/pages/index.vue (pages/index.vue in Nuxt 3) -->
<template>
  <div style="height: 400px">
    <LazyMapJr
      hydrate-on-visible
      ssr
      map-style="https://styles.map-jr.org/1/elevation-zero.json"
      :initial-view="{center: [-74.0065, 40.7085], zoom: 13.6}"
      :controls="[navigationControl()]"
    />
  </div>
</template>
```

## Components, composables and controls

| Name | Kind | Source |
|---|---|---|
| `MapJr`, `MapOverlay`, `MapImage` | Components, and `LazyMapJr` (see [`LazyMapJr`](#lazymapjr)) | [`@map-jr/map-jr-gl/vue`](vue.md) |
| `MapJrImage` | Component (see [Static images](#static-images-mapjrimage)) | The module |
| `useMapJr`, `useMapInstance`, `useMapFeatures`, `useMapSource` | Composables | [`@map-jr/map-jr-gl/vue`](vue.md) |
| `navigationControl`, `scaleControl`, `fullscreenControl`, `geolocateControl`, `terrainControl`, `globeControl`, `colorSchemeControl`, `stylesControl`, `customControl` | Functions that create controls | `navigation`, `scale`, `fullscreen`, `geolocate`, `terrain`, `globe`, `colorScheme`, `styles` and `custom` of `@map-jr/map-jr-gl/controls` |

The controls have longer names than their exports, because `scale` and `navigation` are common words. A file that
imports from `@map-jr/map-jr-gl/controls` itself uses the short names.

The module also adds `@map-jr/map-jr-gl`, `@map-jr/map-jr-gl/vue` and `@map-jr/map-jr-gl/controls` to
`vite.optimizeDeps.exclude`. With Vite 5, the tile workers can fail to load when Vite pre-bundles the
package; this has not been run for this page. Nuxt 4.7.1 with Vite 8.4.2 drew tiles built by the tile workers without
this entry, and the module keeps the entry for older versions of Vite. Without the module, set it yourself:

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  vite: {
    optimizeDeps: {
      exclude: [
        '@map-jr/map-jr-gl',
        '@map-jr/map-jr-gl/vue',
        '@map-jr/map-jr-gl/controls',
      ],
    },
  },
});
```

## `LazyMapJr`

`LazyMapJr` is `MapJr` with the code of the map in a file of its own. With `hydrate-on-visible`, the browser loads
that file and starts the map when the map comes into view, so a page with a map far down loads no map code before
then. With the prop [`ssr`](vue.md#ssr), the page shows the first view from the server.

The Nitro server then
fetches the style and the tiles while it renders the page, within the
[limits for requests](server.md#limits-for-requests) of the server renderer: see
[Server rendering](../guide/server-rendering.md). A route that Nuxt does not render on the server (`ssr: false`)
has no first view, and the map starts in the browser.

`hydrate-on-visible` waits only for a map that the server rendered. A map that the browser creates (after a navigation, or when
its place is known only in the browser) has nothing to hydrate, so it starts immediately. For such a map, set the prop
[`start-on-visible`](vue.md#startonvisible): the map starts when its element is in the viewport, with `MapJr` or with `LazyMapJr`.

The other exports of `@map-jr/map-jr-gl/vue` do not load the code of the map. A component that uses `MapOverlay`,
`MapImage` or `useMapInstance` next to a `LazyMapJr` does not bring that code into the page.

A template ref on `LazyMapJr` with `hydrate-on-visible`, or with another `hydrate-*` prop, holds the wrapper that
Nuxt puts around `MapJr`. It has none of the members of the map, also after hydration. Reach the map in one of these ways:

- `@load` receives the map, as in the example below.
- The default slot receives `map` and `state`: `<LazyMapJr hydrate-on-visible v-slot="{map}">`.
- `useMapInstance()` in a component of your own inside `LazyMapJr` returns a ref with the map.

```vue nuxt
<script setup>
// A shallowRef keeps the map as it is, with no reactive proxy around it.
const map = shallowRef(null);
</script>

<template>
  <div style="height: 400px">
    <LazyMapJr
      hydrate-on-visible
      map-style="https://styles.map-jr.org/1/elevation-zero.json"
      :initial-view="{center: [-74.0065, 40.7085], zoom: 13.6}"
      @load="instance => (map = instance)"
    />
  </div>
  <button @click="map?.moveTo({zoom: 15, duration: 500})">Zoom to 15</button>
</template>
```

Without a `hydrate-*` prop, the template ref on `LazyMapJr` holds [the members of `MapJr`](vue.md#the-template-ref).

## Images on the server: `#map-jr-gl/rasteriser`

The module gives the server code of the application the rasterizer that
[`renderToImage`](server.md#rendertoimage) needs. Import `getRasteriser` from `#map-jr-gl/rasteriser` in a file of
`server/`:

```ts
// server/routes/manhattan.jpg.ts
import {renderToImage} from '@map-jr/map-jr-gl/server';
import {getRasteriser} from '#map-jr-gl/rasteriser';

export default defineEventHandler(async event => {
  const {image, contentType} = await renderToImage({
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    center: [-74.0065, 40.7085],
    zoom: 14.3,
    width: 800,
    height: 500,
    rasteriser: await getRasteriser(),
  });
  setResponseHeader(event, 'content-type', contentType);
  return image;
});
```

`getRasteriser()` returns a promise of a `Renderer` of Takumi. The first call creates it, and later calls return the
same one: a Node.js server has one, and a Worker has one for each instance. The module chooses the build of Takumi by
the Nitro preset, and the application installs that package. Both packages are optional peer dependencies of
`@map-jr/map-jr-gl`, version 2.20 or later.

| Nitro preset | Package |
|---|---|
| A preset for an edge runtime: `cloudflare-module`, `cloudflare-pages`, `cloudflare-durable`, `vercel-edge`, `netlify-edge`, `deno-deploy` | `@takumi-rs/wasm` |
| Any other preset (`node-server`, `vercel`, `netlify`, `bun` and others), `nuxt dev`, and the prerendering of routes (`nuxt generate`) | `@takumi-rs/core` |

```sh
npm install @takumi-rs/core
```

- With an edge preset, the module turns on the support of Nitro for WebAssembly (`nitro.experimental.wasm`). The
  WebAssembly file of Takumi then counts toward the size limit of the Worker.
- With `@takumi-rs/wasm`, use `format: 'jpeg'` or `'png'`: see [Images on Cloudflare Workers](server.md#images-on-cloudflare-workers).
- When server code imports `#map-jr-gl/rasteriser` and the package for the preset is not installed, the build stops with
  the error [E3392](messages.md#e3392), which names the package. An application that does not import
  `#map-jr-gl/rasteriser` needs neither package.
- An application whose routes are prerendered and also served by an edge preset needs both packages, because the
  prerendering runs in Node.js.
- The module adds the types of `#map-jr-gl/rasteriser` to the TypeScript configuration of the server
  (`.nuxt/tsconfig.server.json`).

## Cache the requests of the server render

With the option `cache`, the Nitro server keeps the responses that the server render of `<MapJr ssr>` requests (the
style, its TileJSON files, the sprite and the glyphs) in the storage of Nitro. A later render of a page reads them
from the store and saves the time of the requests. The cache is off by default.

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ['@map-jr/map-jr-gl/nuxt'],
  mapJr: {cache: true},
});
```

`cache` is `false`, `true` or an object. `true` is the object with the defaults. The keys are the names of the
options of `defineCachedFunction` of Nitro:

| Key | Type | Default | What it does |
|---|---|---|---|
| `maxAge` | number | `3600` | The time in seconds that a response stays fresh. The `Cache-Control` header of the response does not change it. |
| `swr` | boolean | `true` | Whether a render takes a response that is older than `maxAge` from the store and fetches it again in the background. With `false`, the render waits for the new response. |
| `base` | string | `'map-jr'` | The storage mount of Nitro that keeps the responses. |
| `tiles` | boolean | `false` | Whether the cache also keeps the tiles. |

- **The store.** When the application has no mount with the name of `base` in `nitro.storage`, the module mounts a
  cache in memory there: the `lru-cache` driver of unstorage, which keeps at most 64 MiB and drops the responses that
  were used least recently. Each process of the server, and each instance of a Worker, then has a cache of its own. A
  mount of `nitro.devStorage` replaces it in `nuxt dev`. Mount a shared store, such as Redis, under that name to share
  the cache:

  ```ts
  // nuxt.config.ts
  export default defineNuxtConfig({
    modules: ['@map-jr/map-jr-gl/nuxt'],
    mapJr: {cache: {base: 'map-jr', maxAge: 86400}},
    nitro: {
      storage: {'map-jr': {driver: 'redis', url: 'redis://localhost:6379'}},
    },
  });
  ```

- **What the cache keeps.** It keeps a response with a status from 200 to 299 and a body of at most 8 MiB, with its
  status, its headers and its body. A response with another status, a larger body, a request that is not `GET`, and a
  URL that is not `http:` or `https:` pass through. A `Cache-Control: no-store` of a response does not stop the cache
  from keeping it.
- **The key.** The key of a response is the URL, with `redirect: 'manual'` kept apart. The headers of the request, such
  as `Authorization` or `Accept`, are not part of it, so do not use the cache for a URL whose response depends on them.
  A request with one `Range` header (`bytes=start-end`) has the range in its key, so the reads of a PMTiles archive are
  kept apart.
- **Range reads.** A response to a range request is kept only when its status is 206 and its `Content-Range` starts at the
  requested byte: the whole file that a server sends when it ignores `Range` is not kept. The key has no `ETag`, so a
  replaced archive at the same URL shows its old ranges until `maxAge` ends (give each version of an archive its own file
  name). A request with any other form of `Range`, such as several ranges, passes through.
- **Memory.** The 64 MiB bound the stored data. They do not bound the memory of the requests in progress: each of those
  holds a response of up to 8 MiB, and a server that renders many pages in parallel can use more.
- **Tiles.** With `tiles: false`, the cache leaves out a URL whose
  path ends in three numbers (`/{z}/{x}/{y}`, with an optional `@2x` and extension), and a response of the type
  `application/x-protobuf` or `application/vnd.mapbox-vector-tile`. A tile URL of another form is kept. For the range reads of a PMTiles archive, `tiles: false` keeps the
  reads that start at byte 0 (the header, the root directory and the metadata), and `tiles: true` keeps every read of
  one range, which adds the leaf directories and the tiles. Each read is a response of at most 8 MiB.
- **Glyph files.** The cache keeps the glyph files of the labels with `tiles: false` too, although their type is
  `application/x-protobuf`. A glyph file is a URL whose path ends in its range, such as `/0-255.pbf`.
- **A store that fails.** When a read or a write of the store fails, the render goes on without the cache for one
  minute and then tries the store again. The server warns once for each process with [E3393](messages.md#e3393).
- **A `fetch` of the page.** A `fetch` in the `ssr` prop of `<MapJr>` replaces the cache for that map.
- **The client.** The cache runs on the server only, and the client bundle has no code of it.
- **A wrong value.** A value of `cache` or of one of its keys that the module does not take turns the cache off, and
  the module warns with [E13393](messages.md#e13393) when Nuxt starts.

## Preload the first view

With the option `preload: true`, the server writes a `<link rel="preload" as="fetch" crossorigin="anonymous">` into the
head of the page for each tile, each glyph file and each file of the sprite of the first view of a `<MapJr ssr>`. The
browser then requests these files while it loads the page script. The option is `false` by default, because the browser
also requests the files for a visitor who leaves the page before the map starts.

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ['@map-jr/map-jr-gl/nuxt'],
  mapJr: {preload: true},
});
```

On a slow network, the links make a map with labels and icons idle sooner. The module writes no links for the style
and the TileJSON files, because those links do not make the map idle sooner.

The files need a `Cache-Control` header that allows caching, because the map can request them from a worker, which
reads a preloaded file from the HTTP cache. Chromium writes the warning "was preloaded using link preload but not used
within a few seconds" for each of them, although it requests each file once.

- **Which files.** The links name the files of `tiles` and `resources` of [`renderFirstView`](server.md#firstviewresult):
  the tiles that the server render requested, the glyph files of the text of the labels, and the sprite. A tile of a
  PMTiles archive has no link. A page with two maps gets the links of both.
- **The sprite.** The sprite has links for the pixel ratios 1 and 2, each with a `media` query (`(max-resolution: 1dppx)`
  and `(min-resolution: 1.01dppx)`), so that the browser loads only the files that the map uses on its screen.
- **The client.** The links are written on the server only, and the client bundle has no code of them.
- **Without the module.** In Vue without Nuxt, listen for the event [`tiles`](vue.md#events) of `<MapJr>` and write the links
  with the head tool of the application, as [`FirstViewResource`](server.md#firstviewresource) shows.
- **A wrong value.** A value of `preload` other than `true` or `false` writes no links, and the module warns with
  [E13394](messages.md#e13394) when Nuxt starts.

## Static images: `MapJrImage`

`MapJrImage` shows a map as an image that the server renders. The page gets an `<img>` with `srcset` and the
attribution of the sources as HTML under it, and it loads no map code. The component needs the package of Takumi that
[`#map-jr-gl/rasteriser`](#images-on-the-server-map-jr-glrasteriser) names for the Nitro preset.

```vue nuxt
<!-- app/pages/battery.vue -->
<template>
  <MapJrImage
    map-style="https://styles.map-jr.org/1/elevation-zero.json"
    :initial-view="{center: [-74.0065, 40.7085], zoom: 13.6}"
    alt="Map of Lower Manhattan"
  />
</template>
```

| Prop | Type | Default | Description |
|---|---|---|---|
| `alt` | `string` | required | The text of the image. Without it, the development build prints the error [E3395](messages.md#e3395). |
| `width`, `height` | `number` | `800`, `500` | The size of the image in CSS pixels. |
| `format` | `'jpeg' \| 'png' \| 'webp'` | `'jpeg'` | The format of the image. Lossy `'webp'` works only with `@takumi-rs/core`. |
| `quality` | `number` | `75` | The quality of a `'jpeg'` or `'webp'` image. |
| `pixel-ratios` | `number[]` | `[1, 2]` | The pixel ratios of the images of `srcset`. The first one is also `src`. |
| `first-view` | `boolean \| FirstViewSettings` | `false` | Whether the image applies the settings of the style for the first view, as [`firstView`](server.md#firstview) of `renderToImage`. Without it, the image draws the style as the map draws it. |
| `attribution` | `false \| AttributionOptions` | | `false` shows no attribution. `customAttribution` adds credits, in the order of [`attribution`](description.md#attribution). `compact` has no effect. |

The other props are fields of the description, as the props of [`MapJr`](vue.md) with the same names: `map-style`
(required), `initial-view`, `view`, `sources`, `layers`, `terrain`, `sky`, `light`, `projection`, `images`, `sprite`,
`data`, `fonts`, `font-family`, `color-scheme`, `global-state`, `max-pitch`, `padding`, `render-world-copies`,
`max-bounds` and `center-elevation`. The server renders `color-scheme="auto"` as `'light'`.

`sky` and `light` replace the `sky` and the `light` of the style, and `null` removes them. The server draws the
`projection` types `globe`, `mercator` and `identity`. It draws any other projection as Mercator and writes the
warning [E13208](messages.md#e13208) once. When the route answers 404 for an image, the map that the browser draws instead uses the projection as set.

The image draws all the layers of the style, as the map does. The prop `first-view` makes it lighter: with `true`, the
image applies `metadata["map-jr:first-view"]` of the style, which can hide layers and labels, and the coarser
defaults of `simplify` and `minSize` of [`renderFirstView`](server.md#renderfirstview). An object such as
`:first-view="{precision: 2}"` applies them too, with its values for all layers. The map that the browser draws when
the route answers 404 draws the full style.

The component renders this HTML. The class names are for the CSS of the application.

```html
<figure class="map-jr-image">
  <img
    src="/_map-jr/<hash>.jpg"
    srcset="/_map-jr/<hash>.jpg 1x, /_map-jr/<hash>-2x.jpg 2x"
    width="800"
    height="500"
    alt="…"
  />
  <figcaption class="map-jr-image-attribution">
    © <a href="…">OpenStreetMap</a>
  </figcaption>
</figure>
```

How the image is made:

- When the server renders the page, the component writes its options into the Nitro storage `map-jr-image`, under a
  hash of the options that the server computes: the first 128 bits of the SHA-256 of their JSON, as 32 hexadecimal
  digits. The hash is the name of the image in `/_map-jr/<hash>.jpg`, `/_map-jr/<hash>-2x.jpg` and so on.
- The route `/_map-jr/**` renders an image with [`renderToImage`](server.md#rendertoimage) at the first request, and it
  keeps the bytes in the same storage. A later request reads them from there. The response has
  `cache-control: public, max-age=86400`.
- The route renders only a hash that a page has written into the storage. It answers 404 for any other hash, and for a
  pixel ratio or a format that the page did not ask for. With fixed props, a visitor cannot make the server render other
  maps. When the props depend on the request (a query parameter, for example), each request can register a new image.
- A server process registers at most 1000 new images, and it does not register options with more than 100 000
  characters of JSON or more than 4 pixel ratios. It prints [E4071](messages.md#e4071) once and registers no more, the
  route answers 404 for such an image, and the browser draws the map instead.
- A request cannot choose the hash under which its options are registered, so a page whose props depend on the request
  cannot replace the image of another page. Under a hash that belongs to other options, which only a collision of
  SHA-256 can give, a server render replaces that entry and removes its images.
- One image renders at a time in a server process, to bound the memory (see
  [Memory](server.md#memory-of-a-server-that-creates-images)). The server render that finds the attribution of an image waits in the
  same queue. The first request of an image takes from a fraction of a second to a
  few seconds, so prerender the pages or keep the storage.
- `nuxt generate` writes each image of a prerendered page as a file of `.output/public/_map-jr/`.

Limits:

- The storage `map-jr-image` is in memory unless the application mounts it (`nitro.storage` in `nuxt.config.ts`).
  In memory, the images are lost when the server restarts. On a preset with several instances, such as a serverless or
  an edge preset, an instance does not see what another one has written: mount the storage on a shared driver there,
  such as Redis or Cloudflare KV.
- When the browser renders the component without a server render, after a navigation in the application or after a
  change of a prop, the route knows the hash only if a server render has written the same options before. The browser
  computes the hash with `crypto.subtle`, which a page has only in a secure context (HTTPS or `localhost`): on a page of
  plain HTTP the component always draws the map. The component asks `/_map-jr/<hash>.json` first, and it sets no `src` on the `<img>` before the answer, so that no broken image shows.
  - When the route answers 404, the component loads the map code and draws the same description as a map with
    `interactive: false` (no gesture) in a box of the same width and height. The box has `role="img"` and `alt` as
    its `aria-label`, and the attribution is the one that the map draws.
  - A page loads the map code only for this case.
- When the `<img>` of a server render fails to load, because the storage lost the image in a restart or another
  instance answers, the component asks `/_map-jr/<hash>.json`. When the route answers 404, the component draws the map
  in place of the image, as after a navigation.
- When the package of Takumi for the preset is missing, the application builds, and the route answers with the error
  [E3392](messages.md#e3392). When the render of the attribution fails, the page shows the image without it and the
  server prints [E23395](messages.md#e23395).

### Fonts of the labels: `image.fonts`

Takumi draws a label only in a font that is registered with it. The option `image.fonts` names the fonts that the route
`/_map-jr/**` registers. Without it, the images draw every label in the font that Takumi has built in.

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ['@nuxt/fonts', '@map-jr/map-jr-gl/nuxt'],
  mapJr: {image: {fonts: ['Noto Sans']}},
});
```

An entry of the list is one of these:

| Entry | Example | Where the files come from |
|---|---|---|
| The name of a font family, or a `text-font` name | `'Noto Sans'`, `'Noto Sans Bold'` | The module [`@nuxt/fonts`](https://fonts.nuxt.com), which the application installs. |
| An object with a `text-font` name and a file | `{name: 'Noto Sans Bold', src: './fonts/noto-sans-700.woff2'}` | `src` is a path relative to the folder of `nuxt.config.ts`, or an `http:` or `https:` URL. An optional `unicodeRange` is a CSS `unicode-range`, such as `'U+0000-00FF'`. |

The module splits a `text-font` name into a family, a weight and a style, as the server render does for the
`font-family`, `font-weight` and `font-style` of a label: `'Noto Sans Bold Italic'` is the family `Noto Sans` at the
weight 700 in italic.

With a family name, the module adds the family to `fonts.families` of `@nuxt/fonts` with `global: true` and
`preload: false`, whatever the order of the two modules in `modules`:

- `global: true` adds the `@font-face` rules of the family, one rule for each file, to the CSS of every page.
  `preload: false` keeps the font files out of the `<link rel="preload">` of the pages, so a browser downloads a file
  only when a page uses the family.
- A family name alone takes the weights of `@nuxt/fonts` (400 and 700 unless `fonts.defaults.weights` changes them).
  A `text-font` name with a weight or a style takes only that weight and style.
- An entry of the same family in `fonts.families` of `nuxt.config.ts` overrides the one of the module, and it needs
  `global: true` too.

How the fonts reach the images:

- The module puts the font files into the server when Nuxt builds it, so a preset for an edge runtime needs no file
  system. Each file adds its size to the server.
- The route of `MapJrImage` registers the fonts. A route of the application that renders with
  [`#map-jr-gl/rasteriser`](#images-on-the-server-map-jr-glrasteriser) registers its own fonts with
  `renderer.registerFont()` of Takumi.
- When fonts are registered, Takumi draws a family that it does not have in a registered font. The default of
  `font-family` starts with `"Noto Sans"`, so with `fonts: ['Noto Sans']` the images draw every label in Noto Sans.
- Takumi reads WOFF2 and WOFF files. A label in a font of other widths than the server computed is drawn wider or
  narrower (see [Web fonts](server.md#web-fonts)).

The module warns when Nuxt builds, and the images then draw the labels of that font in the fallback font:

| Code | When |
|---|---|
| [E3396](messages.md#e3396) | An entry is neither a name nor an object `{name, src}`, or `image.fonts` is not a list. |
| [E13396](messages.md#e13396) | The list names a family, and `@nuxt/fonts` is not in `modules`. |
| [E23396](messages.md#e23396) | `@nuxt/fonts` found no file for a family of the list. |
| [E33396](messages.md#e33396) | A file of the list could not be read. |
| [E43396](messages.md#e43396) | Takumi did not take a file, at the first image of the route. |

The module registers the component from the entry `@map-jr/map-jr-gl/nuxt-image`. An application does not import that
entry. Outside Nuxt, render the image with [`renderToImage`](server.md#rendertoimage) in a route of the server.

## Replace `MapJr` in a component test

A test environment such as happy-dom or jsdom has no WebGL, so a component test replaces `MapJr` with a stub. The
module registers the named export `MapJr` of `@map-jr/map-jr-gl/vue`, so `mockComponent('MapJr', …)` of
`@nuxt/test-utils` does not replace it. The test then fails with
`No "MapJr" export is defined on the "@map-jr/map-jr-gl/vue" mock`. Replace the export with `vi.mock` of Vitest
instead. This works with the module and without it.

```ts
// test/StoreMap.test.ts, in the environment `nuxt` of @nuxt/test-utils
import {describe, expect, it, vi} from 'vitest';
import {mountSuspended} from '@nuxt/test-utils/runtime';
import StoreMap from '../app/components/StoreMap.vue';

// The stub replaces only MapJr. The other exports of the adapter stay as they
// are.
vi.mock('@map-jr/map-jr-gl/vue', async importOriginal => {
  const {defineComponent, h} = await import('vue');
  return {
    ...(await importOriginal<typeof import('@map-jr/map-jr-gl/vue')>()),
    MapJr: defineComponent({
      props: {mapStyle: String},
      setup:
        (props, {slots}) =>
        () =>
          h(
            'div',
            {'data-test': 'map', 'data-style': props.mapStyle},
            slots.default?.(),
          ),
    }),
  };
});

describe('StoreMap', () => {
  it('passes the style to the map', async () => {
    const wrapper = await mountSuspended(StoreMap);
    expect(wrapper.find('[data-test="map"]').attributes('data-style')).toBe(
      'https://styles.map-jr.org/1/elevation-zero.json',
    );
  });
});
```

`StoreMap.vue` is a component with a `<MapJr map-style="https://styles.map-jr.org/1/elevation-zero.json" />`. In
Vitest without Nuxt, the `vi.mock` call is the same, and `mount` of `@vue/test-utils` replaces `mountSuspended`.

## See also

- [Vue](vue.md) for the props, events and slots of the components.
- [The `ssr` prop of `<MapJr>`](server.md#the-ssr-prop-of-mapjr) for the first view from the server.
- [Create an image](../guide/server-rendering.md#create-an-image-file-for-an-email-or-a-link-preview) for `renderToImage` outside Nuxt.
- [Show a static image of a map in Nuxt](../examples/static-image.md) for `MapJrImage` in a page.
- [Controls](../guide/controls.md) for the options of each control.
