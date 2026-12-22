# Reference tables (fixture)

`scripts/reference.mjs` fills the blocks of this file, and `pnpm test:consistency` runs `--check` on it. The blocks
cover the types that the reference pages do not have yet, so that a member without TSDoc fails here first: the
props of the Vue and React components, the options of the Svelte action, and the options of a control. Do not edit the tables by hand: change the comment in `src/` and run
`node scripts/reference.mjs --write`.

## `VueMapJrProps`

<!-- ref:VueMapJrProps:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `mapStyle` **required** | `string \| StylePair \| StyleSpecification` | | The style: a style object, the URL of a style, or `{light, dark}`, of which the map draws the style that matches `colorScheme`. |
| `view` | [`ViewInput`](../../docs/reference/types.md#viewinput)` \| null` | | The view that the application controls, for `v-model:view`. |
| `initialView` | [`InitialView`](../../docs/reference/types.md#initialview)` \| null` | | The view when the map is created: a center, zoom, bearing, pitch and roll, or `bounds` to fit. |
| `sources` | `Record<string, SourceInput> \| null` | | Sources to add to the style, by id. |
| `layers` | `LayerInput[] \| null` | | Layers to add to the style. |
| `terrain` | `TerrainSpecification \| null` | | 3D terrain from a raster-dem source. |
| `sky` | `SkySpecification \| null` | | The sky in place of the `sky` of the style, for example `{'sky-color': '#88c6fc'}`. |
| `light` | `LightSpecification \| null` | | The light on `fill-extrusion` layers in place of the `light` of the style. |
| `transition` | `TransitionSpecification \| null` | | The transition of changed paint values in place of the `transition` of the style, as `{duration, delay}` in milliseconds. |
| `images` | `Record<string, ImageInput> \| null` | | Images for `icon-image` of style layers, by name: an SVG document as a string, the URL of an image, or `{image, width, height}`. |
| `sprite` | [`SpriteInput`](../../docs/reference/description.md#spriteinput)`[] \| null` | | Sprites to add to the sprite of the style, as `[{id: 'pins', url}]`. |
| `data` | `Record<string, string \| GeoJSON> \| null` | | GeoJSON data or the URL of GeoJSON, by the id of a GeoJSON source of the style or of `sources`. |
| `animations` | `LayerAnimation[] \| null` | | Paint values of layers that go between two values, again and again, as `{layer, paint: {'circle-radius': [8, 24]}, duration}`. |
| `follow` | `FollowInput \| null` | | The live point that the center of the camera follows, as `{source, id}`: the source is a GeoJSON source with the option `live`. |
| `interactiveLayers` | `InteractiveLayer[] \| null` | | The style layers that respond to the pointer: their features are in the events `click` and `hover`. |
| `hoverState` | `boolean \| null` | `false` | Whether the top feature of `interactive-layers` under the pointer has the feature state `hover: true`. |
| `minZoom` | `number \| null` | `-2` | The smallest zoom level of the map. |
| `maxZoom` | `number \| null` | `22` | The largest zoom level of the map. |
| `maxPitch` | `number \| null` | `60` | The largest pitch of the map in degrees, at most 180, where a pitch above 90 looks up. |
| `renderWorldCopies` | `boolean \| null` | `true` | Whether copies of the world are drawn beside it. |
| `loadingGrid` | `string \| boolean \| null` | `true` | Whether the map draws a faint grid where it has no tile to draw yet, so that a movement shows while the tiles load. |
| `scaleFactor` | `number \| null` | `1` | How many times larger the map draws the text and the icons of every symbol layer. |
| `centerElevation` | `number \| null` | | The height of the map center in meters above sea level, which keeps the camera above the ground at a pitch above 90 when it is high enough. |
| `maxBounds` | `Bounds \| null` | | A box that the view cannot leave, as `[[west, south], [east, north]]` or `[west, south, east, north]`. |
| `cursor` | `string \| null` | | The CSS cursor over the map. |
| `cooperativeGestures` | `boolean \| null` | `false` | Whether the wheel zooms only with Ctrl (⌘ on a Mac) and a touch pans only with two fingers, for a map in a page that scrolls. |
| `colorScheme` | `ColorScheme \| null` | `'light'` | The color scheme of the controls, the popup and the attribution, for `v-model:color-scheme`. |
| `darkModeSelector` | `string \| null` | | A CSS selector that matches the map or an ancestor of it while the page is dark, for example `'.dark'`. |
| `locale` | `Record<string, string> \| null` | | The texts of the controls by the keys of MapLibre GL JS, for example `{'NavigationControl.ZoomIn': 'Zoom avant'}`. |
| `padding` | `PaddingInput \| null` | `0` | Space in CSS pixels at the sides of the map that the view keeps free: one number, or `{top, right, bottom, left}`. |
| `controls` | `ControlSpec[] \| null` | | Controls from `@map-jr/map-jr-gl/controls`, for example `[navigation(), scale()]`. |
| `plugins` | `PluginSpec[] \| null` | | Plugins for MapLibre GL JS, each made with `plugin()` of `@map-jr/map-jr-gl/maplibre-compat`. |
| `projection` | `ProjectionSpecification \| null` | | The projection, as `{type: 'globe'}` or `{type: 'albers', center: [-96, 37.5], parallels: [29.5, 45.5]}`, or the name of a projection of `addProjection`. |
| `globalState` | `Record<string, unknown> \| null` | | Values for the `global-state` expressions of the style, by name, for example `{season: 'winter'}`. |
| `transformRequest` | `RequestTransform \| null` | | A function that changes a request before the map sends it, as `transformRequest` of MapLibre GL JS. |
| `renderer` | `Renderer \| null` | `'auto'` | The thread that renders the map. |
| `fonts` | `FontFaces \| null` | | Web fonts for labels, by `text-font` name: a URL, or a list of `{url, 'unicode-range'}` as in `font-faces` of the style specification. |
| `fontFamily` | `string \| null` | `'"Noto Sans", "Helvetica Neue", Arial, sans-serif'` | The CSS font family for labels whose `text-font` names no loaded font. |
| `interactive` | `boolean \| Gestures \| null` | `true` | Whether the user can move the map. |
| `antialias` | `boolean \| null` | `false` | Whether the canvas uses multisample antialiasing. |
| `nonce` | `string \| null` | | The nonce of a Content Security Policy with `style-src 'nonce-…'`, for the style sheet of the map. |
| `attribution` | `false \| `[`AttributionOptions`](../../docs/reference/description.md#attributionoptions)` \| null` | | The options of the built-in attribution, or `false` to hide it. |
| `hash` | `string \| boolean \| null` | `false` | Whether the view is kept in the hash of the URL; a string is the name of the parameter. |
| `ssr` | `'controls' \| boolean \| `[`MapJrSSROptions`](../../docs/reference/server.md#the-ssr-prop-of-mapjr) | `false` | Whether a server renders the first view into the page: `true` (with its picture as SVG), `'controls'` (without the picture), or options. |
| `startOnVisible` | `boolean` | `false` | Whether the map starts (and its code loads) when the element comes into the viewport, not when the component mounts. |
<!-- ref:VueMapJrProps:end -->

## `ReactMapJrProps`

<!-- ref:ReactMapJrProps:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `mapStyle` **required** | [`MapDescription`](../../docs/reference/description.md#mapdescription)`['style']` | | The style: a style object, the URL of a style, or `{light, dark}`. |
| `onViewChange` | `(view: `[`View`](../../docs/reference/state.md#view)`) => void` | | Called with the first view once, before `load`, and then with the new view at each change of the view. |
| `onHover` | `(event: MapPointer) => void` | | Called at each move of the pointer while features of `interactiveLayers` are under it, and when those features change, with `{point, lngLat, features}` (the top feature first). |
| `onLoad` | `() => void` | | Called when the style and the first tiles have loaded. |
| `onIdle` | `() => void` | | Called each time the camera is still and nothing loads. |
| `onError` | `(error: Error, info: MapErrorInfo) => void` | | Called with each error of the map. |
| `firstView` | `string` | | The first view rendered on a server, as HTML: `html` of the result of `renderFirstView` from `@map-jr/map-jr-gl/server`. |
| `startOnVisible` | `boolean` | `false` | Whether the map starts when the element comes into the viewport, not when the component mounts. |
| `className` | `string` | | A CSS class to add to the element, after the class `map-jr-react`. |
| `style` | `CSSProperties` | | The CSS style of the element, merged over `{position: 'relative', width: '100%', height: '100%'}`. |
| `children` | `ReactNode` | | Content over the map, and `MapOverlay` elements. |
<!-- ref:ReactMapJrProps:end -->

## `SvelteMapAction`

<!-- ref:SvelteMapAction:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `description` **required** | [`MapDescription`](../../docs/reference/description.md#mapdescription) | | The description of the map. |
| `ready` | `(map: `[`MapInstance`](../../docs/reference/map.md#mapinstance)`) => void` | | Called with the map once it is created. |
| `startOnVisible` | `boolean` | `false` | Whether the map starts when the element comes into the viewport, not when the action runs. |
<!-- ref:SvelteMapAction:end -->
## `MapJrElement`

<!-- ref:MapJrElement:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `mapStyle` | [`MapDescription`](../../docs/reference/description.md#mapdescription)`['style']` | | The `style` of the description: the URL of a style, a style object, or `{light, dark}`. |
| `startOnVisible` | `boolean` | `false` | Whether the map starts when the element comes into the viewport, not when it is in the page. |
| `map` (read only) | [`MapInstance`](../../docs/reference/map.md#mapinstance)` \| null` | | The map (`MapInstance`), from the microtask after the element is in the page with a style until it is removed, or else `null`. |
| `state` (read only) | [`MapInstance`](../../docs/reference/map.md#mapinstance)`['state'] \| null` | | The state of the map as a store (`map.state`), or `null` while there is no map. |
<!-- ref:MapJrElement:end -->
