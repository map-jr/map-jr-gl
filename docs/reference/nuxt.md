# Nuxt

The module `@map-jr/map-jr-gl/nuxt` sets up the [Vue components and composables](vue.md) of `@map-jr/map-jr-gl/vue`
in Nuxt. With the module, Vite loads the tile workers in development. The module requires `@nuxt/kit` 3 or 4 as a peer dependency. The module has one option,
[`image.fonts`](#fonts-of-the-labels-imagefonts), under the key `mapJr` of `nuxt.config.ts`. Any other key has no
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
`vite.optimizeDeps.exclude`. When Vite pre-bundles the package in development, the tile workers do not load. Without
the module, set it yourself:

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
then. With the prop [`ssr`](vue.md#ssr), the page shows the first view from the server at once.

The Nitro server then
fetches the style and the tiles while it renders the page, within the
[limits for requests](server.md#limits-for-requests) of the server renderer: see
[Server rendering](../guide/server-rendering.md). A route that Nuxt does not render on the server (`ssr: false`)
has no first view, and the map starts in the browser.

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
- With `@takumi-rs/wasm`, use `format: 'jpeg'` or `'png'`: see [Create an image](../guide/server-rendering.md#create-an-image).
- When server code imports `#map-jr-gl/rasteriser` and the package for the preset is not installed, the build stops with
  the error [E3392](messages.md#e3392), which names the package. An application that does not import
  `#map-jr-gl/rasteriser` needs neither package.
- An application whose routes are prerendered and also served by an edge preset needs both packages, because the
  prerendering runs in Node.js.
- The module adds the types of `#map-jr-gl/rasteriser` to the TypeScript configuration of the server
  (`.nuxt/tsconfig.server.json`).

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
| `attribution` | `false \| AttributionOptions` | | `false` shows no attribution. `customAttribution` adds credits after those of the sources. `compact` has no effect. |

The other props are fields of the description, as the props of [`MapJr`](vue.md) with the same names: `map-style`
(required), `initial-view`, `view`, `sources`, `layers`, `terrain`, `images`, `sprite`, `data`, `fonts`, `font-family`,
`color-scheme`, `global-state`, `max-pitch`, `padding`, `render-world-copies`, `max-bounds` and `center-elevation`.
The server renders `color-scheme="auto"` as `'light'`.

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
  hash of the options. The hash is the name of the image in `/_map-jr/<hash>.jpg`, `/_map-jr/<hash>-2x.jpg` and so on.
- The route `/_map-jr/**` renders an image with [`renderToImage`](server.md#rendertoimage) at the first request, and it
  keeps the bytes in the same storage. A later request reads them from there. The response has
  `cache-control: public, max-age=86400`.
- The route renders only a hash that a page has written into the storage. It answers 404 for any other hash, and for a
  pixel ratio or a format that the page did not ask for. A visitor cannot make the server render other maps.
- One image renders at a time in a server process, because each render that runs beside another adds about 60 MB of
  memory (see [Memory](../guide/server-rendering.md#memory)). The first request of an image of 800 × 500 pixels took
  about 600 ms at the pixel ratio 1 and 2.1 to 2.25 s at 2 (Node.js 22, Takumi 2.20, the tiles from a cache), so
  prerender the pages or keep the storage.
- To find the attribution, the server renders the map as SVG once for each hash. The storage keeps the result.
- `nuxt generate` writes each image of a prerendered page as a file of `.output/public/_map-jr/`.

Limits:

- The storage `map-jr-image` is in memory unless the application mounts it (`nitro.storage` in `nuxt.config.ts`).
  In memory, the images are lost when the server restarts. On a preset with several instances, such as a serverless or
  an edge preset, an instance does not see what another one has written: mount the storage on a shared driver there,
  such as Redis or Cloudflare KV.
- When the browser renders the component without a server render, after a navigation in the application or after a
  change of a prop, the image shows only if a server render has written the same options before. Otherwise the route
  answers 404. The component reads the attribution from `/_map-jr/<hash>.json` then.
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

- The styles of a map name their fonts in `text-font`, and no CSS of the application names them, so `@nuxt/fonts`
  finds the family only with `global: true`. This adds the `@font-face` rules of the family, one rule for each file,
  to the CSS of every page.
- `preload: false` keeps the font files out of the `<link rel="preload">` of the pages, so a browser downloads a file
  only when a page uses the family.
- A family name alone takes the weights of `@nuxt/fonts` (400 and 700 unless `fonts.defaults.weights` changes them).
  A `text-font` name with a weight or a style takes only that weight and style.
- An entry of the same family in `fonts.families` of `nuxt.config.ts` wins over the one of the module, and it needs
  `global: true` too.

How the fonts reach the images:

- When Nuxt builds the server (`nuxt build`, `nuxt generate` and `nuxt dev`), the module reads the font files and writes
  them to the Nitro server assets `map-jr-gl-fonts`. Nitro puts them into the server, so a preset for an edge runtime
  needs no file system. Each file adds its size to the server.
- The route registers the fonts with Takumi before its first image, once for each `Renderer`: once in a Node.js server
  process, and once in each instance of a Worker.
- The route of `MapJrImage` registers them. A route of the application that renders with
  [`#map-jr-gl/rasteriser`](#images-on-the-server-map-jr-glrasteriser) registers its own fonts with
  `renderer.registerFont()` of Takumi.
- When Takumi has a registered font, it draws a family that it does not have in a registered font. The default of
  `font-family` starts with `"Noto Sans"`, so with `fonts: ['Noto Sans']` the images draw every label in Noto Sans.
- Takumi 2.20 reads WOFF2 and WOFF files. The server measures labels with an estimate of the widths, so a label in a
  font of other widths is drawn wider or narrower than the server computed (see [Web fonts](server.md#web-fonts)).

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
- [Create an image](../guide/server-rendering.md#create-an-image) for `renderToImage` outside Nuxt.
- [Show a static image of a map](../recipes/static-image.md) for `MapJrImage` in a page.
- [Controls](../guide/controls.md) for the options of each control.
