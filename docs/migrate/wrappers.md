# Wrappers and plugins

Wrappers such as react-map-gl import `maplibre-gl`, and so do a few plugins. An alias makes that name load Map Jr. GL
instead, so the wrapper or the plugin works without a change to its code. Most plugins receive the map from your code,
and they need no alias.

For new code, Map Jr. GL has its own components. See [Vue and Nuxt](../guide/vue.md),
[React and Next.js](../guide/react.md) and [Svelte](../guide/svelte.md) to use them.

## Set the alias

Install Map Jr. GL. Keep `maplibre-gl` installed too, because the wrapper needs its types:

```sh
npm install @map-jr/map-jr-gl
```

The alias must match the exact name `maplibre-gl`, and not longer names such as `maplibre-gl/dist/maplibre-gl.css`. With
Vite, use a pattern:

```js
// vite.config.js
import {defineConfig} from 'vite';

export default defineConfig({
  resolve: {
    alias: [
      {
        find: /^maplibre-gl$/,
        replacement: '@map-jr/map-jr-gl/maplibre-compat',
      },
    ],
  },
  optimizeDeps: {exclude: ['@map-jr/map-jr-gl', 'maplibre-gl']},
});
```

Vite 5, 6 and 7 need the setting `optimizeDeps` to find the worker file of Map Jr. GL in development. Vite 8 does not
need this setting.

Then remove the import of `maplibre-gl.css`, and the `workerUrl` prop if you use react-map-gl.

See [Next.js](../reference/loading.md#nextjs) to set the alias there. On a page without a bundler, use an import map:

```html
<script type="importmap">
  {
    "imports": {
      "maplibre-gl": "/map-jr/map-jr-gl-maplibre-compat.js"
    }
  }
</script>
```

Copy every file of `node_modules/@map-jr/map-jr-gl/dist/` to the folder `/map-jr/`, because the map loads its other
files from the same place.

## Wrappers that work

These wrappers were tested with a map, a layer, a marker and a control:

| Wrapper | Version |
|---|---|
| react-map-gl (`react-map-gl/maplibre`) and `@vis.gl/react-maplibre` | 8.1 |
| `@indoorequal/vue-maplibre-gl` | 9.0 |
| `svelte-maplibre-gl` | 2.2 |

`vue-maplibre-gl`, `svelte-maplibre` and `@maplibre/ngx-maplibre-gl` use only methods that Map Jr. GL has, but they were
not tested.

## Plugins that work

These plugins were tested, and they need no alias:

- **Drawing:** `@mapbox/mapbox-gl-draw`, `terra-draw`
- **Search and directions:** `@maplibre/maplibre-gl-geocoder`, `@maplibre/maplibre-gl-directions`
- **Two maps side by side:** `@maplibre/maplibre-gl-compare`, `@mapbox/mapbox-gl-sync-move`
- **Data and layers:** `@deck.gl/maplibre` with `interleaved: false`, or with `interleaved: true` and
  `renderer: 'main'`, `maplibre-gl-opacity`, `@mapbox/mapbox-gl-language`

These plugins were tested with the alias, because they import `maplibre-gl`:

- `@geoman-io/maplibre-geoman-free`
- `@maplibre/maplibre-gl-inspect`. The first click on the map can open no popup. The next clicks open it.
- `@watergis/maplibre-gl-export`

Another plugin usually works when it calls only public methods. A plugin that reads private members, such as
`map.painter`, does not work. See
[Plugins and frameworks](https://github.com/map-jr/map-jr-gl/blob/main/docs/ecosystem.md) for the version of each plugin
and for more plugins.

## Import the types

In TypeScript code for a wrapper, import types such as `MapLayerMouseEvent` from `maplibre-gl`, and not from Map Jr. GL.
The wrapper expects the types of `maplibre-gl`, and the alias does not change them. If TypeScript rejects Map Jr. GL as
the option `maplibregl` of a plugin, add
`"paths": {"maplibre-gl": ["./node_modules/@map-jr/map-jr-gl/dist/types/maplibre-compat.d.ts"]}` to `tsconfig.json`.

These types do not know the options that only Map Jr. GL has, such as `strict` and `renderer`. Put the options into an
object of the type `object`, and spread the object into the props:

```tsx
const options: object = {strict: true, renderer: 'main'};
const map = <Map {...options} mapStyle={style} />;
```
