# Loading

Vite, webpack, Next.js and Nuxt find the files of Map Jr. GL without a setting. This page has the settings for the other
cases: files at another address, a Content Security Policy, and a bundler that needs help. See
[Deploy your map](../guide/deploy.md) for the usual steps.

## Serve the worker files yourself

A map loads its worker from the folder of the page script. To serve the worker from another folder, copy every file
`map-jr-gl-worker*.js` of `node_modules/@map-jr/map-jr-gl/dist/` into that folder. A build plugin that copies the files
finds them as `@map-jr/map-jr-gl/worker` and `@map-jr/map-jr-gl/worker-*`.

Then set `workerUrl` before you create the first map:

```js
import {configure} from '@map-jr/map-jr-gl';

configure({workerUrl: '/map-jr/map-jr-gl-worker.js'});
```

Keep the names of the files, because the worker finds its other files by name. Copy the files again after each update of
the library, so that the page script and the worker have the same version.

See [`configure`](exports.md#configure) for its other options, such as the number of workers. With the MapLibre compat
entry, each option is also an option of `new Map()`.

If your bundler has its own syntax for workers, use `createWorker`:

```js
import {configure} from '@map-jr/map-jr-gl';

configure({
  createWorker: () =>
    new Worker(new URL('@map-jr/map-jr-gl/worker', import.meta.url)),
});
```

## Load one file

The standalone build has the page script and the worker in one file. Use it where a second file is a problem, such as in
a widget that other sites embed. The map starts later, because the browser loads the whole file first.

**Map Jr**

```js [Map Jr]
import {createMap} from '@map-jr/map-jr-gl/standalone';
```

**MapLibre**

```js [MapLibre]
import {Map} from '@map-jr/map-jr-gl/maplibre-compat/standalone';
```

## Content Security Policy

See [Deploy your map](../guide/deploy.md#allow-the-map-in-a-content-security-policy) for a complete policy. The map
needs these directives:

| Directive | What to allow |
|---|---|
| `script-src` | The server of the library files, and `blob:`. |
| `worker-src` | The server of the library files, and `blob:`. |
| `connect-src` | The server of the library files, and each server of the style, tiles, icons, fonts and data. |
| `img-src` | `data:`, and the server of each image in `images`. |
| `style-src` | Nothing for the map. Set [`nonce`](description.md) for browsers older than Chrome 73, Firefox 101 or Safari 16.4. |

The map also works without `blob:`, but the browser then writes an error to the console for each worker.

A `style` attribute in the HTML of a popup or a marker needs `'unsafe-inline'` in `style-src`. Use a class instead. For
a first view from the server, pass the nonce of your policy to [`renderFirstView`](server.md#renderfirstview).

### Trusted Types

A page with `require-trusted-types-for 'script'` needs no change. If the policy also has a `trusted-types` directive,
add the name `map-jr-gl` to it:

```http
Content-Security-Policy:
  require-trusted-types-for 'script';
  trusted-types map-jr-gl
```

With the MapLibre compat entry, `Popup.setHTML` accepts a string only after you set a policy that makes the HTML safe:

```js
import {setTrustedTypesPolicy} from '@map-jr/map-jr-gl/maplibre-compat';
import DOMPurify from 'dompurify';

setTrustedTypesPolicy(
  window.trustedTypes.createPolicy('my-app', {
    createHTML: html => DOMPurify.sanitize(html),
    createScriptURL: url => url,
  }),
);
```

## Vite 5 to 7

Vite 5, 6 and 7 do not find the worker file in development. Exclude the library from the dependencies that Vite prepares:

```js
// vite.config.js
import {defineConfig} from 'vite';

export default defineConfig({
  optimizeDeps: {exclude: ['@map-jr/map-jr-gl']},
});
```

The module for Nuxt sets this option for you. Vite 8 does not need it.

## Next.js

Next.js 15 and 16 need no setting for the library. See [React and Next.js](../guide/react.md) to show a map in Next.js.

A wrapper such as react-map-gl imports `maplibre-gl`. To make the wrapper use Map Jr. GL, set an alias for Turbopack and
for webpack:

```js
// next.config.mjs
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

See [Wrappers and plugins](../migrate/wrappers.md) for the wrappers that work.

## TypeScript

The package contains its types. TypeScript 5 or later finds them with `moduleResolution` set to `"bundler"`, `"node16"`
or `"nodenext"`.

Import the types from the main entry in every framework. If you define the layers before the description, declare them
as `LayerInput[]`, because TypeScript otherwise reads each `type` as a `string`. A clicked feature can have any
type of geometry, so check `geometry.type` before you use its coordinates:

```ts
import {createMap, points, type LayerInput} from '@map-jr/map-jr-gl';

const shops = [{name: 'Midtown Gears', at: [-73.985, 40.754]}];

const layers: LayerInput[] = [{id: 'shops', type: 'circle', source: 'shops'}];

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-73.985, 40.754], zoom: 13},
  data: {shops: points(shops, {lngLat: shop => shop.at})},
  layers,
  interactiveLayers: ['shops'],
  onClick: ({features: [shop]}) => {
    if (shop?.geometry.type === 'Point')
      map.moveTo({center: shop.geometry.coordinates});
  },
});
```

See [Types](types.md) for the exported types.

## The development build

While you develop, use the development build to find mistakes in your code and in your style. Vite and Nuxt choose the
development build in development, and the production build when you build the app. Another bundler chooses the
development build when it sets the export condition `development`.

On a page without a bundler, import `map-jr-gl.dev.js` instead of `map-jr-gl.js` while you develop.

See [Messages](messages.md) for the meaning of each message.

## When a request fails

- **Tiles:** the map keeps the tiles that it has, and requests a missing tile again until the tile arrives. You do not
  need to reload the map after the network returns.
- **Style:** the map does not request a style again. Call `map.update` with the same description to try again. With the
  MapLibre compat entry, call `setStyle`.
- **Fonts:** the map draws the labels with a font of the device.

The map reports a failed tile or style to [`onError`](events.md#mapevents).

Some tile servers, such as `tile.openstreetmap.org`, refuse a request without a referrer. If your page sets a referrer
policy, set the policy in a `<meta name="referrer">` element. Chrome and Edge do not apply the `Referrer-Policy` header
of the page to the requests of the map.
