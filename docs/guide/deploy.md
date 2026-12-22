# Deploy your map

Vite, webpack, Next.js and Nuxt build Map Jr. with the rest of your app, and most apps need no other setting. A site needs
a few more lines when it has a Content Security Policy, loads the library from a CDN or works offline. Before you
publish, also check what a map shows in an old browser and to a screen reader.

## Find mistakes before you deploy

In development, Map Jr. checks your code and your style, and writes each mistake to the console of the browser. The
production build leaves these checks out to keep the files small. Open each page with a map in development, and read the
console before you deploy. A page without a build step gets the checks from the file `map-jr-gl.dev.js`.

## Allow the map in a Content Security Policy

A Content Security Policy is a header that lists what a page can load. This policy allows a map with
[Map Jr. Styles](https://map-jr.org/styles):

```http
Content-Security-Policy:
  script-src 'self' blob:;
  worker-src 'self' blob:;
  connect-src 'self'
    https://styles.map-jr.org
    https://tiles.openfreemap.org;
  img-src 'self' data:;
  style-src 'self'
```

`connect-src` lists each server that the map loads the style, tiles, icons or fonts from. Replace the two servers when
you use another style. The map does its work in web workers, which start from `blob:` URLs. The map needs no `'unsafe-inline'` and no
`'unsafe-eval'`.

An image from the server needs a nonce, because the image has its own CSS. Set `nonce` in the description to the nonce
of `style-src`. See [Loading](../reference/loading.md#content-security-policy) for Trusted Types and for every other
directive.

## Load the library from a CDN

A page without a build step can import Map Jr. from a CDN. Write the version into the URL, so that a new release does not
change your page:

**Map Jr**

```js [Map Jr]
// In a <script type="module">, with <div id="map" style="height: 400px"></div>
// on the page.
const {createMap} = await import(
  'https://unpkg.com/@map-jr/map-jr-gl@0.16.0/dist/map-jr-gl.js'
);

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-73.995, 40.72], zoom: 11.5},
});
```

**MapLibre**

```js [MapLibre]
// In a <script type="module">, with <div id="map" style="height: 400px"></div>
// on the page.
const files = 'https://unpkg.com/@map-jr/map-jr-gl@0.16.0/dist/';
const {Map} = await import(`${files}map-jr-gl-maplibre-compat.js`);

const map = new Map({
  container: 'map',
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [-73.995, 40.72],
  zoom: 11.5,
});
```

To serve these files yourself, copy the folder `node_modules/@map-jr/map-jr-gl/dist` to your server and import the file
from there. Keep all files of the folder together, because the map loads some of them only when it needs them.

## Show something else when the browser cannot draw the map

The map needs WebGL2, which every current browser has. In a browser without WebGL2, the map shows a short message.
Use `supported` to show your own content instead:

```js
import {createMap, supported} from '@map-jr/map-jr-gl';

if (supported()) {
  createMap('map', {
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    initialView: {center: [-74.0065, 40.7085], zoom: 14},
  });
} else {
  document.getElementById('map').textContent =
    'Our office is at 1 Center Street, New York.';
}
```

The MapLibre compat entry exports the same function. See [Browser support](../reference/browser-support.md) for the
browsers that the tests run in.

## Make the map accessible

The map works with the keyboard: the arrow keys move the map, and `+` and `-` zoom. The controls have names for screen
readers. When the system asks for less motion, the map jumps to a new view instead of flying there.

A screen reader cannot read what the map draws. Show the same places as text on the page, for example in a list beside
the map. See [Vue and Nuxt](vue.md#example-a-store-finder) and [React and Next.js](react.md#example-a-store-finder) for a
map with such a list.

The labels on the map grow when a visitor zooms the page in the browser. The font size setting of the browser changes
only the text of the page. To make the labels larger too, set `scaleFactor`:

**Map Jr**

```js uses=map [Map Jr]
map.patch({scaleFactor: 1.5});
```

**MapLibre**

```js uses=map [MapLibre]
map.setScaleFactor(1.5);
```

**Vue**

```vue uses=MapJr [Vue]
<MapJr
  map-style="https://styles.map-jr.org/1/elevation-zero.json"
  :scale-factor="1.5"
/>
```

**React**

```jsx uses=MapJr [React]
<MapJr
  mapStyle="https://styles.map-jr.org/1/elevation-zero.json"
  scaleFactor={1.5}
/>
```

See [Accessibility](../reference/accessibility.md) for all keys and all names.

## Make the map work offline

A service worker can keep a copy of each file that the page loads. Without a network, the map then shows the places that
the visitor has seen before:

```js uses=self,caches
// sw.js
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  event.respondWith(loadOrCopy(event.request));
});

async function loadOrCopy(request) {
  const cache = await caches.open('map');
  try {
    const response = await fetch(request);
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch (error) {
    const copy = await cache.match(request);
    if (copy) return copy;
    throw error;
  }
}
```

Register the service worker on the page with the map:

```js
navigator.serviceWorker.register('/sw.js');
```

The copies start at the second visit, because a new service worker does not see the requests of the page that registers
it. Some tile servers do not allow an app to download a whole region in advance. See
[Show a PMTiles file](../recipes/pmtiles.md) to put a region on your own server as one file.

## Example: a page with a strict Content Security Policy

This page loads Map Jr. from a CDN and allows only what the map needs. Save the three files in one folder and serve the
folder with any web server.

```html
<!-- index.html -->
<!doctype html>
<meta charset="utf-8" />
<meta
  http-equiv="Content-Security-Policy"
  content="
    default-src 'none';
    script-src 'self' https://unpkg.com blob:;
    worker-src blob:;
    connect-src https://unpkg.com
      https://styles.map-jr.org
      https://tiles.openfreemap.org;
    img-src data:;
    style-src 'self'
  "
/>
<title>Our office</title>
<link rel="stylesheet" href="style.css" />
<div id="map"></div>
<p>Our office is at 1 Center Street, New York.</p>
<script type="module" src="map.js"></script>
```

```css
/* style.css */
#map {
  height: 400px;
}
```

```js
// map.js
const {createMap, defaultPin, supported} = await import(
  'https://unpkg.com/@map-jr/map-jr-gl@0.16.0/dist/map-jr-gl.js'
);

if (supported()) {
  const map = createMap('map', {
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    initialView: {center: [-74.0037, 40.713], zoom: 15},
  });
  map.overlay(defaultPin(), {lngLat: [-74.0037, 40.713], anchor: 'bottom'});
} else {
  document.getElementById('map').hidden = true;
}
```

## See also

- [Render on the server](server-rendering.md), to show an image of the map before the script runs
- [Size and speed](../reference/size-and-speed.md), for the size of each file
- [Loading](../reference/loading.md), for every file that a map loads and every loading option
