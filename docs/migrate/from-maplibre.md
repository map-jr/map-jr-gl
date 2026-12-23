# Move from MapLibre GL JS

The MapLibre compat entry, `@map-jr/map-jr-gl/maplibre-compat`, uses the same API as MapLibre GL JS 6. Your styles,
layers, markers and event handlers stay as they are. You change the imports, add `await` to the queries, and replace the
few calls that work in another way.

A coding agent can do this work. See [Migrate with a coding agent](#migrate-with-a-coding-agent) to copy a prompt for
it.

## Change the imports

```sh
npm install @map-jr/map-jr-gl
```

Replace the name of the module. Then remove the CSS file and the worker file of MapLibre GL JS. Map Jr. GL adds its own
CSS and loads its own worker.

Before:

```js
import {Map, Marker, setWorkerUrl} from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';

setWorkerUrl(workerUrl);
```

After:

```js
import {Map, Marker} from '@map-jr/map-jr-gl/maplibre-compat';
```

A default import, such as `import maplibregl from 'maplibre-gl'`, also needs only the new name. Your own CSS for classes
such as `maplibregl-ctrl-group` still works, because the map uses the same class names. A few rules for popups and the
cursor need a change. See [Replace calls and selectors](maplibre-differences.md#replace-calls-and-selectors) to find
them.

If you use a wrapper such as react-map-gl, or a plugin, see [Wrappers and plugins](wrappers.md) to make it use Map Jr.
GL.

## Wait for the results of queries

Map Jr. GL draws the map in a worker, so a query for features returns a promise. Add `await` to each call of
`queryRenderedFeatures` and `querySourceFeatures`.

Before:

```js uses=map
map.on('click', event => {
  const features = map.queryRenderedFeatures(event.point);
  console.log(features);
});
```

After:

```js uses=map
map.on('click', async event => {
  const features = await map.queryRenderedFeatures(event.point);
  console.log(features);
});
```

If you forget `await`, the result has no error, but it can lack features.

## Find the calls that need a change

Set `strict: true` while you migrate. The map then throws an error for most options and methods that have no effect in
Map Jr. GL. It does not find a missing `await`, a private member or a CSS selector.

```js
import {Map} from '@map-jr/map-jr-gl/maplibre-compat';

const map = new Map({
  container: 'map',
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  strict: true,
});
```

Open each page of your app that has a map, and use the map. Remove `strict: true` when you find no more errors.

## Change the code that works in another way

Some methods return a promise instead of the map, and a few options have no effect. See
[Differences from MapLibre GL JS](maplibre-differences.md) for the code of each change, and for what looks different on
the map.

## Check your style

Map Jr. GL reads the same styles as MapLibre GL JS. During development, the map reports a mistake in a style as an
`error` event, as MapLibre GL JS does. The production build does not check the style, so test a new style in development
first.

## Migrate with a coding agent

Copy this prompt into Claude Code, Codex, Cursor or a similar tool. The package contains this documentation, so the
agent reads the pages for the version that you install.

```text
Migrate this project from MapLibre GL JS to Map Jr. GL.

1. Search the source for `maplibre-gl` and for wrappers of it, such as react-map-gl, vue-maplibre-gl and svelte-maplibre. Also search the code and the CSS for `maplibregl-`. List the files, and the plugins and map features that they use.
2. Install `@map-jr/map-jr-gl` with the package manager of the project. Keep `maplibre-gl` installed for now.
3. Read these files in `node_modules/@map-jr/map-jr-gl/docs/` before you change code:
   - `migrate/from-maplibre.md` has the changes to make.
   - `migrate/wrappers.md` is for a project with a wrapper or a plugin.
   - `migrate/maplibre-differences.md` has the code that changes, the options that have no effect, and what looks different.
4. Use the entry `@map-jr/map-jr-gl/maplibre-compat`. Use the main API only if I ask for it, and read `migrate/compat-to-main-api.md` first.
5. Make the changes, and keep the structure of the code. Search the project for each call, option and selector that `migrate/maplibre-differences.md` names. Look up each name in the docs. Do not guess a name.
6. Create each map with `strict: true` for now. Run the type check and the build, and fix each error.
7. Start the development server and open each page that has a map in a browser. Fix each console message that starts with `[map-jr-gl]` and each failed request of the map. Check that the map draws every layer that the project adds, and try each interaction once, such as a click that opens a popup. If you cannot use a browser, say so in the report.
8. Remove `strict: true`. Uninstall `maplibre-gl` only if no source file, wrapper, plugin or type still imports it. Then run the build again and open the pages again.
9. Report the files that you changed, what you checked in the browser, the messages and failed requests that remain, and each feature that the project uses and Map Jr. GL does not have.
```

## Next step

The compat entry is a complete way to use Map Jr. GL, so the migration can end here. See
[Move to the main API](compat-to-main-api.md) to describe the map in one object, or to use Map Jr. in Vue, React, Svelte
or HTML.
