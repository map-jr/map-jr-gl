# Plugins that need a MapLibre map, in the main API (#267)

This is a proposal for #267. A plugin such as deck.gl `MapboxOverlay` (`@deck.gl/mapbox`), `@mapbox/mapbox-gl-draw` or
terra-draw takes a MapLibre map object. These plugins run with the compat entry (`docs/ecosystem.md`, rows 1, 2, 12 and
24), but a map of `@map-jr/map-jr-gl` and its adapters has no object to give them. The proposal lets an application ask
for a MapLibre-compatible map behind the description, and keeps every other map as it is. It needs the owner, because
it adds public API (a field of `MapSetup` and a member of `MapInstance`).

Nothing below was measured. It comes from reading `main` at `c743349` (0.13.0). The section "Before a pull request"
lists what a prototype must show.

## What has changed since the issue was filed

The issue was filed against 0.3.0, and some of its facts are no longer true.

- `host.map` is gone. The core map is `_map` (`src/page/host.ts:1639`), which is private and not in the type
  `MapInstance`. So there is no object at all to give a plugin today, stable or not.
- Option D of the comment of 2026-11-14 is done: `docs/reference/vue.md` has the section "Plugins that need a MapLibre
  map", which tells the reader to use `new Map()` of the compat entry in place of `MapJr`. `react.md`, `svelte.md` and
  `element.md` do not have that section.
- The custom controls of #216 shipped. A control of the description can reach the instance (`c.create(() => host)`,
  `src/page/host.ts:1525`), but it cannot reach a MapLibre map either.

## The problem

A plugin calls methods of a MapLibre map. deck.gl `MapboxOverlay` needs `addControl`, the events, `getPadding`,
`getRenderWorldCopies`, `getCanvas` and the camera getters. mapbox-gl-draw and terra-draw add sources and layers, and
need a synchronous `queryRenderedFeatures`, the camera setters, `dragPan` and the other handlers. The compat `Map`
(`src/compat/compat-map.ts`) has all of these. The core `Map` (`src/page/map.ts`) does not have most of them, by design:
code that exists only for MapLibre compatibility goes into the compat entry.

An application that wants the description, the state store and the adapters, and also one plugin, must today give up
the main API for the whole map.

## Options

| Option | What it is | Bytes | Main cost |
|---|---|---|---|
| A. A compat map behind the host | The host makes the compat `Map` class in place of the core `Map`, when the description asks for it. The instance exposes that object. | A few tens of bytes in the main page script (estimated). The compat code (about 9.5 KB gzip) only in apps that ask for it. | The compat class changes some defaults of the map (see below), which the host must undo. |
| B. More members on the core map | Add `getPadding`, `getRenderWorldCopies` and the rest to the core, and document a stable list of members. | Every page of the main entry pays, and the list grows with each plugin. | Breaks the rule that compatibility code goes into the compat entry. A synchronous query does not fit the core. |
| C. A facade over the host's core map | A function of the compat entry, for example `toMapLibre(instance)`, returns an object that forwards to the core map and adds the compat members. | Only in apps that call it. | The compat class works by overriding protected hooks of the core (`tileLoaded`, `holdIdle`, `fire`, `styleChanged` and about 20 more). A facade cannot override them, so it would be a second, partial copy of the compat entry that needs its own tests. |
| D. Docs only | Plugin users take the compat entry for the whole map. | None. | Done for Vue. No plugin path in the main API. |

## Recommendation: option A, with the class passed in by the application

### How the application asks for it

The compat entry exports a class for this purpose, and the application passes it in a new field of `MapSetup` (the
fields that the map reads only when it is created). The name `maplibre` is a placeholder (see the questions below).

```js nocheck
import {createMap} from '@map-jr/map-jr-gl';
import {MapLibreHost} from '@map-jr/map-jr-gl/maplibre-compat';
import {MapboxOverlay} from '@deck.gl/mapbox';
import {ScatterplotLayer} from '@deck.gl/layers';

const map = createMap('map', {
  style: 'https://tiles.openfreemap.org/styles/liberty',
  initialView: {center: [-122.42, 37.77], zoom: 12},
  maplibre: MapLibreHost,
});
map.maplibre.addControl(new MapboxOverlay({
  layers: [new ScatterplotLayer({id: 'points', data: [{position: [-122.42, 37.77]}], getPosition: d => d.position, getRadius: 200, getFillColor: [214, 69, 61]})],
}));
```

In Vue the field is a prop, as with every field of the description, and `@ready` gives the instance:

```vue nocheck
<script setup>
import {MapJr} from '@map-jr/map-jr-gl/vue';
import {MapLibreHost} from '@map-jr/map-jr-gl/maplibre-compat';
import MapboxDraw from '@mapbox/mapbox-gl-draw';

const draw = new MapboxDraw();
const ready = map => map.maplibre.addControl(draw);
</script>

<template>
  <MapJr style="https://tiles.openfreemap.org/styles/liberty" :maplibre="MapLibreHost" @ready="ready" />
</template>
```

The application passes a class, not `true`, for two reasons:

- `createMap` and the React, Svelte and `<map-jr>` adapters make the map synchronously. With `true`, the host would
  have to load the compat code with `import()` before it makes the map, which makes `createMap` asynchronous inside or
  makes every method of the instance wait. With a class, the bundler of the application includes the compat code only
  when the application imports it, and the map starts as fast as a compat map does today.
- A page that does not use a plugin pays nothing. The main page script gains only the parameter and the member.

### What the host changes

- `makeMap` (`src/page/host.ts:1058`) takes the class from the description and calls `new Ctor(options)` in place of
  `new Map(options)` (line 1078). The class must extend the core `Map`; any other value is a mistake with a message
  (`[map-jr-gl] createMap(): "maplibre" must be MapLibreHost from @map-jr/map-jr-gl/maplibre-compat.`).
- `MapInstance` gets a read-only member, for example `maplibre`, that is the compat map or `null`. Its type comes from
  the compat entry as a type import, so it costs no bytes.
- A change of the field in a later description is ignored with one warning, as for the other fields of `MapSetup`.

### `MapLibreHost` keeps the defaults of the main entry

The compat `Map` changes some defaults so that it draws and answers as MapLibre GL JS does. Behind the host, these
would change the look and the cost of a map only because a plugin was added. `MapLibreHost` is a small subclass of the
compat `Map` that puts the defaults of the main entry back:

| Hook | Compat `Map` | Main entry | Effect behind the host |
|---|---|---|---|
| `rasterFade()` | 300 ms | 0 | Raster tiles would fade in. |
| `geojsonBuffer()` | 128 px | 16 px | More work in the worker for each GeoJSON tile. |
| `sparse()` | `false` | `true` | More tile requests for vector sources. |
| `keepsOldQuery` | `true` | `false` | `queryFeatures` would answer with old filters until `idle`. |
| `glyphsFailed()` | a warning | an `error` event | `onError` of the description would not hear a failed glyph file. |

A plugin does not depend on these defaults, so the plugin still sees a MapLibre map in every way it uses. The members
that the plugins call stay those of the compat `Map`.

### Where the host and the plugin meet

These are the places where the host and a plugin both drive one map. Each needs a test in the prototype.

- **Controls.** The host removes only the controls that it added (`src/page/host.ts:1523`), so a control that a plugin
  added stays. No change.
- **Layers.** `editStyle` (`src/page/host.ts:1389`) keeps the layers that the application added after the layers of
  the description. When the description gets a style that cannot be edited in place, the host calls `setStyle`, and
  the layers of the plugin are dropped. MapLibre GL JS does the same. Whether each plugin adds its layers again on
  `style.load` needs a check.
- **Events.** The compat `Map` overrides `on` (it returns a `Subscription`) and `fire` (it forwards to a parent). The
  host does not use the result of `on` (lines 1256 to 1345), so the first is safe. The second needs a run of the host
  tests with `MapLibreHost`.
- **Cooperative gestures.** The compat map has its own `cooperativeGestures` handler (`src/compat/compat-map.ts:165`), and
  the host loads `controls/cooperative-gestures.ts` for the same field of the description (line 1123). One of the two
  must win; the host's version is the natural one.
- **The texts of the controls.** The host sets `_getUIString` on the map (line 1080), which hides the method of the compat
  class. Both read the same keys, so this is safe.
- **CSS.** The compat constructor adds the class `maplibregl-map` and may add CSS of its own (not checked). The host adds its own CSS
  (`GLASS_CSS`). The prototype must check that the controls of the host still look the same.
- **The view.** A plugin that calls `flyTo` or `setCenter` moves the map as a gesture does: the state store gets the new
  view, and a controlled `view` of an adapter gets `onViewChange`. No change.

### Documentation

- `docs/reference/description.md`: the field, in `MapSetup`.
- `docs/reference/create-map.md` and `map.md`: the member of `MapInstance`.
- `docs/reference/vue.md`: the section "Plugins that need a MapLibre map" shows the field in place of the advice to
  leave `MapJr`. `react.md`, `svelte.md` and `element.md` get the same section.
- `docs/reference/maplibre-compat.md`: `MapLibreHost`, and which defaults it keeps from the main entry.
- `docs/migrate/wrappers.md`: a line that the plugins in its table also run with the main API this way.
- A recipe, "Use deck.gl or a draw tool with the main API", with the seven forms of the example.

## Before a pull request

A prototype must show these, with numbers:

1. deck.gl `MapboxOverlay` (non-interleaved), mapbox-gl-draw and terra-draw run on a map of `createMap` with
   `MapLibreHost`, with the checks of `test/conformance/plugins.mjs` rows 1, 2, 12 and 24.
2. `test/host.mjs` passes with `MapLibreHost` in place of the core class, except where a difference is meant and
   documented.
3. Two maps on one page, one with `MapLibreHost` and one without, do not see each other.
4. `pnpm test:size`: the main page script grows by no more than about 50 bytes. Also measure the size that an application pays
   when it imports `MapLibreHost`. That size depends on whether the bundler of the application drops the rest of the
   compat entry (`Marker`, `Popup`, the controls). If it does not, a small entry that exports only `MapLibreHost`
   is worth it.
5. `pnpm bench`: the time to idle of a map with `MapLibreHost` is close to that of a map without it.

## Questions for the owner

1. **Option A?** The recommendation is A, with the class passed by the application. C and B are the alternatives above.
2. **Names.** The field of `MapSetup` and the member of `MapInstance` (`maplibre` for both is the proposal), and the
   exported class (`MapLibreHost`). Another choice is one function of the compat entry, `toMapLibre(instance)`, in place
   of the member, so that `MapInstance` does not name a compat type.
3. **The defaults.** Should `MapLibreHost` keep the defaults of the main entry (the proposal), or behave as the compat
   entry, so that a map behaves as MapLibre GL JS as soon as it has a plugin?
4. **Where the class lives.** In the compat entry (the proposal), or in a new small entry such as
   `@map-jr/map-jr-gl/plugins`, if point 4 above shows that bundlers keep the whole compat entry. A new entry is more
   public API.
5. **Vue only: a boolean prop as well?** `MapJr` already loads the map code with `import()` (`src/vue.ts:42`), so in Vue
   a prop `maplibre` with the value `true` could load the class on demand with no extra request in sequence. The
   proposal leaves this out, so that every adapter takes the same value.
