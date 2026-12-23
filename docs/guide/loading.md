# Loading

This page shows which files a map loads, how to serve them from another place, and how to set up a bundler, a
Content Security Policy and TypeScript for the library.

## The files that a map loads

A production build needs no setting of the bundler. In development, Vite can need a setting: see
[Vite in development](#vite-in-development). Vite, webpack 5, Rollup and Parcel copy the worker file and its parts
into the build with no setting.

| File | When the map loads it |
|---|---|
| The page script: the file of the entry and the files that it imports, called its parts | When the page imports the entry |
| `map-jr-gl-worker.js` | When the map is created, together with the style. The same file starts the worker of the renderer and the tile workers. |
| `map-jr-gl-worker-<name>.js`, one file for each part in the table of [Serve the worker files yourself](#serve-the-worker-files-yourself) | The parts of the worker. A worker loads each one once, when a map needs it. |
| `map-jr-gl-engine-entry-<hash>.js` | Only when the map draws on the main thread: with `renderer: 'main'`, with `'auto'` when the map has an element of `overlay()` or a `Marker` or `Popup` of the compat entry, or when a worker cannot draw |
| `map-jr-gl-custom-layers-<hash>.js` | Only in `@map-jr/map-jr-gl/maplibre-compat`, when `addLayer` adds the first custom layer |
| `map-jr-gl-standalone.js` | Only when the page imports the one-file build instead of the entry |

The tile workers decode the tiles. All maps on a page that use the same worker file share them. [Size and speed](size-and-speed.md#download-size) gives the
size of each file.

## Change where and how the map loads its files

`configure` sets the loading options for each map that is created after the call. Both entries
export it. In `@map-jr/map-jr-gl/maplibre-compat`, each option is also an option of `new Map()`, and the option of
`new Map()` overrides `configure` for that map. The reference describes each option under
[`LoadOptions`](../reference/exports.md#loadoptions).

| Option | Type | Default | Description |
|---|---|---|---|
| `workerUrl` | `string \| URL` | The worker file next to the page script | The URL of `map-jr-gl-worker.js`. The parts of the worker (`map-jr-gl-worker-*.js`) must be in the same folder. |
| `createWorker` | `() => Worker` | | A function that starts the worker, for the worker syntax of a bundler. It overrides `workerUrl`. |
| `tileWorkers` | `number` | 1 on a phone; on other devices two fewer than the processor cores, from 1 to 4 | The number of tile workers. While a map with the same worker file exists, a new value is ignored. |
| `renderer` | `'auto' \| 'worker' \| 'main'` | `'auto'` | The thread that draws the map. See [What each renderer needs](browser-support.md#what-each-renderer-needs). |

To change `tileWorkers`, destroy every map of the page (`destroy()` in `@map-jr/map-jr-gl`, `remove()` in
`@map-jr/map-jr-gl/maplibre-compat`), then call `configure`, then create the maps again.

In `@map-jr/map-jr-gl`, `renderer` is also a field of the [description](../reference/description.md), and the field
overrides `configure` for that map.

**Map Jr**

```js [Map Jr]
import {configure, createMap} from '@map-jr/map-jr-gl';

configure({workerUrl: '/assets/map-jr-gl-worker.js', tileWorkers: 2});

// The page has <div id="map" style="height: 400px"></div>.
const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.0065, 40.7085], zoom: 13.6},
});
```

**MapLibre**

```js [MapLibre]
import {Map} from '@map-jr/map-jr-gl/maplibre-compat';

// The page has <div id="map" style="height: 400px"></div>.
const map = new Map({
  container: 'map',
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [-74.0065, 40.7085],
  zoom: 13.6,
  workerUrl: '/assets/map-jr-gl-worker.js',
  tileWorkers: 2,
});
```

To use the worker syntax of the bundler, pass `createWorker`. The map calls it for the worker of the renderer and
for each tile worker. The package exports the worker file as `@map-jr/map-jr-gl/worker`.

```js
import {configure, createMap} from '@map-jr/map-jr-gl';

configure({
  createWorker: () =>
    new Worker(new URL('@map-jr/map-jr-gl/worker', import.meta.url)),
});

// The page has <div id="map" style="height: 400px"></div>.
const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.0065, 40.7085], zoom: 13.6},
});
```

### Serve the worker files yourself

The folder of the worker file that `workerUrl` names needs each part of the worker too. The worker loads a part only
when a map needs it, from the folder of the worker file.

| File | What the worker loads it for |
|---|---|
| `map-jr-gl-worker.js` | Every map |
| `map-jr-gl-worker-geojson.js` | A GeoJSON source |
| `map-jr-gl-worker-dem.js` | Contour lines and 3D terrain. With `renderer: 'main'`, the page loads 3D terrain as a chunk of the library instead. |
| `map-jr-gl-worker-pmtiles.js` | A PMTiles source |
| `map-jr-gl-worker-within.js` | The expressions `within` and `distance` |
| `map-jr-gl-worker-corners.js` | The layout property `fill-extrusion-rounded-corner-distance` or the paint property `fill-rounded-corner-distance` with a value other than 0 |
| `map-jr-gl-worker-roofs.js` | The layout property `fill-extrusion-roof-shape` with a value other than `flat` |
| `map-jr-gl-worker-vertical.js` | A label whose `text-writing-mode` has `"vertical"` and whose text has ideographs, kana or Hangul. When the part does not load, the map warns once and writes the text horizontally. |
| `map-jr-gl-worker-mlt.js` | A vector source with `encoding: 'mlt'` (MapLibre Tiles) |
| `map-jr-gl-worker-globe.js` | A style whose `projection` draws a globe. With `renderer: 'main'`, the page loads the globe as a chunk of the library instead. |
| `map-jr-gl-worker-space.js` | A map whose `sky` has `space-color`, `star-intensity` or `milky-way-intensity`: space, the stars and the Milky Way. With `renderer: 'main'`, the page loads it as a chunk of the library instead. |
| `map-jr-gl-worker-reproject.js` | A style whose `projection` is `'equal-earth'`, `'equirectangular'`, `'albers'`, `'lambert-conformal-conic'` or a projection of `addProjection` without a tile grid |
| `map-jr-gl-worker-crs.js` | A map whose `projection` is a name of `addProjection`, such as `'EPSG:3413'`, and a script that `importScriptInWorkers` runs in the workers |
| `map-jr-gl-worker-subdivide.js` | A style whose `projection` draws a globe: the tile workers cut the tiles along the grid of the globe with it |
| `map-jr-gl-worker-layers.js` | A style with a layer of the type `heatmap`, `hillshade` or `color-relief`. With `renderer: 'main'`, the page loads it as a chunk of the library instead. |
| `map-jr-gl-worker-query.js` | The queries of features. A map loads it after its second frame, or at a query before that. With `renderer: 'main'`, the page loads it as a chunk of the library instead. |
| `map-jr-gl-worker-debug.js` | The debug drawing of the compat entry, such as `showCollisionBoxes = true`. With `renderer: 'main'`, the page loads it as a chunk of the library instead. |
| `map-jr-gl-worker-animate.js` | A description with `animations`, `follow` or a source with the option `live`. With `renderer: 'main'`, the page loads it as a chunk of the library instead. |
| `map-jr-gl-worker-colors.js` | The table of the CSS color names, in a browser without `OffscreenCanvas` in workers (Safari before 16.4, WebKit on Windows). Other browsers do not load it. |

Copy every `map-jr-gl-worker*.js` file of `node_modules/@map-jr/map-jr-gl/dist/` into one folder under its own name, so that a part
that a later version adds is there too. When a part is missing, the worker reports an error that names the file
`map-jr-gl-worker-<name>.js` that it could not load.

Do not rename the files, and do not let a bundler add a hash to their names: the worker finds each part by its name
in the folder of the worker file. Set `workerUrl` to the URL of the copied worker file. A bundler that gives the URL
of a file, such as Vite with `?url`, writes the file under a hashed name, so it does not work for the parts.

The package exports the parts as `@map-jr/map-jr-gl/worker-*`, next to `@map-jr/map-jr-gl/worker`. These exports only
let tools, such as a plugin that copies files, find the files in the package.

## When a worker cannot start

The map draws on the main thread when the worker file is not at its URL, when a Content Security Policy does not
allow workers, or when the browser cannot draw WebGL2 in a worker. It then loads the renderer as one more file and
writes a warning to the console that says what to change.

A worker that starts from a blob has 8 s after its file has arrived. When it fails, the worker starts from the URL of
the file and has 30 s to download the file and start. On a slow network, the map draws on the main thread when these
30 s pass.

With `renderer: 'auto'`, a browser that cannot draw WebGL2 in a worker gets no warning.
[Browser support](browser-support.md#what-each-renderer-needs) lists what each renderer needs.

The page script and the worker file must come from the same version of the package. When a CDN or a cache serves
a worker file of another version, the map still starts, but it can fail later. Serve both files from the same
version, or set `workerUrl` to the worker file of the version of the page script.

## Offline and with a service worker

A map that loses the network keeps what it has loaded. Each kind of file behaves differently when its request fails.

| File | When its request fails |
|---|---|
| Tile | The map requests the tile again, as the next paragraphs describe. The tiles that are loaded stay drawn. |
| Style | The map reports one error and does not request the style again. The map does not become `loaded` until a style loads. |
| Glyph file | The map draws the text with the fonts of the device. It reports no error and does not request the file again, also after the network is back. |
| Worker file | The map draws on the main thread when it can load the renderer from the page script, and otherwise it does not start. See [When a worker cannot start](#when-a-worker-cannot-start). |

After a failed request, the map requests a tile again 0.5 s, 1 s and 2 s later, and then every 15 s while the view needs
the tile. A response with the status 408, 429 or 5xx is retried in the same way as a lost connection.

When the response
has a `Retry-After` header, the map waits at least that long before the next request, and at most 60 s. A page on another
origin reads the header only when the tile server lists it in `Access-Control-Expose-Headers`.

A response with the status 404
is not an error, and the map does not request the tile again. In `@map-jr/map-jr-gl`, a `vector` source is sparse by
default, so the map draws the nearest ancestor tile in place of the missing tile (see
[`sparse`](../reference/description.md#sparse)). A vector source with `sparse: false` and a vector source of
`@map-jr/map-jr-gl/maplibre-compat` without `sparse: true` draw nothing there.

A tile that fails is reported once to `onError` of `@map-jr/map-jr-gl` and to the `error` event of
`@map-jr/map-jr-gl/maplibre-compat`, at its first failure. The retries report nothing. The map reports `loaded` and
`idle` after the third retry has failed, about 3.5 s after the first request, and the later retries run in the
background. A tile that arrives on a later retry is drawn without any call.

To load a style again after its request failed, call `update` with the same description and the same style URL in
`@map-jr/map-jr-gl`, or `setStyle` with the URL in `@map-jr/map-jr-gl/maplibre-compat`. Both send the request again.
A style that has loaded sends no request when `update` passes the same URL. The `MapJr` component of React calls `update`
only when a render changes the description, so a render alone does not request a failed style again: call `update` of the
map from the ref of the component to retry.

### A service worker

The requests of the map go through the service worker of the page, as the requests of the page do. A service worker
can therefore answer the style, the tiles, the glyph files and
the files of the library from its cache, and a page that reloads offline draws the map in both entries, with the
worker renderer. This service worker tries the network first and keeps a copy of each answer:

```js uses=self,caches
// sw.js: register it with navigator.serviceWorker.register('/sw.js').
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event =>
  event.waitUntil(self.clients.claim()),
);
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    (async () => {
      const cache = await caches.open('map-v1');
      try {
        const response = await fetch(event.request);
        if (response.ok) cache.put(event.request, response.clone());
        return response;
      } catch {
        const copy = await cache.match(event.request);
        if (copy) return copy;
        throw new Error('offline and not cached');
      }
    })(),
  );
});
```

The cache must hold each file that the map loads, or the map does not start offline:

- The page script and its parts, and `map-jr-gl-worker.js` with its parts. A worker loads a part when a map needs it,
  so a part that no map has needed yet is not in a cache that fills from use. Copy the files of the
  [table above](#serve-the-worker-files-yourself) into the cache when the service worker installs.
- When the worker file is missing offline, the map loads the renderer into the page as `map-jr-gl-engine-entry-<hash>.js`.
  When that file is also missing, the map does not start and reports the failed import to `onError` or to the `error` event.
- A service worker controls a page only after the first reload that follows its registration. The first load of a page
  does not go through it.

## Preload the parts of the page script

The browser finds the names of the parts only after it has read the file of the entry. When a page loads the files
of `dist/` as they are, list the entry and its parts in the `<head>` with `<link rel="modulepreload">`, so that the
browser requests them together. The names of the parts have a hash that changes with each version. This script
prints the lines for an entry from the files of the installed package:

```js uses=process
// preload-links.mjs: prints the <link rel="modulepreload"> lines for an entry
// of the library.
// Run it with: node preload-links.mjs map-jr-gl.js /assets/
import {readFileSync} from 'node:fs';

const dist = 'node_modules/@map-jr/map-jr-gl/dist/';
const [entry = 'map-jr-gl.js', base = '/assets/'] = process.argv.slice(2);
const seen = new Set();
const visit = file => {
  if (seen.has(file)) return;
  seen.add(file);
  // The static imports of a built file are its parts.
  for (const [, part] of readFileSync(dist + file, 'utf8').matchAll(
    /\bimport\s*(?:[^'"();]*?from\s*)?["']\.\/([^"']+)["']/g,
  ))
    visit(part);
};
visit(entry);
for (const file of seen)
  console.log(`<link rel="modulepreload" href="${base}${file}">`);
```

The file of `@map-jr/map-jr-gl` is `map-jr-gl.js`, and the file of `@map-jr/map-jr-gl/maplibre-compat` is
`map-jr-gl-maplibre-compat.js`. Run the script again after each update of the library. A bundler puts the parts
into the files of the application and preloads them itself. The worker file is not a module of the page, so
`modulepreload` does not apply to it.

The map requests the worker file and the style when the page script runs. In Chrome and other Chromium browsers, these
links start both requests with the page, and connect to the server of the tiles:

```html
<link rel="preload" as="fetch" crossorigin href="/assets/map-jr-gl-worker.js">
<link rel="preload" as="fetch" crossorigin href="https://styles.map-jr.org/1/elevation-zero.json">
<link rel="preconnect" crossorigin href="https://tiles.openfreemap.org">
```

Write each URL as the map requests it: the URL of the worker file that the map uses, and the `style` of the description.
On a Galaxy S21 with an empty cache, a map of Paris was idle after 1.65 s with these links, and after 1.77 s with the
`modulepreload` links alone.
On an iPhone 12 mini they saved no time: Safari downloads the worker file a second time when the map asks for it before
the preload has finished.

## Load one file

The standalone build contains the page script and the worker in one file. Use it where a second file is a problem,
for example in an embedded widget. The page loads all of it before the map starts.

**Map Jr**

```js [Map Jr]
import {createMap} from '@map-jr/map-jr-gl/standalone';

// The page has <div id="map" style="height: 400px"></div>.
const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.0065, 40.7085], zoom: 13.6},
});
```

**MapLibre**

```js [MapLibre]
import {Map} from '@map-jr/map-jr-gl/maplibre-compat/standalone';

// The page has <div id="map" style="height: 400px"></div>.
const map = new Map({
  container: 'map',
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [-74.0065, 40.7085],
  zoom: 13.6,
});
```

## Load the library from a CDN

Import the entry from the CDN with the version in the URL. The map finds the worker file next to it on the CDN.

```js
const {createMap} = await import(
  'https://unpkg.com/@map-jr/map-jr-gl@0.16.0/dist/map-jr-gl.js'
);

// The page has <div id="map" style="height: 400px"></div>.
const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.0065, 40.7085], zoom: 13.6},
});
```

A browser does not start a worker from another origin, so the map starts it from a `blob:` URL. A page with a
Content Security Policy therefore needs `blob:` in `worker-src`.

## Content Security Policy

The map needs no `'unsafe-eval'` and no `'unsafe-inline'`. Both entries need these directives:

| Directive | What the map needs |
|---|---|
| `script-src` | The origin of the library files. With `blob:`, a worker loads a part of the worker without waiting: without it, the worker loads the part from its URL and writes one console error. |
| `worker-src` | The origin of the worker file, and `blob:`. |
| `connect-src` | The origin of the worker file, and the hosts of the style, the TileJSON, the tiles, the glyphs, the sprite and the `fonts` of the description. |
| `img-src` | The URL of each image that `images` of the description or `addImage` loads, and `data:` for an image passed as SVG text. In `@map-jr/map-jr-gl`, a popup needs `data:` too (see below). |
| `style-src` | Nothing for the map itself in Chrome and Edge 73, Firefox 101 and Safari 16.4 or later. In an older browser, pass the nonce of the policy as `nonce`. |

A popup of `@map-jr/map-jr-gl` masks its blur to the shape of its box and its tip with a `data:` image. Without
`data:` in `img-src`, the first popup writes one console error, and in Chrome the blur can show below the box when
the map element has rounded corners.

`nonce` is a field of the [description](../reference/description.md) in `@map-jr/map-jr-gl`, and an option of
`new Map()` in `@map-jr/map-jr-gl/maplibre-compat`.

Without `blob:` in `worker-src`, the map starts its workers from the URL of the file and still draws with the worker
renderer. The first map of the page then writes one console error for each worker that it starts, and requests the
worker file once more for each.

Two things of the application need `style-src 'unsafe-inline'`, because the policy blocks `style` attributes:

- the markup of the [server renderer](server-rendering.md) in the page;
- a `style` attribute in HTML that the application passes to a popup or a marker. Use classes instead.

### Trusted Types

A page with `require-trusted-types-for 'script'` works with both entries. The library creates a Trusted Types policy
named `map-jr-gl` for its own icons, the attribution and the URLs of its worker files. The policy passes these values
on unchanged. Of the attribution, the library copies only the text and the http(s) links into the page.

| The page's policy | What to do |
|---|---|
| `require-trusted-types-for 'script'` alone | Nothing. |
| A `trusted-types` directive that lists the names of policies | Add `map-jr-gl` to the list. The workers need it in every case. |
| A `trusted-types` directive that does not allow `map-jr-gl` | In `@map-jr/map-jr-gl/maplibre-compat`, pass a policy of the page to `setTrustedTypesPolicy`. The main API has no such call. The workers still need `map-jr-gl` (see below). |

Each worker loads the parts of the worker through its own policy `map-jr-gl`, because a policy of the page cannot
reach a worker. The `trusted-types` directive must therefore allow `map-jr-gl` also when the page passes its own policy
to `setTrustedTypesPolicy`. A classic script of `importScriptInWorkers()` needs the same name. A module script needs no
policy.

When the directive does not allow `map-jr-gl`, a worker cannot load its parts, and the console shows the error
[E31846](../reference/messages.md#e31846) for each part, for example `map-jr-gl-worker-geojson.js`.

`Popup.setHTML` of `@map-jr/map-jr-gl/maplibre-compat` uses only the policy that `setTrustedTypesPolicy` sets,
because its HTML comes from the application. Without that policy, pass a `TrustedHTML` to it. A string then throws a
`TypeError` with the message [E2763](../reference/messages.md#e2763). A policy of the page whose `createHTML` throws
for the attribution leaves the map without attribution and writes the warning
[E12763](../reference/messages.md#e12763) once. The map goes on.

```js
import {Popup, setTrustedTypesPolicy} from '@map-jr/map-jr-gl/maplibre-compat';

// A real policy sanitizes the HTML, for example with DOMPurify.
setTrustedTypesPolicy(
  window.trustedTypes.createPolicy('my-app', {
    createHTML: html => html,
    createScriptURL: url => url,
  }),
);
new Popup().setHTML('<b>Hello</b>');
```

## Referrer policy

Each request of the map sends the URL of the page as its referrer under the referrer policy of the page, as a request
of the page does, in both entries. Some tile servers, such as
tile.openstreetmap.org, refuse a tile request that has no `Referer`.

The map reads the policy from the last valid `<meta name="referrer">` of the page when the map starts. Chrome and Edge
do not apply a `Referrer-Policy` header of the page to the requests of the map: these requests use the default policy `strict-origin-when-cross-origin`, which sends the origin of the page to another
origin. To keep the policy of the header in every browser, repeat it in a `<meta name="referrer">` element. Firefox
and Safari apply the header. MapLibre GL JS behaves the same way.

## Vite in development

In development, Vite 5 serves the library from its cache of dependencies, which does not contain the worker file.
The map then draws on the main thread. Vite 8 needs no setting for the library alone, and Vite 6 and 7 are not
tested. With Vite 5, exclude the library from the cache:

```js
// vite.config.js
import {defineConfig} from 'vite';

export default defineConfig({
  optimizeDeps: {exclude: ['@map-jr/map-jr-gl']},
});
```

When an alias maps `maplibre-gl` to the compat entry and a wrapper or a plugin imports `maplibre-gl`, exclude both
names. Nuxt 4.7.1 with Vite 8.4.2 drew GeoJSON tiles built by the tile workers without either entry, with the
alias and with a wrapper package as well. The entries are verified only for Vite 8; keep them when the same config must
also run on Vite 5:

```js
// vite.config.js
import {defineConfig} from 'vite';

export default defineConfig({
  resolve: {
    alias: [
      {find: /^maplibre-gl$/, replacement: '@map-jr/map-jr-gl/maplibre-compat'},
    ],
  },
  optimizeDeps: {exclude: ['@map-jr/map-jr-gl', 'maplibre-gl']},
});
```

The module for Nuxt excludes `@map-jr/map-jr-gl` itself. With the alias in a Nuxt app on Vite 5,
add `vite: {optimizeDeps: {exclude: ['maplibre-gl']}}` to `nuxt.config`. A production build (`vite build`) needs neither
setting.

## Next.js

The configuration of this section is for Next.js 15 and 16, with Turbopack and with webpack. Create the map in `useEffect` of a client component. The server can import the library, so `next/dynamic` is not
needed. webpack and Turbopack load the worker file with no setting.

```jsx
'use client';
import {useEffect, useRef} from 'react';
import {Map} from '@map-jr/map-jr-gl/maplibre-compat';

export default function MapView() {
  const container = useRef(null);
  useEffect(() => {
    const map = new Map({
      container: container.current,
      style: 'https://styles.map-jr.org/1/elevation-zero.json',
      center: [-74.0065, 40.7085],
      zoom: 13.6,
    });
    // StrictMode runs each effect twice in development, so the cleanup removes
    // the map.
    return () => map.remove();
  }, []);
  return <div ref={container} style={{height: 400}} />;
}
```

Code that imports `maplibre-gl` itself, such as react-map-gl or a plugin, needs an alias. The key of the webpack
alias ends with `$`, so that it matches `maplibre-gl` and not `maplibre-gl/dist/...`:

```js
// next.config.mjs (Next.js 15 and 16)
/** @type {import('next').NextConfig} */
const nextConfig = {
  turbopack: {
    resolveAlias: {'maplibre-gl': '@map-jr/map-jr-gl/maplibre-compat'},
  },
  webpack(config) {
    config.resolve.alias['maplibre-gl$'] = '@map-jr/map-jr-gl/maplibre-compat';
    return config;
  },
};

export default nextConfig;
```

In Next.js 14.2, the Turbopack setting is `experimental: {turbo: {resolveAlias: {...}}}`. The alias does not change
the types that TypeScript reads: see [Types](../migrate/wrappers.md#types) for the types to import.

## Frameworks that render on the server

The server can import both entries. The library uses no browser API until `createMap()` or `new Map()` runs, so
create the map in the function that runs after the component is in the page, such as `onMounted` or `useEffect`. To
show a map before the script runs, see [Server rendering](server-rendering.md).

## TypeScript

The package contains its type declarations. TypeScript finds the types of every entry with each of these values of
`moduleResolution`, with no `paths`:

| `moduleResolution` | TypeScript |
|---|---|
| `"bundler"`, `"node16"`, `"nodenext"` | 5 and later |
| `"node"` (or `"node10"`) | 5 and 6 |

## The development build

The development build of `@map-jr/map-jr-gl` writes warnings for common mistakes, such as an id in
`interactiveLayers` that is not in the style. It also checks the style and the `sources` and `layers` of the description
against the style specification, and writes one warning ([E3830](../reference/messages.md#e3830)) for each value that the
specification does not allow, such as a `line-width` of -1 or a `line-cap` of `"foo"`. The map draws what it can.

The development build of `@map-jr/map-jr-gl/maplibre-compat` writes the
warnings for mistakes and for options and methods of MapLibre GL JS that have no effect, such as the options
`fadeDuration` and `pitchWithRotate: false`; the production build of that entry writes none of them. With the map option
`strict: true`, these cases throw in both builds, and in the production build the error names only the option or
method.

`package.json` names the development build under the `development` export condition, so a bundler that sets
the condition takes it in development and takes the production build otherwise.

| How the page gets `@map-jr/map-jr-gl` | Checks |
|---|---|
| A bundler in development that sets the `development` condition | Yes. |
| A bundler that builds for production | No. |
| The file `dist/map-jr-gl.js` by URL, with no bundler | No. Import `dist/map-jr-gl.dev.js` instead while you develop. |
| The file `dist/map-jr-gl-maplibre-compat.js` by URL, with no bundler | No. Import `dist/map-jr-gl-maplibre-compat.dev.js` instead while you develop. |

The development server of Vite takes the development build, and `vite build` takes the production build. Node.js
takes it with `--conditions=development`.

Warnings about what happens at run time are in both builds, such as a failed request, a style that cannot load, a
layer type that the library does not draw, or a worker file of another version. A few warnings for a mistake of
configuration or for a call with no effect are in the development build only, for example a `maxPitch` above 180, a
`pixelRatio` that is not a number above 0, `configure({tileWorkers})` after the tile workers exist, and
`addProtocol('pmtiles')`. [Messages](../reference/messages.md) has the text of each.

## See also

- [Getting started](getting-started.md) to install the package and show a first map.
- [Browser support](browser-support.md) for what each renderer needs.
- [Size and speed](size-and-speed.md) for the size of each file.
- [Wrappers and plugins](../migrate/from-maplibre.md#wrappers-and-plugins) for the alias of `maplibre-gl`.
