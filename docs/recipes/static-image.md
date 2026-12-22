# Show a static image of a map

This page of a Nuxt app shows a map as an image that the server renders, with the attribution under it. The
recipe needs the module `@map-jr/map-jr-gl/nuxt`. In another framework, render the image with
[`renderToImage`](../reference/server.md#rendertoimage) in a route of your server, as in
[Create an image](../guide/server-rendering.md#create-an-image-file-for-an-email-or-a-link-preview).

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

## Set up and use `MapJrImage`

- [`MapJrImage`](../reference/nuxt.md#static-images-mapjrimage) takes the fields of the description as props, as
  `MapJr` does, and `width`, `height` and `alt`. `alt` is required.
- The page gets an `<img>` whose `srcset` has the image at the pixel ratios 1 and 2, and a `<figcaption>` with the
  attribution of the sources as HTML.
- The server renders each image at its first request and keeps it in the Nitro storage `map-jr-image`. The route
  renders only the images that a page asked for.
- `nuxt generate` writes the images of a prerendered page as files.
- Install the package of Takumi for the Nitro preset: `@takumi-rs/core` for Node.js, or `@takumi-rs/wasm` for an edge
  preset (see [`#map-jr-gl/rasteriser`](../reference/nuxt.md#images-on-the-server-map-jr-glrasteriser)).
- The image draws the labels in the font that Takumi has built in. To draw them in the fonts of the style, list the
  families in [`image.fonts`](../reference/nuxt.md#fonts-of-the-labels-imagefonts) of the module, such as
  `mapJr: {image: {fonts: ['Noto Sans']}}` with `@nuxt/fonts`.

## Variations

The fragments change the attributes of `<MapJrImage>` above.

### A PNG at one pixel ratio

```vue nuxt
<MapJrImage
  format="png"
  :pixel-ratios="[1]"
  :map-style="style"
  :initial-view="{center: NYC, zoom: 13.6}"
  alt="Map of Lower Manhattan"
/>
```

### Credits of your own

```vue nuxt
<MapJrImage
  :attribution="{customAttribution: 'Data: City of New York'}"
  :map-style="style"
  :initial-view="{center: NYC, zoom: 13.6}"
  alt="Map of Lower Manhattan"
/>
```

## See also

- [Nuxt](../reference/nuxt.md#static-images-mapjrimage) for the props, the route and the storage.
- [Show an image of the map while the page loads](../guide/server-rendering.md#show-an-image-of-the-map-while-the-page-loads)
  for a map that the user can move.
