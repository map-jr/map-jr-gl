# Show a static image of a map in Nuxt

An image of a map loads faster than a map that the user can move, because the page loads no map code. Use it for a list
of places or for a page where the user only needs to see a location. `MapJrImage` renders the image on the server.

Install Map Jr. GL and the package that creates the images:

```sh
npm install @map-jr/map-jr-gl @takumi-rs/core
```

Add the module to `nuxt.config.ts`:

```ts nocheck
// nuxt.config.ts
export default defineNuxtConfig({modules: ['@map-jr/map-jr-gl/nuxt']});
```

<!-- example:static-image:start -->
**Nuxt**

```vue [Nuxt]
<script setup>
// A page of a Nuxt app whose nuxt.config.ts has modules:
// ['@map-jr/map-jr-gl/nuxt'], and which has the package @takumi-rs/core. The
// server renders the map as a JPEG at 1x and 2x, and the page loads no map
// code.

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const NYC = [-74.0065, 40.7085];
</script>

<template>
  <MapJrImage
    :map-style="style"
    :initial-view="{center: NYC, zoom: 13.6}"
    :width="800"
    :height="500"
    alt="Map of Lower Manhattan with Battery Park"
  />
</template>
```
<!-- example:static-image:end -->

`MapJrImage` takes the props of `MapJr` that describe the map, such as `map-style`, `data` and `layers`. `width` and
`height` are the size of the image, and `alt` describes it for a screen reader. The page shows the attribution of the
map below the image.

## Use the fonts of your page

The labels have a built-in font by default. To draw them in another font, install `@nuxt/fonts` and name the font in
`nuxt.config.ts`:

**Nuxt**

```ts nocheck [Nuxt]
export default defineNuxtConfig({
  modules: ['@map-jr/map-jr-gl/nuxt', '@nuxt/fonts'],
  mapJr: {image: {fonts: ['Noto Sans']}},
});
```

## See also

- [Render on the server](../guide/server-rendering.md), to create an image with another framework, or to show an image
  while the map loads
- [`MapJrImage`](../reference/nuxt.md#static-images-mapjrimage), to change the format and the attribution, and to show
  the image on pages that users open by a link
