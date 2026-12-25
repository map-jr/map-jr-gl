# Render on the server

Map Jr. also draws MapLibre styles on the server, without a browser. Your page can then show an image of the map before
its script runs. Your server can also create image files for emails and link previews.

## Show an image of the map while the page loads

The server puts the image into the HTML of the page, as SVG. When the map has loaded, it replaces the image in the same
place:

**Map Jr**

```js [Map Jr]
import {firstViewOptions, renderFirstView} from '@map-jr/map-jr-gl/server';

const description = {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-73.995, 40.72], zoom: 11.5},
};

// Returns the HTML of the page. Your script /app.js calls
// createMap('map', description) with the same description.
export async function renderPage() {
  const {html} = await renderFirstView(firstViewOptions(description));
  return `<!doctype html>
    <div id="map" style="position: relative; height: 400px">${html}</div>
    <script type="module" src="/app.js"></script>`;
}
```

**MapLibre**

```js [MapLibre]
import {renderFirstView} from '@map-jr/map-jr-gl/server';

// Returns the HTML of the page. Your script /app.js creates the map in #map
// with the same style, center and zoom.
export async function renderPage() {
  const {html} = await renderFirstView({
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    center: [-73.995, 40.72],
    zoom: 11.5,
    width: 800,
    height: 400,
  });
  return `<!doctype html>
    <div id="map" style="position: relative; height: 400px">${html}</div>
    <script type="module" src="/app.js"></script>`;
}
```

**Vue**

```vue [Vue]
<script setup>
import {MapJr} from '@map-jr/map-jr-gl/vue';
</script>

<template>
  <div style="height: 400px">
    <MapJr
      ssr
      map-style="https://styles.map-jr.org/1/elevation-zero.json"
      :initial-view="{center: [-73.995, 40.72], zoom: 11.5}"
    />
  </div>
</template>
```

**React**

```jsx [React]
// app/page.jsx in Next.js
import {MapJr} from '@map-jr/map-jr-gl/react';
import {firstViewOptions, renderFirstView} from '@map-jr/map-jr-gl/server';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const initialView = {center: [-73.995, 40.72], zoom: 11.5};

export default async function Page() {
  const {html} = await renderFirstView(firstViewOptions({style, initialView}));
  return (
    <div style={{height: 400}}>
      <MapJr mapStyle={style} initialView={initialView} firstView={html} />
    </div>
  );
}
```

`firstViewOptions` turns the description of the map into the options of the render, so that the image and the map look
the same. Pass it every field that changes the look of the map, such as `data` and `layers`. The container of the map
needs `position: relative`, which `MapJr` sets itself.

See [Svelte](svelte.md#render-the-first-view-on-the-server-with-sveltekit) to do this with SvelteKit. See
[`renderElement`](../reference/server.md#renderelement) to write a `<map-jr>` element with an image.

## Set the size of the image

The image is 800 by 500 pixels by default. Set the size that the map has on most screens:

**Map Jr**

```js uses=description [Map Jr]
import {firstViewOptions, renderFirstView} from '@map-jr/map-jr-gl/server';

const {html} = await renderFirstView(
  firstViewOptions(description, {width: 1200, height: 400}),
);
```

**Vue**

```vue uses=MapJr [Vue]
<MapJr
  :ssr="{width: 1200, height: 400}"
  map-style="https://styles.map-jr.org/1/elevation-zero.json"
  :initial-view="{center: [-73.995, 40.72], zoom: 11.5}"
/>
```

The map starts with the view that the image shows. With `bounds` in `initialView`, the image is scaled to fit the
container. With `center` and `zoom`, a smaller container shows the middle of the image. A larger container enlarges the
image, so the map starts at a higher zoom level. To keep your zoom level, set the size of the largest container.

A map with `view` starts at your zoom level instead. To start at the zoom level of the enlarged image, set the `zoom` of
`view` to [`state.firstViewZoom`](../reference/state.md#mapstate) before the map has loaded.

## Share a view by link

A browser does not send the part of a URL after `#` to the server, so the image cannot show the view of the option
`hash`. Keep the view in a query parameter instead. This page writes the view to `?map=` after each movement, and the
server reads the parameter for the image:

**Nuxt**

```vue [Nuxt]
<script setup>
const route = useRoute();
const router = useRouter();

const [zoom, lat, lng] = String(route.query.map).split('/').map(Number);
const view = ref(
  Number.isFinite(zoom + lat + lng)
    ? {center: [lng, lat], zoom}
    : {center: [-73.995, 40.72], zoom: 11.5},
);

function save() {
  const {center, zoom} = view.value;
  const map = [zoom.toFixed(2), center[1].toFixed(5), center[0].toFixed(5)];
  router.replace({query: {...route.query, map: map.join('/')}});
}
</script>

<template>
  <div class="map">
    <MapJr
      v-model:view="view"
      ssr
      map-style="https://styles.map-jr.org/1/elevation-zero.json"
      @moveend="save"
    />
  </div>
</template>

<style>
.map {
  height: 400px;
}
</style>
```

## Show controls and dark mode in the image

The image shows the controls of the description, in the places that they have on the map. With `colorScheme: 'auto'`,
the image has light and dark colors, and the browser shows the right ones before the script runs:

```js
import {navigation} from '@map-jr/map-jr-gl/controls';

const description = {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-73.995, 40.72], zoom: 11.5},
  controls: [navigation()],
  colorScheme: 'auto',
};
```

In Vue, pass the same fields as props. When your site sets dark mode with a class, add `darkModeSelector: '.dark'`. See
[Styles and dark mode](color-scheme.md) to choose a style with dark colors.

In Next.js, a server component cannot pass a control to `MapJr`. Create the controls in a client component of your own:

```jsx
// app/store-map.jsx
'use client';
import {navigation} from '@map-jr/map-jr-gl/controls';
import {MapJr} from '@map-jr/map-jr-gl/react';

const controls = [navigation()];

export default function StoreMap(props) {
  return <MapJr {...props} controls={controls} />;
}
```

In the page, render `StoreMap` instead of `MapJr`, and pass `controls: [navigation()]` to `firstViewOptions`.

## Send the page when the render is slow or fails

The page waits until the image is ready. Set `timeout` to limit this time, in milliseconds, and send the page without
the image when the render fails. The map then appears when its script has loaded it:

**Map Jr**

```js uses=description [Map Jr]
import {firstViewOptions, renderFirstView} from '@map-jr/map-jr-gl/server';

const {html} = await renderFirstView(
  firstViewOptions(description, {timeout: 3000}),
).catch(error => {
  console.error(error.message);
  return {html: ''};
});
```

**Vue**

```vue uses=MapJr [Vue]
<!-- MapJr leaves the image out when the render fails. -->
<MapJr
  :ssr="{timeout: 3000}"
  map-style="https://styles.map-jr.org/1/elevation-zero.json"
  :initial-view="{center: [-73.995, 40.72], zoom: 11.5}"
/>
```

## Cache the image

A render with the same options gives the same image, so the server can render it once and keep it. The example at the
end of this page does this. In Nuxt and Next.js, you can cache the files that a render loads:

**Nuxt**

```ts nocheck [Nuxt]
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ['@map-jr/map-jr-gl/nuxt'],
  mapJr: {cache: true},
});
```

**React**

```jsx uses=style,initialView [React]
// Next.js keeps each file for a day.
import {firstViewOptions, renderFirstView} from '@map-jr/map-jr-gl/server';

const {html} = await renderFirstView(
  firstViewOptions(
    {style, initialView},
    {fetch: (url, init) => fetch(url, {...init, next: {revalidate: 86400}})},
  ),
);
```

See [Cache the requests of the server render](../reference/nuxt.md#cache-the-requests-of-the-server-render) to choose
the storage in Nuxt.

## Reduce the size of the HTML

The image is part of the HTML, so a style with many details makes the page larger. `tileZoomOffset` draws the image from
the tiles of a lower zoom level, which contain fewer details. The map itself still loads all details:

```js uses=description
import {firstViewOptions, renderFirstView} from '@map-jr/map-jr-gl/server';

const {html} = await renderFirstView(
  firstViewOptions(description, {
    tileZoomOffset: 1,
  }),
);
```

With `colorScheme: 'auto'`, [one style with both light and dark colors](color-scheme.md) makes a smaller page than
two styles.

The option `overrides` hides or simplifies one layer in the image. See [Tune the first view](https://map-jr.org/ssr) to
find the largest layers of your style and to create the `overrides` for them.

## Create an image file for an email or a link preview

`renderToImage` creates a JPEG, WebP or PNG image. It uses the library Takumi to turn the map into pixels:

```sh
npm install @takumi-rs/core
```

```js
import {writeFile} from 'node:fs/promises';
import {renderToImage} from '@map-jr/map-jr-gl/server';
import {Renderer} from '@takumi-rs/core';

const {image, attribution} = await renderToImage({
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [-73.995, 40.72],
  zoom: 11.5,
  width: 1200,
  height: 630,
  rasteriser: new Renderer(),
  format: 'png',
});
await writeFile('new-york.png', image);
console.log(attribution);
```

Show the text of `attribution` next to the image. See
[Show a static image of a map](../examples/static-image.md) to do this with a component in Nuxt. For an image that is
shown alone, such as a preview in a social network, set `attribution: true` to draw the text into the image. See
[`renderToImage`](../reference/server.md#rendertoimage) to create images on Cloudflare Workers.

## Save the map as an SVG file

`renderToSVG` creates an SVG file, and it also runs in the browser. This function downloads the part of the world that
the map shows:

**Map Jr**

```js uses=map [Map Jr]
import {renderToSVG} from '@map-jr/map-jr-gl/server';

async function download() {
  const {center, zoom, bearing} = map.state.get().view;
  const {svg} = await renderToSVG({
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    center,
    zoom,
    bearing,
    width: 800,
    height: 400,
    inlineImages: true,
  });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([svg], {type: 'image/svg+xml'}));
  link.download = 'map.svg';
  link.click();
}
```

**MapLibre**

```js uses=map [MapLibre]
import {renderToSVG} from '@map-jr/map-jr-gl/server';

async function download() {
  const {svg} = await renderToSVG({
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    center: map.getCenter().toArray(),
    zoom: map.getZoom(),
    bearing: map.getBearing(),
    width: 800,
    height: 400,
    inlineImages: true,
  });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([svg], {type: 'image/svg+xml'}));
  link.download = 'map.svg';
  link.click();
}
```

`inlineImages` puts the icons and the raster tiles into the file, so that the file works offline.

## Show markers in the image

The server draws the style, `data` and `layers`. Markers and popups that are HTML elements appear when the map replaces
the image. To show a marker in the image too, draw the marker as an icon in a layer. See
[Icons and labels](images-and-fonts.md) to add an icon.

## Example: a server for a page with a map

This Node.js server uses the steps above: an image with controls and dark mode, a time limit, and a cache. Save the code
as `server.mjs`, install `@map-jr/map-jr-gl`, and run `node server.mjs`. The example has no build step, so the browser
loads Map Jr. from the CDN unpkg. In an app with a build step, import Map Jr. from `@map-jr/map-jr-gl` as usual.

```js
import {createServer} from 'node:http';
import {navigation} from '@map-jr/map-jr-gl/controls';
import {firstViewOptions, renderFirstView} from '@map-jr/map-jr-gl/server';

const files = 'https://unpkg.com/@map-jr/map-jr-gl@0.17.0/dist/';
const description = {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-73.995, 40.72], zoom: 11.5},
  colorScheme: 'auto',
};
let image = '';

async function renderPage() {
  // Render the image once. After a failure, try again at the next request.
  image ||= await renderFirstView(
    firstViewOptions(
      {...description, controls: [navigation()]},
      {width: 1200, height: 500, timeout: 3000},
    ),
  ).then(
    result => result.html,
    error => {
      console.error(error.message);
      return '';
    },
  );
  return `<!doctype html>
    <meta name="viewport" content="width=device-width">
    <title>New York</title>
    <div id="map" style="position: relative; height: 500px">${image}</div>
    <script type="module">
      import {createMap} from '${files}map-jr-gl.js';
      import {navigation} from '${files}controls.js';
      createMap('map', {
        ...${JSON.stringify(description)},
        controls: [navigation()],
      });
    </script>`;
}

createServer(async (request, response) => {
  response.setHeader('content-type', 'text/html; charset=utf-8');
  response.end(await renderPage());
}).listen(3000, () => console.log('Open http://localhost:3000'));
```

## See also

- [Deploy your map](deploy.md), for a page with a Content Security Policy
- [The server renderer](../reference/server.md), for every option and result
