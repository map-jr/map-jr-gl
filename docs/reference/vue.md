# Vue

`@map-jr/map-jr-gl/vue` has the component `MapJr`, components for markers, popups and images, and composables. It works
with Vue 3.5 and later. See [Vue and Nuxt](../guide/vue.md) for a step-by-step guide, and [Nuxt](nuxt.md) for the Nuxt
module.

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

`MapJr` fills its parent element, so set a height for the parent. Each field of the [description](description.md) is a
prop with the same name, and `style` is `mapStyle`.

### Props

<!-- ref:VueMapJrProps:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| [`mapStyle`](#mapstyle) **required** | `string \| StyleInput \| StylePair` | | The style: a style object, the URL of a style, or `{light, dark}` with one style for each `colorScheme`. |
| [`view`](#view) | [`ViewInput`](types.md#viewinput)` \| null` | | The view that your app controls, for `v-model:view`. |
| `initialView` | [`InitialView`](types.md#initialview)` \| null` | | The view when the map is created: a center, zoom, bearing, pitch and roll, or `bounds` to fit. |
| `sources` | `Record<string, SourceInput> \| null` | | Sources to add to the style, by id. |
| `layers` | `LayerInput[] \| null` | | Layers to add to the style. |
| [`terrain`](#terrain) | `TerrainSpecification \| null` | | 3D terrain from a raster-dem source. |
| `sky` | `SkySpecification \| null` | | The sky instead of the `sky` of the style, for example `{'sky-color': '#88c6fc'}`. |
| `light` | `LightSpecification \| null` | | The light on `fill-extrusion` layers instead of the `light` of the style. |
| `transition` | `TransitionSpecification \| null` | | The transition of changed paint values instead of the `transition` of the style, as `{duration, delay}` in milliseconds. |
| `images` | `Record<string, ImageInput> \| null` | | Images for `icon-image` of style layers, by name: an SVG document as a string, the URL of an image, or `{image, width, height}`. |
| `sprite` | [`SpriteInput`](description.md#spriteinput)`[] \| null` | | Sprites to add to the sprite of the style, as `[{id: 'pins', url}]`. |
| [`data`](#data) | `Record<string, string \| GeoJSON> \| null` | | GeoJSON data or the URL of GeoJSON, by the id of its source. |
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
| `pixelRatio` | `number \| null` | | The number of canvas pixels for each CSS pixel, for example 3.125 to print at 300 dpi. |
| `centerElevation` | `number \| null` | | The height of the map center in meters above sea level, for a map that looks up at the sky. |
| `maxBounds` | `Bounds \| null` | | A box that the view cannot leave, as `[[west, south], [east, north]]` or `[west, south, east, north]`. |
| `cursor` | `string \| null` | | The CSS cursor over the map. |
| `cooperativeGestures` | `boolean \| null` | `false` | Whether the wheel zooms only with Ctrl (⌘ on a Mac) and a touch pans only with two fingers. |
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
| `fontFamily` | `string \| null` | `'sans-serif'` | The CSS font family for labels whose `text-font` names no loaded font. |
| `interactive` | `boolean \| Gestures \| null` | `true` | Whether the user can move the map. |
| `antialias` | `boolean \| null` | `false` | Whether the canvas uses multisample antialiasing. |
| `nonce` | `string \| null` | | The nonce of a Content Security Policy with `style-src 'nonce-…'`, for the style sheet of the map. |
| `attribution` | `false \| `[`AttributionOptions`](description.md#attribution)` \| null` | | The options of the built-in attribution, or `false` to hide it. |
| `hash` | `string \| boolean \| null` | `false` | Whether the URL keeps the view in its hash. |
| [`ssr`](#ssr) | `'controls' \| boolean \| `[`MapJrSSROptions`](server.md#the-ssr-prop-of-mapjr) | `false` | Whether a server renders the first view into the page: `true` (with its image as SVG), `'controls'` (without the image), or options. |
| [`startOnVisible`](#startonvisible) | `boolean` | `false` | Whether the map starts (and its code loads) when the element comes into the viewport, not when the component mounts. |
<!-- ref:VueMapJrProps:end -->

`renderer`, `fontFamily`, `antialias`, `nonce`, `attribution` and `hash` apply only when the map is created. To change
one of them later, give the component a new `key`.

### `mapStyle`

The style: a URL, a style object, or `{light, dark}` with one style for each color scheme. The map loads the other style
when [`colorScheme`](description.md#colorscheme-and-oncolorschemechange) changes.

### `view`

Use `v-model:view` to keep the current view in a ref. To move the map with an animation, call
[`moveTo`](map.md#moveto) on the [template ref](#the-template-ref):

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

To change the data of a source, pass a new object. The component does not see a change inside the old object. Use
`shallowRef` for large data, because the map copies the data of a `ref`.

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

### `terrain`

The controls [`terrain()`](controls.md#terrain), [`colorScheme()`](controls.md#colorscheme) and
[`styles()`](controls.md#styles) change the map after a click. Keep the new value in a ref and pass it back as a prop.
The next change of a prop otherwise replaces the choice of the user.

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

With `ssr`, the server renders an image of the map into the page, which the user sees until the map has loaded.
`ssr="controls"` renders only the controls and the attribution. See
[The `ssr` prop of `<MapJr>`](server.md#the-ssr-prop-of-mapjr) for the options.

### `startOnVisible`

With `startOnVisible`, the map loads its code and starts when the user scrolls to it. Use it for a map far down a page.

### Events

| Event | Value | When |
|---|---|---|
| `update:view` | [`View`](state.md#view) | The view changes. |
| `update:colorScheme` | `'auto' \| 'light' \| 'dark'` | The user chooses a color scheme with a control. |
| `click` | [`MapPointer`](types.md#types-for-the-methods-of-the-map) | The user clicks the map. `features` lists the features of `interactiveLayers`. |
| `hover` | `MapPointer` | The pointer moves over the features of `interactiveLayers`. `features` is empty when the pointer leaves them. |
| `featuredrag` | [`FeatureDrag`](description.md#onfeaturedrag) | The user drags a feature. |
| `load` | [`MapInstance`](map.md#mapinstance) | The style and the first tiles have loaded. |
| `idle` | none | The camera is still and nothing loads. |
| `followend` | none | The map stops following a point. Set `follow` to `null`. |
| `error` | `MapError`, [`MapErrorInfo`](events.md#maperrorinfo) | A request or the style fails. |
| `tiles` | `string[]`, [`FirstViewResource[]`](server.md#firstviewresource) | On the server, after `ssr` has rendered. See [Preload the first view](nuxt.md#preload-the-first-view). |

The component also emits every other [event](events.md#mapevents) of the map, such as `@moveend` and `@sourcedata`. The
event `style.load` is `@styleload`.

### The slot

The default slot shows its content over the map. Give the content `position: absolute`, as in this example, because the
map covers an element that has no position. The slot receives `map` and [`state`](state.md#mapstate), which are `null`
until the map is created:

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
      <p v-if="state && !state.loaded" class="loading">Loading the map</p>
    </MapJr>
  </div>
</template>

<style scoped>
.loading {
  position: absolute;
  inset: 10px auto auto 10px;
  margin: 0;
}
</style>
```

### The template ref

A template ref on `MapJr` holds the [map](map.md), for methods such as `moveTo` and `queryFeatures`. Use the ref in an
event handler or in `@load`, because the map does not exist yet in `onMounted`. With TypeScript, write
`useTemplateRef<InstanceType<typeof MapJr>>('mapRef')`. In Nuxt, this type needs
`import {MapJr} from '#components'`.

## `MapOverlay`

`MapOverlay` places its content on the map, as a marker or as a popup. Use it inside `MapJr`. Without content, it shows
a pin.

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
| `lngLat` **required** | `LivePointRef \| Position` | | The position of the content, `[lng, lat]`, or `{source, id}` of a live point. |
| `anchor` | `Anchor` | `'center'` for a marker, and above the position for a popup that has the space | The part of the content that is at the position: `'center'`, `'bottom'`, `'top-left'` and the other sides and corners. |
| `offset` | `PopupOffset` | | A distance in CSS pixels from the position, to the right and down. |
| `popup` | `boolean` | `false` | Whether the content is shown in a box with a tip that points to the position (a popup). |
| `onClose` | `() => void` | | Called when the user closes the popup, as the listener `@close`. |
| `closeButton` | `boolean` | true when `onClose` is set, else false | Whether the popup has a button to close it. |
| `closeOnClick` | `boolean` | `false` | Whether a click on the map closes the popup. |
| `draggable` | `boolean` | `false` | Whether the user can drag the content. |
| `occludedOpacity` | `number` | `0.2` | The opacity of a marker, from 0 to 1, while 3D terrain or the far side of the globe occludes its position. |
| `color` | `string` | `'#3fb1ce'` | The color of the default pin, a CSS color. |
<!-- ref:VueMapOverlayProps:end -->

| Event | Value | When |
|---|---|---|
| `close` | none | The user closes the popup. A listener for `close` adds a close button to the popup. |
| `dragstart`, `drag`, `dragend` | `[lng, lat]` | The user drags the marker. |

To draw many points, use a layer: see [Show many markers](../examples/many-markers.md).

## `MapImage`

`MapImage` adds an image that your layers can use in `icon-image`. Use it inside `MapJr`. The image is an `<svg>` in the
slot, or the URL in `src`.

<!-- ref:VueMapImageProps:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `name` **required** | `string` | | The name of the image, for `icon-image` of a style layer. |
| `params` | `readonly string[]` | | The names of the image parameters, as an array of strings. |
| `src` | `string` | | The URL of an image, instead of an SVG in the slot. |
| `width` | `number` | | The width in CSS pixels. |
| `height` | `number` | | The height in CSS pixels. |
| `pixelRatio` | `number` | `1` | The number of image pixels for one CSS pixel, for example 2 for an image "@2x". |
<!-- ref:VueMapImageProps:end -->

To draw the image in several colors, list the names of its values in `params`. Each feature sets the values from its
properties, and the slot receives them:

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

See [Icons and labels](../guide/images-and-fonts.md) for more examples.

## `useMapJr`

`useMapJr(container, description)` creates a map in an element of your own component.

| Parameter | Type | Description |
|---|---|---|
| `container` **required** | a ref or a function | The element of the map, usually a template ref. |
| `description` **required** | a ref, a computed value or a function | The [description](description.md). |

`useMapJr` returns the refs `map` and [`state`](state.md#mapstate). Both are `null` until the map is created.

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

To change the map, return a new description. A change inside the old description has no effect.

## `useMapInstance`

`useMapInstance()` returns a ref with the [map](map.md#mapinstance). Call it in a component inside `MapJr`. The ref is
`null` until the map is created.

## `useMapFeatures`

`useMapFeatures(at, options)` returns a ref with the features at a place, and updates the ref when the map changes. Call
it in a component inside `MapJr`.

| Parameter | Type | Description |
|---|---|---|
| `at` | [`FeaturePlace`](map.md#featureplace) | A position, a point or a box of the screen. The default is the whole view. |
| `options` | [`FeatureOptions`](map.md#featureoptions) | The layers to search, and a filter. |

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

`useMapSource(sourceId, at, options)` returns a ref with the features in the data of a source. It also finds features
that no layer draws. The options are [`SourceOptions`](map.md#sourceoptions).

## Plugins that need a MapLibre map

Pass plugins such as deck.gl in the prop [`plugins`](description.md#plugins) from the first render:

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

See [Use deck.gl and other plugins](../examples/plugins.md) for more plugins.

## Load `MapJr` lazily without Nuxt

On a page from a server without Nuxt, use `defineAsyncComponent` to load the component when the user scrolls to it:

```js
import {defineAsyncComponent, hydrateOnVisible} from 'vue';

const MapJr = defineAsyncComponent({
  loader: () => import('@map-jr/map-jr-gl/vue').then(m => m.MapJr),
  hydrate: hydrateOnVisible(),
});
```

## See also

- [The description](description.md), for each prop
- [Vue and Nuxt](../guide/vue.md#example-a-store-finder), for a complete store finder
