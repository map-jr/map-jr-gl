# Nuxt

The module `@map-jr/map-jr-gl/nuxt` makes the components, composables and controls of Map Jr. GL available in every
page, without an import. It works with Nuxt 3 and Nuxt 4. See [Vue and Nuxt](../guide/vue.md) for a step-by-step guide.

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

| Name | What it is |
|---|---|
| `MapJr`, `MapOverlay`, `MapImage` | The [Vue components](vue.md) |
| `LazyMapJr` | [`MapJr` in a file that loads later](#lazymapjr) |
| `MapJrImage` | [A map as an image file](#static-images-mapjrimage), from the entry `@map-jr/map-jr-gl/nuxt-image` |
| `useMapJr`, `useMapInstance`, `useMapFeatures`, `useMapSource` | The [Vue composables](vue.md#usemapjr) |
| `navigationControl`, `scaleControl`, `fullscreenControl`, `geolocateControl`, `terrainControl`, `globeControl`, `colorSchemeControl`, `stylesControl`, `customControl` | The [controls](controls.md), with longer names than in the main API |

## Options of the module

Set the options under `mapJr` in `nuxt.config.ts`:

| Option | Type | Default | What it does |
|---|---|---|---|
| `cache` | `boolean` or an object | `false` | [Keeps the style files on the server](#cache-the-requests-of-the-server-render), so that pages render faster. |
| `preload` | `boolean` | `false` | [Loads the tiles of the first view earlier](#preload-the-first-view). |
| `image.fonts` | a list | | [The fonts of `MapJrImage`](#fonts-of-the-labels-imagefonts). |

## `LazyMapJr`

`LazyMapJr` loads the map's code only when the map needs it. With `hydrate-on-visible`, the map starts when the user
scrolls to it. Add [`ssr`](vue.md#ssr) to show an image of the map before that.

`hydrate-on-visible` applies to a map in the page from the server. For a map that appears after a navigation in the
browser, set [`start-on-visible`](vue.md#startonvisible).

A template ref on `LazyMapJr` with `hydrate-on-visible` does not hold the map. Keep the value of the `load` event
instead:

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

## Cache the requests of the server render

To render a page with `ssr`, the server requests the style, its icons and its fonts. With `cache`, the server keeps
these files, and later pages render faster:

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ['@map-jr/map-jr-gl/nuxt'],
  mapJr: {cache: true},
});
```

Pass an object to change the defaults:

| Key | Type | Default | What it does |
|---|---|---|---|
| `maxAge` | `number` | `3600` | How long a file stays fresh, in seconds. |
| `swr` | `boolean` | `true` | Uses an older file while the server requests a new one. |
| `base` | `string` | `'map-jr'` | The name of the Nitro storage. |
| `tiles` | `boolean` | `false` | Also keeps the tiles. |

The files are in the memory of each server process. To share them between servers, mount a storage with the same name:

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

The cache ignores the headers of a request. Do not use it when a style or a sprite differs from user to user.

## Preload the first view

With `preload`, the page tells the browser which tiles, fonts and icons the first view of a `<MapJr ssr>` needs. The
browser loads them together with the page script, and the map is ready sooner on a slow network:

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ['@map-jr/map-jr-gl/nuxt'],
  mapJr: {preload: true},
});
```

The browser also loads these files for a visitor who leaves the page before the map starts.

## Static images: `MapJrImage`

`MapJrImage` shows a map as an image file from your server, so the page needs no map code. Use it for a map that the
user does not need to move. See [Show a static image of a map in Nuxt](../examples/static-image.md) for a complete page.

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

The server needs a package that draws images. Install `@takumi-rs/core` for a Node.js server, and `@takumi-rs/wasm` for
an edge server such as Cloudflare Workers:

```sh
npm install @takumi-rs/core
```

### The props of `MapJrImage`

| Prop | Type | Default | Description |
|---|---|---|---|
| `alt` **required** | `string` | | The text for screen readers. |
| `width`, `height` | `number` | `800`, `500` | The size of the image in CSS pixels. |
| `format` | `'jpeg' \| 'png' \| 'webp'` | `'jpeg'` | The format of the image. `'webp'` needs `@takumi-rs/core`. |
| `quality` | `number` | `75` | The quality of a JPEG or WebP image. |
| `pixel-ratios` | `number[]` | `[1, 2]` | The images to create for screens of different density. |
| `first-view` | `boolean \| FirstViewSettings` | `false` | Draws less detail, with the [settings of the style for a first view](server.md#firstview). |
| `attribution` | `false \| AttributionOptions` | | The [attribution](description.md#attribution) under the image, or `false` to hide it. |

The component also accepts the props of [`MapJr`](vue.md#props) that change what the map shows, such as `map-style`,
`initial-view`, `layers`, `data` and `terrain`. Style the image with the classes `map-jr-image` and
`map-jr-image-attribution`.

### Where the images are stored

The server draws an image at its first request, and keeps the image in the Nitro storage `map-jr-image`. `nuxt generate`
writes the images as files.

The storage is in memory by default. If your app runs on several servers or on an edge server, mount a shared storage
with the name `map-jr-image` in `nitro.storage`. When the server does not find an image, the browser draws the map
instead.

The server prepares an image when it renders the page. When the user opens the page by a link and the server has not
rendered this page before, the browser also draws the map. For pages that users open by a link, create the image in
[a server route](#images-on-the-server-map-jr-glrasteriser), and show the image with `<img>`.

### Fonts of the labels: `image.fonts`

Name the fonts that the images need for their labels. This example uses the module
[`@nuxt/fonts`](https://fonts.nuxt.com) to find the files:

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ['@nuxt/fonts', '@map-jr/map-jr-gl/nuxt'],
  mapJr: {image: {fonts: ['Noto Sans']}},
});
```

For a font file of your own, write an object with the `text-font` name of the style and the file:

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ['@map-jr/map-jr-gl/nuxt'],
  mapJr: {
    image: {
      fonts: [{name: 'Noto Sans Bold', src: './fonts/noto-sans-700.woff2'}],
    },
  },
});
```

## Images on the server: `#map-jr-gl/rasteriser`

To create an image in a server route of your own, pass `getRasteriser()` to [`renderToImage`](server.md#rendertoimage).
It uses the same package as `MapJrImage`:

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

## Replace `MapJr` in a component test

A test environment has no WebGL, so replace `MapJr` in a component test. Use `vi.mock`, because `mockComponent` of
`@nuxt/test-utils` does not replace this component:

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

## See also

- [Server rendering](../guide/server-rendering.md), for the first view and for image files
- [Vue](vue.md), for the props and events of each component
