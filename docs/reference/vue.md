# Vue

The entry `@map-jr/map-jr-gl/vue` has the components and composables for Vue 3.5 or later. The component `MapJr`
creates a map of the main API, and its props are the fields of [the description](description.md) (`MapDescription`).
For the setup in Nuxt, see [Nuxt](nuxt.md).

```vue
<script setup>
import {ref} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';

const view = ref({center: [-74.0065, 40.7085], zoom: 13.6});
</script>

<template>
  <div style="height: 400px">
    <MapJr
      map-style="https://styles.map-jr.org/1/elevation-zero.json"
      v-model:view="view"
    />
  </div>
  <p>Zoom {{ view.zoom.toFixed(1) }}</p>
</template>
```

## `MapJr`

`MapJr` is the map as a component. It fills its parent element, so the parent needs a height: a `height`, or a
flex or grid container. A parent with only `min-height` gives the map a height of 0, and the map stays empty.

### Props

Each prop sets the field of the description with the same name, except `mapStyle`, which sets `style`, and `ssr`.
See [the description](description.md) for what each field does. In a template, write a prop in kebab-case
(`initial-view`) or in camelCase. The props `renderer`, `fontFamily`, `antialias`, `nonce`, `attribution`
and `hash` are read only when the map is created. To change one of them, create the component again, for example with a
new `key`.

<!-- ref:VueMapJrProps:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| [`mapStyle`](#mapstyle) **required** | `string \| StylePair \| StyleSpecification` | | The style: a style object, the URL of a style, or `{light, dark}`, of which the map draws the style that matches `colorScheme`. |
| [`view`](#view) | [`ViewInput`](types.md#viewinput)` \| null` | | The view that the application controls, for `v-model:view`. |
| `initialView` | [`InitialView`](types.md#initialview)` \| null` | | The view when the map is created: a center, zoom, bearing, pitch and roll, or `bounds` to fit. |
| `sources` | `Record<string, SourceInput> \| null` | | Sources to add to the style, by id. |
| `layers` | `LayerInput[] \| null` | | Layers to add to the style. |
| [`terrain`](#terrain) | `TerrainSpecification \| null` | | 3D terrain from a raster-dem source. |
| `sky` | `SkySpecification \| null` | | The sky in place of the `sky` of the style, for example `{'sky-color': '#88c6fc'}`. |
| `light` | `LightSpecification \| null` | | The light on `fill-extrusion` layers in place of the `light` of the style. |
| `transition` | `TransitionSpecification \| null` | | The transition of changed paint values in place of the `transition` of the style, as `{duration, delay}` in milliseconds. |
| `images` | `Record<string, ImageInput> \| null` | | Images for `icon-image` of style layers, by name: an SVG document as a string, the URL of an image, or `{image, width, height}`. |
| `sprite` | [`SpriteInput`](description.md#spriteinput)`[] \| null` | | Sprites to add to the sprite of the style, as `[{id: 'pins', url}]`. |
| [`data`](#data) | `Record<string, string \| GeoJSON> \| null` | | GeoJSON data or the URL of GeoJSON, by the id of a GeoJSON source of the style or of `sources`. |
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
| `attribution` | `false \| `[`AttributionOptions`](description.md#attributionoptions)` \| null` | | The options of the built-in attribution, or `false` to hide it. |
| `hash` | `string \| boolean \| null` | `false` | Whether the view is kept in the hash of the URL; a string is the name of the parameter. |
| [`ssr`](#ssr) | `'controls' \| boolean \| `[`MapJrSSROptions`](server.md#the-ssr-prop-of-mapjr) | `false` | Whether a server renders the first view into the page: `true` (with its picture as SVG), `'controls'` (without the picture), or options. |
| [`startOnVisible`](#startonvisible) | `boolean` | `false` | Whether the map starts (and its code loads) when the element comes into the viewport, not when the component mounts. |
<!-- ref:VueMapJrProps:end -->

### `mapStyle`

`mapStyle` sets the field [`style`](description.md#style) of the description. A Vue element reserves the name
`style` for its CSS. With `{light, dark}`, the map draws the style that matches
[`colorScheme`](description.md#colorscheme-and-oncolorschemechange): `'auto'` follows `dark-mode-selector` or else `prefers-color-scheme` of the
browser, and the map loads the other style when the scheme changes. The component sees a change inside a reactive style object, such as
`style.layers[4].paint['fill-color'] = '#d6453d'`.

### `view`

`view` and the event `update:view` together form `v-model:view`. The component emits `update:view` with the new
view at each change of the view, while the user moves the map and when your code changes `view`. It also emits
`update:view` once with the first view, right after the map is created and before `load`, so the bound value has the
complete first view, `bounds` included. Giving that view back to `view` does not move the map.

When `view` and `initialView` are both set, the fields of `view` override those of `initialView` when the map is
created.

The component sees a new object and a change of one field (`view.zoom = 15`). The map applies a new `view` with no
animation. A `view` that equals one of the views that the map reported does not move the map: see
[`view` and `onViewChange`](description.md#view-and-onviewchange). To return to a stored view, or to animate the
camera, call [`moveTo`](../guide/view-and-camera.md#move-the-camera-from-code) of the map, which the
[template ref](#the-template-ref) holds.

```vue
<script setup>
import {ref, useTemplateRef} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';

const view = ref({
  center: [-74.0065, 40.7085],
  zoom: 13.6,
  bearing: 0,
  pitch: 0,
});
const mapRef = useTemplateRef('mapRef');
let stored = {...view.value};

function remember() {
  const {center, zoom, bearing, pitch} = view.value;
  stored = {center, zoom, bearing, pitch};
}

function returnToStored() {
  mapRef.value.moveTo({...stored, duration: 500});
}
</script>

<template>
  <div style="height: 400px">
    <MapJr
      ref="mapRef"
      map-style="https://styles.map-jr.org/1/elevation-zero.json"
      v-model:view="view"
    />
  </div>
  <button @click="remember">Remember this view</button>
  <button @click="returnToStored">Back to the stored view</button>
</template>
```

### `data`

`data` sets the field [`data`](description.md#data) of the description. The map compares the data of each source by
identity, so the component does not see a change inside the GeoJSON of a key (`places.features.push(feature)`). To
change the data of a source, pass a new object.

```vue
<script setup>
import {shallowRef} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';

const places = shallowRef({type: 'FeatureCollection', features: []});
const placesLayer = {
  id: 'places',
  type: 'circle',
  source: 'places',
  paint: {'circle-radius': 6, 'circle-color': '#d6453d'},
};

function addPlace(event) {
  const place = {
    type: 'Feature',
    properties: {},
    geometry: {type: 'Point', coordinates: event.lngLat},
  };
  places.value = {...places.value, features: [...places.value.features, place]};
}
</script>

<template>
  <div style="height: 400px">
    <MapJr
      map-style="https://styles.map-jr.org/1/elevation-zero.json"
      :initial-view="{center: [-74.0065, 40.7085], zoom: 13.6}"
      :data="{places}"
      :layers="[placesLayer]"
      @click="addPlace"
    />
  </div>
</template>
```

A reactive object (from `ref()` or `reactive()`) in `data` works, but the map copies it, which costs time for large
GeoJSON. Use `shallowRef` or `toRaw()`.

### `terrain`

A click on the control [`terrain()`](controls.md#terrain) sets the terrain of the map and calls its option
`onTerrainChange` with the new value. The component passes the prop `terrain` to the map again at the next change of
any prop, and the prop then overrides the click. Keep the value of `onTerrainChange` in a ref and bind it to
`terrain`:

```vue
<script setup>
import {ref} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';
import {navigation, terrain} from '@map-jr/map-jr-gl/controls';

// null: flat until the user clicks the button.
const relief = ref(null);
const controls = [
  navigation(),
  terrain({
    source: 'terrarium',
    exaggeration: 1.5,
    onTerrainChange: value => (relief.value = value),
  }),
];
</script>

<template>
  <div style="height: 500px">
    <MapJr
      map-style="https://styles.map-jr.org/1/elevation.json"
      :initial-view="{center: [7.6586, 45.9763], zoom: 12.4, pitch: 60}"
      :terrain="relief"
      :controls="controls"
    />
  </div>
</template>
```

### `ssr`

With `ssr`, the server renders the first view of the map as SVG into the page, and the map replaces the SVG when it
has drawn its first frame. See [The `ssr` prop of `<MapJr>`](server.md#the-ssr-prop-of-mapjr) for the options and
the props that the server render uses. Without `ssr`, the server renders an empty element, and the map starts in it
in the browser.

To render the first view flat while the map keeps its [`terrain`](#terrain), set `ssr: {terrain: null}`.

With `ssr="controls"`, the server renders only the controls of the prop `controls` and the attribution, with their
style sheet, and no picture. It requests no tile. The map shows its canvas and its own controls in the same places when
it has loaded its first view. See [Without the picture](server.md#without-the-picture).

### `startOnVisible`

With `startOnVisible`, the component does not load the code of the map and does not start the map when it mounts. It waits
until the element is in the viewport (an `IntersectionObserver` with its default margin), then loads the code and starts
the map. The prop is read once, when the component mounts. A browser without `IntersectionObserver` starts the map at once.

Use it for a map that is far down the page, or for one of several maps on a page. In Nuxt,
[`hydrate-on-visible`](nuxt.md#lazymapjr) of `LazyMapJr` waits only for a component that the server rendered. A map that the
browser creates, for example after a navigation or when its place is known only in the browser, has nothing to hydrate, and
`startOnVisible` delays it. It can be combined with [`ssr`](#ssr). The composable `useMapJr` has no such option: start it
when your own condition is true.

### Events

| Event | Value | When |
|---|---|---|
| `update:view` | `View` | Once with the first view, and then at each change of the view. See [`view`](#view). |
| `update:colorScheme` | `'auto' \| 'light' \| 'dark'` | When a control sets the color scheme. With `v-model:color-scheme`, the prop follows. |
| `click` | `{point: {x, y}, lngLat: [lng, lat], features}` | At each click on the map. `features` are those of `interactiveLayers` at the point. |
| `featuredrag` | [`FeatureDrag`](description.md#onfeaturedrag) | While the user drags a feature of a draggable entry of `interactiveLayers`, with `phase` `start`, `move` and `end`. Write the new position into the prop `data` here. |
| `hover` | `{point: {x, y}, lngLat: [lng, lat], features}` | At each move of the pointer over features of `interactiveLayers`, and once with `features: []` when it leaves them. `features` are the top one first. |
| `load` | `MapInstance` | Once, when the style and the first tiles have loaded. The map is not yet idle then. |
| `idle` | none | Each time the map has drawn everything and nothing moves. |
| `followend` | none | When a drag or `moveTo` ends the follow of the prop `follow`. Set `follow` to `null` here (`@followend="follow = null"`). |
| `tiles` | `string[]`, [`FirstViewResource[]`](server.md#firstviewresource) | On the server only, once after the render of [`ssr`](#ssr), with the URLs of the tiles of the first view and its other files. See [Preload the first view](nuxt.md#preload-the-first-view). |
| `error` | `Error`, [`MapErrorInfo`](events.md#maperrorinfo) | At each error of the map. The second value has `sourceId` when the error belongs to a source. Without a listener for `error`, the map writes each error to the console. |

The component also emits each other event of [`listen`](map.md#listen) of the main API, with the same value:
`@moveend`, `@zoomend`, `@styleimagemissing`, `@sourcedata` and the others. The event `style.load` is `@styleload`.

The event `tiles` has the values of `tiles` and `resources` of [`renderFirstView`](server.md#renderfirstview). In Vue
without Nuxt, write them as preload links with the head tool of the application, as
[`FirstViewResource`](server.md#firstviewresource) shows. The browser never emits it.

The component checks for a listener of `error` and of each of these events once, when it is created. A listener
that is added later, for example in a `v-on` object that changes, is not called. To listen later, call `map.listen`
on the map of the [template ref](#the-template-ref). `map.listen` also receives the events of the map named
`click`, `load`, `idle` and `error`, whose values differ from those of the component events.

The event `hover` comes at each move of the pointer while features of `interactiveLayers` are under it, with the new
`point` and `lngLat`, so a popup at `lngLat` follows the pointer. It also comes when the features under the pointer
change. When the pointer leaves the features or the map, the event comes once with `features: []`, and then not
again until the pointer is over a feature. After the pointer has left the map, the position is its last one over the
map.

Each event has the features that the map found at its position, so an event can come a frame after its move. A
listener of `hover` that is added later is called too.

### The slot

The default slot renders over the map, and it receives `map` (`MapInstance | null`) and `state`
([`MapState`](state.md#mapstate) or `null`). A slot that reads `state` renders again at each change of the state,
and `state.pointer` changes at each move of the mouse. To follow one part of the state only, call
`map.state.subscribe` with a selector.

```vue
<script setup>
import {MapJr} from '@map-jr/map-jr-gl/vue';
</script>

<template>
  <div style="height: 400px">
    <MapJr
      map-style="https://styles.map-jr.org/1/elevation-zero.json"
      v-slot="{state}"
    >
      <p v-if="state && !state.loaded">Loading the map</p>
    </MapJr>
  </div>
</template>
```

### The template ref

A template ref on `MapJr` holds the members of the map ([`MapInstance`](map.md#mapinstance)), as the ref of the
React component does. Call a method as `mapRef.value.moveTo(…)`, and read the state as `mapRef.value.state.get()`. In
TypeScript, type the ref as `useTemplateRef<InstanceType<typeof MapJr>>('mapRef')`; the type `MapJrExposed` of
`@map-jr/map-jr-gl/vue` is `MapInstance`.

The code of the map loads after `onMounted` of the component that has the ref, and the members cannot be used until
then. Call the members from `@load` or later, or use `useMapInstance()` in a component inside `MapJr`.

## `MapOverlay`

`MapOverlay` places its content, an element of the page, at a position of the map: a marker with your own content,
or a popup. It works only inside `MapJr`. The content is Vue content with components, events and reactive values.
For many markers, draw a symbol layer with the points in [`data`](#data): see
[Markers and popups](../guide/markers-and-popups.md).

Without content in the slot (or with a slot that renders nothing), `MapOverlay` shows the default pin (`defaultPin` of the main API, 27 by 41 pixels, with its
tip at the position when `anchor` is `"bottom"`). The prop `color` is a CSS color for that pin and has the default
`'#3fb1ce'`. The pin appears after the map code has loaded; `color` has no effect when the slot has content.

```vue
<script setup>
import {ref} from 'vue';
import {MapJr, MapOverlay} from '@map-jr/map-jr-gl/vue';

const home = ref([-74.0065, 40.7085]);
const popupOpen = ref(true);
</script>

<template>
  <div style="height: 400px">
    <MapJr
      map-style="https://styles.map-jr.org/1/elevation-zero.json"
      :initial-view="{center: home, zoom: 14}"
    >
      <MapOverlay
        :lng-lat="home"
        anchor="bottom"
        draggable
        @dragend="home = $event"
      >
        <svg width="24" height="31" viewBox="0 0 24 31">
          <path
            fill="#d6453d"
            d="M12 30C12 30 2 17 2 11a10 10 0 0 1 20 0c0 6-10 19-10 19z"
          />
        </svg>
      </MapOverlay>
      <MapOverlay
        v-if="popupOpen"
        :lng-lat="home"
        :offset="[0, -31]"
        anchor="bottom"
        popup
        @close="popupOpen = false"
        >Home</MapOverlay
      >
    </MapJr>
  </div>
</template>
```

<!-- ref:VueMapOverlayProps:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `lngLat` **required** | `[number, number]` | | The position of the content, `[lng, lat]`. |
| `anchor` | `Anchor` | `'center'` for a marker; for a popup, chosen by the position | The part of the content that is at the position: `'center'`, `'bottom'`, `'top-left'` and the other sides and corners. |
| `offset` | `PopupOffset` | | A distance in CSS pixels from the position, to the right and down. |
| `popup` | `boolean` | `false` | Whether the content is shown in a box with a tip that points to the position (a popup). |
| `onClose` | `() => void` | | Called when the user closes the popup, as the listener `@close`. |
| `closeButton` | `boolean` | true when `onClose` is set, else false | Whether the popup has a button to close it. |
| `closeOnClick` | `boolean` | `false` | Whether a click on the map closes the popup. |
| `draggable` | `boolean` | `false` | Whether the user can drag the content. |
| `occludedOpacity` | `number` | `0.2` | The opacity of a marker, from 0 to 1, while 3D terrain or the far side of the globe occludes its position. |
| `color` | `string` | `'#3fb1ce'` | The color of the default pin, a CSS color. |
<!-- ref:VueMapOverlayProps:end -->

The props `offset`, `closeButton` and `closeOnClick` take the values of the same options of [`overlay`](map.md#overlayoptions).

| Event | Value | When |
|---|---|---|
| `close` | none | When the user closes the popup. A listener for `close` adds the button that closes the popup, unless `closeButton` is `false`. |
| `dragstart` | `[lng, lat]` | When a drag starts, after the pointer has moved 3 pixels. A shorter move stays a click. |
| `drag` | `[lng, lat]` | At each move of a drag. |
| `dragend` | `[lng, lat]` | When the user drops the content. |

After a drag, the content stays where the user dropped it until `lngLat` changes. To keep the position, set
`lngLat` in `@dragend`, as the example does.

## `MapImage`

`MapImage` adds an image for the style layers of the map, from an SVG in its slot or from the URL in `src`. It works
only inside `MapJr`. A layer uses the image by its name in `icon-image`.

```vue
<script setup>
import {MapJr, MapImage} from '@map-jr/map-jr-gl/vue';

const stations = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      properties: {color: '#d6453d'},
      geometry: {type: 'Point', coordinates: [-74.006, 40.7128]},
    },
    {
      type: 'Feature',
      properties: {color: '#2f7fd1'},
      geometry: {type: 'Point', coordinates: [-73.9857, 40.7484]},
    },
  ],
};
const sources = {stations: {type: 'geojson', data: stations}};
const layers = [
  {
    id: 'stations',
    type: 'symbol',
    source: 'stations',
    layout: {
      'icon-image': 'pin',
      'icon-anchor': 'bottom',
      'icon-allow-overlap': true,
    },
  },
];
</script>

<template>
  <div style="height: 400px">
    <MapJr
      map-style="https://styles.map-jr.org/1/elevation-zero.json"
      :initial-view="{center: [-73.996, 40.73], zoom: 11.5}"
      :sources="sources"
      :layers="layers"
    >
      <MapImage name="pin" :params="['color']" v-slot="{color}">
        <svg viewBox="0 0 24 31">
          <path
            :fill="color"
            stroke="#fff"
            d="M12 30C12 30 2 17 2 11a10 10 0 0 1 20 0c0 6-10 19-10 19z"
          />
        </svg>
      </MapImage>
    </MapJr>
  </div>
</template>
```

<!-- ref:VueMapImageProps:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `name` **required** | `string` | | The name of the image, for `icon-image` of a style layer. |
| `params` | `readonly string[]` | | The names of the parameters of the image, as an array of strings. |
| `src` | `string` | | The URL of an image, in place of an SVG in the slot. |
| `width` | `number` | | The width in CSS pixels. |
| `height` | `number` | | The height in CSS pixels. |
| `pixelRatio` | `number` | `1` | The number of image pixels for one CSS pixel, for example 2 for an image "@2x". |
<!-- ref:VueMapImageProps:end -->


- The slot receives a prop for each name of `params`. Bind it to an attribute (`:fill="color"`) or write it as text
  (`<text>{{ label }}</text>`). With TypeScript, a prop of the slot that is not in `params` is a type error.
- Each feature of the layer sets the parameters: from the property of the feature with that name, or from `params`
  of an `image` expression of the layer. See [Images and fonts](../guide/images-and-fonts.md).
- When the content of the slot changes, the map receives the new image.
- The SVG is not in the page, so a `<style>` or an `id` inside it has no effect on the page.
- An image of `MapImage` overrides the image of the prop `images` with the same name. When two `MapImage` have
  one name, the map uses the image of the one that was mounted last.
- The server render of [`ssr`](#ssr) does not draw the image.

## `useMapJr`

`useMapJr` creates a map in an element of your own, from a description that can be a ref, a computed value or a
function.

```ts
useMapJr(
  container: MaybeRefOrGetter<HTMLElement | null | undefined>,
  spec: MaybeRefOrGetter<MapDescription>,
): {map: ShallowRef<MapInstance | null>; state: ShallowRef<MapState | null>}
```

| Parameter | Description |
|---|---|
| `container` | The element of the map, usually a template ref. |
| `spec` | The [description](description.md). |

**Returns** `map`, a ref that holds the map, and `state`, a ref that holds the [state](state.md#mapstate). Both
are `null` until the map is created, which happens after `onMounted`, once the code of the map has loaded. The
map is destroyed when the component that called `useMapJr` unmounts.

```vue
<script setup>
import {computed, ref, useTemplateRef} from 'vue';
import {useMapJr} from '@map-jr/map-jr-gl/vue';

const measuring = ref(false);
const {map, state} = useMapJr(
  useTemplateRef('el'),
  computed(() => ({
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    initialView: {center: [-74.0065, 40.7085], zoom: 13.6},
    cursor: measuring.value ? 'crosshair' : undefined,
  })),
);
</script>

<template>
  <div ref="el" style="height: 400px" />
  <p>Zoom {{ state?.view.zoom.toFixed(1) }}</p>
  <button @click="measuring = !measuring">Measure</button>
  <button @click="map?.moveTo({zoom: 15, duration: 500})">Zoom to 15</button>
</template>
```

`useMapJr` calls [`update`](map.md#update) of the map each time that `spec` returns a new object. A
computed value or a function returns one when a ref that it reads changes. A change inside a ref is not seen:
after `const description = ref({style, cursor: ''})`, the assignment `description.value.cursor = 'crosshair'`
changes nothing. Write `description.value = {...description.value, cursor: 'crosshair'}`. The props of `MapJr`
differ: the component sees the changes inside a value that [How `MapJr` sees changes](#how-mapjr-sees-changes)
lists.

## `useMapInstance`

```ts
useMapInstance(): ShallowRef<MapInstance | null>
```

**Returns** a ref that holds the map of the `MapJr` that the calling component is in. It is `null` until the map is
created, and also in a component outside `MapJr`.

## `useMapFeatures`

```ts
useMapFeatures(
  at?: MaybeRefOrGetter<FeaturePlace | undefined>,
  options?: MaybeRefOrGetter<FeatureOptions>,
): ShallowRef<RenderedFeature[]>
```

```ts
type FeaturePlace =
  | {x: number; y: number}
  | [lng: number, lat: number]
  | {x: number; y: number}[];
interface FeatureOptions {
  layers?: string[];
  filter?: FilterSpecification;
  radius?: number;
}
interface SourceOptions {
  sourceLayers?: string[];
  filter?: FilterSpecification;
  radius?: number;
  geometry?: boolean;
  zoom?: number;
}
```

- `FeaturePlace` is a point in CSS pixels, a position `[lng, lat]`, or the two corners of a rectangle of the screen.
- `FeatureOptions` limits the result to the style layers in `layers` and to the features that `filter` matches, and
  `radius` widens the place by that many CSS pixels.
- [`SourceOptions`](map.md#sourceoptions) describes the options for `useMapSource`.

**Returns** a ref with the features that the style layers draw at `at`, kept up to date as
[`watchFeatures`](map.md#watchfeatures) of the map keeps them. Call it in a component inside `MapJr`. The place and the
options can be refs or functions. The example is a component that a page puts inside `MapJr` with the style
`elevation-zero.json`, which has the layer `building`.

```vue
<script setup>
import {useMapFeatures} from '@map-jr/map-jr-gl/vue';

const props = defineProps({lng: Number, lat: Number});
const buildings = useMapFeatures(() => [props.lng, props.lat], {
  layers: ['building'],
});
</script>

<template>
  <p>{{ buildings.length ? 'On a building' : 'Not on a building' }}</p>
</template>
```

## `useMapSource`

```ts
useMapSource(
  sourceId: MaybeRefOrGetter<string>,
  at?: MaybeRefOrGetter<FeaturePlace | undefined>,
  options?: MaybeRefOrGetter<SourceOptions>,
): ShallowRef<QueriedFeature[]>
```

**Returns** a ref with the features of the tile data of the source `sourceId` at `at`, kept up to date as
[`watchSource`](map.md#watchsource) of the map keeps them. Call it in a component inside `MapJr`. The id, the place
and the options can be refs or functions.

## How `MapJr` sees changes

You can change the props as in other Vue code. The component sees these changes:

| Change | Example |
|---|---|
| A new value for a prop | `view.value = {center, zoom}` |
| A field of the view | `view.value.zoom = 15` |
| A layer added or removed | `layers.value.push(layer)`, `layers.value.splice(0, 1)` |
| A new object for a key of `data` | `places.value = {...places.value, features}` |
| A part of a reactive style object | `style.layers[4].paint['fill-color'] = '#d6453d'` |
| An array or object that the template creates again at each render | `:controls="[navigation()]"`, `:interactive-layers="['places']"` |

A new array or object with the same content as the last one changes nothing. A style object that the template
creates at each render is compared by its content, which costs time for a large style: pass the URL of the style, or
an object that is created once.

## Plugins that need a MapLibre map

The prop `plugins` runs plugins for MapLibre GL JS, such as deck.gl `MapboxOverlay` (`@deck.gl/mapbox`),
`@mapbox/mapbox-gl-draw` and terra-draw. Make each item with `plugin()` of `@map-jr/map-jr-gl/maplibre-compat`, and
pass the list from the first render: a map that started without a plugin reports `E267` as an error in the development build when
`plugins` gets one. See [`plugins`](description.md#plugins).

```vue
<script setup>
import {MapJr} from '@map-jr/map-jr-gl/vue';
import {plugin} from '@map-jr/map-jr-gl/maplibre-compat';
import MapboxDraw from '@mapbox/mapbox-gl-draw';
import '@mapbox/mapbox-gl-draw/dist/mapbox-gl-draw.css';

const draw = new MapboxDraw({
  displayControlsDefault: false,
  controls: {polygon: true, trash: true},
});
const plugins = [plugin(draw, {position: 'top-left'})];
</script>

<template>
  <MapJr
    map-style="https://styles.map-jr.org/1/elevation-zero.json"
    :plugins="plugins"
    style="height: 500px"
  />
</template>
```

The recipe [deck.gl and a draw tool](../recipes/plugins.md) shows deck.gl and terra-draw in each form.

## Load `MapJr` lazily without Nuxt

`MapJr` works in a page that a server renders without `<ClientOnly>`: on the server it renders an empty element, and
the map starts in that element in the browser. Without the module for Nuxt, load the component lazily with
`defineAsyncComponent` of Vue:

```js
import {defineAsyncComponent, hydrateOnVisible} from 'vue';

const MapJr = defineAsyncComponent({
  loader: () => import('@map-jr/map-jr-gl/vue').then(m => m.MapJr),
  hydrate: hydrateOnVisible(),
});
```

Only `MapJr` and `useMapJr` load the code of the map, when the map is mounted. The `map` of `useMapJr` is `null` until
that code has loaded, also in `onMounted`.

## See also

- [The description](description.md) for what each prop does.
- [Nuxt](nuxt.md) for the module and `LazyMapJr`.
- [The server renderer](server.md) for the first view from the server.
- [Getting started](../guide/getting-started.md) for the installation.
